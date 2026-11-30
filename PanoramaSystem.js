/**
 * PanoramaSystem.js - Modo vista panorámica (estilo TotK desde un punto alto)
 * v1.0
 *
 * CONCEPTO:
 *  - Si el jugador está en Y > 30 (colina/montaña), activa "modo vista".
 *  - La cámara ve MÁS LEJOS (far plane ampliado).
 *  - La niebla se reduce (más visibilidad).
 *  - Se muestran marcadores de destinos lejanos.
 *  - Al bajar (Y < 20), se desactiva.
 */

class PanoramaSystem {
    constructor() {
        this.initialized = false;
        this.isActive = false;
        this.originalFar = 220;
        this.originalFogDensity = 0.015;
        this.highAltitudeThreshold = 30;
        this.lowAltitudeThreshold = 20;
        this.hudElement = null;
    }

    init(scene, camera, skyMgr) {
        if (this.initialized) return;
        this.scene = scene;
        this.camera = camera;
        this.skyMgr = skyMgr;
        this.originalFar = camera.far;
        this._createHUD();
        this.initialized = true;
        console.log('🏔️ [PanoramaSystem] Vista panorámica lista.');
    }

    _createHUD() {
        if (document.getElementById('panorama-hud')) return;
        const hud = document.createElement('div');
        hud.id = 'panorama-hud';
        hud.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            pointer-events: none;
            z-index: 20;
            opacity: 0;
            transition: opacity 0.6s ease;
            color: #e6edf3;
            font-family: 'Cinzel', serif;
            text-align: center;
            text-shadow: 0 0 10px rgba(0,0,0,0.8);
        `;
        hud.innerHTML = `
            <div style="font-size: 11px; letter-spacing: 4px; color: #8AD3CC; margin-bottom: 4px;">VISTA PANORÁMICA</div>
            <div style="font-size: 24px; font-weight: 700; margin-bottom: 12px;">Hyrule te observa</div>
            <div id="panorama-targets" style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;"></div>
        `;
        document.body.appendChild(hud);
        this.hudElement = hud;
    }

    _updateHUD(targets) {
        if (!this.hudElement) return;
        const targetsEl = document.getElementById('panorama-targets');
        if (!targetsEl) return;

        targetsEl.innerHTML = targets.slice(0, 5).map(t => `
            <div style="
                background: rgba(13, 17, 23, 0.85);
                border: 1px solid #8AD3CC;
                border-radius: 6px;
                padding: 4px 10px;
                font-size: 10px;
                color: #8AD3CC;
                font-family: 'Rajdhani', sans-serif;
            ">📍 ${t.name} (${Math.round(t.dist)}m)</div>
        `).join('');
    }

    update(playerPos, currentLayer) {
        if (!this.initialized || !playerPos) return;
        if (currentLayer !== 'surface') {
            // Solo activo en superficie
            if (this.isActive) this._deactivate();
            return;
        }

        const altitude = playerPos.y;

        // Activar
        if (!this.isActive && altitude > this.highAltitudeThreshold) {
            this._activate();
        }
        // Desactivar
        else if (this.isActive && altitude < this.lowAltitudeThreshold) {
            this._deactivate();
        }

        // Actualizar HUD si está activo
        if (this.isActive) {
            const targets = this._findNearestRegions(playerPos);
            this._updateHUD(targets);
        }
    }

    _findNearestRegions(playerPos) {
        // Buscar regiones en el mapa a una distancia de 100-400 unidades
        if (typeof HYRULE_TOTK_MAP === 'undefined') return [];
        const regions = HYRULE_TOTK_MAP.surface?.regions || [];
        const result = [];

        regions.forEach(region => {
            const wx = (region.rx - 0.5) * 960;
            const wz = (region.ry - 0.5) * 960;
            const dx = wx - playerPos.x;
            const dz = wz - playerPos.z;
            const dist = Math.sqrt(dx * dx + dz * dz);
            if (dist > 80 && dist < 500) {
                result.push({ name: region.name, dist, x: wx, z: wz });
            }
        });

        result.sort((a, b) => a.dist - b.dist);
        return result;
    }

    _activate() {
        this.isActive = true;
        // Ampliar far plane
        if (this.camera) {
            this.camera.far = 800;
            this.camera.updateProjectionMatrix();
        }
        // Reducir niebla
        if (this.skyMgr && this.skyMgr._target) {
            this.skyMgr._target.fogDensity = 0.008;
        }
        // Mostrar HUD
        if (this.hudElement) this.hudElement.style.opacity = 1;
        console.log('🏔️ [Panorama] Modo vista ACTIVADO');
    }

    _deactivate() {
        this.isActive = false;
        if (this.camera) {
            this.camera.far = this.originalFar;
            this.camera.updateProjectionMatrix();
        }
        if (this.skyMgr && this.skyMgr._target) {
            this.skyMgr._target.fogDensity = this.originalFogDensity;
        }
        if (this.hudElement) this.hudElement.style.opacity = 0;
        console.log('🏔️ [Panorama] Modo vista DESACTIVADO');
    }
}

window.Panorama = new PanoramaSystem();