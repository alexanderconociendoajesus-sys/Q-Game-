/**
 * TotkChestSystem.js - Sistema de Cofres
 * v2.0 - Sprint 2: persistencia de cofres abiertos (fix B18, B19, B25)
 */

class TotkChestSystem {
    constructor() {
        this.group = null;
        this.chests = [];
        this.spawnRadius = 60;
        this.getTerrainHeight = null;
        this.openedChestIds = new Set(); // ← NUEVO: IDs de cofres abiertos persistentes
    }

    init(scene, getTerrainHeightFn) {
        if (!scene) return;
        this.group = new THREE.Group();
        scene.add(this.group);
        this.getTerrainHeight = getTerrainHeightFn;

        // Registrar con SaveManager
        if (window.SaveManager) {
            window.SaveManager.registerProvider('chests', {
                getData: () => Array.from(this.openedChestIds),
                setData: (data) => {
                    this.openedChestIds.clear();
                    if (Array.isArray(data)) {
                        data.forEach(id => this.openedChestIds.add(id));
                    }
                    // Re-spawnear cofres con el nuevo estado
                    if (typeof currentLayer !== 'undefined') {
                        this.spawnChestsForLayer(currentLayer, this.getTerrainHeight);
                    }
                }
            });
        }

        // Migrar cofres viejos si existen
        this._migrateLegacyChests();

        this.spawnChestsForLayer('surface', getTerrainHeightFn);
        console.log("🎁 [TotkChestSystem] Sistema de cofres inicializado.");
    }

    _migrateLegacyChests() {
        // Si TOTK_WORLD_CHESTS tenía cofres marcados como abiertos, migrarlos
        if (typeof TOTK_WORLD_CHESTS !== 'undefined') {
            TOTK_WORLD_CHESTS.forEach(c => {
                if (c.opened) this.openedChestIds.add(c.id);
            });
        }
    }

    spawnChestsForLayer(layerKey, getTerrainHeightFn) {
        if (!this.group) return;
        if (getTerrainHeightFn) this.getTerrainHeight = getTerrainHeightFn;
        if (!this.getTerrainHeight) return;

        // Limpiar cofres previos de esta capa
        this.chests = this.chests.filter(chest => {
            if (chest.layer === layerKey) {
                if (chest.mesh) {
                    this.group.remove(chest.mesh);
                    chest.mesh.traverse(obj => {
                        if (obj.geometry) obj.geometry.dispose();
                        if (obj.material) obj.material.dispose();
                    });
                }
                return false;
            }
            return true;
        });

        // Spawnear cofres de la capa
        const chestsOfLayer = (typeof TOTK_WORLD_CHESTS !== 'undefined')
            ? TOTK_WORLD_CHESTS.filter(c => c.layer === layerKey)
            : [];

        chestsOfLayer.forEach(dbChest => {
            // B19 + B25: consultar el Set persistente, no dbChest.opened
            if (this.openedChestIds.has(dbChest.id)) return;
            this.createChestMesh({
                x: dbChest.x,
                z: dbChest.z,
                type: dbChest.type,
                loot: dbChest.loot,
                label: dbChest.label,
                layer: dbChest.layer,
                dbId: dbChest.id
            });
        });
    }

