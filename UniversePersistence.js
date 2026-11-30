/**
 * UniversePersistence.js - Persistencia + Simulación Offline
 * v1.0 - Fase 0 (Universo Vivo)
 *
 * - Guarda/carga el estado del universo (zonas + tiempo).
 * - Simula el tiempo transcurrido cuando el juego está cerrado.
 * - Se integra con SaveManager como provider 'universe'.
 */

class UniversePersistence {
    constructor() {
        this.lastSaveTimestamp = Date.now();
        this.maxOfflineSeconds = 3600; // Máximo 1 hora de simulación offline
        this.offlineSimStep = 1.0;     // Simular en pasos de 1s
    }

    init() {
        if (window.SaveManager) {
            window.SaveManager.registerProvider('universe', {
                getData: () => this._collectData(),
                setData: (data) => this._applyData(data)
            });
            console.log('💾 [UniversePersistence] Provider "universe" registrado.');
        }
    }

    _collectData() {
        if (!window.UniversalEngine) return null;
        const data = window.UniversalEngine.serialize();
        data.savedAt = Date.now();
        return data;
    }

    _applyData(data) {
        if (!data || !window.UniversalEngine) return;
        window.UniversalEngine.deserialize(data);

        // Simular tiempo offline
        if (data.savedAt) {
            const elapsedMs = Date.now() - data.savedAt;
            const elapsedSec = Math.min(elapsedMs / 1000, this.maxOfflineSeconds);
            if (elapsedSec > 5) {
                this.simulateOfflineTime(elapsedSec);
            }
        }
    }

    /**
     * Simula el tiempo transcurrido offline (juego cerrado).
     * No simula frame por frame; integra las zonas en pasos de 1s.
     */
    simulateOfflineTime(seconds) {
    if (!window.UniversalEngine || !window.ZoneEvolution) return;
    const steps = Math.min(seconds, this.maxOfflineSeconds);
    let simulated = 0;
    let collapseCount = 0;
    const maxCollapses = 5; // ✅ FIX S17

    while (simulated < steps && collapseCount < maxCollapses) {
        const before = window.ZoneEvolution.eventLog.length;
        const dt = Math.min(1.0, steps - simulated);
        window.ZoneEvolution._evolveAllZones(dt);
        window.UniversalEngine.universalTime += dt;
        if (window.ZoneEvolution.eventLog.length > before) collapseCount++;
        simulated += dt;
    }
    console.log(`⏳ [Universe] Simulados ${simulated.toFixed(1)}s offline (${collapseCount} colapsos).`);
}
}

window.UniversePersistence = new UniversePersistence();