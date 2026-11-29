/**
 * SkyManager.js - Gestor Centralizado de Cielo, Niebla e Iluminación Ambiental
 * v1.0 - Sprint 1
 *
 * RESPONSABILIDAD ÚNICA:
 *   Ser el ÚNICO punto que modifica scene.background, scene.fog y scene.backgroundIntensity.
 *   WorldClock, ClimateSystem y game.js le envían "intenciones" (color, niebla, hora),
 *   SkyManager resuelve el conflicto por prioridad y aplica el resultado final.
 *
 * PRIORIDADES:
 *   1 (más alta): Blood Moon      -> override total (rojo)
 *   2:            Weather (thunder, snow, rain) -> modula sobre el color del día
 *   3:            Time of day (dawn/day/dusk/night) -> base
 *
 * NOTA: usa un CanvasTexture de 1x1 porque Three.js r128 NO permite asignar un
 *       THREE.Color directamente a scene.background sin perder el horizonte.
 *       Regenerar el canvas es O(1) y barato.
 */

class SkyManager {
    constructor() {
        this.scene = null;
        this.dirLight = null;
        this.hemiLight = null;
        this.initialized = false;

        // Estado actual aplicado (para evitar re-renderizar si no cambia)
        this._applied = {
            skyHex: 0x87ceeb,
            fogHex: 0x87ceeb,
            fogNear: 22,
            fogFar: 95,
            lightIntensity: 1.5,
            lightHex: 0xffffff,
            hemiIntensity: 0.6
        };

        // Estado objetivo (lo que piden los sistemas)
        this._target = { ...this._applied };

        // Canvas 1x1 reutilizable para el skybox
        this._skyCanvas = document.createElement('canvas');
        this._skyCanvas.width = 1;
        this._skyCanvas.height = 1;
        this._skyCtx = this._skyCanvas.getContext('2d');
        this._skyTexture = new THREE.CanvasTexture(this._skyCanvas);
        this._skyTexture.magFilter = THREE.LinearFilter;
        this._skyTexture.minFilter = THREE.LinearFilter;

        // Estado de la Luna de Sangre
        this._bloodMoonActive = false;
        this._bloodMoonTimer = 0;
        this._bloodMoonDuration = 60;
    }

    /**
     * Inicializa el manager con la escena y las luces.
     * Debe llamarse desde game.js DESPUÉS de crear scene, dirLight y hemiLight.
     */
    init(scene, dirLight, hemiLight) {
        if (this.initialized) return;
        this.scene = scene;
        this.dirLight = dirLight;
        this.hemiLight = hemiLight;

        // Asignar el skybox basado en canvas
        this.scene.background = this._skyTexture;
        this._paintSky(this._applied.skyHex);

        // Forzar que scene.fog sea FogExp2 (para tener .density consistente)
        // Si ya existe un Fog lineal, lo reemplazamos.
        if (this.scene.fog && this.scene.fog.isFog) {
            console.warn('⚠️ [SkyManager] Reemplazando THREE.Fog lineal por FogExp2 (necesario para .density).');
        }
        this.scene.fog = new THREE.FogExp2(this._applied.fogHex, 0.015);

        this.initialized = true;
        console.log('🌅 [SkyManager] Cielo, niebla e iluminación centralizados.');
    }

    /**
     * Pinta un canvas 1x1 con el color de cielo indicado.
     */
    _paintSky(hex) {
        const c = '#' + hex.toString(16).padStart(6, '0');
        this._skyCtx.fillStyle = c;
        this._skyCtx.fillRect(0, 0, 1, 1);
        this._skyTexture.needsUpdate = true;
    }

    /**
     * Solicita un color de cielo + niebla. Se aplicará suavemente en update().
     * @param {number} skyHex  - color de fondo en formato hex (0xRRGGBB)
     * @param {number} fogHex  - color de la niebla
     * @param {number} fogDensity - densidad FogExp2 (0.005 = clara, 0.08 = densa)
     */
    requestSkyAndFog(skyHex, fogHex, fogDensity = 0.015) {
        this._target.skyHex = skyHex;
        this._target.fogHex = fogHex;
        this._target.fogDensity = fogDensity;
    }

    /**
     * Solicita intensidad y color de la luz direccional + ambiental.
     */
    requestLighting(lightIntensity, lightHex, hemiIntensity) {
        this._target.lightIntensity = lightIntensity;
        this._target.lightHex = lightHex;
        this._target.hemiIntensity = hemiIntensity;
    }

    /**
     * Solicita la posición del sol (o luna) en la escena.
     */
    requestSunPosition(x, y, z) {
        if (!this.dirLight) return;
        this.dirLight.position.set(x, y, z);
    }

