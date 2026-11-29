/**
 * LocalAIAgent.js - El Oráculo (Agente de IA con Conciencia Universal)
 * v2.0 - Arreglado falso positivo y con botones táctiles.
 */

class LocalAIAgent {
    constructor() {
        this.errors = [];
        this.isOpen = false;
        this.memory = JSON.parse(localStorage.getItem('oracle_memory')) || { 
            queriesCount: 0, lastQuery: "", knownBugs: [] 
        };
        
        this.createUI();
        this.setupInterceptors();
    }

    setupInterceptors() {
        window.addEventListener('error', (event) => {
            const err = {
                type: 'ERROR',
                message: event.message,
                file: event.filename ? event.filename.split('/').pop() : 'desconocido',
                line: event.lineno
            };
            this.errors.push(err);
            this.updateChat("⚠️ He detectado un error en consola. Presiona 'Diagnóstico' para más detalles.", 'bot');
        });
    }

    saveMemory() {
        localStorage.setItem('oracle_memory', JSON.stringify(this.memory));
    }

    processQuery(userText) {
        this.memory.queriesCount++;
        this.memory.lastQuery = userText;
        this.saveMemory();

        let text = userText.toLowerCase();

        if (text.includes('vida') || text.includes('salud')) {
            let hp = typeof player !== 'undefined' ? player.hp : 0;
            let max = typeof player !== 'undefined' ? player.maxHp : 0;
            return `🩺 **Diagnóstico Vital:** Tienes ${hp} de ${max} corazones. ${hp < max/2 ? '¡Te recomiendo buscar un Pulso Vital!' : 'Te veo fuerte, Director.'}`;
        }

        if (text.includes('clima') || text.includes('tiempo') || text.includes('universo')) {
            let weather = window.ClimateMgr ? window.ClimateMgr.currentWeather : 'desconocido';
            let temp = window.AtmosPhysics ? Math.round(window.AtmosPhysics.temperature) : '?';
            let agents = window.UniversalEngine ? window.UniversalEngine.microAgents.length : 0;
            return `🌌 **Lectura del Universo:** Clima: '${weather}' a ${temp}°C. Hay ${agents} micro-agentes activos en tu zona.`;
        }

        if (text.includes('enemigo') || text.includes('peligro') || text.includes('combate')) {
            let enemies = window.enemies3D ? window.enemies3D.length : 0;
            if (enemies > 0) {
                return `⚔️ **Alerta Táctica:** Hay ${enemies} entidades hostiles en tu radar. Te sugiero usar el Z-Target (🎯) y la Espada (⚔️).`;
            }
            return `🕊️ **Zona Segura:** No hay enemigos cerca. Puedes excavar (Q/E) o craftear en paz.`;
        }

        if (text.includes('revisa') || text.includes('error') || text.includes('diagnostico') || text.includes('analiza')) {
            return this.runDiagnostics();
        }

        if (window.QuantumEngine) {
            let maxAmp = 0; let stateIndex = 0;
            window.QuantumEngine.state.forEach((amp, i) => {
                let prob = (amp.r ** 2) + (amp.i ** 2);
                if (prob > maxAmp) { maxAmp = prob; stateIndex = i; }
            });
            if (stateIndex > 4) return `⚛️ **Consulta Cuántica:** Los Qubits indican un estado armónico. El universo está en equilibrio.`;
        }

        return `🤖 Has realizado ${this.memory.queriesCount} consultas. ¿Qué necesitas analizar ahora?`;
    }

