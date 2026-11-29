/**
 * ObserverBridge.js - Puente Sensorial y Físicas de Acoplamiento
 * v1.1 - Sprint 7.1: Gravedad del terreno, Interacción con el jugador y Enjambre.
 */

class ObserverBridge {
    constructor() {
        this.instancedMesh = null;
        this.dummyObject = new THREE.Object3D();
        this.maxInstances = 1500;
        this.sensoryRadius = 80.0;
        
        this.colors = {
            lowMass: new THREE.Color(0x38bdf8),   // Azul
            midMass: new THREE.Color(0xa855f7),   // Púrpura
            highMass: new THREE.Color(0xff3344)   // Rojo
        };
    }

    init(scene) {
        if (!scene) return;

        const geometry = new THREE.OctahedronGeometry(0.4, 0);
        const material = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0x00ffcc,
            emissiveIntensity: 0.8,
            transparent: true,
            opacity: 0.9,
            flatShading: true
        });

        this.instancedMesh = new THREE.InstancedMesh(geometry, material, this.maxInstances);
        this.instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.instancedMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.maxInstances * 3), 3);
        this.instancedMesh.count = 0;
        scene.add(this.instancedMesh);
        
        console.log("🌉 [ObserverBridge] Puente Sensorial inicializado. Acoplamiento de terreno activo.");
    }

    /**
     * @param {number} dt - Delta time
     * @param {THREE.Vector3} playerPos - Posición del jugador
     * @param {Function} getTerrainHeightFn - La función nativa de tu game.js
     */
    update(dt, playerPos, getTerrainHeightFn) {
        if (!this.instancedMesh || !window.UniversalEngine || !playerPos) return;

        // 1. Avanzar la simulación matemática base
        window.UniversalEngine.step(dt, playerPos, this.sensoryRadius);

        // 2. APLICAR LEYES DEL MUNDO DE HYRULE (Acoplamiento)
        const agents = window.UniversalEngine.microAgents;
        
        for (let i = 0; i < agents.length; i++) {
            let agent = agents[i];
            
            // A) Gravedad del juego (Caer hacia el suelo)
            // Solo aplicamos gravedad a los agentes que están en el aire
            if (getTerrainHeightFn) {
                const groundY = getTerrainHeightFn(agent.position.x, agent.position.z) + 1.0; // +1.0 para que floten un poco sobre el bloque
                
                if (agent.position.y > groundY) {
    agent.velocity.y = (agent.velocity.y || 0) - 20.0 * dt; // Fuerza de gravedad
    agent.position.y += agent.velocity.y * dt;
} else {
    agent.position.y = groundY;
    // Si el agente está siendo empujado por una onda de choque, rebotará un poco
    agent.velocity.y = (agent.velocity.y < -5.0) ? Math.abs(agent.velocity.y) * 0.5 : 0; 
}
            }

            // B) Interacción con el Jugador (Campo de fuerza)
            const dx = agent.position.x - playerPos.x;
            const dz = agent.position.z - playerPos.z;
            const distToPlayer = Math.sqrt(dx * dx + dz * dz);

            if (distToPlayer < 4.0) {
                // Si el jugador está muy cerca, el agente sale repelido (como si fuera polvo)
                const pushForce = (4.0 - distToPlayer) * 5.0 * dt;
                agent.position.x += (dx / distToPlayer) * pushForce;
                agent.position.z += (dz / distToPlayer) * pushForce;
            }
          // C) SPRINT 12: Interacción con Enemigos (Los enemigos empujan el aire)
if (window.enemies3D) {
    for (let j = 0; j < window.enemies3D.length; j++) {
        let enemy = window.enemies3D[j];
        if (!enemy.group) continue;
        
        let edx = agent.position.x - enemy.group.position.x;
        let edz = agent.position.z - enemy.group.position.z;
        let eDist = Math.sqrt(edx * edx + edz * edz);
        
        if (eDist < 2.5) {
            let ePush = (2.5 - eDist) * 3.0 * dt;
            agent.position.x += (edx / eDist) * ePush;
            agent.position.z += (edz / eDist) * ePush;
        }
    }
}
        }

        // 3. Obtener la percepción visual
        const perception = window.UniversalEngine.observeUniverse(playerPos, this.sensoryRadius);
        const entities = perception.entitiesToRender;

        // 4. Materializar en Three.js
        let visibleCount = 0;
        const colorArray = this.instancedMesh.instanceColor.array;

        for (let i = 0; i < entities.length; i++) {
            if (visibleCount >= this.maxInstances) break;
            const entity = entities[i];

            this.dummyObject.position.set(entity.mathPosition.x, entity.mathPosition.y, entity.mathPosition.z);
            
            // Escala basada en la masa
            const scale = Math.max(0.5, entity.visualScale);
            this.dummyObject.scale.setScalar(scale);

            this.dummyObject.rotation.y += dt * 2.0;
            this.dummyObject.rotation.x += dt * 0.5;
            this.dummyObject.updateMatrix();
            
            this.instancedMesh.setMatrixAt(visibleCount, this.dummyObject.matrix);

            // Color según la masa
            let color = this.colors.lowMass;
            if (entity.visualScale > 4.0) color = this.colors.highMass;
            else if (entity.visualScale > 2.0) color = this.colors.midMass;

            colorArray[visibleCount * 3 + 0] = color.r;
            colorArray[visibleCount * 3 + 1] = color.g;
            colorArray[visibleCount * 3 + 2] = color.b;

            visibleCount++;
        }

        this.instancedMesh.count = visibleCount;
        this.instancedMesh.instanceMatrix.needsUpdate = true;
        if (this.instancedMesh.instanceColor) this.instancedMesh.instanceColor.needsUpdate = true;
    }
}

window.ObserverBridge = new ObserverBridge();