/**
 * SaveManager.js - Gestor Unificado de Persistencia
 * v2.0 - Sprint 2
 *
 * RESPONSABILIDAD:
 *   - Ser la ÚNICA fuente de verdad para localStorage.
 *   - Coordinar guardado/carga de todos los sistemas.
 *   - Versionar saves para migraciones futuras.
 *   - De-bouncear escrituras para no bloquear el hilo principal.
 *
 * USO:
 *   // En cualquier sistema:
 *   window.SaveManager.registerProvider('miSistema', {
 *       getData: () => ({ foo: 1 }),
 *       setData: (data) => { this.foo = data.foo; },
 *       migrate: (oldData) => ({ ...oldData, foo: oldData.foo || 0 })
 *   });
 *
 *   window.SaveManager.save('manual');   // guarda todo
 *   window.SaveManager.load('manual');   // carga todo
 */

class SaveManager {
    constructor() {
        this.STORAGE_KEY = 'totk_save_v2';
        this.CURRENT_VERSION = 2;
        this.AUTOSAVE_SLOTS = 5;

        this.providers = new Map(); // nombre → { getData, setData, migrate? }
        this._pendingSave = null;   // { slot, debounce }
        this._debounceTimer = null;
        this._dirty = false;

        this.autoSlots = [];
        this.manualSlot = null;

        this._loadIndexFromStorage();
    }

