/**
 * ProgressionSystem.js - Sistema de Niveles, XP por Enemigos, Recompensas y Estadísticas
 */

class ProgressionSystem {
    constructor() {
        this.level = 1;
        this.xp = 0;
        this.nextLevelXp = 60;
        this.statPoints = 0;
        this.stats = {
            vitality: 1,
            strength: 1,
            agility: 1
        };
    }

 init() {
    this.createXpHUD();
    this.updateXpUI();

    // Sprint 2: registrar con SaveManager
    if (window.SaveManager) {
        window.SaveManager.registerProvider('progression', {
            getData: () => ({
                level: this.level,
                xp: this.xp,
                nextLevelXp: this.nextLevelXp,
                statPoints: this.statPoints,
                stats: { ...this.stats }
            }),
            setData: (data) => {
                if (!data) return;
                this.level = data.level ?? 1;
                this.xp = data.xp ?? 0;
                this.nextLevelXp = data.nextLevelXp ?? 60;
                this.statPoints = data.statPoints ?? 0;
                this.stats = data.stats || { vitality: 1, strength: 1, agility: 1 };
                this.updateXpUI();
            }
        });
    }

    console.log("⭐ [ProgressionSystem] Sistema de XP por enemigos y estadísticas listo.");
}

    addEnemyXp(amount) {
        const gained = Math.max(1, Math.floor(amount));
        this.xp += gained;
        
        if (typeof showToast === 'function') {
            showToast(`⚔️ +${gained} XP de combate`);
        }

        while (this.xp >= this.nextLevelXp) {
            this.levelUp();
        }

        this.updateUI();
    }

    levelUp() {
        this.level++;
        this.xp -= this.nextLevelXp;
        this.nextLevelXp = Math.floor(this.nextLevelXp * 1.4);
        this.statPoints += 2;

        if (typeof player !== 'undefined') {
            player.maxHp += 1;
            player.hp = player.maxHp;
            if (typeof updateHeartsUI === 'function') updateHeartsUI();
        }

        if (typeof rupees !== 'undefined') {
            rupees += 15;
            if (typeof updateRupeesUI === 'function') updateRupeesUI();
        }

        if (typeof playerInventory !== 'undefined') {
            playerInventory.arrows = (playerInventory.arrows || 0) + 5;
            if (typeof updateInventoryUI === 'function') updateInventoryUI();
        }

        if (typeof showToast === 'function') {
            showToast(`🎉 ¡Nivel ${this.level}! +2 Stats, +15 Rupias y +5 Flechas`);
        }

        // Autoguardar al subir de nivel
        if (window.SaveMgr) window.SaveMgr.saveGame(true);
    }

    upgradeStat(statKey) {
        if (this.statPoints <= 0) {
            if (typeof showToast === 'function') showToast("❌ No tienes puntos de estadística.");
            return false;
        }
        if (!Object.prototype.hasOwnProperty.call(this.stats, statKey)) return false;

        this.statPoints -= 1;
        this.stats[statKey] += 1;

        if (statKey === 'vitality' && typeof player !== 'undefined') {
            player.maxHp += 1;
            player.hp = Math.min(player.maxHp, player.hp + 1);
            if (typeof updateHeartsUI === 'function') updateHeartsUI();
        }

        this.updateUI();
        if (typeof showToast === 'function') {
            showToast(`📈 Estadística mejorada (${statKey.toUpperCase()} Nv.${this.stats[statKey]})`);
        }
        return true;
    }

    getAttackDamage(baseDamage = 2) {
        return baseDamage + (this.stats.strength - 1);
    }

    getMoveSpeed(baseSpeed = 6.0) {
        return baseSpeed + (this.stats.agility - 1) * 0.45;
    }

    updateUI() {
        // Esta función es llamada por game.js a través de updateAdventureUI()
        // Si existe la función global, la disparamos para actualizar el menú
        if (typeof updateAdventureUI === 'function') {
            updateAdventureUI();
        }
    }
  createXpHUD() {
    // Función que se llamará cuando se cree la UI de XP
  }
}

window.ProgressionMgr = new ProgressionSystem();