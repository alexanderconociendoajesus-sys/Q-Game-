/**
 * UniversalSimulator.js
 * Arquitectura de Motor Basada en Leyes Emergentes.
 * Versión 2.0 - Sprint 7
 */

class UniversalSimulator {
    constructor() {
        this.CONSTANTS = {
            c: 299792,           // Velocidad de la luz (límite de propagación causal)
            G: 6.67430e-11,      // Constante Gravitacional
            gridSize: 10.0,      // Tamaño de celda para Spatial Hashing
            timeDilation: 1.0
        };

        this.universalTime = 0;
        
        // Estado Global (El "Backend" matemático)
        this.microAgents = [];       // Solo lo que está cerca del observador
        this.dormantZones = new Map(); // Estado comprimido de lo que está lejos
        
        // Spatial Hashing para búsquedas rápidas O(1)
        this.spatialHash = new Map(); 
    }

    /**
     * 1. SISTEMA DE LEYES FUNDAMENTALES Y EMERGENCIA
     */
    step(dt, observerPosition, sensoryRadius) {
        dt *= this.CONSTANTS.timeDilation;
        this.universalTime += dt;

        // 1. Actualizar la percepción: ¿Qué zonas deben despertar/dormir?
        this.manageZones(observerPosition, sensoryRadius);

        // 2. Simular solo las leyes físicas en las zonas "despiertas"
        this.updateEmergentPhysics(dt, observerPosition, sensoryRadius);
    }

    updateEmergentPhysics(dt, observerPos, radius) {
        // Limpiamos la rejilla espacial del frame anterior
        this.spatialHash.clear();
        
        // Poblar la rejilla
       for (const agent of this.microAgents) {
    const key = this._getHashKey(agent.position.x, agent.position.z);
    if (!this.spatialHash.has(key)) this.spatialHash.set(key, []);
    this.spatialHash.get(key).push(agent);
}

// Calcular interacciones locales
for (let i = 0; i < this.microAgents.length; i++) {
    let agentA = this.microAgents[i];

    // 🌍 SPRINT 10: Efecto de la Atmósfera sobre las partículas (¡Ahora sí, dentro del bucle correcto!)
    if (window.AtmosPhysics) {
        let energyMult = window.AtmosPhysics.getParticleEnergyMultiplier();
        agentA.position.x += window.AtmosPhysics.windVector.x * energyMult * 0.5 * dt;
        agentA.position.z += window.AtmosPhysics.windVector.z * energyMult * 0.5 * dt;
    }
            let neighbors = this._getNeighbors(agentA.position.x, agentA.position.z);

            for (let agentB of neighbors) {
                if (agentA.id === agentB.id) continue;

                let dx = agentB.position.x - agentA.position.x;
                let dz = agentB.position.z - agentA.position.z;
                let dist = Math.sqrt(dx * dx + dz * dz) || 0.1;

                // LÍMITE DE CAUSALIDAD (La velocidad de la luz)
                // Si el agente está más lejos de lo que la luz pudo viajar en dt, no interactúan.
                if (dist > this.CONSTANTS.c * dt) continue;

                // LEY EMERGENTE: Fuerza gravitacional simplificada
                let force = (this.CONSTANTS.G * agentA.massCharge * agentB.massCharge) / (dist * dist);
                
                // Aplicar aceleración
                agentA.velocity.x += (dx / dist) * (force / agentA.massCharge) * dt;
                agentA.velocity.z += (dz / dist) * (force / agentA.massCharge) * dt;
            }

            // Integración de movimiento (Leyes de Newton)
            agentA.position.x += agentA.velocity.x * dt;
            agentA.position.z += agentA.velocity.z * dt;
            
            // El Agente solo existe si está dentro del radio sensorial del observador
            // (Esto es el culling físico)
            let obsDist = Math.sqrt(
                Math.pow(agentA.position.x - observerPos.x, 2) + 
                Math.pow(agentA.position.z - observerPos.z, 2)
            );
            agentA.isPerceivable = obsDist <= radius;
        }
    }

