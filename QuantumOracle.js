/**
 * QuantumOracle.js - El Analista Predictivo del Universo
 * v1.0 - Usa el QuantumEngine para diagnóstico y predicción en paralelo.
 */

class QuantumOracle {
    constructor() {
        this.lastAnalysis = null;
        this.analysisHistory = [];
    }

    /**
     * Inyecta datos en los Qubits para evaluar el estado del juego en paralelo.
     */
    runQuantumDiagnostics() {
        if (!window.QuantumEngine) return "⚠️ Motor Cuántico no disponible.";

        const qe = window.QuantumEngine;
        
        // 1. RECOLECCIÓN DE TELEMETRÍA
        const data = {
            fps: typeof currentFps !== 'undefined' ? currentFps : 60,
            zones: window.UniversalEngine ? window.UniversalEngine.dormantZones.size : 0,
            agents: window.UniversalEngine ? window.UniversalEngine.microAgents.length : 0,
            weather: window.ClimateMgr ? window.ClimateMgr.currentWeather : 'clear',
            collapses: window.ZoneEvolution ? window.ZoneEvolution.eventLog.length : 0,
            temp: window.AtmosPhysics ? window.AtmosPhysics.temperature : 15
        };

        // 2. INYECCIÓN CUÁNTICA (Mapeo de datos a estados cuánticos)
        // Usamos los 8 estados (2^3) del motor para evaluar 8 escenarios
        for (let i = 0; i < qe.state.length; i++) {
            let prob = 0.1; // Base
            
            // Escenario 0: Colapso inminente por densidad
            if (i === 0 && data.collapses > 3) prob += 0.8; 
            // Escenario 1: Cuello de botella en CPU (FPS bajo)
            if (i === 1 && data.fps < 30) prob += 0.9;
            // Escenario 2: Desincronización del clima (Frío/Calor extremo)
            if (i === 2 && (data.temp > 40 || data.temp < -10)) prob += 0.7;
            // Escenario 3: Universo estable
            if (i === 3 && data.fps >= 50 && data.collapses < 2) prob += 0.6;
            // Escenario 4: Enjambre denso
            if (i === 4 && data.agents >= 200) prob += 0.5;

            // Aplicar el escenario con un toque de aleatoriedad cuántica
            qe.state[i] = { r: Math.sqrt(prob), i: Math.random() * 0.1 };
        }
        qe.normalize();

        // 3. EVOLUCIÓN Y COLAPSO
        qe.step(1.0); // Evolucionar 1 segundo para que interfieran
        
        // Encontrar el estado más probable (Colapso de la función de onda)
        let maxProb = 0, finalState = 0;
        qe.state.forEach((amp, idx) => {
            let p = (amp.r ** 2) + (amp.i ** 2);
            if (p > maxProb) { maxProb = p; finalState = idx; }
        });

        // 4. INTERPRETACIÓN DEL COLAPSO
        this.lastAnalysis = {
            timestamp: Date.now(),
            state: finalState,
            data: data,
            verdict: this._interpretState(finalState, data)
        };

        this.analysisHistory.push(this.lastAnalysis);
        if (this.analysisHistory.length > 10) this.analysisHistory.shift();

        return this.lastAnalysis.verdict;
    }

    _interpretState(state, data) {
        const base = `📊 **Telemetría:** ${data.fps} FPS | ${data.zones} Zonas | ${data.agents} Agentes | Clima: ${data.weather}\n\n`;
        
        switch(state) {
            case 0:
                return base + "⚛️ **Alerta Cuántica:** Inestabilidad gravitacional detectada. Alta probabilidad de colapso de zona en los próximos 30s. Sugiero alejarse de las zonas de alta densidad.";
            case 1:
                return base + "⚛️ **Alerta Cuántica:** El procesador está sufriendo. Los FPS están por debajo del umbral. Sugiero activar las optimizaciones (reducir render distance) o alejarse del enjambre de partículas.";
            case 2:
                return base + "⚛️ **Alerta Cuántica:** Anomalía termodinámica. La temperatura está en niveles extremos. El ciclo de las estaciones está fuera de fase con el sol.";
            case 3:
                return base + "⚛️ **Diagnóstico Cuántico:** Estado armónico alcanzado. El universo está en perfecto equilibrio. Ningún evento macro detectado.";
            case 4:
                return base + "⚛️ **Alerta Cuántica:** Densidad de enjambre al límite. La gravedad entre microagentes podría causar un efecto de singularidad local.";
            default:
                return base + "⚛️ **Diagnóstico Cuántico:** Superposición estable. El universo existe en un estado de probabilidad armónico. Sin amenazas inmediatas.";
        }
    }

    /**
     * Predicción rápida usando el historial.
     */
    getPrediction() {
        if (this.analysisHistory.length < 2) return "Recopilando datos para la predicción...";
        const latest = this.analysisHistory[this.analysisHistory.length - 1];
        if (latest.state === 0) return "🔮 Predicción: Colapso inminente. ¡Prepárate!";
        if (latest.state === 1) return "🔮 Predicción: Caída de frames. El motor puede congelarse.";
        return "🔮 Predicción: El universo seguirá su curso armónico.";
    }
}

window.QuantumOracle = new QuantumOracle();