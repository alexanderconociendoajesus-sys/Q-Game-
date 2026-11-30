/**
 * UniversalSimulator.js
 * Motor de Universo Vivo — v3.0 (Fase 0: Universo Vivo)
 *
 * FILOSOFÍA:
 *   - El universo existe independientemente del observador.
 *   - El observador SOLO decide qué se renderiza (ObserverBridge).
 *   - Las zonas dormidas evolucionan matemáticamente (ZoneEvolutionSystem).
 *   - Los microAgentes viven cerca del jugador (física real).
 *
 * CAMBIOS v2 → v3:
 *   - ZoneState completo (masa, temperatura, coherencia, reloj local).
 *   - manageZones bidireccional (dormir + despertar).
 *   - Gravedad integrada en el motor (no en ObserverBridge).
 *   - G_game ajustable para que la gravedad sea visible.
 *   - API pública para intervención (pulseQuantum) y persistencia.
 */

class UniversalSimulatorV3 {
    constructor() {
        this.CONSTANTS = {
            G_game: 0.05,          // ✅ Constante de juego (visible)
            gridSize: 10.0,        // Spatial hash
            zoneSize: 120.0,       // ✅ Zonas de 120x120
            worldRadius: 480.0,    // Mapa 960x960
            maxActiveAgents: 200,  // Vivos simultáneos
            maxTotalAgents: 5000,  // Total en el universo
            gravityY: -20.0,       // Gravedad del juego
        };

        // Relojes
        this.universalTime = 0;    // Siempre avanza (segundos universales)
        this.frameTime = 0;        // Solo si juego abierto

        // Estado
        this.microAgents = [];     // Vivos (cerca del jugador)
        this.dormantZones = new Map();  // Dormidos (100 zonas)
        this.spatialHash = new Map();   // Para colisiones O(1)

        this.initialized = false;
        this.playerRef = null;     // Referencia para gravedad al jugador
    }

    // ============================================================
    // INICIALIZACIÓN
    // ============================================================
    init(scene) {
        if (this.initialized) return;
        this.scene = scene;
        this._buildZones();
        this.initialized = true;
        console.log(`🌌 [UniversalSimulator v3] ${this.dormantZones.size} zonas construidas.`);
    }

    _buildZones() {
    const radius = this.CONSTANTS.worldRadius;
    // 60 zonas surface + 20 sky + 20 depths = 100
    this._buildLayerZones('surface', 60, radius, 8);
    this._buildLayerZones('sky', 20, radius, 120);
    this._buildLayerZones('depths', 20, radius, -25);
    this._computeNeighbors();
}

_buildLayerZones(layer, count, radius, baseY) {
    const zonesPerAxis = Math.ceil(Math.sqrt(count));
    const cellSize = (radius * 2) / zonesPerAxis;
    let id = 0;
    
    for (let ix = 0; ix < zonesPerAxis; ix++) {
        for (let iz = 0; iz < zonesPerAxis; iz++) {
            if (id >= count) break;
            
            const centerX = -radius + (ix + 0.5) * cellSize;
            const centerZ = -radius + (iz + 0.5) * cellSize;
            
            const zone = {
                id: `${layer}:${ix},${iz}`,
                layer: layer,
                center: { x: centerX, y: baseY, z: centerZ },
                
                // Física
                totalMass: 30 + Math.random() * 70,
                avgVelocity: { x: 0, y: 0, z: 0 },
                temperature: 14 + (Math.random() - 0.5) * 6,
                density: 0.5 + Math.random() * 0.3,
                
                // Cuántica
                quantumCoherence: 0.7 + Math.random() * 0.3,
                
                // Reloj propio
                localTime: 0,
                age: 0,
                
                // Estado
                eventFlags: [],
                lastEventTime: 0,
                nextCollapseCheck: 10 + Math.random() * 10,
                
                // Relaciones
                neighbors: [],
                attractorStrength: 0
            };
            
            this.dormantZones.set(zone.id, zone);
            id++;
        }
    }

        // Calcular vecinos
        this._computeNeighbors();
    }

    _computeNeighbors() {
        const zones = Array.from(this.dormantZones.values());
        for (const zone of zones) {
            zone.neighbors = [];
            for (const other of zones) {
                if (zone.id === other.id) continue;
                const dx = other.center.x - zone.center.x;
                const dz = other.center.z - zone.center.z;
                const dist = Math.sqrt(dx * dx + dz * dz);
                if (dist < 200) zone.neighbors.push(other.id);
            }
        }
    }

