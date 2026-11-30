/**
 * TotkMechanicsSystem.js - Atalayas, Santuarios, Orbes de Valor, Ascenso TotK y Jefes
 */

class TotkMechanicsSystem {
    constructor() {
        this.scene = null;
        this.shrines = [
            { id: 'shr_1', name: 'Santuario de Jikou', x: 25, z: 35, completed: false },
            { id: 'shr_2', name: 'Santuario de Mayais', x: -80, z: -100, completed: false },
            { id: 'shr_3', name: 'Santuario de Sitsum', x: 110, z: -90, completed: false },
            { id: 'shr_4', name: 'Santuario de Orom', x: -100, z: 120, completed: false }
        ];
        this.fieldBosses = [
            { id: 'boss_griock', name: 'Rey Griock (Titán Elemental)', hp: 50, maxHp: 50, x: 200, z: -200, rewardRup: 100, active: true },
            { id: 'boss_frox', name: 'Aniquilador Frox (Titán Subterráneo)', hp: 40, maxHp: 40, x: -180, z: 180, rewardRup: 75, active: true }
        ];
        this.lightOrbs = 0;
        this.unlockedTowers = new Set();
    this._registerSaveProvider();
}

_registerSaveProvider() {
    if (!window.SaveManager) return;
    window.SaveManager.registerProvider('totkMechanics', {
        getData: () => ({
            lightOrbs: this.lightOrbs,
            unlockedTowers: Array.from(this.unlockedTowers),
            completedShrines: this.shrines
                .filter(s => s.completed)
                .map(s => s.id)
        }),
        setData: (data) => {
            if (!data) return;
            this.lightOrbs = data.lightOrbs || 0;
            this.unlockedTowers = new Set(data.unlockedTowers || []);
            const completed = new Set(data.completedShrines || []);
            this.shrines.forEach(s => { s.completed = completed.has(s.id); });
            // Refrescar HUD
            const countEl = document.getElementById('totk-orbs-count');
            if (countEl) countEl.textContent = this.lightOrbs;
        }
    });

    }

    init(scene) {
        if (scene) this.scene = scene;
        this.createTotkHudWidgets();
        this._registerSaveProvider();
}

_registerSaveProvider() {
    if (!window.SaveManager) return;
    window.SaveManager.registerProvider('totkMechanics', {
        getData: () => ({
            lightOrbs: this.lightOrbs,
            unlockedTowers: Array.from(this.unlockedTowers),
            completedShrines: this.shrines
                .filter(s => s.completed)
                .map(s => s.id)
        }),
        setData: (data) => {
            if (!data) return;
            this.lightOrbs = data.lightOrbs || 0;
            this.unlockedTowers = new Set(data.unlockedTowers || []);
            const completed = new Set(data.completedShrines || []);
            this.shrines.forEach(s => { s.completed = completed.has(s.id); });
            // Refrescar HUD
            const countEl = document.getElementById('totk-orbs-count');
            if (countEl) countEl.textContent = this.lightOrbs;
        }
    });

    }

    isModalOpen() {
        const modal = document.getElementById('totk-exchange-modal');
        return Boolean(modal && modal.style.display === 'flex');
    }

    createTotkHudWidgets() {
        const topGroup = document.querySelector('.hud-group-left');
        if (!topGroup || document.getElementById('hud-totk-orbs')) return;

        const orbsDiv = document.createElement('div');
        orbsDiv.id = 'hud-totk-orbs';
        // Diseño ultra compacto para que no rompa el nuevo HUD limpio
        orbsDiv.style.cssText = `
            background: rgba(13, 17, 23, 0.85);
            border: 1px solid rgba(138, 211, 204, 0.5);
            color: #8AD3CC;
            padding: 2px 8px;
            border-radius: 4px;
            font-family: 'Cinzel', serif;
            font-size: 10px;
            font-weight: 700;
            box-shadow: 0 0 5px rgba(138, 211, 204, 0.2);
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 4px;
        `;
        orbsDiv.innerHTML = `⛩️ <span id="totk-orbs-count" style="color:#fff;">0</span>`;
        orbsDiv.title = "Orbes de Valor - Clic para canjear";
        orbsDiv.onclick = () => this.openStatExchangeModal();
        topGroup.appendChild(orbsDiv);
    }

