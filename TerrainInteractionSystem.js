/**
 * TerrainInteractionSystem.js - Modificación y Persistencia del Terreno
 * v2.0 - Sprint 2: persistencia delegada a SaveManager (fix B20 + B21)
 */

class TerrainInteractionSystem {
    constructor() {
        this.modifications = new Map(); // "layer:x,z" -> delta
        this._migrationChecked = false;
    }

    init() {
        // Registrar como proveedor de SaveManager
        if (window.SaveManager) {
            window.SaveManager.registerProvider('terrain', {
                getData: () => {
                    return Array.from(this.modifications.entries());
                },
                setData: (data) => {
                    this.modifications.clear();
                    if (Array.isArray(data)) {
                        data.forEach(([key, value]) => {
                            this.modifications.set(key, value);
                        });
                    }
                }
            });
        }

        // Migrar terreno viejo si existe
        this._migrateLegacyTerrain();
        console.log('⛏️ [TerrainInteractionSystem] Listo (persistencia vía SaveManager).');
    }

    _migrateLegacyTerrain() {
        if (this._migrationChecked) return;
        this._migrationChecked = true;

        const legacy = localStorage.getItem('totk_terrain_edits');
        if (!legacy) return;

        try {
            const parsed = JSON.parse(legacy);
            if (Array.isArray(parsed)) {
                parsed.forEach(([key, value]) => {
                    this.modifications.set(key, value);
                });
            }
            localStorage.removeItem('totk_terrain_edits');
            console.log('✅ [Terrain] Terreno viejo migrado a SaveManager.');
        } catch (e) {
            console.warn('⚠️ [Terrain] Error migrando terreno viejo:', e);
        }
    }

    /**
     * Modifica la altura del terreno. FIX B21: redondeo consistente.
     * La clave usa Math.floor (no Math.round) para coincidir con getTerrainHeight.
     */
    modifyHeight(layer, wx, wz, delta) {
        // B21: usar Math.floor para consistencia con la lógica de chunks
        const rx = Math.floor(wx);
        const rz = Math.floor(wz);
        const key = `${layer}:${rx},${rz}`;

        const current = this.modifications.get(key) || 0;
        const updated = Math.max(-6, Math.min(6, current + delta));
        this.modifications.set(key, updated);

        // B20: NO escribir a localStorage directo. De-bouncear via SaveManager.
        if (window.SaveManager) {
            window.SaveManager.saveDebounced(true, 1500);
        }

        return updated;
    }

    getHeightDelta(layer, wx, wz) {
        const rx = Math.floor(wx);
        const rz = Math.floor(wz);
        const key = `${layer}:${rx},${rz}`;
        return this.modifications.get(key) || 0;
    }
}

window.TerrainMgr = new TerrainInteractionSystem();