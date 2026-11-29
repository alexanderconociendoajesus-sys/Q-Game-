/**
 * CelestialMechanics.js - Relatividad y Órbitas del Sistema Solar
 * v1.0 - Sprint 10
 */

class CelestialMechanics {
    constructor() {
        // Escala del juego: 1 unidad = 10,000 km
        this.G = 0.5; // Constante gravitacional ajustada para la escala del juego
        this.c = 5.0; // Velocidad de la luz ajustada (para dilatación temporal)
        
        // El Sol (Estático en el centro del sistema)
        this.sun = { mass: 50000, position: new THREE.Vector3(0, 0, 0) };
        
        // La Tierra (Orbita al Sol)
        this.earth = { 
            mass: 100, 
            position: new THREE.Vector3(150, 0, 0), 
            velocity: new THREE.Vector3(0, 0, 1.2),
            radius: 10,
            rotationSpeed: 0.05,
            currentRotation: 0
        };
        
        // La Luna (Orbita a la Tierra)
        this.moon = { 
            mass: 10, 
            position: new THREE.Vector3(150, 0, 15), 
            velocity: new THREE.Vector3(0, 0, 1.2 + 0.5), // Velocidad relativa a la Tierra
            radius: 2
        };

        this.timeScale = 1.0;
    }

    update(dt) {
        dt *= this.timeScale;

        // 1. RELATIVIDAD: Dilatación temporal cerca de masas grandes
        // El tiempo corre más lento cerca del Sol.
        let earthDistToSun = this.earth.position.distanceTo(this.sun.position);
        let timeDilationFactor = Math.sqrt(1 - (2 * this.G * this.sun.mass) / (earthDistToSun * this.c * this.c));
        let localDt = dt * timeDilationFactor;

        // 2. Física de la Tierra (Atracción al Sol)
        let dirToSun = new THREE.Vector3().subVectors(this.sun.position, this.earth.position).normalize();
        let forceEarth = (this.G * this.sun.mass) / (earthDistToSun * earthDistToSun);
        this.earth.velocity.addScaledVector(dirToSun, forceEarth * localDt);
        this.earth.position.addScaledVector(this.earth.velocity, localDt);
        
        // Rotación de la Tierra (Día/Noche)
        this.earth.currentRotation += this.earth.rotationSpeed * localDt;

        // 3. Física de la Luna (Atracción a la Tierra)
        let moonDistToEarth = this.moon.position.distanceTo(this.earth.position);
        let dirToEarth = new THREE.Vector3().subVectors(this.earth.position, this.moon.position).normalize();
        let forceMoon = (this.G * this.earth.mass) / (moonDistToEarth * moonDistToEarth);
        this.moon.velocity.addScaledVector(dirToEarth, forceMoon * localDt);
        
        // La Luna hereda la velocidad de la Tierra (traslación)
        this.moon.position.addScaledVector(this.moon.velocity, localDt).addScaledVector(this.earth.velocity, localDt);
    }

    /**
     * Determina la posición del Sol respecto a un punto del mapa (el jugador)
     * para calcular el ángulo de incidencia solar.
     */
    getSunDirection(playerPos) {
        // En el juego, el jugador está en la Tierra. Devolvemos el vector desde el jugador al Sol.
        return new THREE.Vector3().subVectors(this.sun.position, playerPos).normalize();
    }
}
window.CelestialEngine = new CelestialMechanics();