    /**
     * Activa la Luna de Sangre (override total durante N segundos).
     */
    triggerBloodMoon(durationSeconds = 60) {
        this._bloodMoonActive = true;
        this._bloodMoonTimer = durationSeconds;
        this._bloodMoonDuration = durationSeconds;

        // Override inmediato
        this.requestSkyAndFog(0x220000, 0x110000, 0.12);
        this.requestLighting(0.5, 0xff2200, 0.3);
        console.log('🩸 [SkyManager] Luna de Sangre activada.');
    }

    /**
     * Fuerza el fin de la Luna de Sangre (útil si el jugador muere o cambia de capa).
     */
    endBloodMoon() {
        if (!this._bloodMoonActive) return;
        this._bloodMoonActive = false;
        this._bloodMoonTimer = 0;
        console.log('🌅 [SkyManager] Luna de Sangre terminada.');
    }

    isBloodMoonActive() {
        return this._bloodMoonActive;
    }

    /**
     * Llamar UNA VEZ por frame desde el loop de game.js.
     * Aplica los cambios pendientes con interpolación suave.
     */
    update(dt) {
        if (!this.initialized) return;

        // Gestión del timer de Luna de Sangre
        if (this._bloodMoonActive) {
            this._bloodMoonTimer -= dt;
            if (this._bloodMoonTimer <= 0) {
                this.endBloodMoon();
            }
        }

        const k = Math.min(1, dt * 2.0); // factor de suavizado

        // --- Color de cielo (interpolar en RGB) ---
        const sky = this._applied.skyHex;
        const skyR = (sky >> 16) & 0xff;
        const skyG = (sky >> 8) & 0xff;
        const skyB = sky & 0xff;

        const tSky = this._target.skyHex;
        const tR = (tSky >> 16) & 0xff;
        const tG = (tSky >> 8) & 0xff;
        const tB = tSky & 0xff;

        const nR = Math.round(skyR + (tR - skyR) * k);
        const nG = Math.round(skyG + (tG - skyG) * k);
        const nB = Math.round(skyB + (tB - skyB) * k);
        const newSkyHex = (nR << 16) | (nG << 8) | nB;

        if (newSkyHex !== this._applied.skyHex) {
            this._applied.skyHex = newSkyHex;
            this._paintSky(newSkyHex);
        }

        // --- Color de niebla ---
        if (this.scene.fog) {
            const fog = this._applied.fogHex;
            const fR = (fog >> 16) & 0xff;
            const fG = (fog >> 8) & 0xff;
            const fB = fog & 0xff;

            const tFog = this._target.fogHex;
            const tFR = (tFog >> 16) & 0xff;
            const tFG = (tFog >> 8) & 0xff;
            const tFB = tFog & 0xff;

            const nFR = Math.round(fR + (tFR - fR) * k);
            const nFG = Math.round(fG + (tFG - fG) * k);
            const nFB = Math.round(fB + (tFB - fB) * k);
            const newFogHex = (nFR << 16) | (nFG << 8) | nFB;

            if (newFogHex !== this._applied.fogHex) {
                this._applied.fogHex = newFogHex;
                this.scene.fog.color.setHex(newFogHex);
            }

            // Densidad de niebla (FogExp2.density)
            if (typeof this.scene.fog.density === 'number') {
                const targetDensity = this._target.fogDensity ?? 0.015;
                this.scene.fog.density += (targetDensity - this.scene.fog.density) * k;
            }
        }

        // --- Luces ---
        if (this.dirLight) {
            this.dirLight.intensity += (this._target.lightIntensity - this.dirLight.intensity) * k;

            // Interpolar color de luz
            const cur = this.dirLight.color.getHex();
            const tgt = this._target.lightHex;
            const cR = (cur >> 16) & 0xff, cG = (cur >> 8) & 0xff, cB = cur & 0xff;
            const tR2 = (tgt >> 16) & 0xff, tG2 = (tgt >> 8) & 0xff, tB2 = tgt & 0xff;
            const nR2 = Math.round(cR + (tR2 - cR) * k);
            const nG2 = Math.round(cG + (tG2 - cG) * k);
            const nB2 = Math.round(cB + (tB2 - cB) * k);
            this.dirLight.color.setHex((nR2 << 16) | (nG2 << 8) | nB2);
        }

        if (this.hemiLight) {
            this.hemiLight.intensity += (this._target.hemiIntensity - this.hemiLight.intensity) * k;
        }
    }
}

window.SkyMgr = new SkyManager();