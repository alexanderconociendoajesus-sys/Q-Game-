/**
 * hyrule_totk_map.js - Mapa Geográfico Completo de Tres Capas con las 15 Atalayas de TotK
 */
const HYRULE_TOTK_MAP = {
    sky: {
        bg: '#1c2b3a',
        celestialBody: 'mini_sun',
        regions: [
            { name: "Islas Celestiales de Hebra", rx: 0.20, ry: 0.18, r: 55, color: '#bae6fd', biome: 'snow' },
            { name: "Archipiélago Solar Superior", rx: 0.50, ry: 0.48, r: 65, color: '#ffaa00', biome: 'sky_sun' },
            { name: "Islas del Trueno y Akkala", rx: 0.78, ry: 0.22, r: 55, color: '#fde047', biome: 'plains' },
            { name: "Islas de Lanayru Celestes", rx: 0.84, ry: 0.48, r: 50, color: '#7dd3fc', biome: 'water' },
            { name: "Islas del Cielo del Sur", rx: 0.55, ry: 0.82, r: 52, color: '#f9a8d4', biome: 'plains' }
        ]
    },
    surface: {
        bg: '#1e2d24',
        regions: [
            { name: "Cordillera de Hebra", rx: 0.20, ry: 0.16, r: 95, color: '#cfd8dc', biome: 'snow' },
            { name: "Cañón de Tabantha", rx: 0.16, ry: 0.34, r: 75, color: '#a8a29e', biome: 'snow' },
            { name: "Gran Bosque de Hyrule", rx: 0.48, ry: 0.22, r: 78, color: '#234e32', biome: 'forest' },
            { name: "Montaña de la Muerte (Eldin)", rx: 0.72, ry: 0.18, r: 85, color: '#ff6600', biome: 'volcano' },
            { name: "Región de Akkala", rx: 0.84, ry: 0.17, r: 80, color: '#eab308', biome: 'plains' },
            { name: "Llanura de Hyrule", rx: 0.48, ry: 0.50, r: 105, color: '#2f5d38', biome: 'plains' },
            { name: "Lanayru", rx: 0.80, ry: 0.48, r: 82, color: '#2b6cb0', biome: 'water' },
            { name: "Desierto Gerudo", rx: 0.16, ry: 0.76, r: 95, color: '#e9c46a', biome: 'desert' },
            { name: "Altiplanos de Gerudo", rx: 0.28, ry: 0.84, r: 72, color: '#c29b61', biome: 'desert' },
            { name: "Necluda Occidental y Hatelia", rx: 0.74, ry: 0.72, r: 85, color: '#4ade80', biome: 'plains' },
            { name: "Selva de Faron", rx: 0.54, ry: 0.84, r: 85, color: '#15803d', biome: 'forest' }
        ],
        atalayas: [
            { id: "at_torre_visillo", name: "Atalaya de Torre Visillo", x: -40, z: -180 },
            { id: "at_colina_de_orni", name: "Atalaya de la meseta de Kuval", x: -220, z: -80 },
            { id: "at_estepa_de_tabantha", name: "Atalaya de la estepa de Tabanta", x: -250, z: 20 },
            { id: "at_sartori", name: "Atalaya del monte Satari", x: -140, z: 80 },
            { id: "at_llanura_de_hyrule", name: "Atalaya de la llanura de Hyrule", x: 10, z: 30 },
            { id: "at_capital", name: "Atalaya del monte Labregal", x: 140, z: -60 },
            { id: "at_lago_de_orni", name: "Atalaya del desfiladero", x: -60, z: 200 },
            { id: "at_necluda_occidental", name: "Atalaya de Necluda occidental", x: 120, z: 180 },
            { id: "at_necluda_oriental", name: "Atalaya de Hatelia", x: 220, z: 160 },
            { id: "at_monte_lanayru", name: "Atalaya del monte Lanayru", x: 250, z: 40 },
            { id: "at_akkaa_sur", name: "Atalaya del monte Ultar", x: 220, z: -140 },
            { id: "at_akkala_norte", name: "Atalaya de la bahía de Akkala", x: 260, z: -200 },
            { id: "at_eldin", name: "Atalaya de las ruinas de Eldin", x: 120, z: -160 },
            { id: "at_faron", name: "Atalaya de los papagayos (Faron)", x: 80, z: 280 },
            { id: "at_desierto_gerudo", name: "Atalaya del cañón gerudo", x: -180, z: 260 }
        ]
    },
    depths: {
        bg: '#120c18',
        celestialBody: 'black_hole',
        regions: [
            { name: "Subsuelo de Hebra", rx: 0.20, ry: 0.16, r: 90, color: '#6d28d9', biome: 'depths' },
            { name: "Minas Abandonadas de Eldin", rx: 0.72, ry: 0.18, r: 85, color: '#c026d3', biome: 'volcano' },
            { name: "Profundidades de Akkala", rx: 0.84, ry: 0.17, r: 80, color: '#7e22ce', biome: 'depths' },
            { name: "Abismo Central (Singularidad)", rx: 0.48, ry: 0.50, r: 105, color: '#220044', biome: 'depths' },
            { name: "Fosa del Subsuelo de Lanayru", rx: 0.80, ry: 0.48, r: 82, color: '#581c87', biome: 'depths' },
            { name: "Subsuelo del Desierto Gerudo", rx: 0.16, ry: 0.76, r: 92, color: '#9333ea', biome: 'depths' },
            { name: "Profundidades de Necluda", rx: 0.74, ry: 0.72, r: 84, color: '#6b21a8', biome: 'depths' },
            { name: "Abismo de Faron", rx: 0.54, ry: 0.84, r: 85, color: '#4c1d95', biome: 'depths' }
        ]
    }
};