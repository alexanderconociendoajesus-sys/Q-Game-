/**
 * SeasonSystem.js - Ciclo de Estaciones Basado en la Órbita Planetaria
 * v1.0 - Sprint 11
 */

class SeasonSystem {
    constructor() {
        this.currentSeason = 'spring';
        this.seasonTimer = 0;
        this.seasonDuration = 60; // 60 segundos por estación (para pruebas)
        this.temperatureOffset = 0; // Modificador de temperatura
    }

    update(dt) {
        if (!window.CelestialEngine) return;

        // Usamos el ángulo de la Tierra respecto al Sol para calcular la estación
        // (Una simplificación matemática de la inclinación axial)
        let earthPos = window.CelestialEngine.earth.position;
        let angle = Math.atan2(earthPos.z, earthPos.x);
        
        // Normalizar el ángulo de 0 a 4 (4 estaciones)
      
        // ✅ FIX S7: normalizar angle a [0, 2π) antes de calcular estación
let normalized = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
let seasonIndex = Math.floor((normalized / (Math.PI * 2)) * 4) % 4;
        
      let oldSeason = this.currentSeason;
        let newSeason = 'spring';

        switch (seasonIndex) {
            case 0: 
                newSeason = 'spring'; 
                this.temperatureOffset = 5; 
                break;
            case 1: 
                newSeason = 'summer'; 
                this.temperatureOffset = 15; 
                break;
            case 2: 
                newSeason = 'autumn'; 
                this.temperatureOffset = 0; 
                break;
            case 3: 
                newSeason = 'winter'; 
                this.temperatureOffset = -15; 
                break;
        }

        // Si la estación cambió, avisar al jugador
        if (oldSeason !== newSeason) {
            this.currentSeason = newSeason;
            this.onSeasonChange(newSeason);
        }
    }

    onSeasonChange(season) {
        if (typeof showToast === 'function') {
            switch (season) {
                case 'spring': showToast("🌸 Primavera: La vida florece."); break;
                case 'summer': showToast("☀️ Verano: El calor aprieta."); break;
                case 'autumn': showToast("🍂 Otoño: Los vientos cambian."); break;
                case 'winter': showToast("❄️ Invierno: El frío llega a Hyrule."); break;
            }
        }
        
        if (window.ClimateMgr) {
            window.ClimateMgr.weatherDuration = 30; // Clima cambia más rápido
        }
    }

    getTemperatureOffset() {
        return this.temperatureOffset;
    }
}

window.SeasonMgr = new SeasonSystem();