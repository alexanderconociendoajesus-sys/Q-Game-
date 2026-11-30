/**
 * OracleLore.js - La Sabiduría del Oráculo
 * Contiene los diálogos ambientales, leyes físicas y pistas del mundo.
 */
class OracleLore {
    constructor() {
        this.loreDatabase = [
            // Leyes de la Física y Universo
            "El espacio-tiempo en Hyrule no es estático. Al igual que en la teoría de Einstein, la gran masa de la Singularidad Abisal curva la malla del universo a su alrededor.",
            "Nuestro mundo está regido por la termodinámica. Cuando el sol calienta la superficie, el aire se eleva y genera vientos. Eso es lo que mueve nuestros microagentes.",
            "Los Qubits que residen en el núcleo del universo están en constante oscilación. Si observas con atención, sus colapsos alteran la realidad misma.",
            "Existen dos líneas de tiempo: la tuya (el observador) y la del universo. Recuerda que el tiempo corre más lento cerca de los cuerpos de alta gravedad.",
            
            // Geografía y el Mundo
            "La capa del Cielo no siempre estuvo allí. Los registros indican que fue elevada por una civilización antigua que dominaba la antimateria.",
            "Si miras hacia las profundidades, verás que las zonas dormidas siguen evolucionando aunque no estés allí. El universo no depende de tu mirada.",
            "El Monte Panorámico, al noreste de la Ciudadela, ofrece la mejor vista de las 11 regiones. Desde allí, puedes trazar tu ruta.",
            
            // Consejos de Gameplay y Pistas
            "Los enemigos del Subsuelo absorben la energía de la Singularidad. No te acerques a ellos si tu nivel de defensa es bajo.",
            "¿Sabías que puedes usar el Pulso Cuántico para alterar la gravedad local y escapar de una zona de colapso inminente?",
            "Los materiales como el Uranio son inestables. Úsalos con cuidado en tu mesa de crafteo o podrías provocar una reacción en cadena.",
            "El clima no es aleatorio; es el resultado directo de la interacción entre la humedad, la presión y la marea lunar. Aprende a leerlo."
        ];

        this.lastWhisperIndex = -1;
    }

    getRandomWhisper() {
        let index = Math.floor(Math.random() * this.loreDatabase.length);
        // Evitar repetir el mismo susurro dos veces seguidas
        if (index === this.lastWhisperIndex && this.loreDatabase.length > 1) {
            index = (index + 1) % this.loreDatabase.length;
        }
        this.lastWhisperIndex = index;
        return this.loreDatabase[index];
    }
}
window.OracleLore = new OracleLore();