    runDiagnostics() {
        let report = "🔍 **INFORME DEL ORÁCULO**\n\n";
        let isHealthy = true;

        // 🛠️ FIX: Usamos eval() seguro para leer variables globales con 'let'
        const coreVars = ['scene', 'camera', 'renderer', 'playerGroup', 'worldGroup'];
        let missingCore = coreVars.filter(v => { 
            try { return typeof eval(v) === 'undefined'; } 
            catch(e) { return true; } 
        });
        
        if (missingCore.length > 0) {
            report += `❌ **Fallo Crítico:** Faltan motores (${missingCore.join(', ')}).\n`;
            isHealthy = false;
        } else {
            report += `✅ **Motor 3D:** Renderizando correctamente.\n`;
        }

        const requiredUI = ['game-canvas', 'btn-sword', 'btn-target', 'btn-sprint', 'btn-quantum'];
        let missingUI = requiredUI.filter(id => !document.getElementById(id));
        report += missingUI.length > 0 ? `❌ UI Rota: Faltan ${missingUI.join(', ')}\n` : `✅ **Interfaz:** Botones operativos.\n`;

        if (this.errors.length > 0) {
            report += `\n🚨 **Errores Recientes:**\n`;
            this.errors.slice(-3).forEach(err => report += `- ${err.file} (Línea ${err.line}): ${err.message}\n`);
            isHealthy = false;
        } else {
            report += `\n✨ **Código Limpio:** Sin errores de sintaxis.\n`;
        }

        return report + `\n🏆 **VEREDICTO:** ${isHealthy ? 'Todo estable, Director.' : 'Requiere revisión.'}`;
    }

    createUI() {
        const btn = document.createElement('div');
        btn.id = 'ai-agent-btn';
        btn.innerHTML = '🧠';
        btn.onclick = () => this.toggleChat();
        document.body.appendChild(btn);

        const chat = document.createElement('div');
        chat.id = 'ai-agent-chat';
        chat.classList.add('hidden');
        chat.innerHTML = `
            <div id="ai-header">
                <span>🧠 El Oráculo</span>
                <button onclick="window.AIAgent.toggleChat()" style="background:none;border:none;color:#fff;cursor:pointer;">✖</button>
            </div>
            <div id="ai-messages">
                <div class="ai-msg bot">Saludos, Director. Selecciona una opción para consultar el estado del universo o de tu equipo.</div>
            </div>
            <div id="ai-input-area" style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 10px;">
                <button onclick="window.AIAgent.handleQuickQuery('clima')" style="background:#38bdf8; color:#000; border:none; padding:10px; border-radius:6px; font-weight:bold; font-family:monospace;">🌦️ Clima</button>
                <button onclick="window.AIAgent.handleQuickQuery('enemigos')" style="background:#f87171; color:#fff; border:none; padding:10px; border-radius:6px; font-weight:bold; font-family:monospace;">⚔️ Enemigos</button>
                <button onclick="window.AIAgent.handleQuickQuery('vida')" style="background:#34d399; color:#000; border:none; padding:10px; border-radius:6px; font-weight:bold; font-family:monospace;">🩺 Salud</button>
                <button onclick="window.AIAgent.handleQuickQuery('analiza')" style="background:#a855f7; color:#fff; border:none; padding:10px; border-radius:6px; font-weight:bold; font-family:monospace;">🔍 Diagnóstico</button>
            </div>
        `;
        document.body.appendChild(chat);
    }

    toggleChat() {
        this.isOpen = !this.isOpen;
        const chat = document.getElementById('ai-agent-chat');
        if (chat) chat.classList.toggle('hidden', !this.isOpen);
    }

    updateChat(text, sender = 'bot') {
        const msgs = document.getElementById('ai-messages');
        if (!msgs) return;
        const newMsg = document.createElement('div');
        newMsg.className = `ai-msg ${sender}`;
        newMsg.innerHTML = text.replace(/\n/g, '<br>');
        msgs.appendChild(newMsg);
        msgs.scrollTop = msgs.scrollHeight;
    }

    handleQuickQuery(queryText) {
        this.updateChat(queryText.charAt(0).toUpperCase() + queryText.slice(1), 'user');
        setTimeout(() => {
            const response = this.processQuery(queryText);
            this.updateChat(response, 'bot');
        }, 400);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.AIAgent = new LocalAIAgent();
    console.log("🧠 [Oráculo] En línea y conectado al Universo.");
});