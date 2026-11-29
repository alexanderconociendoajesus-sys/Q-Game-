/**
 * SelfHealingEngine.js - Versión 2.2: Auto-Corrección Inteligente
 * v2.2 - Sprint 4: Restauración dinámica de resolución y limpieza de listeners
 */

class SelfHealingEngine {
    constructor() {
        this.isInitialized = false;
        this.telemetryLogs = [];
        this.errorCount = 0;
        this.lowFpsDuration = 0;
        this.debugPanel = null;

        // B14: Rastrear la resolución original para poder restaurarla
        this._originalPixelRatio = Math.min(window.devicePixelRatio, 1.5);
        this._currentPixelRatio = this._originalPixelRatio;

        this.controlInversionPatch = {
            joystickY: false,
            keyboardZ: false
        };
    }

    init() {
        if (this.isInitialized) return;
        this.isInitialized = true;

        this.createDebugUI();
        this.setupErrorInterceptors();
        this.logEvolution("🛡️ Self-Healing Engine 2.2 activo (resolución dinámica).");
    }

    setupErrorInterceptors() {
        // B15: Usamos un flag para no duplicar con RealTimeDebuggerAgent
        window.addEventListener('error', (event) => {
            if (event._handledBySelfHealer) return;
            event._handledBySelfHealer = true;
            
            this.handleAnomaly({
                type: 'JS_EXCEPTION',
                message: event.message,
                source: event.filename,
                line: event.lineno
            });
        });
    }

    monitorPerformance(fps) {
        if (fps < 25) {
            this.lowFpsDuration += 1;
            if (this.lowFpsDuration >= 2) {
                this.handleAnomaly({
                    type: 'CRITICAL_FPS_DROP',
                    message: `FPS bajo detectado (${Math.round(fps)}). Reduciendo resolución interna.`
                });
                this.lowFpsDuration = 0;
            }
        } else if (fps > 50) {
            // B14: Si el FPS se recupera, subir resolución progresivamente
            this.lowFpsDuration = Math.max(0, this.lowFpsDuration - 1);
            if (this._currentPixelRatio < this._originalPixelRatio) {
                this._currentPixelRatio = Math.min(this._originalPixelRatio, this._currentPixelRatio + 0.05);
                if (typeof renderer !== 'undefined' && renderer) {
                    renderer.setPixelRatio(this._currentPixelRatio);
                }
            }
        }
    }

    correctMovementInput(rawX, rawY, isJoystick = true) {
        let correctedX = rawX;
        let correctedY = rawY;

        if (isJoystick && this.controlInversionPatch.joystickY) {
            correctedY = -correctedY;
        } else if (!isJoystick && this.controlInversionPatch.keyboardZ) {
            correctedY = -correctedY;
        }

        return { x: correctedX, y: correctedY };
    }

    handleAnomaly(anomaly) {
        this.errorCount++;
        const report = {
            id: this.errorCount,
            timestamp: new Date().toLocaleTimeString(),
            type: anomaly.type,
            message: anomaly.message
        };

        console.warn(`⚠️ [Self-Healing Core] Anomalía #${report.id}:`, report);
        this.triggerAutoRepair(report);
    }

    triggerAutoRepair(report) {
        let action = "Excepción registrada por el motor autónomo.";

        if (report.type === 'CRITICAL_FPS_DROP') {
            if (typeof renderer !== 'undefined' && renderer) {
                // B14: Bajar resolución de forma controlada
                this._currentPixelRatio = Math.max(0.6, this._currentPixelRatio - 0.15);
                renderer.setPixelRatio(this._currentPixelRatio);
                action = `Hot-Patch: pixelRatio reducido a ${this._currentPixelRatio.toFixed(2)}.`;
            }
        }

        this.logEvolution(`[Reparación #${report.id}] ${report.type} -> ${action}`);
    }

    createDebugUI() {
        const panel = document.createElement('div');
        panel.id = 'self-healing-debug-panel';
        panel.style.cssText = `
            position: fixed;
            bottom: 15px;
            right: 15px;
            width: 340px;
            max-height: 190px;
            background: rgba(13, 17, 23, 0.9);
            border: 1px solid #30363d;
            border-left: 4px solid #00ffcc;
            border-radius: 8px;
            color: #c9d1d9;
            font-family: monospace;
            font-size: 10px;
            padding: 8px;
            z-index: 9999;
            overflow-y: auto;
            backdrop-filter: blur(6px);
            display: none;
        `;

        panel.innerHTML = `
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid #30363d; padding-bottom:4px; margin-bottom:6px; font-weight:bold; color:#00ffcc;">
                <span>🛡️ SELF-HEALING ENGINE 2.2</span>
                <span style="color:#3fb950;">● AUTÓNOMO</span>
            </div>
            <div id="sh-logs" style="display:flex; flex-direction:column; gap:3px;">
                <div>[Sistema] Supervisor autónomo listo.</div>
            </div>
        `;

        document.body.appendChild(panel);
        this.debugPanel = panel;

        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyH') {
                panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
            }
        });
    }

    logEvolution(message) {
        const timestamp = new Date().toLocaleTimeString();
        const entry = `[${timestamp}] ${message}`;
        this.telemetryLogs.unshift(entry);
        if (this.telemetryLogs.length > 8) this.telemetryLogs.pop();

        if (this.debugPanel) {
            const container = this.debugPanel.querySelector('#sh-logs');
            if (container) {
                container.innerHTML = this.telemetryLogs.map(l => `<div>${l}</div>`).join('');
            }
        }
        console.info(`🧬 [Self-Healing] ${entry}`);
    }
}

window.SelfHealer = new SelfHealingEngine();