/**
 * TotkRealWorldData.js - Enciclopedia y Datos Reales de The Legend of Zelda: Tears of the Kingdom
 * Listo para integrar y consultar en tiempo real desde el HUD del juego.
 */

const ZELDA_TOTK_DATABASE = {
    mapa: {
        titulo: "The Legend of Zelda: Tears of the Kingdom",
        dimensionesSuperficie: "10 km x 8 km (80 km²)",
        areaTotalConSubsuelo: "~160 km² + Archipiélago Celeste",
        capas: [
            { id: "sky", nombre: "Cielo (Islas Celestes)", altitud: "500 m a 3,300+ m", santuarios: 32 },
            { id: "surface", nombre: "Superficie de Hyrule", altitud: "0 m a 800 m", santuarios: 120, regiones: 15 },
            { id: "depths", nombre: "Subsuelo (Profundidades)", altitud: "-100 m a -900 m", raices: 120 }
        ]
    },

    estructuras: {
        totalSantuarios: 152, // 120 Superficie + 32 Cielo
        totalRaicesSubsuelo: 120,
        totalAtalayas: 15,
        totalPostas: 15,
        asentamientosPrincipales: [
            { nombre: "Fuerte Vigía", region: "Llanura de Hyrule", tipo: "Base Principal" },
            { nombre: "Aldea Hatelia", region: "Necluda Oriental", tipo: "Pueblo" },
            { nombre: "Aldea Kakariko", region: "Necluda Occidental", tipo: "Pueblo" },
            { nombre: "Poblado Orni", region: "Hebra", tipo: "Ciudad" },
            { nombre: "Ciudad Goron", region: "Eldin", tipo: "Ciudad" },
            { nombre: "Región de los Zora", region: "Lanayru", tipo: "Ciudad" },
            { nombre: "Ciudadela Gerudo", region: "Desierto Gerudo", tipo: "Ciudad" },
            { nombre: "Aldea Onaona", region: "Necluda (Costa)", tipo: "Pueblo Costero" },
            { nombre: "Aldea Arkadia", region: "Akkala", tipo: "Pueblo + Casa Modular de Link (15 módulos)" },
            { nombre: "Bosque Kolog", region: "Gran Bosque de Hyrule", tipo: "Santuario Natural" },
            { nombre: "Guarida Yiga", region: "Cordillera de Gerudo", tipo: "Fortaleza" }
        ]
    },

    titanesYJefes: {
        jefesDeTemplo: [
            { nombre: "Colgera", ubicacion: "Templo del Viento (Cielo de Hebra)", elemento: "Viento / Hielo" },
            { nombre: "Gohma Rocoso", ubicacion: "Templo del Fuego (Subsuelo de Eldin)", elemento: "Fuego / Roca" },
            { nombre: "Octocos", ubicacion: "Templo del Agua (Cielo de Lanayru)", elemento: "Agua / Lodo" },
            { nombre: "Reina Gibdo", ubicacion: "Templo del Trueno (Desierto Gerudo)", elemento: "Rayo / Arena" },
            { nombre: "Gólem Corrupto", ubicacion: "Templo del Espíritu (Subsuelo de Faron)", elemento: "Aura Maligna" }
        ],
        titanesDeCampo: [
            { nombre: "Griock (Fuego, Hielo, Rayo, Rey)", ubicacion: "Puentes, Coliseos y Cielo", nivel: "Élite / Titán" },
            { nombre: "Gólem Cúbico (Normal, Mando, Supremo)", ubicacion: "Islas Celestes y Subsuelo", nivel: "Titán Mecánico" },
            { nombre: "Aniquilador (Frox)", ubicacion: "Subsuelo de Hyrule", nivel: "Titán Subterráneo" },
            { nombre: "Petrarok (Normal y Fortificado)", ubicacion: "Montañas, cuevas y campamentos", nivel: "Mini-Jefe" },
            { nombre: "Hinox (Rojo, Azul, Negro, Esquelético)", ubicacion: "Bosques, llanuras y Subsuelo", nivel: "Mini-Jefe" },
            { nombre: "Moldora", ubicacion: "Dunas del Desierto Gerudo", nivel: "Mini-Jefe" }
        ]
    },

    enemigos: {
        sistemaDeNiveles: "Sin números visibles; escalan por jerarquía de color según puntos ocultos de combate.",
        jerarquiaNiveles: [
            { rango: 1, color: "Rojo / Básico", ubicacionTipica: "Llanura de Hyrule y rutas iniciales" },
            { rango: 2, color: "Azul / Intermedio", ubicacionTipica: "Colinas, bosques y caminos secundarios" },
            { rango: 3, color: "Negro / Avanzado", ubicacionTipica: "Hebra, Eldin, Gerudo y Akkala" },
            { rango: 4, color: "Plateado / Élite", ubicacionTipica: "Subsuelo, Coliseos y mundo tardío" }
        ],
        especies: [
            "Bokoblin", "Moblin", "Lizalfos", "Horriblin (Cuevas)",
            "Centaleón (Lynel)", "Gólem Soldado / Capitán",
            "Gibdo", "Aerocuda", "Like Like", "Engendros de Ganon"
        ]
    },

    armas: {
        sistemaDeNiveles: "Calidad por estado (Deteriorada vs. Impoluta) + Fusión (Combinación de materiales).",
        categorias: [
            { tipo: "Armas a 1 mano", ejemplos: "Espada Maestra, Espada de Caballero, Búmeran", calidad: "Deteriorada / Impoluta" },
            { tipo: "Armas a 2 manos", ejemplos: "Mandoble Real, Machacarrocas, Espada Gerudo", calidad: "Deteriorada / Impoluta" },
            { tipo: "Lanzas", ejemplos: "Lanza de Soldado, Tridente de Escamas", calidad: "Deteriorada / Impoluta" },
            { tipo: "Arcos", ejemplos: "Arco de Golondrina, Arco de Centaleón (x3 / x5)", calidad: "Por alcance y disparo múltiple" },
            { tipo: "Escudos", ejemplos: "Escudo Hyliano, Escudo de Guardia Real", calidad: "Por defensa y deslizamiento" }
        ]
    },

    itemsYRecursos: {
        clasesDeItems: [
            "Armas", "Arcos y Flechas", "Escudos",
            "Armaduras (Conjuntos mejorables por Grandes Hadas hasta 4 estrellas)",
            "Materiales", "Comida y Elixires", "Objetos Clave"
        ],
        tiposDeRecursos: [
            { categoria: "Minerales y Zonnanio", items: ["Zonnanio", "Zonnanio Grande", "Diamante", "Rubí", "Zafiro", "Topacio", "Ópalo", "Ámbar", "Pedernal"] },
            { categoria: "Partes de Monstruo", items: ["Cuerno de Centaleón Plateado (+55)", "Cuerno de Griock", "Vísceras", "Gelatina Chuchu", "Ojo de Keese"] },
            { categoria: "Flora y Materiales de Cueva", items: ["Flor Bomba", "Semilla Luminosa", "Flor Aturdidora", "Fruta Ígnea", "Fruta Gélida", "Fruta Eléctrica"] },
            { categoria: "Artilugios Zonnan (27 tipos)", items: ["Turbina", "Cohete", "Planeador", "Rueda", "Cañón", "Fotocéfalo", "Timón", "Batería Portátil"] }
        ]
    }
};