    seedUniverse(totalAgents = 5000) {
        // Distribuir agentes en zonas dormidas
        const zones = Array.from(this.dormantZones.values());
        const agentsPerZone = Math.floor(totalAgents / zones.length);

        for (const zone of zones) {
            for (let i = 0; i < agentsPerZone; i++) {
                const angle = Math.random() * Math.PI * 2;
                const r = Math.random() * 50; // Radio 50 dentro de la zona
                const x = zone.center.x + Math.cos(angle) * r;
                const z = zone.center.z + Math.sin(angle) * r;
                const y = 8 + Math.random() * 4;

                // Agentes dormidos (no se simulan individualmente)
                // Se materializan cuando el jugador se acerca
                zone.pendingAgents = zone.pendingAgents || [];
                zone.pendingAgents.push({
                    id: `pending_${zone.id}_${i}`,
                    position: { x, y, z },
                    velocity: { x: 0, y: 0, z: 0 },
                    massCharge: 1 + Math.random() * 9,
                    energyState: Math.random() * 100,
                    isPerceivable: false,
                    isDormant: true,
                    zoneId: zone.id
                });
            }
        }
        console.log(`🌱 [Universal] Universo sembrado con ${totalAgents} agentes en ${zones.length} zonas.`);
    }

    // ============================================================
    // CICLO PRINCIPAL
    // ============================================================
    step(dt, observerPosition, sensoryRadius) {
        this.frameTime += dt;
        this.universalTime += dt;

        // 1. Sincronizar zonas cercanas (despertar agentes)
        this._syncZonesWithObserver(observerPosition, sensoryRadius);

        // 2. Física de agentes vivos
        this._updateMicroAgents(dt, observerPosition, sensoryRadius);
    }

    _syncZonesWithObserver(observerPos, sensoryRadius) {
        // Para cada zona cercana, despertar agentes
        for (const [zoneId, zone] of this.dormantZones) {
            const dx = zone.center.x - observerPos.x;
            const dz = zone.center.z - observerPos.z;
            const dist = Math.sqrt(dx * dx + dz * dz);

            if (dist < sensoryRadius + 60 && zone.pendingAgents && zone.pendingAgents.length > 0) {
                // Despertar agentes (máximo 3 por zona por frame)
                const toWake = Math.min(3, zone.pendingAgents.length);
                for (let i = 0; i < toWake; i++) {
                    if (this.microAgents.length >= this.CONSTANTS.maxActiveAgents) break;
                    const agent = zone.pendingAgents.shift();
                    agent.isDormant = false;
                    this.microAgents.push(agent);
                }
            }
        }

        // Dormir agentes lejanos
        this.microAgents = this.microAgents.filter(agent => {
            const dx = agent.position.x - observerPos.x;
            const dz = agent.position.z - observerPos.z;
            const dist = Math.sqrt(dx * dx + dz * dz);

            if (dist > sensoryRadius + 20) {
                // Volver a dormir en su zona
                const zone = this.dormantZones.get(agent.zoneId);
                if (zone) {
                    zone.pendingAgents = zone.pendingAgents || [];
                    zone.pendingAgents.push(agent);
                    zone.totalMass += agent.massCharge * 0.1;
                }
                return false;
            }
            return true;
        });
    }

