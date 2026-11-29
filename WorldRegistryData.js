/**
 * WorldRegistryData.js - Base de Datos Maestra del Mundo (Mapa, Estructuras, Enemigos, Armas y Recursos)
 * Incluye HUD interactivo de consulta rápida dentro del juego.
 */

const KINO_WORLD_DATA = {
    mapa: {
        nombre: "Reino de Hyrule - Cosmic Portals",
        radioDesdeOrigen: 480,
        dimensionesTotales: "960 x 960 unidades (-480 a +480 en X/Z)",
        tamanoChunk: 16,
        distanciaRenderizado: 2,
        capas: [
            { id: "sky", nombre: "Reino del Cielo", alturaBase: "+40", regiones: 5 },
            { id: "surface", nombre: "Superficie de Hyrule", alturaBase: "1 a 8", regiones: 11 },
            { id: "depths", nombre: "Subsuelo / Abismo", alturaBase: "-25", regiones: 8 }
        ],
        totalRegiones: 24
    },

    estructuras: {
        totalCasas: 11,
        totalTorres: 0,
        totalSantuarios: 1,
        asentamientos: [
            { nombre: "Ciudadela de Hyrule", capa: "surface", tipo: "Ciudad", coords: { x: 16, z: 14 }, casas: 4, npcs: ["Kaelen (Mercader)", "Vael (Guardia)"] },
            { nombre: "Aldea de Hatelia", capa: "surface", tipo: "Pueblo", coords: { x: 120, z: 110 }, casas: 2, npcs: ["Mira (Alquimista)"] },
            { nombre: "Refugio de Hebra", capa: "surface", tipo: "Puesto", coords: { x: -130, z: -140 }, casas: 1, npcs: ["Bram (Explorador)"] },
            { nombre: "Santuario Solar del Cielo", capa: "sky", tipo: "Santuario", coords: { x: 0, z: 0 }, casas: 2, npcs: ["Aurelia (Guardián)"] },
            { nombre: "Base del Abismo", capa: "depths", tipo: "Puesto", coords: { x: 0, z: 0 }, casas: 2, npcs: ["Zarek (Minero)"] }
        ]
    },

    titanesYCuerposCelestes: [
        {
            id: "mini_sun",
            nombre: "Núcleo Solar Alfa",
            capa: "sky",
            ubicacion: { x: 0, y: 1200, z: 0 },
            masa: 80000,
            radioFisico: 40,
            radioInfluencia: 140,
            efecto: "Repulsión gravitacional hacia afuera"
        },
        {
            id: "black_hole",
            nombre: "Singularidad Abisal",
            capa: "depths",
            ubicacion: { x: 0, y: -600, z: 0 },
            masa: 150000,
            radioFisico: 60,
            radioInfluencia: 140,
            efecto: "Atracción gravitacional extrema (-1 Corazón si distancia < 2.2)"
        }
    ],

    enemigos: {
        cantidadPorOleada: 3,
        ubicacionSpawn: "Anillo alrededor de (0, 0) a distancias de 12, 16 y 20 unidades",
        formulaNivel: "Math.floor(nivelJugador * multiplicadorBioma + Math.random() * 2)",
        formulaVida: "3 + (nivelEnemigo * 2)",
        formulaVelocidad: "2.5 + (nivelEnemigo * 0.2)",
        clasesPorBioma: [
            { prefijo: "Salvaje", bioma: "plains (Superficie)", multiplicadorNivel: 1.0, ia: "normal", radioDeteccion: 18 },
            { prefijo: "Sombra", bioma: "forest (Bosque)", multiplicadorNivel: 1.2, ia: "stalker", radioDeteccion: 18 },
            { prefijo: "Glaciar", bioma: "snow (Nieve)", multiplicadorNivel: 1.3, ia: "tactical (+20% vel)", radioDeteccion: 18 },
            { prefijo: "Arenoso", bioma: "desert (Desierto)", multiplicadorNivel: 1.4, ia: "ambush", radioDeteccion: 14 },
            { prefijo: "Magma", bioma: "volcano (Volcán)", multiplicadorNivel: 1.6, ia: "ferocious", radioDeteccion: 25 },
            { prefijo: "Maligno", bioma: "depths (Subsuelo)", multiplicadorNivel: 2.0, ia: "elite_aura", radioDeteccion: 18 }
        ]
    },

    armas: {
        tieneNivelesDeArma: false,
        escaladoDeDano: "Depende del nivel de Fuerza del jugador: 2 + (NivelFuerza - 1)",
        lista: [
            {
                nombre: "Arco del Héroe",
                tipo: "Distancia",
                municion: "Flechas",
                danoBase: 2,
                alcanceMaximo: 9.0,
                nivelArma: "N/A (Escala con Estadística Fuerza)"
            }
        ]
    },

    itemsYRecursos: {
        recursosRecolectables: [
            { key: "iron", simbolo: "Fe", nombre: "Hierro", capas: ["surface", "depths"], stockInicial: 5 },
            { key: "copper", simbolo: "Cu", nombre: "Cobre", capas: ["sky", "surface"], stockInicial: 3 },
            { key: "silicon", simbolo: "Si", nombre: "Silicio", capas: ["surface", "depths"], stockInicial: 4 },
            { key: "wood", simbolo: "Madera", nombre: "Madera", capas: ["surface"], stockInicial: 8 },
            { key: "gold", simbolo: "Au", nombre: "Oro", capas: ["sky", "surface"], stockInicial: 2 },
            { key: "uranium", simbolo: "U", nombre: "Uranio", capas: ["depths"], stockInicial: 1 },
            { key: "hydrogen", simbolo: "H", nombre: "Hidrógeno", capas: ["sky"], stockInicial: 10 },
            { key: "oxygen", simbolo: "O", nombre: "Oxígeno", capas: ["Oculto en inventario"], stockInicial: 10 }
        ],
        clasesDeItemsCrafteables: [
            { id: "portal_device", nombre: "Portal Portátil", clase: "Transporte / Utilidad", receta: "1 Au + 2 Fe", efecto: "Teletransporta 14 unidades al frente" },
            { id: "energy_core", nombre: "Núcleo Antimateria", clase: "Transmutación", receta: "1 U + 2 Cu", efecto: "Genera +1 Oro [Au]" },
            { id: "arrows_pack", nombre: "Haz de Flechas (+10)", clase: "Munición", receta: "1 Fe + 2 Madera", efecto: "Otorga 10 flechas" },
            { id: "vital_pulse", nombre: "Pulso Vital", clase: "Consumible Curativo", receta: "2 H + 1 Si", efecto: "Restaura +2 Corazones" }
        ]
    }
};

