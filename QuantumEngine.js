/**
 * QuantumEngine.js - Simulador Cuántico Básico
 */
class QuantumEngine {
    constructor(size = 3) {
        this.size = size;
        this.n = size;
        this.universalTime = 0;
        this.state = new Array(Math.pow(2, size)).fill(0).map(() => ({ r: Math.random(), i: Math.random() }));
        this.normalize();
    }
    normalize() {
        let sum = this.state.reduce((acc, amp) => acc + (amp.r**2 + amp.i**2), 0);
        let norm = Math.sqrt(sum) || 1;
        this.state.forEach(amp => { amp.r /= norm; amp.i /= norm; });
    }
    step(dt) {
        this.universalTime += dt;
        this.state.forEach((amp, i) => {
            let angle = this.universalTime * 2.0 + i;
            amp.r = Math.cos(angle) * 0.5;
            amp.i = Math.sin(angle) * 0.5;
        });
        this.normalize();
    }
}
window.QuantumEngine = new QuantumEngine(3);