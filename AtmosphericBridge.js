/**
 * AtmosphericBridge.js - El Clima como Producto de la Física Universal
 * v1.0 - Sprint 9 (Clima Emergente)
 */

class AtmosphericBridge {
    constructor() {
        this.currentWind = new THREE.Vector3(0, 0, 0);
        this.windSpeed = 0;
        this.humidity = 0;      // 0.0 a 1.0 (Lluvia)
        this.thermalEnergy = 0; // 0.0 a 1.0 (Calor/Frío)
        this.isTornadoActive = false;
        this.tornadoCenter = new THREE.Vector3();
        
        // Timer para no recalcular el clima cada frame (Ahorro de CPU)
        this.climateUpdateTimer = 0;
        this.climateUpdateInterval = 1.5; // Cada 1.5 segundos
    }

    /**
     * Se llama cada frame desde game.js
     */
    update(dt, playerPos) {
        if (!window.UniversalEngine) return;

        this.climateUpdateTimer += dt;
        if (this.climateUpdateTimer >= this.climateUpdateInterval) {
            this.climateUpdateTimer = 0;
            this.calculateEmergentWeather(playerPos);
        }
    }

    /**
     * Lee la física de los agentes y deduce el clima macro
     */
    calculateEmergentWeather(playerPos) {
        const agents = window.UniversalEngine.microAgents;
        if (!agents || agents.length === 0) return;

        let sumVelocityX = 0;
        let sumVelocityZ = 0;
        let agentsNearPlayer = 0;
        let downwardAgents = 0;

        // 1. Analizar la física local de los agentes (Radio de 50 metros)
        for (let i = 0; i < agents.length; i++) {
            let agent = agents[i];
            let dx = agent.position.x - playerPos.x;
            let dz = agent.position.z - playerPos.z;
            let distSq = dx * dx + dz * dz;

            if (distSq < 2500) { // 50 metros a la redonda
                agentsNearPlayer++;
                sumVelocityX += agent.velocity.x;
                sumVelocityZ += agent.velocity.z;
                
                if (agent.velocity.y < -2.0) downwardAgents++;
            }
        }

        // 2. Calcular el Viento (Vector Promedio)
        if (agentsNearPlayer > 0) {
            this.currentWind.x = sumVelocityX / agentsNearPlayer;
            this.currentWind.z = sumVelocityZ / agentsNearPlayer;
            this.windSpeed = Math.sqrt(this.currentWind.x**2 + this.currentWind.z**2);
            this.currentWind.normalize();
        }

        // 3. Calcular Humedad y Lluvia
        // Si hay más de 30 agentes cerca y la mitad están cayendo, llueve.
        this.humidity = Math.min(1.0, agentsNearPlayer / 60.0);
        let rainProbability = (downwardAgents / Math.max(1, agentsNearPlayer));

        // 4. Emitir el Clima al ClimateSystem
        this.dispatchWeatherEvent(this.humidity, this.windSpeed, rainProbability);
    }

    /**
     * Conecta con el sistema de clima para cambiar la atmósfera
     */
    dispatchWeatherEvent(humidity, windSpeed, rainProb) {
        // Aquí es donde el juego "siente" la atmósfera.
        // Podemos modificar el SkyManager o el ClimateSystem.
        
        if (window.ClimateMgr) {
            // Si la humedad es muy alta y hay agentes cayendo
            if (humidity > 0.6 && rainProb > 0.3) {
                if (window.ClimateMgr.currentWeather !== 'rain') {
                    window.ClimateMgr.currentWeather = 'rain';
                    window.ClimateMgr.setTargetVisuals();
                    window.ClimateMgr.updateWeatherUI();
                }
            } 
            // Si el viento es extremo
            else if (windSpeed > 8.0) {
                if (window.ClimateMgr.currentWeather !== 'breeze') {
                    window.ClimateMgr.currentWeather = 'breeze';
                    window.ClimateMgr.setTargetVisuals();
                    window.ClimateMgr.updateWeatherUI();
                }
            }
            // Si la humedad es baja y no hay viento
            else {
                if (window.ClimateMgr.currentWeather !== 'clear') {
                    window.ClimateMgr.currentWeather = 'clear';
                    window.ClimateMgr.setTargetVisuals();
                    window.ClimateMgr.updateWeatherUI();
                }
            }
        }
    }

    /**
     * El jugador usa el Pulso Cuántico para crear un Tornado
     */
    spawnTornadoAt(position) {
        this.isTornadoActive = true;
        this.tornadoCenter.copy(position);
        
        if (window.ClimateMgr) {
            window.ClimateMgr.showWeatherBanner("🌪️ ¡VÓRTICE GRAVITACIONAL DETECTADO!");
        }
        
        // Duración del tornado: 10 segundos
        setTimeout(() => { this.isTornadoActive = false; }, 10000);
    }
}

window.AtmosBridge = new AtmosphericBridge();