class WorldRegistrySystem {
    constructor(data) {
        this.data = data;
    }

    init() {
        this.injectEncyclopediaButton();
        console.log("📖 [WorldRegistry] Enciclopedia de datos cargada:", this.data);
    }

    injectEncyclopediaButton() {
        const btnContainer = document.querySelector('.hud-btn-container');
        if (!btnContainer || document.getElementById('btn-wiki')) return;

        const wikiBtn = document.createElement('button');
        wikiBtn.id = 'btn-wiki';
        wikiBtn.className = 'hud-btn';
        wikiBtn.textContent = '📖 Datos';
        wikiBtn.onclick = () => this.toggleWikiModal();
        btnContainer.appendChild(wikiBtn);

        const modal = document.createElement('div');
        modal.id = 'wiki-modal';
        modal.style.cssText = `
            display: none; position: fixed; inset: 0; background: rgba(5, 8, 12, 0.94);
            z-index: 150; align-items: center; justify-content: center; padding: 12px;
            color: #e6edf3; font-family: 'Rajdhani', sans-serif;
        `;
        modal.innerHTML = `
            <div style="width:100%; max-width:460px; max-height:85vh; background:#161b22; border:2px solid #d4af37; border-radius:10px; padding:14px; overflow-y:auto;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #d4af37; padding-bottom:6px; margin-bottom:10px;">
                    <strong style="color:#ffd700; font-family:'Cinzel',serif; font-size:13px;">📖 REGISTRO EXACTO DEL MUNDO</strong>
                    <button onclick="window.WorldRegistry.toggleWikiModal()" style="background:none; border:none; color:#d4af37; font-size:16px; cursor:pointer;">✖</button>
                </div>
                <div style="font-size:12px; line-height:1.45; display:flex; flex-direction:column; gap:8px;">
                    <div><strong style="color:#38bdf8;">🗺️ Mapa:</strong> ${this.data.mapa.dimensionesTotales} | 3 Capas | ${this.data.mapa.totalRegiones} Regiones.</div>
                    <div><strong style="color:#4ade80;">🏠 Estructuras:</strong> ${this.data.estructuras.totalCasas} Casas, ${this.data.estructuras.totalSantuarios} Santuario (Cielo), ${this.data.estructuras.totalTorres} Torres.</div>
                    <div><strong style="color:#f59e0b;">☀️ Titanes/Núcleos:</strong> Núcleo Solar (Y:1200) y Singularidad Abisal (Y:-600).</div>
                    <div><strong style="color:#f87171;">👹 Enemigos:</strong> 6 variantes por bioma. Aparecen 3 por oleada a 12-20m del centro. Nivel = Jugador × Bioma (1.0x a 2.0x).</div>
                    <div><strong style="color:#c084fc;">🏹 Armas:</strong> Arco (Daño base 2 + Fuerza). Sin niveles propios de arma.</div>
                    <div><strong style="color:#2dd4bf;">⚛️ Recursos e Ítems:</strong> 8 elementos (Au, U, Fe, Cu, Si, H, O, Madera) y 4 clases crafteables.</div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    toggleWikiModal() {
        const modal = document.getElementById('wiki-modal');
        if (!modal) return;
        modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';
    }
}

window.KINO_WORLD_DATA = KINO_WORLD_DATA;
window.WorldRegistry = new WorldRegistrySystem(KINO_WORLD_DATA);
window.addEventListener('DOMContentLoaded', () => window.WorldRegistry.init());
