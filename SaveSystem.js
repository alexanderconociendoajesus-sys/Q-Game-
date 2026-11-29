/**
 * SaveSystem.js - UI del Menú de Guardado
 * v2.0 - Sprint 2: la persistencia ahora vive en SaveManager.js
 *
 * Este archivo solo dibuja la UI y delega a window.SaveManager.
 */

class SaveSystemUI {
    constructor() {
        this.AUTOSAVE_SLOTS = 5;
    }

    /**
     * Interfaz pública. Mantiene compatibilidad con el código viejo que llamaba saveGame().
     */
    saveGame(isAuto = false) {
        if (!window.SaveManager) {
            console.error('❌ SaveManager no cargado. Revisa el orden de <script>.');
            if (typeof showToast === 'function') showToast('❌ Sistema de guardado no disponible.');
            return false;
        }
        return window.SaveManager.save(isAuto);
    }

    loadGame(slotType = 'manual', index = 0) {
        if (!window.SaveManager) {
            console.error('❌ SaveManager no cargado.');
            return false;
        }
        return window.SaveManager.load(slotType, index);
    }

    /**
     * Compatibilidad: expone getters que el código viejo usaba.
     */
    get manualSlot() {
        return window.SaveManager ? window.SaveManager.getManualSlot() : null;
    }

    get autoSlots() {
        return window.SaveManager ? window.SaveManager.getAutoSlots() : [];
    }

    /**
     * Callback invocado por SaveManager tras guardar.
     */
    _onSaveManagerUpdate() {
        if (typeof updateSystemUI === 'function') updateSystemUI();
    }
}

window.SaveMgr = new SaveSystemUI();