    _updateMicroAgents(dt, observerPos, radius) {
        // Spatial hash
        this.spatialHash.clear();
        for (const agent of this.microAgents) {
            const key = this._getHashKey(agent.position.x, agent.position.z);
            if (!this.spatialHash.has(key)) this.spatialHash.set(key, []);
            this.spatialHash.get(key).push(agent);
        }

        // Física de agentes
        for (let i = 0; i < this.microAgents.length; i++) {
            const agentA = this.microAgents[i];

            // Viento atmosférico
            if (window.AtmosPhysics && window.AtmosPhysics.windVector) {
                const energyMult = window.AtmosPhysics.getParticleEnergyMultiplier();
                agentA.position.x += window.AtmosPhysics.windVector.x * energyMult * 0.3 * dt;
                agentA.position.z += window.AtmosPhysics.windVector.z * energyMult * 0.3 * dt;
            }

            // Gravedad con agentes vecinos (G_game real, visible)
            const neighbors = this._getNeighbors(agentA.position.x, agentA.position.z);
            for (let j = 0; j < neighbors.length; j++) {
                const agentB = neighbors[j];
                if (agentA.id === agentB.id) continue;

                const dx = agentB.position.x - agentA.position.x;
                const dz = agentB.position.z - agentA.position.z;
                const distSq = dx * dx + dz * dz;
                const dist = Math.sqrt(distSq) || 0.1;

                // F = G * m1 * m2 / d², a = F/m → a = G * m2 / d²
                const forceMag = this.CONSTANTS.G_game * agentB.massCharge / distSq;
                if (dist < 15) { // Solo agentes cercanos
                    agentA.velocity.x += (dx / dist) * forceMag * dt;
                    agentA.velocity.z += (dz / dist) * forceMag * dt;
                }
            }

            // Gravedad al jugador (si está cerca)
            if (window.playerGroup) {
                const dx = window.playerGroup.position.x - agentA.position.x;
                const dz = window.playerGroup.position.z - agentA.position.z;
                const distSq = dx * dx + dz * dz;
                const dist = Math.sqrt(distSq) || 0.1;
                if (dist < 8) {
                    const forceMag = this.CONSTANTS.G_game * 70 / distSq; // Masa jugador = 70
                    agentA.velocity.x += (dx / dist) * forceMag * dt;
                    agentA.velocity.z += (dz / dist) * forceMag * dt;
                }
            }

            // Fricción (para que no aceleren infinitamente)
            agentA.velocity.x *= 0.98;
            agentA.velocity.z *= 0.98;

            // Integración de posición
            agentA.position.x += agentA.velocity.x * dt;
            agentA.position.z += agentA.velocity.z * dt;

            // Gravedad Y (caída al suelo)
            const groundY = (typeof getTerrainHeight === 'function')
                ? getTerrainHeight(agentA.position.x, agentA.position.z) + 1.0
                : 8;
            if (agentA.position.y > groundY) {
                agentA.velocity.y -= this.CONSTANTS.gravityY * dt;
                agentA.position.y += agentA.velocity.y * dt;
            } else {
                agentA.position.y = groundY;
                if (agentA.velocity.y < -3) agentA.velocity.y *= -0.3; // Rebote
                else agentA.velocity.y = 0;
            }

            // Percepción
            const obsDist = Math.sqrt(
                (agentA.position.x - observerPos.x) ** 2 +
                (agentA.position.z - observerPos.z) ** 2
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

    // ============================================================
    // API PÚBLICA
    // ============================================================
    observeUniverse(observerPosition, sensoryRadius = 120.0) {
        let perceivedStimuli = [];
        for (const agent of this.microAgents) {
            if (!agent.isPerceivable) continue;
            const dx = agent.position.x - observerPosition.x;
            const dz = agent.position.z - observerPosition.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            perceivedStimuli.push({
                uuid: agent.id,
                mathPosition: { x: agent.position.x, y: agent.position.y, z: agent.position.z },
                visualScale: Math.max(0.5, Math.log(agent.massCharge + 1)),
                emissiveIntensity: agent.energyState * 0.05,
                audioPressure: agent.massCharge / (distance + 1)
            });
        }
        return {
            frameTime: this.universalTime,
            entitiesToRender: perceivedStimuli,
            ambientAudioPressure: perceivedStimuli.length * 0.05
        };
    }

    getZone(id) { return this.dormantZones.get(id); }
    getNeighbors(zoneId) {
        const zone = this.dormantZones.get(zoneId);
        return zone ? zone.neighbors.map(id => this.dormantZones.get(id)) : [];
    }
    getAgentCount() {
        return this.microAgents.length;
    }
    getZonesNear(position, radius) {
        const zones = [];
        for (const zone of this.dormantZones.values()) {
            const dx = zone.center.x - position.x;
            const dz = zone.center.z - position.z;
            if (Math.sqrt(dx * dx + dz * dz) < radius) zones.push(zone);
        }
        return zones;
    }

    // ============================================================
    // PERSISTENCIA
    // ============================================================
    serialize() {
        const zones = [];
        for (const [id, zone] of this.dormantZones) {
            zones.push({
                id,
                center: { ...zone.center },
                totalMass: zone.totalMass,
                avgVelocity: { ...zone.avgVelocity },
                temperature: zone.temperature,
                density: zone.density,
                quantumCoherence: zone.quantumCoherence,
                localTime: zone.localTime,
                age: zone.age,
                pendingAgentsCount: (zone.pendingAgents || []).length
            });
        }
        return {
            universalTime: this.universalTime,
            zones,
            agentCount: this.getAgentCount()
        };
    }

    deserialize(data) {
        if (!data) return;
        this.universalTime = data.universalTime || 0;
        if (data.zones) {
            for (const z of data.zones) {
                const zone = this.dormantZones.get(z.id);
                if (zone) {
                    zone.totalMass = z.totalMass;
                    zone.avgVelocity = { ...z.avgVelocity };
                    zone.temperature = z.temperature;
                    zone.density = z.density;
                    zone.quantumCoherence = z.quantumCoherence;
                    zone.localTime = z.localTime;
                    zone.age = z.age;
                }
            }
        }
        console.log(`📥 [Universal] Universo restaurado (t=${this.universalTime.toFixed(1)}s).`);
    }
}

// ✅ Reemplazamos la instancia anterior
window.UniversalEngine = new UniversalSimulatorV3();
window.UniversalEngine.init(null); // scene se puede pasar luego si es necesario
window.UniversalEngine.seedUniverse(5000);