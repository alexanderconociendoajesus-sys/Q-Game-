/**
 * EquipmentSystem.js - Manejo de Inventario, Armas, Escudos y Armaduras
 * v1.0 - Sprint 18
 */

class EquipmentSystem {
    constructor() {
        this.weapons = {
            'branch': { name: 'Rama', damage: 1, type: 'melee', equipped: false },
            'sword': { name: 'Espada de Soldado', damage: 4, type: 'melee', equipped: true }, // Equipada por defecto
            'hammer': { name: 'Mazo', damage: 5, type: 'melee', equipped: false },
            'bomb_flower': { name: 'Flor Bomba', damage: 8, type: 'explosive', equipped: false }
        };
        
        this.shields = {
            'wood': { name: 'Escudo de Madera', defense: 1, equipped: false },
            'hylian': { name: 'Escudo Hyliano', defense: 3, equipped: true } // Equipado por defecto
        };
        
        this.armor = {
            'champion': { name: 'Túnica del Héroe', defense: 2, equipped: true }
        };
        
        this.currentWeapon = 'sword';
        this.currentShield = 'hylian';
        this.currentArmor = 'champion';
        
        this.registerWithSaveManager();
    }

    registerWithSaveManager() {
        if (window.SaveManager) {
            window.SaveManager.registerProvider('equipment', {
                getData: () => ({
                    currentWeapon: this.currentWeapon,
                    currentShield: this.currentShield,
                    currentArmor: this.currentArmor
                }),
                setData: (data) => {
                    if (data.currentWeapon) this.currentWeapon = data.currentWeapon;
                    if (data.currentShield) this.currentShield = data.currentShield;
                    if (data.currentArmor) this.currentArmor = data.currentArmor;
                }
            });
        }
    }

    equipWeapon(weaponId) {
        if (this.weapons[weaponId]) {
            this.currentWeapon = weaponId;
            showToast(`⚔️ Equipado: ${this.weapons[weaponId].name}`);
        }
    }

    equipShield(shieldId) {
        if (this.shields[shieldId]) {
            this.currentShield = shieldId;
            showToast(`🛡️ Equipado: ${this.shields[shieldId].name}`);
        }
    }

    getAttackDamage() {
        let base = this.weapons[this.currentWeapon] ? this.weapons[this.currentWeapon].damage : 1;
        if (window.ProgressionMgr) {
            base += (window.ProgressionMgr.stats.strength - 1) * 2;
        }
        return base;
    }

    getDefense() {
        return (this.shields[this.currentShield] ? this.shields[this.currentShield].defense : 0) + 
               (this.armor[this.currentArmor] ? this.armor[this.currentArmor].defense : 0);
    }
}

window.EquipmentMgr = new EquipmentSystem();