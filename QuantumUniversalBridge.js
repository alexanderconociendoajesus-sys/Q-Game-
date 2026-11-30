/**
 * QuantumUniversalBridge.js - Puente Cuántico-Universal Blindado
 * v1.4 - Integración Fase 0 (Shockwaves registradas)
 */

class QuantumUniversalBridge {
    constructor(quantumEngine, universalEngine) {
        this.qEngine = quantumEngine;
        this.uEngine = universalEngine;
        this.syncInterval = 0;
        this.currentQuantumMultiplier = 1.0;
        this.pendingShockwave = null;
    }

    update(dt, playerPos) {
        if (!this.qEngine || !this.uEngine || !playerPos) return;

        try {
            this.qEngine.step(dt);

            this.syncInterval += dt;
            if (this.syncInterval >= 1.0) {
                this.syncInterval = 0;
                this.applyQuantumToLocalUniverse(playerPos);
            }

            if (this.pendingShockwave) {
                this.processShockwave(dt);
            }
        } catch (error) {
            console.warn("⚠️ [QuantumBridge] Error controlado:", error);
        }
    }

    registerShockwave(shockwave) {
        this.pendingShockwave = {
            origin: { ...shockwave.origin },
            energy: shockwave.energy,
            radius: 0,
            maxRadius: shockwave.maxRadius || 200,
            attractor: shockwave.attractor || false
        };
    }

    applyQuantumToLocalUniverse(playerPos) {
        try {
            let probabilities = this.qEngine.state.map(amp => (amp.r ** 2) + (amp.i ** 2));
            let maxProbIndex = probabilities.indexOf(Math.max(...probabilities));
            this.currentQuantumMultiplier = (maxProbIndex + 1) * 0.4;

            for (let i = 0; i < this.uEngine.microAgents.length; i++) {
                let agent = this.uEngine.microAgents[i];
                agent.massCharge = (10.0 + Math.sin(this.uEngine.universalTime + i) * 5.0) * this.currentQuantumMultiplier;
                agent.energyState = 50.0 * this.currentQuantumMultiplier;
            }
        } catch (e) { console.warn("⚠️ [QuantumBridge] Error en masa:", e); }
    }

    triggerMeasurementCollapse(observerPosition) {
        if (!this.qEngine || !this.uEngine) return { collapsedState: "000", energyReleased: 0 };

        try {
            let probabilities = this.qEngine.state.map(amp => (amp.r ** 2) + (amp.i ** 2));
            let r = Math.random(), acumulado = 0, collapsedIndex = 0;

            for (let i = 0; i < probabilities.length; i++) {
                acumulado += probabilities[i];
                if (r <= acumulado) { collapsedIndex = i; break; }
            }

            this.qEngine.state = new Array(this.qEngine.size).fill(0).map(() => ({ r: 0, i: 0 }));
            this.qEngine.state[collapsedIndex] = { r: 1, i: 0 };
            let shockwaveEnergy = (collapsedIndex + 1) * 300.0;
            
            this.pendingShockwave = {
                origin: { ...observerPosition },
                energy: shockwaveEnergy,
                radius: 0.0,
                maxRadius: 25.0,
                attractor: false
            };

            return {
                collapsedState: collapsedIndex.toString(2).padStart(this.qEngine.n, '0'),
                energyReleased: shockwaveEnergy
            };
        } catch (e) {
            console.warn("⚠️ [QuantumBridge] Error en colapso:", e);
            return { collapsedState: "ERROR", energyReleased: 0 };
        }
    }

    processShockwave(dt = 0.016) {
        let sw = this.pendingShockwave;
        sw.radius += 15.0 * dt;

        if (sw.radius >= sw.maxRadius) { this.pendingShockwave = null; return; }

        // 1. Empujar a los microAgents (Partículas de aire)
        for (let i = 0; i < this.uEngine.microAgents.length; i++) {
            let agent = this.uEngine.microAgents[i];
            let dx = agent.position.x - sw.origin.x;
            let dz = agent.position.z - sw.origin.z;
            let dist = Math.sqrt(dx * dx + dz * dz) + 0.1;

            if (dist > sw.radius - 5 && dist < sw.radius + 5) {
                let pushForce = sw.energy / (dist * dist);
                agent.velocity.x += (dx / dist) * pushForce;
                agent.velocity.z += (dz / dist) * pushForce;
                agent.velocity.y = (agent.velocity.y || 0) + (pushForce * 0.5);
            }
        }

        // 2. Empujar a los Enemigos Reales
        if (window.enemies3D) {
            for (let i = 0; i < window.enemies3D.length; i++) {
                let enemy = window.enemies3D[i];
                if (!enemy.group || enemy.hp <= 0) continue;
                
                let dx = enemy.group.position.x - sw.origin.x;
                let dz = enemy.group.position.z - sw.origin.z;
                let dist = Math.sqrt(dx * dx + dz * dz) + 0.1;

                if (dist > sw.radius - 8 && dist < sw.radius + 8) {
                    let pushForce = (sw.energy / (dist * dist)) * 2.0;
                    
                    enemy.knockbackX = (dx / dist) * pushForce;
                    enemy.knockbackZ = (dz / dist) * pushForce;
                    enemy.knockbackY = pushForce * 1.5;
                    
                    if (typeof showToast === 'function') {
                        showToast(`⚛️ ¡${enemy.name} ha sido alcanzado por el Pulso!`);
                    }
                }
            }
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (window.QuantumEngine && window.UniversalEngine) {
            window.QuantumBridge = new QuantumUniversalBridge(window.QuantumEngine, window.UniversalEngine);
            console.log("🌉 [System] Puente Cuántico-Universal enlazado y blindado.");
        }
    }, 500);
});