/**
 * ClimateSystem.js - Sistema de Clima Dinámico y Mecánicas TotK (Viento, Frío, Calor)
 * v2.0 - Sprint 1: delegado a SkyManager
 */

class ClimateSystem {
    constructor() {
        this.currentWeather = 'clear';
        this.temperatureState = 'normal';
        this.windSpeed = 2.0;
        this.windDirection = new THREE.Vector3(1, 0, 0.5).normalize();

        this.weatherTimer = 0;
        this.weatherDuration = 45;
        this.particles = null;
        this.particleCount = 400;
        this.lightningTimer = 3.0;
        this.flashActiveTimer = 0;

        // Colores objetivo (se envían a SkyManager; NO se aplican a scene.fog directamente)
        this._targetSkyHex = 0x87ceeb;
        this._targetFogHex = 0x87ceeb;
        this._targetFogDensity = 0.015;
        this._targetLightIntensity = 1.1;
        this._targetHemiIntensity = 0.6;

        this.currentBiome = 'plains';
        this._lightningActive = false;
    }

    init() {
        console.log("🌦️ [ClimateSystem] Clima avanzado TotK (Viento, Frío, Calor) activado.");
        this.createClimateHUD();
        this.createWeatherBanner();
        setTimeout(() => this.cycleWeather(null, null), 2000);
    }

    createClimateHUD() {
        const hudTop = document.getElementById('hud-top');
        if (!hudTop || document.getElementById('hud-weather')) return;

        const weatherDiv = document.createElement('div');
        weatherDiv.id = 'hud-weather';
        weatherDiv.style.cssText = `
            background: rgba(13, 17, 23, 0.85);
            border: 1px solid rgba(138, 211, 204, 0.5);
            color: #8AD3CC;
            padding: 2px 8px;
            border-radius: 4px;
            font-family: 'Cinzel', serif;
            font-size: 10px;
            font-weight: 700;
            box-shadow: 0 0 5px rgba(138, 211, 204, 0.2);
            margin-top: 2px;
            width: fit-content;
        `;
        weatherDiv.innerHTML = `<span id="weather-name" style="color:#fff;">☀️</span> | <span id="temp-status">Normal 🍃</span>`;

        const leftGroup = hudTop.querySelector('.hud-group-left');
        if (leftGroup) leftGroup.appendChild(weatherDiv);
    }

    createWeatherBanner() {
        if (document.getElementById('weather-banner')) return;
        const banner = document.createElement('div');
        banner.id = 'weather-banner';
        document.body.appendChild(banner);
    }

    showWeatherBanner(text) {
    const banner = document.getElementById('weather-banner');
    if (!banner) return;
    
    // ✅ FIX: Cancelar el temporizador anterior si existe
    if (this._bannerTimeout) clearTimeout(this._bannerTimeout);
    
    banner.textContent = text;
    banner.classList.add('show');
    
    // ✅ FIX: Ocultar estrictamente después de 4 segundos
    this._bannerTimeout = setTimeout(() => {
        banner.classList.remove('show');
    }, 4000);
}