class TotkEncyclopediaHUD {
    constructor(db) {
        this.db = db;
    }

    init() {
        const container = document.querySelector('.hud-btn-container');
        if (!container || document.getElementById('btn-totk-guide')) return;

        const btn = document.createElement('button');
        btn.id = 'btn-totk-guide';
        btn.className = 'hud-btn';
        btn.textContent = '📖 TotK';
        btn.onclick = () => this.toggleModal();
        container.appendChild(btn);

        const modal = document.createElement('div');
        modal.id = 'totk-guide-modal';
        modal.style.cssText = `
            display: none; position: fixed; inset: 0; background: rgba(5, 8, 12, 0.94);
            z-index: 160; align-items: center; justify-content: center; padding: 12px;
            color: #f8fafc; font-family: 'Rajdhani', sans-serif;
        `;

        modal.innerHTML = `
            <div style="width:100%; max-width:480px; max-height:85vh; background:#161b22; border:2px solid #d4af37; border-radius:12px; padding:14px; overflow-y:auto;">
                <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #d4af37; padding-bottom:6px; margin-bottom:10px;">
                    <strong style="color:#ffd700; font-family:'Cinzel',serif; font-size:13px;">📖 GUÍA REAL: ZELDA TEARS OF THE KINGDOM</strong>
                    <button onclick="window.TotkGuide.toggleModal()" style="background:none; border:none; color:#d4af37; font-size:16px; cursor:pointer;">✖</button>
                </div>
                <div style="font-size:12px; line-height:1.45; display:flex; flex-direction:column; gap:8px;">
                    <div><strong style="color:#38bdf8;">🗺️ Mapa:</strong> ${this.db.mapa.dimensionesSuperficie} en superficie (${this.db.mapa.areaTotalConSubsuelo} total en 3 capas).</div>
                    <div><strong style="color:#4ade80;">🏛️ Estructuras:</strong> ${this.db.estructuras.totalSantuarios} Santuarios (120 Superficie / 32 Cielo), ${this.db.estructuras.totalRaicesSubsuelo} Raíces, ${this.db.estructuras.totalAtalayas} Torres Atalaya, ${this.db.estructuras.totalPostas} Postas y 11 asentamientos + Casa Modular de Link.</div>
                    <div><strong style="color:#f59e0b;">🐉 Titanes y Jefes:</strong> 5 Jefes de Templo (Colgera, Gohma Rocoso, Octocos, Reina Gibdo, Gólem Corrupto) + Titanes de campo (Griock, Gólem Cúbico, Aniquilador/Frox, Petrarok, Hinox, Moldora).</div>
                    <div><strong style="color:#f87171;">👹 Enemigos y Niveles:</strong> Escalan por color (1: Rojo, 2: Azul, 3: Negro, 4: Plateado) según puntos ocultos.</div>
                    <div><strong style="color:#c084fc;">⚔️ Armas:</strong> 5 categorías; escalan por estado (Deteriorada / Impoluta) y sistema de Combinación (Fuse).</div>
                    <div><strong style="color:#2dd4bf;">💎 Ítems y Recursos:</strong> 7 clases de inventario; Zonnanio, gemas, partes de monstruo, flora elemental y 27 Artilugios Zonnan.</div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    toggleModal() {
        const modal = document.getElementById('totk-guide-modal');
        if (!modal) return;
        modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';
    }
}

window.ZELDA_TOTK_DATABASE = ZELDA_TOTK_DATABASE;
window.TotkGuide = new TotkEncyclopediaHUD(ZELDA_TOTK_DATABASE);
window.addEventListener('DOMContentLoaded', () => window.TotkGuide.init());
