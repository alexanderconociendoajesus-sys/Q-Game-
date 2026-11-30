/**
 * SkyIslandsSystem.js - Islas celestes visibles desde el suelo
 * v1.0 - Inspirado en las islas del cielo de TotK
 *
 * CONCEPTO:
 *  - Genera 5-7 islas flotantes en el cielo a alta altitud (Y > 100).
 *  - Son visibles desde la superficie como siluetas en el cielo.
 *  - Cuando el jugador entra a la capa 'sky', las islas "cercanas" se materializan
 *    con chunks reales.
 *  - Coste: ~7 draw calls + 1 CanvasTexture para "nubes" estáticas.
 */

class SkyIslandsSystem {
    constructor() {
        this.group = null;
        this.islands = [];
        this.initialized = false;
    }

    init(scene) {
        if (!scene || this.initialized) return;
        this.group = new THREE.Group();
        this.group.name = 'skyIslands';
        scene.add(this.group);

        this._buildSkyIslands();
        this.initialized = true;
        console.log('☁️ [SkyIslands] Islas celestes visibles desde el suelo.');
    }

    _buildSkyIslands() {
        // Datos de las islas (coordenadas basadas en hyrule_totk_map.js capa 'sky')
        const islands = [
            { x: -80, z: -150, y: 180, radius: 15, name: 'Islas de Hebra' },
            { x: 0, z: 0, y: 220, radius: 20, name: 'Santuario Solar' },
            { x: 140, z: -100, y: 160, radius: 12, name: 'Islas del Trueno' },
            { x: 200, z: 80, y: 200, radius: 18, name: 'Islas de Lanayru' },
            { x: 80, z: 220, y: 170, radius: 14, name: 'Islas del Sur' }
        ];

        islands.forEach((isl, idx) => {
            const islandGroup = new THREE.Group();

            // 1. Base rocosa (cono invertido — como en TotK)
            const baseGeo = new THREE.ConeGeometry(isl.radius, isl.radius * 1.5, 6);
            const baseMat = new THREE.MeshLambertMaterial({
                color: 0x8b6f47,
                flatShading: true
            });
            const base = new THREE.Mesh(baseGeo, baseMat);
            base.rotation.x = Math.PI; // Cono invertido (la punta hacia abajo)
            base.position.y = -isl.radius * 0.75;
            islandGroup.add(base);

            // 2. Superficie verde (cilindro plano en la cima)
            const surfaceGeo = new THREE.CylinderGeometry(isl.radius, isl.radius * 0.9, 2, 6);
            const surfaceMat = new THREE.MeshLambertMaterial({
                color: 0x4a7c4e,
                flatShading: true
            });
            const surface = new THREE.Mesh(surfaceGeo, surfaceMat);
            surface.position.y = 0.5;
            islandGroup.add(surface);

            // 3. Árbol o estructura fake (cono pequeño)
            const treeGeo = new THREE.ConeGeometry(isl.radius * 0.3, isl.radius * 0.8, 5);
            const treeMat = new THREE.MeshLambertMaterial({ color: 0x2d6a4f });
            const tree = new THREE.Mesh(treeGeo, treeMat);
            tree.position.y = isl.radius * 0.6;
            islandGroup.add(tree);

            islandGroup.position.set(isl.x, isl.y, isl.z);
            islandGroup.userData = { name: isl.name, index: idx };

            this.group.add(islandGroup);
            this.islands.push({
                mesh: islandGroup,
                x: isl.x, z: isl.z, y: isl.y,
                radius: isl.radius,
                name: isl.name
            });
        });
    }

    /**
     * Anima las islas para que "floten" ligeramente.
     */
    update(dt) {
        if (!this.initialized) return;
        const now = performance.now() * 0.0005;
        this.islands.forEach((isl, i) => {
            isl.mesh.position.y = isl.y + Math.sin(now + i) * 0.5;
            isl.mesh.rotation.y += dt * 0.02;
        });
    }
}

window.SkyIslands = new SkyIslandsSystem();