    _getHashKey(x, z) {
        return `${Math.floor(x / this.CONSTANTS.gridSize)},${Math.floor(z / this.CONSTANTS.gridSize)}`;
    }

    _getNeighbors(x, z) {
        const cx = Math.floor(x / this.CONSTANTS.gridSize);
        const cz = Math.floor(z / this.CONSTANTS.gridSize);
        let neighbors = [];
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                const key = `${cx + i},${cz + j}`;
                if (this.spatialHash.has(key)) {
                    neighbors = neighbors.concat(this.spatialHash.get(key));
                }
            }
        }
        return neighbors;
    }

    /**
     * 2. SISTEMA DE MEMORIA Y PERSISTENCIA (Colapso de Zonas)
     */
    manageZones(observerPos, sensoryRadius) {
        // Si el jugador se aleja, los agentes se "colapsan" en ecuaciones de estado
        this.microAgents = this.microAgents.filter(agent => {
            let distSq = Math.pow(agent.position.x - observerPos.x, 2) + Math.pow(agent.position.z - observerPos.z, 2);
            if (distSq > sensoryRadius * sensoryRadius) {
                // COLAPSO: El agente desaparece del mundo físico y pasa a estado macro
                const zoneKey = this._getHashKey(agent.position.x, agent.position.z);
                if (!this.dormantZones.has(zoneKey)) {
                    this.dormantZones.set(zoneKey, { totalMass: 0, avgPos: {x:0, z:0}, count: 0 });
                }
                let zone = this.dormantZones.get(zoneKey);
                zone.totalMass += agent.massCharge;
                zone.avgPos.x = (zone.avgPos.x * zone.count + agent.position.x) / (zone.count + 1);
                zone.avgPos.z = (zone.avgPos.z * zone.count + agent.position.z) / (zone.count + 1);
                zone.count++;
                return false; // Eliminado del array de físicas
            }
            return true; // Sigue vivo porque está cerca
        });
    }

    /**
     * 3. SISTEMA DE PERCEPCIÓN Y OBSERVADOR (Sensory Bridge)
     * Traduce el estado matemático a lo que el jugador puede "ver" o "sentir"
     */
    observeUniverse(observerPosition, sensoryRadius = 120.0) {
        let perceivedStimuli = [];

        for (let agent of this.microAgents) {
            if (!agent.isPerceivable) continue;

            let dx = agent.position.x - observerPosition.x;
            let dz = agent.position.z - observerPosition.z;
            let distance = Math.sqrt(dx * dx + dz * dz);

            // 4. INTERPRETACIÓN NEURAL
            // En lugar de devolver el agente crudo, devolvemos una "sensación"
            perceivedStimuli.push({
                uuid: agent.id,
                mathPosition: { x: agent.position.x, y: agent.position.y, z: agent.position.z },
                // La energía dicta qué tan brillante o grande se ve
                visualScale: Math.max(0.5, Math.log(agent.massCharge + 1)), 
                emissiveIntensity: agent.energyState * 0.05,
                // La presión sonora depende de la masa y distancia
                audioPressure: agent.massCharge / (distance + 1)
            });
        }

        return {
            frameTime: this.universalTime,
            entitiesToRender: perceivedStimuli,
            ambientAudioPressure: perceivedStimuli.length * 0.05
        };
    }

    // Generar el universo inicial
    seedUniverse(count = 200) {
    for (let i = 0; i < count; i++) {
        this.microAgents.push({
            id: `agent_${i}`,
            position: { x: (Math.random() - 0.5) * 200, y: Math.random() * 20 + 5, z: (Math.random() - 0.5) * 200 }, // Y más alto al inicio
            velocity: { x: (Math.random() - 0.5) * 2, y: 0, z: (Math.random() - 0.5) * 2 }, // 👈 Añadido eje Y
            massCharge: Math.random() * 10 + 1,
            energyState: Math.random() * 100,
            isPerceivable: false
        });
    }
}
}

window.UniversalEngine = new UniversalSimulator();
window.UniversalEngine.seedUniverse();