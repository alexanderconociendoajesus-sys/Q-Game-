/**
 * ZoneEvolutionSystem.js - Evolución de Zonas Dormidas
 * v1.0 - Fase 0 (Universo Vivo)
 *
 * Tick a 1 Hz (1 vez por segundo). Evoluciona las 100 zonas:
 *   - Gravedad agregada entre zonas
 *   - Difusión térmica
 *   - Decaimiento cuántico (colapso)
 *   - Fusión/fragmentación
 *   - Acople con Luna/Sol (vía CelestialCoupling)
 *   - Relatividad (zonas cerca de singularidad envejecen más lento)
 *
 * Colapso cuántico:
 *   - Daño al jugador (1 HP base + 1 por cada 50 de energía)
 *   - Expulsión o atracción (según avgVelocity)
 *   - Respawn con 50% HP si muere
 */

class ZoneEvolutionSystem {
    constructor() {
      this.globalCollapseCooldown = 0; // ✅ FIX S12
        this.tickInterval = 1.0;  // 1 Hz
        this.tickAccumulator = 0;
        this.eventLog = [];       // Últimos 20 eventos
        this.maxEventLog = 20;
        this.globalCollapseCooldown = 0; // Límite 1 colapso por segundo
    }

    update(dt) {
        if (!window.UniversalEngine) return;
        this.tickAccumulator += dt;

        // 1 colapso por segundo máximo
        if (this.globalCollapseCooldown > 0) this.globalCollapseCooldown -= dt;

        if (this.tickAccumulator >= this.tickInterval) {
            this.tickAccumulator = 0;
            this._evolveAllZones(this.tickInterval);
        }
    }

    _evolveAllZones(dt) {
        const zones = Array.from(window.UniversalEngine.dormantZones.values());
        const G = 0.05;

        for (const zone of zones) {
            // 1. Gravedad agregada entre zonas
            for (const neighborId of zone.neighbors) {
                const neighbor = window.UniversalEngine.dormantZones.get(neighborId);
                if (!neighbor) continue;

                const dx = neighbor.center.x - zone.center.x;
                const dz = neighbor.center.z - zone.center.z;
                const dist = Math.sqrt(dx * dx + dz * dz) || 1;
                const force = G * neighbor.totalMass / (dist * dist);

                zone.avgVelocity.x += (dx / dist) * force * dt;
                zone.avgVelocity.z += (dz / dist) * force * dt;
            }

            // Integración
            zone.center.x += zone.avgVelocity.x * dt;
            zone.center.z += zone.avgVelocity.z * dt;

            // Fricción
            zone.avgVelocity.x *= 0.99;
            zone.avgVelocity.z *= 0.99;

            // 2. Difusión térmica
            let tempSum = 0, count = 0;
            for (const neighborId of zone.neighbors) {
                const neighbor = window.UniversalEngine.dormantZones.get(neighborId);
                if (neighbor) { tempSum += neighbor.temperature; count++; }
            }
            if (count > 0) {
                const avgTemp = tempSum / count;
                zone.temperature += (avgTemp - zone.temperature) * 0.1 * dt;
            }

            // 3. Acople lunar (si CelestialCoupling existe)
            if (window.CelestialCoupling) {
                window.CelestialCoupling.applyToZone(zone, dt);
            }

            // 4. Edad
            zone.age += dt;
            zone.localTime += dt * (window.CelestialCoupling ? window.CelestialCoupling.getTimeDilation(zone) : 1.0);

            // 5. Decaimiento cuántico
            zone.quantumCoherence += (1.0 - zone.quantumCoherence) * 0.01 * dt;

            // 6. Colapso
            this._evaluateCollapse(zone, dt);
        }
    }

    _evaluateCollapse(zone, dt) {
        if (this.globalCollapseCooldown > 0) return;

        const baseProb = 0.0005; // 0.05% por segundo
        const densityFactor = zone.density * 2.0;
        const coherenceFactor = 1.0 - zone.quantumCoherence;
        const probability = baseProb * densityFactor * coherenceFactor * dt;

        if (Math.random() < probability) {
            this._triggerCollapse(zone);
        }
    }

    _triggerCollapse(zone) {
        this.globalCollapseCooldown = 1.0; // 1s entre colapsos

        const energy = zone.totalMass * 0.5;
        const isAttractor = Math.sqrt(zone.avgVelocity.x ** 2 + zone.avgVelocity.z ** 2) < 0.1;

        // Registrar evento
        this.eventLog.unshift({
            time: window.UniversalEngine.universalTime,
            zoneId: zone.id,
            type: isAttractor ? 'collapse_attract' : 'collapse_expel',
            energy,
            position: { ...zone.center }
        });
        if (this.eventLog.length > this.maxEventLog) this.eventLog.pop();

        // Disipar masa
        zone.totalMass *= 0.7;
        zone.eventFlags.push('post_collapse');
        zone.lastEventTime = window.UniversalEngine.universalTime;

        // Notificar al Oráculo (si existe)
        if (window.AIAgent && window.AIAgent.memory) {
            window.AIAgent.memory.knownBugs = window.AIAgent.memory.knownBugs || [];
            window.AIAgent.memory.knownBugs.push(
                `[T${zone.center.x.toFixed(0)},${zone.center.z.toFixed(0)}] Colapso cuántico (E=${energy.toFixed(0)})`
            );
        }

        // Onda de choque al QuantumBridge
        if (window.QuantumBridge && window.QuantumBridge.registerShockwave) {
            window.QuantumBridge.registerShockwave({
                origin: { ...zone.center },
                energy,
                radius: 0,
                maxRadius: 200,
                attractor: isAttractor
            });
        } else {
            // Fallback: aplicar daño directo al jugador
            this._applyCollapseToPlayer(zone, energy, isAttractor);
        }

        if (typeof showToast === 'function') {
            const dist = window.playerGroup ?
                Math.sqrt((zone.center.x - window.playerGroup.position.x) ** 2 +
                          (zone.center.z - window.playerGroup.position.z) ** 2) : 9999;
            if (dist < 500) {
                showToast(`💥 Colapso cuántico a ${dist.toFixed(0)}m (${isAttractor ? 'atrae' : 'expulsa'})`);
            }
        }
    }

    _applyCollapseToPlayer(zone, energy, isAttractor) {
    if (!window.playerGroup) return;
    let dx = window.playerGroup.position.x - zone.center.x;
    let dz = window.playerGroup.position.z - zone.center.z;
    let dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < 0.1) {
        // ✅ FIX S16: dirección aleatoria si está en el centro
        const angle = Math.random() * Math.PI * 2;
        dx = Math.cos(angle);
        dz = Math.sin(angle);
        dist = 0.1;
    }

    if (dist < 200) {
        const damage = 1 + Math.floor(energy / 50);
        const force = energy / (dist * dist + 1);
        const dirX = isAttractor ? -dx / dist : dx / dist;
        const dirZ = isAttractor ? -dz / dist : dz / dist;
        window.playerGroup.position.x += dirX * force * 0.5;
        window.playerGroup.position.z += dirZ * force * 0.5;
        if (typeof damagePlayer === 'function') {
            damagePlayer(damage, `⚛️ Colapso cuántico`);
        }
    } else if (dist < 500) {
        if (typeof showToast === 'function') showToast("🌌 Temblor lejano");
    }
}
    

    getRecentEvents(n = 5) {
        return this.eventLog.slice(0, n);
    }
}

window.ZoneEvolution = new ZoneEvolutionSystem();