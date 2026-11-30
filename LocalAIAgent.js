/**
 * LocalAIAgent.js - El Oráculo (Director de Arranque y Cirujano Sintáctico)
 * v5.0 - Auto-reparación de llaves en TODOS los archivos.
 */

class LocalAIAgent {
    constructor() {
        this.errors = [];
        this.isOpen = false;
        this._lastErrorChatTs = 0;
        this._errorChatCooldownMs = 2000;
        this._maxMessages = 30;
        this._maxErrors = 100;
        this._bootRetries = 0;
        this._whisperTimer = 0;
        this._whisperInterval = 45;
        this.repairedFiles = []; // Para reportar qué se reparó

        // ✅ LISTA EXACTA DE CARGA
        this.scriptQueue = [
            'hyrule_totk_map.js', 'TotkChestDatabase.js', 'WorldRegistryData.js', 'TotkRealWorldData.js',
            'SaveManager.js', 'TerrainInteractionSystem.js', 'SkyManager.js', 'ClimateSystem.js',
            'ProgressionSystem.js', 'EnemyAIAndLevelSystem.js', 'SelfHealingEngine.js', 'RealTimeDebuggerAgent.js',
            'TotkMechanicsSystem.js', 'TotkChestSystem.js', 'WorldLifeSystem.js', 'SaveSystem.js',
            'AudioSystem.js', 'SoundFontSystem.js', 'WorldClock.js', 'WaterSystem.js', 'ChemistrySystem.js',
            'QuantumEngine.js', 'QuantumOracle.js', 'ObserverBridge.js', 'QuantumUniversalBridge.js',
            'AtmosphericPhysics.js', 'CelestialMechanics.js', 'SeasonSystem.js', 'AtmosphericBridge.js',
            'EquipmentSystem.js', 'DistantLODSystem.js', 'SkyIslandsSystem.js', 'PanoramaSystem.js',
            'UniversalSimulator.js', 'ZoneEvolutionSystem.js', 'QuantumFieldSystem.js', 'CelestialCoupling.js',
            'UniversePersistence.js', 'OracleBrain.js', 'OracleLore.js', 'SkillAndProgressionSystem.js', 'game.js'
        ];

        try {
            this.memory = JSON.parse(localStorage.getItem('oracle_memory')) || { queriesCount: 0, lastQuery: "", knownBugs: [] };
        } catch (e) {
            this.memory = { queriesCount: 0, lastQuery: "", knownBugs: [] };
        }

        this.createUI();
        this.setupInterceptors();
    }

    // ============================================================
    // CARGADOR Y CIRUJANO
    // ============================================================
    async startBootSequence() {
        console.log("🛡️ [Oráculo] Iniciando secuencia de carga controlada...");
        this.updateChat("Iniciando secuencia. Cargando y validando módulos vitales uno a uno...", 'bot');
        
        for (let i = 0; i < this.scriptQueue.length; i++) {
            const file = this.scriptQueue[i];
            const pct = Math.floor(((i + 1) / this.scriptQueue.length) * 100);
            
            const bar = document.getElementById('loading-bar');
            const text = document.getElementById('loading-text');
            if (bar) bar.style.width = `${pct}%`;
            if (text) text.textContent = `Validando: ${file} (${pct}%)`;

            if (document.querySelector(`script[data-oracle="${file}"]`)) continue;

            await this._fetchAndRepair(file, text);
        }
        
        setTimeout(() => this._verifyModules(), 500);
    }

