/**
 * AtmosphericPhysics.js - Termodinámica y Clima Planetario
 * v1.0 - Sprint 10
 */

class AtmosphericPhysics {
    constructor() {
        this.temperature = 15.0; // Celsius
        this.humidity = 0.5;     // 0 a 1
        this.windVector = new THREE.Vector3(1, 0, 0);
        
        // Efecto Coriolis (Viento causado por la rotación de la Tierra)
        this.coriolisFactor = 0.1; 
        
        this.updateTimer = 0;
    }

    update(dt, playerPos) {
    this.updateTimer += dt;
    if (this.updateTimer < 0.5) return;
    this.updateTimer = 0;

    if (!window.CelestialEngine) return;

    // 1. Calcular el ángulo de incidencia del Sol
    let sunDir = window.CelestialEngine.getSunDirection(playerPos);
    let solarIntensity = Math.max(0, sunDir.y); 
    let targetTemp = -10 + (solarIntensity * 40);

    // 👈 SPRINT 11: Aplicar el modificador de la estación
    if (window.SeasonMgr) {
        targetTemp += window.SeasonMgr.getTemperatureOffset();
    }

    // 2. Calcular Marea Lunar (Afecta la humedad)
    let moonDist = playerPos.distanceTo(window.CelestialEngine.moon.position);
    let tide = Math.sin(moonDist * 0.1) * 0.5 + 0.5;

    // 3. Suavizar cambios
    this.temperature += (targetTemp - this.temperature) * 0.05;
    this.humidity += (tide - this.humidity) * 0.02;

    // 4. Calcular Viento
    let windAngle = window.CelestialEngine.earth.currentRotation + (Math.PI / 2);
    this.windVector.set(Math.cos(windAngle), 0, Math.sin(windAngle));

    // 5. Aplicar al Clima Visual
    this.applyToClimate();
}

    applyToClimate() {
        if (!window.ClimateMgr) return;

        // Si la temperatura baja de 0, es nieve
        if (this.temperature < 0) {
            window.ClimateMgr.currentWeather = 'snow';
        } 
        // Si la humedad es muy alta, es lluvia
        else if (this.humidity > 0.7 && this.temperature > 10) {
            window.ClimateMgr.currentWeather = 'rain';
        }
        // Si no, está despejado
        else {
            window.ClimateMgr.currentWeather = 'clear';
        }

        window.ClimateMgr.setTargetVisuals();
        window.ClimateMgr.updateWeatherUI();
    }

    /**
     * Esta función será llamada por el UniversalSimulator
     * para saber cómo debe comportarse la atmósfera (los microAgents).
     */
    getParticleEnergyMultiplier() {
        // Si hace calor, las partículas tienen más energía (se mueven más rápido)
        return Math.max(0.5, 1.0 + (this.temperature / 30.0));
    }
}
window.AtmosPhysics = new AtmosphericPhysics();