/**
 * QuantumFieldSystem.js - Campo Cuántico Global
 * v1.0 - Fase 0 (Universo Vivo)
 *
 * Modula la coherencia de las zonas y agentes.
 * También propaga reacciones en cadena cuando una zona colapsa.
 */

class QuantumFieldSystem {
    constructor() {
        this.fieldStrength = 1.0;
        this.fieldPhase = 0;
        this.cascadeProb = 0.1; // 10% de encadenamiento
    }

    update(dt) {
        this.fieldPhase += dt * 0.5;
        // Modulación sinusoidal (pulsos del universo)
        this.fieldStrength = 1.0 + Math.sin(this.fieldPhase) * 0.3;
    }

    /**
     * Reacciones en cadena: cuando una zona colapsa, 10% de probabilidad
     * de disparar un colapso en una zona vecina.
     */
    tryCascade(zone) {
        if (!window.UniversalEngine) return;
        if (Math.random() > this.cascadeProb) return;

        const neighbors = window.UniversalEngine.getNeighbors(zone.id);
        if (neighbors.length === 0) return;

        const target = neighbors[Math.floor(Math.random() * neighbors.length)];
        if (window.ZoneEvolution) {
            window.ZoneEvolution._triggerCollapse(target);
        }
    }
}

window.QuantumField = new QuantumFieldSystem();