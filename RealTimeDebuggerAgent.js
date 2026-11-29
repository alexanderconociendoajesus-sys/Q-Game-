/**
 * RealTimeDebuggerAgent.js - Centinela de Diagnóstico y Generador de Prompts en Vivo
 * Observa el motor 3D, detecta cuellos de botella y redacta el prompt perfecto para la IA.
 */

class RealTimeDebuggerAgent {
    constructor() {
        this.metrics = {
            fps: 60,
            drawCalls: 0,
            activeChunks: 0,
            memoryUsage: 'N/A',
            lastErrors: []
        };
        this.isMonitoring = false;
        this.debugPanel = null;
    }

    init() {
        this.isMonitoring = true;
        this.setupErrorListeners();
        this.createLiveHUD();
        console.log("👁️ [RealTime Agent] Centinela en tiempo real activado.");
    }

    setupErrorListeners() {
        window.addEventListener('error', (e) => {
            this.metrics.lastErrors.push({
                message: e.message,
                file: e.filename,
                line: e.lineno,
                time: new Date().toLocaleTimeString()
            });
            if (this.metrics.lastErrors.length > 5) this.metrics.lastErrors.shift();
            this.updateLivePanel();
        });
    }

    updateMetrics(fps, chunks, drawCalls) {
        this.metrics.fps = Math.round(fps);
        this.metrics.activeChunks = chunks;
        this.metrics.drawCalls = drawCalls || (typeof renderer !== 'undefined' && renderer.info ? renderer.info.render.calls : 0);
        
        if (performance.memory) {
            this.metrics.memoryUsage = `${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB`;
        }
        
        this.updateLivePanel();
    }

    createLiveHUD() {
        const hud = document.createElement('div');
        hud.id = 'realtime-debugger-hud';
        // Corregido: display: none dentro de las comillas para que inicie oculto y no estorbe en el menú/juego
        hud.style.cssText = `
            position: fixed;
            top: 15px;
            right: 15px;
            width: 280px;
            background: rgba(10, 14, 20, 0.85);
            border: 1px solid #00ffcc;
            border-radius: 8px;
            color: #fff;
            font-family: monospace;
            font-size: 11px;
            padding: 10px;
            z-index: 99999;
            backdrop-filter: blur(6px);
            pointer-events: auto;
            box-shadow: 0 4px 20px rgba(0,255,204,0.2);
            display: none; 
        `;

        hud.innerHTML = `
            <div style="display:flex; justify-content:space-between; border-bottom:1px solid #30363d; padding-bottom:5px; margin-bottom:8px; font-weight:bold; color:#00ffcc;">
                <span>👁️ AGENTE EN TIEMPO REAL</span>
                <button id="btn-gen-prompt" style="background:#238636; color:#fff; border:none; padding:2px 6px; border-radius:4px; cursor:pointer; font-size:10px;">📋 Copiar Prompt IA</button>
            </div>
            <div id="rt-stats" style="display:flex; flex-direction:column; gap:4px; margin-bottom:8px;">
                <div>FPS: <span id="rt-fps" style="color:#3fb950;">60</span></div>
                <div>Chunks Activos: <span id="rt-chunks">0</span></div>
                <div>Draw Calls (GPU): <span id="rt-draws">0</span></div>
                <div>Memoria JS: <span id="rt-mem">N/A</span></div>
                <div>Errores Recientes: <span id="rt-errs" style="color:#ff5252;">0</span></div>
            </div>
            <div id="rt-suggestion" style="font-size:10px; color:#8b949e; border-top:1px dashed #30363d; padding-top:5px;">
                💡 Estado: Analizando rendimiento para optimización AAA...
            </div>
        `;

        document.body.appendChild(hud);
        this.debugPanel = hud;

        document.getElementById('btn-gen-prompt').addEventListener('click', () => {
            this.generateAiPromptForOptimization();
        });

        // Atajo de teclado: Presiona la tecla 'R' para alternar la visibilidad de este panel
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyR') {
                const currentDisplay = this.debugPanel.style.display;
                this.debugPanel.style.display = (currentDisplay === 'none' || currentDisplay === '') ? 'block' : 'none';
            }
        });
    }

    updateLivePanel() {
        const fpsEl = document.getElementById('rt-fps');
        const chunksEl = document.getElementById('rt-chunks');
        const drawsEl = document.getElementById('rt-draws');
        const memEl = document.getElementById('rt-mem');
        const errsEl = document.getElementById('rt-errs');
        const suggestionEl = document.getElementById('rt-suggestion');

        if (!fpsEl) return;

        fpsEl.innerText = this.metrics.fps;
        fpsEl.style.color = this.metrics.fps < 30 ? '#ff5252' : '#3fb950';
        
        chunksEl.innerText = this.metrics.activeChunks;
        drawsEl.innerText = this.metrics.drawCalls;
        memEl.innerText = this.metrics.memoryUsage;
        errsEl.innerText = this.metrics.lastErrors.length;

        if (this.metrics.fps < 30) {
            suggestionEl.innerHTML = "⚠️ <span style='color:#ff5252;'>Alerta: GPU/CPU saturada. Aplicar batching o reducir RENDER_DISTANCE.</span>";
        } else if (this.metrics.drawCalls > 100) {
            suggestionEl.innerHTML = "⚠️ <span style='color:#ff5252;'>Alerta: Demasiadas Draw Calls. Sugerir instanciación a la IA.</span>";
        } else {
            suggestionEl.innerHTML = "✨ <span style='color:#00ffcc;'>Rendimiento estable a 60 FPS. Listo para gráficos AAA.</span>";
        }
    }

    generateAiPromptForOptimization() {
        const promptText = `
Actúa como Ingeniero de Gráficos Senior en Three.js y Optimización AAA. 
Analiza el estado actual de rendimiento de mi juego Zelda 3D en tiempo real:
- FPS actuales: ${this.metrics.fps}
- Chunks activos en memoria: ${this.metrics.activeChunks}
- Draw Calls (Llamadas de dibujo WebGL): ${this.metrics.drawCalls}
- Uso de Memoria JS: ${this.metrics.memoryUsage}
- Errores de ejecución recientes: ${JSON.stringify(this.metrics.lastErrors)}

Con base en estos datos exactos, dame el código exacto y optimizado para resolver cualquier cuello de botella y elevar este motor HTML5 a un estándar visual y de rendimiento de nivel comercial (AAA móvil).
        `.trim();

        navigator.clipboard.writeText(promptText).then(() => {
            showToast("📋 ¡Prompt analítico copiado al portapapeles! Pégamelo aquí.");
        });
    }
}

window.RealTimeAgent = new RealTimeDebuggerAgent();