    createChestMesh(cfg) {
        if (!this.group || !this.getTerrainHeight) return;

        const y = this.getTerrainHeight(cfg.x, cfg.z);
        const chestGroup = new THREE.Group();

        const isStone = cfg.type === 'stone';
        const baseColor = isStone ? 0x475569 : 0x78350f;
        const trimColor = isStone ? 0x38bdf8 : 0xd4af37;

        const bodyMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.9, 0.6, 0.6),
            new THREE.MeshLambertMaterial({ color: baseColor })
        );
        bodyMesh.position.y = 0.3;
        chestGroup.add(bodyMesh);

        const lidMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.92, 0.25, 0.62),
            new THREE.MeshLambertMaterial({ color: trimColor })
        );
        lidMesh.position.y = 0.72;
        lidMesh.name = 'chestLid';
        chestGroup.add(lidMesh);

        const lockMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 0.2, 0.1),
            new THREE.MeshBasicMaterial({ color: isStone ? 0x00ffcc : 0xffd700 })
        );
        lockMesh.position.set(0, 0.6, 0.31);
        chestGroup.add(lockMesh);

        chestGroup.position.set(cfg.x, y, cfg.z);
        this.group.add(chestGroup);

        this.chests.push({
            id: Math.random().toString(36).substr(2, 9),
            dbId: cfg.dbId || null,
            layer: cfg.layer || 'surface',
            name: cfg.label,
            type: cfg.type,
            loot: cfg.loot,
            opened: false,
            mesh: chestGroup,
            baseY: y,
            x: cfg.x,
            z: cfg.z
        });
    }

    update(playerPos) {
        if (!playerPos || this.chests.length === 0) return;

        const now = performance.now() * 0.002;
        this.chests.forEach((chest, index) => {
            if (chest.opened || !chest.mesh) return;
            if (chest.mesh.position.distanceToSquared(playerPos) > 1600) return;
            const lid = chest.mesh.getObjectByName('chestLid');
            if (lid) {
                lid.position.y = 0.72 + Math.sin(now + index) * 0.015;
            }
        });
    }

    tryOpenNearestChest(playerPos) {
        if (!playerPos || this.chests.length === 0) return false;

        let nearestChest = null;
        let bestDist = 2.8;

        for (let i = 0; i < this.chests.length; i++) {
            const chest = this.chests[i];
            if (chest.opened || !chest.mesh) continue;
            const dist = chest.mesh.position.distanceTo(playerPos);
            if (dist <= bestDist) {
                bestDist = dist;
                nearestChest = chest;
            }
        }

        if (!nearestChest) return false;

        nearestChest.opened = true;

        // B18: persistir el ID en el Set
        if (nearestChest.dbId) {
            this.openedChestIds.add(nearestChest.dbId);

            // También marcar en el array de datos (compatibilidad)
            if (typeof TOTK_WORLD_CHESTS !== 'undefined') {
                const dbChest = TOTK_WORLD_CHESTS.find(c => c.id === nearestChest.dbId);
                if (dbChest) dbChest.opened = true;
            }

            // Guardar vía SaveManager (no bloquear)
            if (window.SaveManager) {
                window.SaveManager.saveDebounced(true, 800);
            }
        }

        // B31: verificar AudioMgr antes de usar
        if (window.AudioMgr && window.AudioMgr.isUnlocked) {
            window.AudioMgr.playSFX('coin');
        }

        // Animación de apertura
        const lid = nearestChest.mesh.getObjectByName('chestLid');
        if (lid) {
            lid.position.z -= 0.3;
            lid.position.y += 0.3;
            lid.rotation.x = -0.75;
        }

        this.giveLootToPlayer(nearestChest.loot);
        return true;
    }

    giveLootToPlayer(loot) {
        if (loot.type === 'rupees') {
            if (typeof rupees !== 'undefined' && typeof updateRupeesUI === 'function') {
                rupees += loot.amount;
                updateRupeesUI();
            }
            if (typeof showToast === 'function') {
                showToast(`💎 ¡Cofre abierto! +${loot.amount} Rupias`);
            }
        } else if (loot.type === 'item') {
            if (typeof playerInventory !== 'undefined' && typeof updateInventoryUI === 'function') {
                playerInventory[loot.key] = (playerInventory[loot.key] || 0) + loot.amount;
                updateInventoryUI();
            }
            if (typeof showToast === 'function') {
                showToast(`🎁 ¡Tesoro obtenido! +${loot.amount} de ${loot.key.toUpperCase()}`);
            }
        }
    }
}

window.TotkChestMgr = new TotkChestSystem();