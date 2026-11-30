/**
 * SkillAndProgressionSystem.js - Cerebro de Progresión y Habilidades
 * v1.0 - Maneja Atalayas, Santuarios, Orbes y Habilidades Cósmicas.
 */

class SkillAndProgressionSystem {
    constructor() {
        this.unlockedTowers = new Set();
        this.completedShrines = new Set();
        this.lightOrbs = 0;
        this.skillPoints = 0;
        this.skills = {
            pulseUnlocked: false, // Pulso básico (se desbloquea con 1 Atalaya)
            windGlide: false,     // Rama Aire (2 Atalayas)
            massGravity: false,   // Rama Masa (3 Atalayas)
            energyFire: false,    // Rama Energía (4 Atalayas)
            entropyIce: false,    // Rama Entropía (5 Atalayas)
            satelliteMap: false   // Recompensa final (Todas las Atalayas)
        };
        this.totalTowers = 15; // Basado en hyrule_totk_map.js

        this.init();
    }

    init() {
        if (window.SaveManager) {
            window.SaveManager.registerProvider('skills', {
                getData: () => ({
                    unlockedTowers: Array.from(this.unlockedTowers),
                    completedShrines: Array.from(this.completedShrines),
                    lightOrbs: this.lightOrbs,
                    skillPoints: this.skillPoints,
                    skills: this.skills
                }),
                setData: (data) => {
                    if (!data) return;
                    this.unlockedTowers = new Set(data.unlockedTowers || []);
                    this.completedShrines = new Set(data.completedShrines || []);
                    this.lightOrbs = data.lightOrbs || 0;
                    this.skillPoints = data.skillPoints || 0;
                    this.skills = data.skills || this.skills;
                    this.updateHUD();
                }
            });
        }
    }

    unlockTower(towerId, towerName) {
        if (this.unlockedTowers.has(towerId)) return false;
        
        this.unlockedTowers.add(towerId);
        this.skillPoints += 1;
        
        // Lógica de desbloqueo de habilidades
        if (this.unlockedTowers.size === 1 && !this.skills.pulseUnlocked) {
            this.skills.pulseUnlocked = true;
            if (window.AIAgent) window.AIAgent.showWhisper("He despertado el Pulso Cósmico en ti. Presiona 'B' para usarlo.");
        }
        
        if (this.unlockedTowers.size === this.totalTowers) {
            this.skills.satelliteMap = true;
            if (window.AIAgent) window.AIAgent.showWhisper("¡Todas las Atalayas conectadas! Visión Satelital del mapa desbloqueada.");
            showToast("🗺️ ¡Mapa completo revelado! Visión Satelital activa.");
        } else {
            if (typeof showToast === 'function') showToast(`🗼 ${towerName} activada. +1 Punto de Habilidad.`);
        }

        this.updateHUD();
        if (window.SaveMgr) window.SaveMgr.saveGame(true);
        return true;
    }

    completeShrine(shrName) {
        if (this.completedShrines.has(shrName)) return false;
        this.completedShrines.add(shrName);
        this.lightOrbs += 1;
        if (typeof showToast === 'function') showToast(`⛩️ ${shrName} completado. +1 Orbe de Valor.`);
        this.updateHUD();
        return true;
    }

    updateHUD() {
        const towerCountEl = document.getElementById('tower-count');
        if (towerCountEl) towerCountEl.textContent = `${this.unlockedTowers.size}/${this.totalTowers}`;
        
        const orbEl = document.getElementById('orb-count');
        if (orbEl) orbEl.textContent = this.lightOrbs;
        
        const skillEl = document.getElementById('skill-count');
        if (skillEl) skillEl.textContent = this.skillPoints;
    }
}

window.SkillProgression = new SkillAndProgressionSystem();