    ensureParticles(scene) {
        if (!scene || this.particles) return;

        const positions = new Float32Array(this.particleCount * 3);
        for (let i = 0; i < this.particleCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 50;
            positions[i * 3 + 1] = Math.random() * 20;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 50;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const mat = new THREE.PointsMaterial({
            color: 0x93c5fd,
            size: 0.28,
            transparent: true,
            opacity: 0.8
        });

        this.particles = new THREE.Points(geo, mat);
        this.particles.visible = false;
        scene.add(this.particles);
    }

    updateParticles(dt, playerPos, scene) {
        this.ensureParticles(scene);
        if (!this.particles || !playerPos) return;

        const showParticles = (this.currentWeather === 'rain' || this.currentWeather === 'snow'
            || this.currentWeather === 'thunder' || this.currentWeather === 'breeze');
        this.particles.visible = showParticles;
        if (!showParticles) return;

        const isSnow = (this.currentWeather === 'snow');
        const isBreeze = (this.currentWeather === 'breeze');

        this.particles.material.color.setHex(isSnow ? 0xf8fafc : (isBreeze ? 0xfef08a : 0x60a5fa));
        this.particles.material.size = isSnow ? 0.35 : (isBreeze ? 0.2 : 0.25);

        const posAttr = this.particles.geometry.getAttribute('position');
        const fallSpeed = isSnow ? 3.5 : (isBreeze ? 1.0 : 18.0);

        for (let i = 0; i < this.particleCount; i++) {
            let x = posAttr.getX(i) + this.windDirection.x * this.windSpeed * dt;
            let y = posAttr.getY(i) - fallSpeed * dt;
            let z = posAttr.getZ(i) + this.windDirection.z * this.windSpeed * dt;

            if (isBreeze) {
                x += Math.sin(performance.now() * 0.003 + i) * 0.05;
                y += Math.cos(performance.now() * 0.002 + i) * 0.02;
            } else if (isSnow) {
                x += Math.sin(performance.now() * 0.002 + i) * 0.02;
            }

            if (y < playerPos.y - 4 || Math.abs(x - playerPos.x) > 30 || Math.abs(z - playerPos.z) > 30) {
                x = playerPos.x + (Math.random() - 0.5) * 45;
                y = playerPos.y + 12 + Math.random() * 8;
                z = playerPos.z + (Math.random() - 0.5) * 45;
            }
            posAttr.setXYZ(i, x, y, z);
        }
        posAttr.needsUpdate = true;
    }

    updateLightning(dt, dirLight) {
        // El relámpago ahora modula SkyManager (no dirLight directo).
        if (!dirLight) return;
        if (this.flashActiveTimer > 0) {
            this.flashActiveTimer -= dt;
            if (this.flashActiveTimer <= 0) {
                this._lightningActive = false;
            }
            return;
        }

        if (this.currentWeather === 'thunder') {
            this.lightningTimer -= dt;
            if (this.lightningTimer <= 0) {
                this.lightningTimer = 2.0 + Math.random() * 5.0;
                this.flashActiveTimer = 0.12;
                this._lightningActive = true;
                if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('thunder');
            }
        }
    }

    update(dt, playerPos, scene, dirLight) {
    this.weatherTimer += dt;

    if (playerPos && typeof currentLayer !== 'undefined' && currentLayer === 'surface') {
        this.detectBiome(playerPos.x, playerPos.z);
    }

    // ✅ FIX S2: si AtmosPhysics controla, no rotar clima aleatoriamente
    if (!this._atmosControlled && this.weatherTimer >= this.weatherDuration) {
        this.weatherTimer = 0;
        this.cycleWeather(scene, dirLight);
    }

    this.updateParticles(dt, playerPos, scene);
    this.updateLightning(dt, dirLight);
    

        // Mecánica de Frío/Calor (solo si no hay luna de sangre)
        if (playerPos && typeof player !== 'undefined' && typeof damagePlayer === 'function') {
            if (!window.SkyMgr || !window.SkyMgr.isBloodMoonActive()) {
                if (this.temperatureState === 'cold' && Math.random() < 0.02) {
                    damagePlayer(1, "❄️ El frío extremo te debilita...");
                } else if (this.temperatureState === 'hot' && Math.random() < 0.02) {
                    damagePlayer(1, "🔥 El calor sofocante te agota...");
                }
            }
        }

        // Delegar todo el tema visual a SkyManager
        if (window.SkyMgr && !window.SkyMgr.isBloodMoonActive()) {
            // Si hay relámpago activo, subir intensidad temporalmente
            let intensity = this._targetLightIntensity;
            if (this._lightningActive) intensity = 2.6;

            window.SkyMgr.requestSkyAndFog(
                this._targetSkyHex,
                this._targetFogHex,
                this._targetFogDensity
            );
            window.SkyMgr.requestLighting(
                intensity,
                0xffffff, // El clima no modula color de luz (lo hace WorldClock)
                this._targetHemiIntensity
            );
        }
    }

    detectBiome(x, z) {
        if (x < -90 && z < -90) {
            this.currentBiome = 'snow';
            this.temperatureState = 'cold';
        } else if (x > 90 && z < -50) {
            this.currentBiome = 'volcano';
            this.temperatureState = 'hot';
        } else {
            this.currentBiome = 'plains';
            this.temperatureState = 'normal';
        }
        this.updateTempUI();
    }

    cycleWeather(scene, dirLight) {
    // ✅ FIX S2 REAL: si AtmosPhysics controla, nunca rotar clima aleatoriamente
    if (this._atmosControlled) return;
    // ... resto igual

        let weathers = ['clear', 'breeze', 'rain', 'thunder', 'snow'];
        let weights = [0.35, 0.25, 0.2, 0.1, 0.1];

        if (this.currentBiome === 'snow') {
            weathers = ['snow', 'breeze', 'clear'];
            weights = [0.7, 0.2, 0.1];
            this.weatherDuration = 120 + Math.random() * 60;
        } else if (this.currentBiome === 'volcano') {
            weathers = ['clear'];
            weights = [1.0];
            this.weatherDuration = 180;
        } else {
            this.weatherDuration = 60 + Math.random() * 60;
        }

        let randomVal = Math.random();
        let cumulative = 0;
        let nextWeather = 'clear';

        for (let i = 0; i < weathers.length; i++) {
            cumulative += weights[i];
            if (randomVal <= cumulative) {
                nextWeather = weathers[i];
                break;
            }
        }

        if (nextWeather === this.currentWeather) {
            nextWeather = weathers[(weathers.indexOf(this.currentWeather) + 1) % weathers.length];
        }

        this.currentWeather = nextWeather;
        this.windSpeed = 1.0 + Math.random() * 4.0;
        this.windDirection.set(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();

        this.setTargetVisuals();
        this.updateWeatherUI();
    }

    setTargetVisuals() {
        // Solo ACTUALIZA los valores objetivo. SkyManager los aplicará suavemente.
        if (this.currentWeather === 'thunder') {
            this._targetSkyHex = 0x2a2e35;
            this._targetFogHex = 0x2a2e35;
            this._targetFogDensity = 0.025;
            this._targetLightIntensity = 0.55;
            this._targetHemiIntensity = 0.3;
            if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.updateWeatherAmbient('thunder');
            this.showWeatherBanner("⛈️ Tormenta eléctrica en Hyrule");
        } else if (this.currentWeather === 'snow') {
            this._targetSkyHex = 0xcbd5e1;
            this._targetFogHex = 0xcbd5e1;
            this._targetFogDensity = 0.022;
            this._targetLightIntensity = 0.9;
            this._targetHemiIntensity = 0.5;
            if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.updateWeatherAmbient('snow');
            this.showWeatherBanner("❄️ Ventisca helada (¡Cuidado con el frío!)");
        } else if (this.currentWeather === 'rain') {
            this._targetSkyHex = 0x64748b;
            this._targetFogHex = 0x64748b;
            this._targetFogDensity = 0.022;
            this._targetLightIntensity = 0.75;
            this._targetHemiIntensity = 0.4;
            if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.updateWeatherAmbient('rain');
            this.showWeatherBanner("🌧️ Lluvia intensa");
        } else if (this.currentWeather === 'breeze') {
            this._targetSkyHex = 0x93c5fd;
            this._targetFogHex = 0x93c5fd;
            this._targetFogDensity = 0.014;
            this._targetLightIntensity = 1.2;
            this._targetHemiIntensity = 0.6;
            if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.updateWeatherAmbient('clear');
            this.showWeatherBanner("🍃 Brisa suave recorriendo los campos");
        } else {
            this._targetSkyHex = 0x87ceeb;
            this._targetFogHex = 0x87ceeb;
            this._targetFogDensity = 0.015;
            this._targetLightIntensity = 1.1;
            this._targetHemiIntensity = 0.6;
            if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.updateWeatherAmbient('clear');
            this.showWeatherBanner("☀️ Día despejado y radiante");
        }
    }

    updateWeatherUI() {
        const el = document.getElementById('weather-name');
        if (!el) return;
        switch (this.currentWeather) {
            case 'clear': el.textContent = '☀️'; break;
            case 'rain': el.textContent = '🌧️'; break;
            case 'thunder': el.textContent = '⚡'; break;
            case 'snow': el.textContent = '❄️'; break;
            case 'breeze': el.textContent = '🍃'; break;
        }
    }

    updateTempUI() {
        const el = document.getElementById('temp-status');
        if (!el) return;
        if (this.temperatureState === 'cold') {
            el.textContent = 'Frío ❄️';
            el.style.color = '#38bdf8';
        } else if (this.temperatureState === 'hot') {
            el.textContent = 'Calor 🔥';
            el.style.color = '#f97316';
        } else {
            el.textContent = 'Normal 🍃';
            el.style.color = '#8AD3CC';
        }
    }
}

window.ClimateMgr = new ClimateSystem();