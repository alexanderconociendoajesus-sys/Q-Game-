/**
 * OracleBrain.js - Memoria y Aprendizaje del Oráculo
 */
class OracleBrain {
    constructor() {
        this.memory = this.loadMemory();
    }

    loadMemory() {
        try {
            const saved = localStorage.getItem('oracle_brain_memory');
            return saved ? JSON.parse(saved) : {
                playerDeaths: 0,
                enemiesKilled: 0,
                collapsesExperienced: 0,
                learnedLessons: [], // Aquí guarda lo que ha aprendido
                lastSession: Date.now()
            };
        } catch (e) {
            return { playerDeaths: 0, enemiesKilled: 0, collapsesExperienced: 0, learnedLessons: [] };
        }
    }

    saveMemory() {
        try {
            localStorage.setItem('oracle_brain_memory', JSON.stringify(this.memory));
        } catch (e) {}
    }

    // Llamado cuando el jugador muere
    registerDeath(cause) {
        this.memory.playerDeaths++;
        const lesson = `El jugador murió por: ${cause}. Debemos advertirle sobre esto.`;
        this.memory.learnedLessons.push(lesson);
        if (this.memory.learnedLessons.length > 20) this.memory.learnedLessons.shift(); // Memoria límite
        this.saveMemory();
    }

    // Llamado cuando el jugador hace algo exitoso
    registerSuccess(action) {
        this.memory.learnedLessons.push(`El jugador tuvo éxito en: ${action}.`);
        this.saveMemory();
    }

    // Recupera los últimos aprendizajes para mostrarlos en el chat
    getLessons() {
        return this.memory.learnedLessons.slice(-3); // Las últimas 3 lecciones
    }
}
window.OracleBrain = new OracleBrain();