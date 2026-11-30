/**
 * CelestialCoupling.js - Acople Sol/Tierra/Luna/Singularidad → Zonas
 * v1.1 - Fase 0 (Universo Vivo) + Relatividad General
 *
 * APLICA:
 *   - Marea lunar (modula temperatura y densidad).
 *   - Relatividad de Schwarzschild (dilatación temporal).
 *   - Temperatura solar.
 *   - Fuerza gravitacional agregada (masa → curvatura).
 *
 * DILATACIÓN TEMPORAL:
 *   dτ = dt * √(1 - 2GM/(rc²))
 *   - Cerca de la singularidad: tiempo local se ralentiza.
 *   - Lejos: tiempo local ≈ tiempo universal.
 */

class CelestialCoupling {
    constructor() {
        // Constantes de juego (normalizadas para que sean visibles)
        this.G_game = 0.5;
        this.c_game = 10.0;  // "Velocidad de la luz" ajustada al juego

        // Posiciones de los cuerpos masivos (default)
        this.singularityPos = { x: 0, y: -600, z: 0 };
        this.miniSunPos = { x: 0, y: 1200, z: 0 };
        this.moonPos = { x: 0, y: 0, z: 150 }; // se actualiza con CelestialEngine

        // Masa de los cuerpos
        this.masses = {
            singularity: 150000,
            miniSun: 50000,
            moon: 100,
            earth: 1000
        };
    }

    update(dt) {
        // Sincronizar posiciones si los motores están disponibles
        if (window.CelestialEngine) {
            if (window.CelestialEngine.moon) {
                this.moonPos = {
                    x: window.CelestialEngine.moon.position.x,
                    y: window.CelestialEngine.moon.position.y,
                    z: window.CelestialEngine.moon.position.z
                };
            }
            if (window.CelestialEngine.sun) {
                // El sol de CelestialEngine no es la singularidad ni el mini-sol,
                // pero su posición influye en la temperatura.
            }
        }
        // Sincronizar singularidad si existe
        if (window.celestialCores) {
            for (const core of window.celestialCores) {
                if (core.type === 'black_hole') {
                    this.singularityPos = { x: core.x, y: core.y, z: core.z };
                }
                if (core.type === 'mini_sun') {
                    this.miniSunPos = { x: core.x, y: core.y, z: core.z };
                }
            }
        }
    }

    /**
     * Aplica efectos de marea, relatividad y temperatura a una zona.
     * Se llama desde ZoneEvolutionSystem una vez por segundo.
     */
    applyToZone(zone, dt) {
        // 1. Marea lunar (modula temperatura y densidad)
        const dxMoon = this.moonPos.x - zone.center.x;
        const dzMoon = this.moonPos.z - zone.center.z;
        const distMoon = Math.sqrt(dxMoon * dxMoon + dzMoon * dzMoon) || 1;
        const tide = Math.sin(distMoon * 0.1) * 0.5 + 0.5;
        zone.temperature += (tide - 0.5) * 0.1 * dt;
        zone.density = Math.min(1.0, Math.max(0.0, zone.density + (tide - 0.5) * 0.02 * dt));

        // 2. Temperatura solar (si está cerca del mini-sol o del sol)
        const dxSun = this.miniSunPos.x - zone.center.x;
        const dzSun = this.miniSunPos.z - zone.center.z;
        const distSun = Math.sqrt(dxSun * dxSun + dzSun * dzSun) || 1;
        const solarIntensity = Math.max(0, 1 - distSun / 500);
        zone.temperature += solarIntensity * 0.05 * dt;

        // 3. Relatividad: la zona envejece más lento cerca de la singularidad
        const dilation = this.getTimeDilation(zone);
        zone.localTime += dt * dilation;
    }

    /**
     * Calcula la dilatación temporal en una zona según la relatividad de Schwarzschild.
     * dτ = dt * √(1 - 2GM/(rc²))
     */
    getTimeDilation(zone) {
    // ✅ FIX S11: solo afecta si la zona está en 'depths'
    if (zone.layer !== 'depths') return 1.0;

    const dx = zone.center.x - this.singularityPos.x;
    const dz = zone.center.z - this.singularityPos.z;
    const dist = Math.sqrt(dx * dx + dz * dz) || 1;
    const rs = (2 * this.G_game * this.masses.singularity) / (this.c_game * this.c_game);
    if (dist <= rs) return 0.01;
    return Math.max(0.05, Math.sqrt(1 - rs / dist));
}

    /**
     * Devuelve la dilatación temporal del jugador (para el HUD y los enemigos).
     * Usa la posición del jugador.
     */
    getPlayerTimeDilation(playerPos) {
        if (!playerPos) return 1.0;

        // Capa 'depths': el jugador está en el subsuelo, cerca de la singularidad
        // Capa 'surface'/'sky': lejos, apenas afecta
        const dx = playerPos.x - this.singularityPos.x;
        const dz = playerPos.z - this.singularityPos.z;
        const dy = playerPos.y - this.singularityPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

        const rs = (2 * this.G_game * this.masses.singularity) / (this.c_game * this.c_game);
        if (dist <= rs) return 0.01;

        const factor = Math.sqrt(1 - rs / dist);
        return Math.max(0.05, factor);
    }

    /**
     * Devuelve la deformación del espacio-tiempo (para el shader de malla, futuro).
     * No implementado aún, pero reservado.
     */
    getSpacetimeCurvature(position) {
        return { curvature: 0.0 }; // TODO Fase 0.4
    }
}

window.CelestialCoupling = new CelestialCoupling();