    /**
     * Carga el índice (lista de slots) sin cargar los datos completos.
     * Los datos de cada slot se cargan bajo demanda.
     */
    _loadIndexFromStorage() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) return;

            const parsed = JSON.parse(raw);
            this.autoSlots = parsed.autoSlots || [];
            this.manualSlot = parsed.manualSlot || null;

            // Migración de saves viejos
            if (parsed.version < this.CURRENT_VERSION) {
                this._migrateOldSaves(parsed);
            }
        } catch (e) {
            console.warn('⚠️ [SaveManager] Error cargando índice:', e);
        }
    }

    /**
     * Migración de saves v1 (SaveSystem viejo) a v2.
     */
    _migrateOldSaves(oldData) {
        try {
            console.log('🔄 [SaveManager] Migrando saves v1 → v2...');

            // Si venía del SaveSystem viejo (con 'totk_save_data')
            const legacy = localStorage.getItem('totk_save_data');
            if (legacy) {
                const legacyData = JSON.parse(legacy);
                if (legacyData.manual) {
                    this.manualSlot = this._convertLegacySlot(legacyData.manual);
                }
                if (Array.isArray(legacyData.auto)) {
                    this.autoSlots = legacyData.auto.map(s => this._convertLegacySlot(s));
                }
                // Limpiar storage viejo
                localStorage.removeItem('totk_save_data');
                console.log('✅ [SaveManager] Migración v1 → v2 completada.');
            }

            // Migrar terreno viejo si existe
            const legacyTerrain = localStorage.getItem('totk_terrain_edits');
            if (legacyTerrain) {
                // Se migrará cuando TerrainMgr se registre.
                console.log('🔄 [SaveManager] Terreno viejo detectado, se migrará al registrar TerrainMgr.');
            }
        } catch (e) {
            console.warn('⚠️ [SaveManager] Error en migración:', e);
        }
    }

    _convertLegacySlot(legacySlot) {
        if (!legacySlot) return null;
        return {
            version: this.CURRENT_VERSION,
            timestamp: legacySlot.timestamp || Date.now(),
            player: {
                x: legacySlot.player?.x || 0,
                y: legacySlot.player?.y || 5,
                z: legacySlot.player?.z || 0,
                hp: legacySlot.player?.hp || 5,
                maxHp: legacySlot.player?.maxHp || 5,
                stamina: legacySlot.player?.stamina || 100,
                maxStamina: legacySlot.player?.maxStamina || 100,
            },
            progression: {
                level: legacySlot.player?.level || 1,
                xp: legacySlot.player?.xp || 0,
                statPoints: legacySlot.player?.statPoints || 0,
                stats: legacySlot.player?.stats || { vitality: 1, strength: 1, agility: 1 },
            },
            inventory: legacySlot.inventory || {},
            layer: legacySlot.layer || 'surface',
            rupees: legacySlot.rupees || 0,
            world: {
                terrainEdits: [],
                openedChests: [],
            },
        };
    }

    /**
     * Registra un sistema como proveedor de datos.
     */
    registerProvider(name, provider) {
        if (!provider || typeof provider.getData !== 'function' || typeof provider.setData !== 'function') {
            console.error(`❌ [SaveManager] Provider "${name}" inválido. Necesita getData() y setData().`);
            return;
        }
        this.providers.set(name, provider);
        console.log(`📌 [SaveManager] Provider registrado: ${name}`);
    }

    /**
     * Recolecta los datos de todos los providers.
     */
    _collectAllData() {
        const data = {
            version: this.CURRENT_VERSION,
            timestamp: Date.now(),
            providers: {},
        };

        // Datos base de game.js (player, inventory, layer, rupees)
        if (typeof playerGroup !== 'undefined' && playerGroup) {
            data.player = {
                x: playerGroup.position.x,
                y: playerGroup.position.y,
                z: playerGroup.position.z,
            };
        }
        if (typeof player !== 'undefined' && player) {
            data.playerStats = {
                hp: player.hp,
                maxHp: player.maxHp,
                stamina: player.stamina,
                maxStamina: player.maxStamina,
            };
        }
        if (typeof playerInventory !== 'undefined') {
            data.inventory = JSON.parse(JSON.stringify(playerInventory));
        }
        if (typeof currentLayer !== 'undefined') {
            data.layer = currentLayer;
        }
        if (typeof rupees !== 'undefined') {
            data.rupees = rupees;
        }

        // Datos de cada provider
        this.providers.forEach((provider, name) => {
            try {
                data.providers[name] = provider.getData();
            } catch (e) {
                console.error(`❌ [SaveManager] Error en getData de "${name}":`, e);
                data.providers[name] = null;
            }
        });

        return data;
    }

    /**
     * Aplica los datos cargados a todos los sistemas.
     */
    _applyAllData(data) {
        if (!data) return false;

        // 1. Restaurar player (posición)
        if (data.player && typeof playerGroup !== 'undefined' && playerGroup) {
            playerGroup.position.set(data.player.x, data.player.y, data.player.z);
        }

        // 2. Restaurar stats del player
        if (data.playerStats && typeof player !== 'undefined' && player) {
            player.hp = data.playerStats.hp;
            player.maxHp = data.playerStats.maxHp;
            player.stamina = data.playerStats.stamina;
            player.maxStamina = data.playerStats.maxStamina;
        }

        // 3. Restaurar inventario
        if (data.inventory && typeof playerInventory !== 'undefined') {
            Object.assign(playerInventory, data.inventory);
        }

        // 4. Restaurar rupias
        if (typeof rupees !== 'undefined' && typeof data.rupees === 'number') {
            rupees = data.rupees;
        }

        // 5. Restaurar cada provider
        this.providers.forEach((provider, name) => {
            try {
                const providerData = data.providers?.[name];
                if (providerData !== undefined) {
                    provider.setData(providerData);
                }
            } catch (e) {
                console.error(`❌ [SaveManager] Error en setData de "${name}":`, e);
            }
        });

        return true;
    }

    /**
     * Guarda el estado actual en el slot indicado.
     * @param {boolean} isAuto - true para autosave, false para manual.
     */
    save(isAuto = false) {
        const data = this._collectAllData();

        if (isAuto) {
            this.autoSlots.unshift(data);
            if (this.autoSlots.length > this.AUTOSAVE_SLOTS) {
                this.autoSlots.pop();
            }
        } else {
            this.manualSlot = data;
        }

        this._persistToStorage();

        if (typeof showToast === 'function') {
            showToast(isAuto ? '💾 Autoguardado completado' : '💾 Partida guardada manualmente');
        }

        // Notificar al SaveSystem viejo (para que actualice su UI si está abierta)
        if (window.SaveMgr && typeof window.SaveMgr._onSaveManagerUpdate === 'function') {
            window.SaveMgr._onSaveManagerUpdate();
        }

        return true;
    }

    /**
     * Carga un slot.
     * @param {string} slotType - 'manual' | 'auto'
     * @param {number} index - índice del autosave (0-4)
     */
    load(slotType = 'manual', index = 0) {
        const data = slotType === 'manual' ? this.manualSlot : this.autoSlots[index];

        if (!data) {
            if (typeof showToast === 'function') showToast('❌ No hay datos en esta ranura.');
            return false;
        }

        // Verificar versión
        if (data.version !== this.CURRENT_VERSION) {
            console.warn(`⚠️ [SaveManager] Save v${data.version} vs actual v${this.CURRENT_VERSION}. Migrando...`);
            // Futuro: aplicar migraciones
        }

        this._applyAllData(data);

        // Forzar recarga del mundo en la capa correcta
        if (typeof changeLayer === 'function' && data.layer) {
    changeLayer(data.layer);
    // 🚑 PARCHE: Esperar 500ms a que el mundo se construya antes de forzar enemigos
    setTimeout(() => {
        if (typeof spawnLayerEnemies === 'function') spawnLayerEnemies(data.layer);
    }, 500);
}

        // Actualizar UI
        if (typeof updateHeartsUI === 'function') updateHeartsUI();
        if (typeof updateStaminaUI === 'function') updateStaminaUI();
        if (typeof updateRupeesUI === 'function') updateRupeesUI();
        if (typeof updateInventoryUI === 'function') updateInventoryUI();
        if (typeof updateAdventureUI === 'function') updateAdventureUI();

        if (typeof showToast === 'function') showToast('✅ Partida cargada correctamente');
        return true;
    }

    /**
     * Persiste el índice (manualSlot + autoSlots) al localStorage.
     * Es una operación atómica: o se escribe todo o no se escribe nada.
     */
    _persistToStorage() {
        try {
            const payload = {
                version: this.CURRENT_VERSION,
                manualSlot: this.manualSlot,
                autoSlots: this.autoSlots,
            };
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(payload));
        } catch (e) {
            console.error('❌ [SaveManager] Error persistiendo:', e);
            if (typeof showToast === 'function') showToast('❌ Error al guardar. Almacenamiento lleno?');
        }
    }

    /**
     * Guardado con debounce para escrituras frecuentes (ej. terreno).
     * Llama a save(isAuto) después de N ms sin nuevas peticiones.
     */
    saveDebounced(isAuto = true, delayMs = 1500) {
        this._dirty = true;
        if (this._debounceTimer) clearTimeout(this._debounceTimer);
        this._debounceTimer = setTimeout(() => {
            if (this._dirty) {
                this._dirty = false;
                this.save(isAuto);
            }
            this._debounceTimer = null;
        }, delayMs);
    }

    /**
     * Obtiene la lista de autosaves (para UI).
     */
    getAutoSlots() {
        return this.autoSlots.map((slot, i) => ({
            index: i,
            timestamp: slot.timestamp,
            level: slot.progression?.level || 1,
            layer: slot.layer || 'surface',
        }));
    }

    /**
     * Obtiene info del slot manual (para UI).
     */
    getManualSlot() {
        if (!this.manualSlot) return null;
        return {
            timestamp: this.manualSlot.timestamp,
            level: this.manualSlot.progression?.level || 1,
            layer: this.manualSlot.layer || 'surface',
        };
    }

    /**
     * Elimina TODOS los saves (debug o "nueva partida").
     */
    clearAll() {
        this.manualSlot = null;
        this.autoSlots = [];
        localStorage.removeItem(this.STORAGE_KEY);
        if (typeof showToast === 'function') showToast('🗑️ Todos los saves eliminados.');
    }
}

window.SaveManager = new SaveManager();