    async _fetchAndRepair(file, textElement) {
        try {
            const response = await fetch(file);
            if (!response.ok) throw new Error("No encontrado");
            let code = await response.text();

            // 🧠 LIMPIEZA DE CÓDIGO: Quitamos strings y comentarios para contar llaves reales
            let cleanCode = code
                .replace(/"(?:[^"\\]|\\.)*"/g, '""') // Strings dobles
                .replace(/'(?:[^'\\]|\\.)*'/g, "''") // Strings simples
                .replace(/`(?:[^`\\]|\\.)*`/g, '``') // Template literals
                .replace(/\/\*[\s\S]*?\*\//g, '')    // Comentarios de bloque
                .replace(/\/\/.*/g, '');             // Comentarios de línea

            const openBraces = (cleanCode.match(/{/g) || []).length;
            const closeBraces = (cleanCode.match(/}/g) || []).length;
            
            let repairedCode = code;
            let wasRepaired = false;

            if (openBraces > closeBraces) {
                const missing = openBraces - closeBraces;
                console.warn(`🩺 [Oráculo] Faltan ${missing} llaves '}' en ${file}. Reparando...`);
                if (textElement) textElement.innerHTML = `<span style="color:#fbbf24">🩺 Reparando ${file} (+${missing} llaves)...</span>`;
                
                // Inyectamos las llaves faltantes al final
                for (let i = 0; i < missing; i++) repairedCode += "\n}";
                wasRepaired = true;
            }

            // Forzamos startGameFromBoot si es game.js por seguridad
            if (file === 'game.js' && !repairedCode.includes('window.startGameFromBoot = function')) {
                repairedCode += `\nwindow.startGameFromBoot = function() { console.log("🚀 [game.js] Arranque forzado por Oráculo."); bootGame(); };`;
                wasRepaired = true;
            }

            if (wasRepaired) {
                this.repairedFiles.push(file);
            }

            // Inyectar el código reparado
            const script = document.createElement('script');
            script.setAttribute('data-oracle', file);
            script.text = repairedCode;
            document.body.appendChild(script);

        } catch (error) {
            console.warn(`⚠️ [Oráculo] Fetch falló para ${file}. Usando carga tradicional (CORS?).`);
            // Fallback si fetch falla (ej. si no usas Live Server)
            await new Promise((resolve) => {
                const script = document.createElement('script');
                script.src = file;
                script.setAttribute('data-oracle', file);
                script.onload = () => resolve();
                script.onerror = () => resolve();
                document.body.appendChild(script);
            });
        }
    }

    _verifyModules() {
        const critical = [
            'THREE', 'SkyMgr', 'SaveManager', 'UniversalEngine',
            'ZoneEvolution', 'AtmosPhysics', 'AudioMgr', 'ProgressionMgr', 'TotkMgr',
            'startGameFromBoot'
        ];
        
        let missing = critical.filter(mod => typeof window[mod] === 'undefined');

        if (missing.length === 0) {
            // Si hubo reparaciones, avisamos al jugador en el chat
            if (this.repairedFiles.length > 0) {
                this.updateChat(`🩺 He tenido que reparar las llaves de sintaxis en: **${this.repairedFiles.join(', ')}**.`, 'bot');
            }
            this._finishBoot();
        } else {
            this._bootRetries++;
            if (this._bootRetries > 50) {
                console.error("❌ [Oráculo] Faltan módulos críticos:", missing);
                document.getElementById('loading-text').innerHTML = `<span style="color:#ff3344">Fallo Crítico: Faltan scripts (${missing.join(', ')}).</span>`;
            } else {
                setTimeout(() => this._verifyModules(), 100);
            }
        }
    }

    _finishBoot() {
        console.log("✅ [Oráculo] Todos los módulos verificados. Iniciando Hyrule.");
        const text = document.getElementById('loading-text');
        if (text) text.textContent = "¡Universo sincronizado! Entrando a Hyrule...";
        
        const screen = document.getElementById('loading-screen');
        if (screen) {
            screen.style.opacity = '0';
            screen.style.transition = 'opacity 1s ease';
            setTimeout(() => screen.remove(), 1000);
        }

        if (typeof window.startGameFromBoot === 'function') {
            window.startGameFromBoot();
        } else {
            console.error("❌ [Oráculo] startGameFromBoot no está definida incluso tras reparación.");
        }

        setTimeout(() => {
            this.showWhisper("Bienvenido, Director. El universo está vivo. Puedes consultarme en cualquier momento tocando mi icono.");
            this._whisperTimer = 0; 
            this._whisperInterval = 45;
        }, 3000);
    }

    // ============================================================
    // RESTO DE FUNCIONES (CHAT, DIAGNÓSTICO, ETC.)
    // ============================================================
    getLiveDiagnostics() {
        return {
            fps: typeof currentFps !== 'undefined' ? currentFps : 'N/A',
            layer: typeof currentLayer !== 'undefined' ? currentLayer : 'N/A',
            zones: window.UniversalEngine ? window.UniversalEngine.dormantZones.size : 0,
            agents: window.UniversalEngine ? window.UniversalEngine.microAgents.length : 0,
            weather: window.ClimateMgr ? window.ClimateMgr.currentWeather : 'N/A',
            lastCollapse: window.ZoneEvolution && window.ZoneEvolution.eventLog.length > 0 ? window.ZoneEvolution.eventLog[0].type : 'Ninguno'
        };
    }

    setupInterceptors() {
        window.addEventListener('error', (event) => {
            if (!event || !event.message) return;
            const now = performance.now();
            const canChat = (now - this._lastErrorChatTs) > this._errorChatCooldownMs;
            this.errors.push({ type: 'ERROR', message: event.message, file: event.filename ? event.filename.split('/').pop() : 'desconocido', line: event.lineno });
            if (this.errors.length > this._maxErrors) this.errors.shift();
            if (canChat && this.isOpen) {
                this._lastErrorChatTs = now;
                this.updateChat("⚠️ He detectado un error en consola. Presiona '🔍 Diagnóstico'.", 'bot');
            }
        });
    }

    saveMemory() { try { localStorage.setItem('oracle_memory', JSON.stringify(this.memory)); } catch (_) {} }

    processQuery(userText) {
        this.memory.queriesCount++; this.memory.lastQuery = userText; this.saveMemory();
        const text = String(userText || '').toLowerCase();

        if (text.includes('vida') || text.includes('salud')) {
            const hp = (typeof player !== 'undefined' && player) ? player.hp : 0;
            const max = (typeof player !== 'undefined' && player) ? player.maxHp : 0;
            return max === 0 ? "🩺 **Sin datos:** Motor no inicializado." : `🩺 **Diagnóstico Vital:** Tienes ${hp} de ${max} corazones.`;
        }
        if (text.includes('clima') || text.includes('tiempo') || text.includes('universo')) {
            const d = this.getLiveDiagnostics();
            return `🌌 **Lectura del Universo:** Clima: '${d.weather}'. Zonas: ${d.zones}. Agentes: ${d.agents}. Último colapso: ${d.lastCollapse}.`;
        }
        if (text.includes('enemigo') || text.includes('peligro')) {
            const enemies = (window.enemies3D && Array.isArray(window.enemies3D)) ? window.enemies3D.length : 0;
            return enemies > 0 ? `⚔️ **Alerta Táctica:** Hay ${enemies} entidades hostiles.` : `🕊️ **Zona Segura:** No hay enemigos cerca.`;
        }
        if (text.includes('revisa') || text.includes('diagnostico') || text.includes('analiza')) return this.runDiagnostics();
        if (text.includes('cuantico') || text.includes('predice')) {
            if (window.QuantumOracle) return window.QuantumOracle.runQuantumDiagnostics() + "\n\n" + window.QuantumOracle.getPrediction();
            return "⚠️ El módulo QuantumOracle no está cargado.";
        }
        return `🤖 Has realizado ${this.memory.queriesCount} consultas.`;
    }

    runDiagnostics() {
        let report = "🔍 **INFORME DEL ORÁCULO**\n\n";
        let isHealthy = true;
        const d = this.getLiveDiagnostics();
        const coreVars = ['scene', 'camera', 'renderer', 'playerGroup', 'worldGroup'];
        const missingCore = coreVars.filter(v => typeof window[v] === 'undefined');

        if (missingCore.length > 0) { report += `❌ **Fallo Crítico:** Faltan motores.\n`; isHealthy = false; }
        else { report += `✅ **Motor 3D:** Renderizando a ${d.fps} FPS.\n`; }

        report += `📊 **Universo Vivo:** ${d.zones} zonas, ${d.agents} agentes.\n`;
        report += `🌦️ **Clima Actual:** ${d.weather} | Capa: ${d.layer}\n`;

        if (this.errors.length > 0) {
            report += `\n🚨 **Errores Recientes (${this.errors.length}):**\n`;
            this.errors.slice(-3).forEach(err => report += `- ${err.file} (L${err.line}): ${err.message}\n`);
            isHealthy = false;
        } else { report += `\n✨ **Consola Limpia.**\n`; }

        return report + `\n🏆 **VEREDICTO:** ${isHealthy ? 'Todo estable, Director.' : 'Requiere revisión.'}`;
    }

    createUI() {
        if (document.getElementById('ai-agent-btn')) return;
        const btn = document.createElement('div'); btn.id = 'ai-agent-btn'; btn.innerHTML = '🧠'; btn.onclick = () => this.toggleChat();
        document.body.appendChild(btn);
        const chat = document.createElement('div'); chat.id = 'ai-agent-chat'; chat.classList.add('hidden');
        chat.innerHTML = `
            <div id="ai-header"><span>🧠 El Oráculo</span><button onclick="window.AIAgent.toggleChat()" style="background:none;border:none;color:#fff;cursor:pointer;">✖</button></div>
            <div id="ai-messages"><div class="ai-msg bot">Saludos, Director. Estoy monitoreando la telemetría en tiempo real.</div></div>
            <div id="ai-input-area" style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 10px;">
                <button onclick="window.AIAgent.handleQuickQuery('clima')" style="background:#38bdf8; color:#000; border:none; padding:10px; border-radius:6px; font-weight:bold; font-family:monospace;">🌦️ Clima</button>
                <button onclick="window.AIAgent.handleQuickQuery('enemigos')" style="background:#f87171; color:#fff; border:none; padding:10px; border-radius:6px; font-weight:bold; font-family:monospace;">⚔️ Enemigos</button>
                <button onclick="window.AIAgent.handleQuickQuery('vida')" style="background:#34d399; color:#000; border:none; padding:10px; border-radius:6px; font-weight:bold; font-family:monospace;">🩺 Salud</button>
                <button onclick="window.AIAgent.handleQuickQuery('cuantico')" style="background:#fbbf24; color:#000; border:none; padding:10px; border-radius:6px; font-weight:bold; font-family:monospace; grid-column: span 2;">⚛️ Análisis Cuántico</button>
                <button onclick="window.AIAgent.handleQuickQuery('analiza')" style="background:#a855f7; color:#fff; border:none; padding:10px; border-radius:6px; font-weight:bold; font-family:monospace;">🔍 Diagnóstico</button>
            </div>
        `;
        document.body.appendChild(chat);
    }

    toggleChat() { this.isOpen = !this.isOpen; document.getElementById('ai-agent-chat')?.classList.toggle('hidden', !this.isOpen); }

    updateChat(text, sender = 'bot') {
        const msgs = document.getElementById('ai-messages'); if (!msgs) return;
        const newMsg = document.createElement('div'); newMsg.className = `ai-msg ${sender}`; newMsg.innerHTML = String(text).replace(/\n/g, '<br>');
        msgs.appendChild(newMsg);
        while (msgs.children.length > this._maxMessages) msgs.removeChild(msgs.firstChild);
        msgs.scrollTop = msgs.scrollHeight;
    }

    handleQuickQuery(queryText) {
        this.updateChat(queryText.charAt(0).toUpperCase() + queryText.slice(1), 'user');
        setTimeout(() => this.updateChat(this.processQuery(queryText), 'bot'), 400);
    }

    showWhisper(text) {
        this.updateChat(`💭 <i>${text}</i>`, 'bot');
        if (typeof showToast === 'function') showToast(`🧠 Oráculo: ${text}`);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    if (window.AIAgent) return;
    window.AIAgent = new LocalAIAgent();
    window.AIAgent.startBootSequence();
});