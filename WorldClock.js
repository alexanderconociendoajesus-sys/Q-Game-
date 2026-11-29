/**
 * WorldClock.js - Ciclo Día/Noche e Iluminación Cinemática (TotK Style)
 * v2.0 - Sprint 1: delegado a SkyManager
 *
 * RESPONSABILIDAD:
 *   - Avanzar el tiempo del mundo.
 *   - Calcular el estado de iluminación objetivo (colores, intensidades, posición del sol).
 *   - Solicitar esos valores a SkyManager.
 *   - Disparar eventos (Blood Moon, cambio de día).
 *
 * NO toca directamente scene.background ni scene.fog.
 */

class WorldClock {
    constructor() {
        this.time = 8.0;
        this.dayDuration = 240; // 4 minutos = 1 día completo
        this.day = 1;
        this.isBloodMoon = false;

        // Paleta de colores (TotK) en formato hex entero para pasar a SkyManager
        this.colors = {
            dawnSky:   0xffb347,
            daySky:    0x87ceeb,
            duskSky:   0xff6b6b,
            nightSky:  0x0a0a1a,
            bloodSky:  0x220000,

            dawnFog:   0xffb347,
            dayFog:    0x87ceeb,
            duskFog:   0xff6b6b,
            nightFog:  0x050510,
            bloodFog:  0x110000,

            dayLight:  0xfff5d6,
            nightLight:0x334488,
            bloodLight:0xff2200
        };
    }

    init(scene, dirLight, hemiLight) {
        // Ya no guardamos scene/dirLight/hemiLight: SkyManager los tiene.
        // Solo verificamos que SkyManager esté listo.
        if (!window.SkyMgr || !window.SkyMgr.initialized) {
            console.warn('⚠️ [WorldClock] SkyManager no inicializado. Asegúrate de llamar a SkyMgr.init() antes.');
        }
        console.log('⏰ [WorldClock] Ciclo día/noche iniciado (delegado a SkyManager).');
    }

    update(dt, playerGroup) {
        // ⚠️ ANTES: si isBloodMoon, return; → congelaba el tiempo 60s.
        // AHORA: el tiempo avanza SIEMPRE, pero la iluminación la controla SkyManager.
        this.time += (24 / this.dayDuration) * dt;
        if (this.time >= 24) {
            this.time -= 24;
            this.day++;
        }

        this.updateLighting();
        this.checkBloodMoon();
    }

    updateLighting() {
        // Si SkyManager ya tiene una Luna de Sangre activa, no pisar sus colores.
        if (window.SkyMgr && window.SkyMgr.isBloodMoonActive()) return;

        const sunAngle = ((this.time - 6) / 24) * Math.PI * 2;
        const sunHeight = Math.sin(sunAngle);

        // Delegar posición del sol/luna
        if (window.SkyMgr) {
            window.SkyMgr.requestSunPosition(
                Math.cos(sunAngle) * 100,
                sunHeight * 100,
                20
            );
        }

        let skyHex, fogHex, fogDensity, lightIntensity, lightHex, hemiIntensity;

        // ☀️ DÍA (8 a 16)
        if (this.time > 8 && this.time < 16) {
            skyHex = this.colors.daySky;
            fogHex = this.colors.dayFog;
            fogDensity = 0.015;
            lightIntensity = 1.2;
            lightHex = this.colors.dayLight;
            hemiIntensity = 0.6;
        }
        // 🌅 AMANECER (5 a 8)
        else if (this.time >= 5 && this.time <= 8) {
            const t = (this.time - 5) / 3;
            skyHex = this._lerpHex(this.colors.dawnSky, this.colors.daySky, t);
            fogHex = this._lerpHex(this.colors.dawnFog, this.colors.dayFog, t);
            fogDensity = 0.018;
            lightIntensity = 0.3 + 0.9 * t;
            lightHex = this._lerpHex(this.colors.dawnSky, this.colors.dayLight, t);
            hemiIntensity = 0.3 + 0.3 * t;
        }
        // 🌇 ATARDECER (16 a 19)
        else if (this.time > 16 && this.time <= 19) {
            const t = (this.time - 16) / 3;
            skyHex = this._lerpHex(this.colors.daySky, this.colors.duskSky, t);
            fogHex = this._lerpHex(this.colors.dayFog, this.colors.duskFog, t);
            fogDensity = 0.018;
            lightIntensity = 1.2 - 0.8 * t;
            lightHex = this._lerpHex(this.colors.dayLight, this.colors.duskSky, t);
            hemiIntensity = 0.6 - 0.2 * t;
        }
        // 🌙 NOCHE (19 a 5)
        else {
            skyHex = this.colors.nightSky;
            fogHex = this.colors.nightFog;
            fogDensity = 0.06;
            lightIntensity = 0.15;
            lightHex = this.colors.nightLight;
            hemiIntensity = 0.1;
        }

        if (window.SkyMgr) {
            window.SkyMgr.requestSkyAndFog(skyHex, fogHex, fogDensity);
            window.SkyMgr.requestLighting(lightIntensity, lightHex, hemiIntensity);
        }
    }

    /**
     * Interpolación lineal entre dos colores hex.
     */
    _lerpHex(hexA, hexB, t) {
        t = Math.max(0, Math.min(1, t));
        const aR = (hexA >> 16) & 0xff, aG = (hexA >> 8) & 0xff, aB = hexA & 0xff;
        const bR = (hexB >> 16) & 0xff, bG = (hexB >> 8) & 0xff, bB = hexB & 0xff;
        const r = Math.round(aR + (bR - aR) * t);
        const g = Math.round(aG + (bG - aG) * t);
        const b = Math.round(aB + (bB - aB) * t);
        return (r << 16) | (g << 8) | b;
    }

    checkBloodMoon() {
        // Evitar triggers dobles: comprobar también SkyManager.
        if (this.time >= 0 && this.time < 0.1 && this.day % 3 === 0
            && !this.isBloodMoon
            && !(window.SkyMgr && window.SkyMgr.isBloodMoonActive())) {
            this.triggerBloodMoon();
        }
    }

    triggerBloodMoon() {
        this.isBloodMoon = true;

        if (window.SkyMgr) {
            window.SkyMgr.triggerBloodMoon(60);
        }

        if (window.ClimateMgr && typeof window.ClimateMgr.showWeatherBanner === 'function') {
            window.ClimateMgr.showWeatherBanner("🌑 LA LUNA DE SANGRE HA DESPERTADO");
        }
        if (typeof spawnBloodMoonEnemies === 'function') spawnBloodMoonEnemies();

        // Timer de seguridad (SkyManager también lo gestiona, pero por si acaso).
        clearTimeout(this._bloodMoonTimeout);
        this._bloodMoonTimeout = setTimeout(() => this.endBloodMoon(), 61000);
    }

    endBloodMoon() {
        if (!this.isBloodMoon) return;
        this.isBloodMoon = false;
        if (typeof showToast === 'function') showToast("El sol vuelve a salir...");
        if (typeof clearBloodMoonEnemies === 'function') clearBloodMoonEnemies();
    }
}

window.ClockMgr = new WorldClock();