    openStatExchangeModal() {
        let modal = document.getElementById('totk-exchange-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'totk-exchange-modal';
            modal.style.cssText = `
                position: fixed; inset: 0; background: rgba(5, 8, 12, 0.92);
                z-index: 300; display: none; align-items: center; justify-content: center; padding: 12px;
                color: #fff; font-family: 'Rajdhani', sans-serif;
                backdrop-filter: blur(4px);
            `;
            modal.innerHTML = `
                <div style="width:100%; max-width:380px; background:#161b22; border:2px solid #38bdf8; border-radius:10px; padding:16px; text-align:center;">
                    <h3 style="color:#38bdf8; font-family:'Cinzel',serif; margin-top:0;">ESTATUA DE LA DIOSA</h3>
                    <p style="font-size:12px; color:#cbd5e1;">Tienes <span id="modal-orbs-val" style="color:#fff; font-weight:bold;">0</span> Orbes de Valor.</p>
                    <p style="font-size:10px; color:#8b949e; margin-bottom:14px;">Canjea 4 orbes para aumentar tu poder permanente.</p>
                    <div style="display:flex; flex-direction:column; gap:8px;">
                        <button class="hud-btn" onclick="window.TotkMgr.exchangeOrbs('heart')" style="border-color:#ff3344; color:#ff3344;">❤️ Recibir Contenedor de Corazón (+1 Max HP)</button>
                        <button class="hud-btn" onclick="window.TotkMgr.exchangeOrbs('stamina')" style="border-color:#00ffcc; color:#00ffcc;">⚡ Recibir Contenedor de Estamina</button>
                        <button class="hud-btn" onclick="window.TotkMgr.toggleExchangeModal(false)" style="margin-top:6px;">Cerrar</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }
        document.getElementById('modal-orbs-val').textContent = this.lightOrbs;
        modal.style.display = 'flex';
    }

    toggleExchangeModal(show) {
        const modal = document.getElementById('totk-exchange-modal');
        if (modal) modal.style.display = show ? 'flex' : 'none';
    }

    exchangeOrbs(type) {
        if (this.lightOrbs < 4) {
            if (typeof showToast === 'function') showToast("❌ Necesitas al menos 4 Orbes de Valor (Completa Santuarios).");
            return;
        }
        this.lightOrbs -= 4;
        const countEl = document.getElementById('totk-orbs-count');
        const modalEl = document.getElementById('modal-orbs-val');
        if (countEl) countEl.textContent = this.lightOrbs;
        if (modalEl) modalEl.textContent = this.lightOrbs;

        if (type === 'heart') {
            if (typeof player !== 'undefined') {
                player.maxHp += 1;
                player.hp = player.maxHp;
                if (typeof updateHeartsUI === 'function') updateHeartsUI();
            }
            if (typeof showToast === 'function') showToast("❤️ ¡Contenedor de Corazón obtenido! Vida máxima aumentada.");
        } else if (type === 'stamina') {
            if (typeof player !== 'undefined') {
                player.maxStamina += 25;
                player.stamina = player.maxStamina;
                if (typeof updateStaminaUI === 'function') updateStaminaUI();
            }
            if (typeof showToast === 'function') showToast("⚡ ¡Contenedor de Estamina obtenido! Energía mejorada.");
        }
        
        if (window.SaveMgr) window.SaveMgr.saveGame(true);
    }

    useAscendAbility(playerObj, playerGroup) {
        if (!playerObj || !playerGroup) return false;
        if (playerObj.stamina < 25) {
            if (typeof showToast === 'function') showToast("⚡ Estamina insuficiente para Ascenso (requiere 25).");
            return false;
        }
        playerObj.stamina -= 25;
        if (typeof updateStaminaUI === 'function') updateStaminaUI();
        playerGroup.position.y += 9.5;
        if (typeof velocityY !== 'undefined') velocityY = 2.0;
        if (typeof isGrounded !== 'undefined') isGrounded = false;
        if (typeof showToast === 'function') showToast("🌀 ¡Ascenso TotK activado! Impulso vertical.");
        return true;
    }

    interactWithTotkStructures(playerPos) {
        if (!playerPos) return false;

        if (typeof HYRULE_TOTK_MAP !== 'undefined' && HYRULE_TOTK_MAP.surface && HYRULE_TOTK_MAP.surface.atalayas) {
    for (let at of HYRULE_TOTK_MAP.surface.atalayas) {
        let dx = playerPos.x - at.x;
        let dz = playerPos.z - at.z;
        if (dx * dx + dz * dz < 25) { // Un poco más de rango
            
            // ✅ NUEVO: Usar el Sistema de Progresión
            if (window.SkillProgression) {
                const wasUnlocked = window.SkillProgression.unlockTower(at.id, at.name);
                if (wasUnlocked) {
                    if (typeof window.AudioMgr !== 'undefined' && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('portal');
                    
                    // Efecto de teletransporte al cielo y planeo
                    if (typeof playerGroup !== 'undefined') {
                        playerGroup.position.y += 60; // Lanzar al jugador hacia arriba
                        if (typeof velocityY !== 'undefined') velocityY = 5.0;
                        if (typeof isGrounded !== 'undefined') isGrounded = false;
                    }
                } else {
                    if (typeof showToast === 'function') showToast(`🗼 ${at.name} ya está activa.`);
                }
            }
            return true;
        }
    }
}

        for (let shr of this.shrines) {
            let dx = playerPos.x - shr.x;
            let dz = playerPos.z - shr.z;
            if (dx * dx + dz * dz < 16) {
                if (!shr.completed) {
                    shr.completed = true;
                    this.lightOrbs += 1;
                    const countEl = document.getElementById('totk-orbs-count');
                    if (countEl) countEl.textContent = this.lightOrbs;
                    if (typeof showToast === 'function') showToast(`⛩️ ¡${shr.name} completado! +1 Orbe de Valor (Total: ${this.lightOrbs})`);
                } else {
                    if (typeof showToast === 'function') showToast(`⛩️ ${shr.name} ya fue superado anteriormente.`);
                }
                return true;
            }
        }

        return false;
    }

    drawOnMaps(ctx, w, h, currentLayer, worldToMapRatio, isLargeMap) {
        if (!ctx || typeof worldToMapRatio !== 'function') return;

        if (currentLayer === 'surface' && typeof HYRULE_TOTK_MAP !== 'undefined' && HYRULE_TOTK_MAP.surface?.atalayas) {
            HYRULE_TOTK_MAP.surface.atalayas.forEach(at => {
                const pt = worldToMapRatio(at.x, at.z);
                const px = pt.rx * w;
                const py = pt.ry * h;
                ctx.fillStyle = this.unlockedTowers.has(at.id) ? '#38bdf8' : '#f59e0b';
                ctx.beginPath();
                ctx.arc(px, py, isLargeMap ? 3.5 : 2, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        this.shrines.forEach(shr => {
            const pt = worldToMapRatio(shr.x, shr.z);
            const px = pt.rx * w;
            const py = pt.ry * h;
            ctx.fillStyle = shr.completed ? '#34d399' : '#facc15';
            ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
        });
    }
}

window.TotkMgr = new TotkMechanicsSystem();