/**
 * ChemistrySystem.js - Manipulación de Átomos y Moléculas
 * v1.0 - Sprint 13
 */

class ChemistrySystem {
    constructor() {
        // Tabla Periódica Simplificada (Los elementos de tu juego)
        this.elements = {
            'Au': { name: 'Oro', mass: 197, conductivity: 1.0, hardness: 2 },
            'Fe': { name: 'Hierro', mass: 56, conductivity: 0.8, hardness: 5 },
            'Cu': { name: 'Cobre', mass: 63.5, conductivity: 1.2, hardness: 3 },
            'Si': { name: 'Silicio', mass: 28, conductivity: 0.1, hardness: 7 },
            'U':  { name: 'Uranio', mass: 238, conductivity: 0.05, hardness: 6, radioactive: true },
            'H':  { name: 'Hidrógeno', mass: 1, conductivity: 0, hardness: 0, gas: true },
            'O':  { name: 'Oxígeno', mass: 16, conductivity: 0, hardness: 0, gas: true },
            'C':  { name: 'Carbono', mass: 12, conductivity: 0.2, hardness: 10 }
        };

        // Reacciones Químicas (Moléculas)
        this.molecules = {
            'H2O': { name: 'Agua', elements: ['H', 'H', 'O'], effect: 'heal' },
            'CO2': { name: 'Dióxido de Carbono', elements: ['C', 'O', 'O'], effect: 'extinguish' },
            'Steel': { name: 'Acero', elements: ['Fe', 'C'], effect: 'weapon_upgrade' },
            'Gunpowder': { name: 'Pólvora', elements: ['C', 'O', 'O', 'O'], effect: 'explosive' }
        };
    }

    /**
     * Intenta fabricar una molécula combinando elementos del inventario.
     */
    craftMolecule(moleculeId) {
        const molecule = this.molecules[moleculeId];
        if (!molecule) { showToast("Receta desconocida."); return false; }

        // Verificar si tenemos los elementos requeridos
        let requirementsMet = true;
        let elementCount = {};

        molecule.elements.forEach(el => {
            elementCount[el] = (elementCount[el] || 0) + 1;
        });

        for (let el in elementCount) {
            if ((playerInventory[el] || 0) < elementCount[el]) {
                requirementsMet = false;
                break;
            }
        }

        if (!requirementsMet) {
            showToast("Faltan elementos para esta reacción.");
            return false;
        }

        // Consumir los elementos
        for (let el in elementCount) {
            playerInventory[el] -= elementCount[el];
        }

        // Aplicar el efecto
        this.applyMoleculeEffect(moleculeId, molecule.effect);
        updateInventoryUI();
        return true;
    }

    applyMoleculeEffect(moleculeId, effect) {
        if (effect === 'heal') {
            player.hp = Math.min(player.maxHp, player.hp + 3);
            updateHeartsUI();
            showToast("🧪 ¡Agua creada! +3 Corazones.");
        } else if (effect === 'weapon_upgrade') {
            // Aquí podríamos darle un bonus al arma equipada
            showToast("⚔️ ¡Acero creado! Daño aumentado temporalmente.");
            window.bonusDamage = 5; // Modificador temporal
        } else if (effect === 'explosive') {
            showToast("💣 ¡Pólvora creada! Lista para lanzar.");
            playerInventory.bombs = (playerInventory.bombs || 0) + 1;
        }
    }

    /**
     * Devuelve las propiedades de un material para el sistema de armas.
     */
    getMaterialProperties(elementSymbol) {
        return this.elements[elementSymbol] || null;
    }
}

window.ChemistryMgr = new ChemistrySystem();