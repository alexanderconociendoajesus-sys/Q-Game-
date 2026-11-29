/**
 * WaterSystem.js - Hidrología Dinámica y Humedad del Terreno
 * v1.0 - Sprint 11
 */

class WaterSystem {
    constructor() {
        // Mapa de humedad: "x,z" -> valor de 0.0 (seco) a 1.0 (empapado)
        this.wetnessMap = new Map();
        this.evaporationRate = 0.02; // Qué tan rápido se seca el suelo
        this.rainAbsorptionRate = 0.5; // Qué tan rápido se moja con la lluvia
        this.updateTimer = 0;
    }

    /**
     * Actualiza la humedad del terreno alrededor del jugador.
     */
    update(dt, playerPos) {
        this.updateTimer += dt;
        if (this.updateTimer < 0.5) return; // Optimización: cada 0.5s
        this.updateTimer = 0;

        // Detectar si está lloviendo
        let isRaining = false;
        if (window.ClimateMgr && (window.ClimateMgr.currentWeather === 'rain' || window.ClimateMgr.currentWeather === 'thunder')) {
            isRaining = true;
        }

        // Iterar en un radio de 20x20 bloques alrededor del jugador
        const radius = 10;
        const px = Math.floor(playerPos.x);
        const pz = Math.floor(playerPos.z);

        for (let x = px - radius; x <= px + radius; x++) {
            for (let z = pz - radius; z <= pz + radius; z++) {
                const key = `${x},${z}`;
                let currentWetness = this.wetnessMap.get(key) || 0.0;

                if (isRaining) {
                    // Absorber agua de la lluvia
                    currentWetness = Math.min(1.0, currentWetness + this.rainAbsorptionRate * 0.5);
                } else {
                    // Evaporación natural
                    currentWetness = Math.max(0.0, currentWetness - this.evaporationRate * 0.5);
                }

                // Guardar solo si hay humedad (para ahorrar memoria)
                if (currentWetness > 0.01) {
                    this.wetnessMap.set(key, currentWetness);
                } else {
                    this.wetnessMap.delete(key);
                }
            }
        }
    }

    /**
     * Devuelve la humedad en una coordenada específica.
     */
    getWetness(x, z) {
        const key = `${Math.floor(x)},${Math.floor(z)}`;
        return this.wetnessMap.get(key) || 0.0;
    }
}

window.WaterMgr = new WaterSystem();