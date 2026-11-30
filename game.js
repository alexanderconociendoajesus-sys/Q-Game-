/**
 * game.js - Motor Físico, Mundo Vivo, Árboles, Terreno y Mecánicas TotK
 * Versión FINAL Consolidada: Sprints 1 al 14 aplicados.
 */

const CONFIG = {
    CHUNK_SIZE: 16,
    RENDER_DISTANCE: 2,
    BASE_SPEED: 6.0,
    GRAVITY: -28.0,
    MAX_FALL_SPEED: -34.0,
    JUMP_FORCE: 11.0,
    WORLD_MAP_RADIUS: 480,
    ATTACK_RANGE: 9.0,
    ATTACK_DAMAGE: 2,
    RESOURCE_NODE_COUNT: 12,
    TREE_COUNT: 10,
    COLLECT_RANGE: 3.6,
    CELESTIAL_INFLUENCE_RADIUS: 140.0
};

let scene, camera, renderer, hemiLight, dirLight;
let playerGroup, worldGroup, enemyGroup, portalGroup, resourceGroup, treeGroup;
let clock = new THREE.Clock();

let activeChunks = new Map();
let celestialCores = [];
window.enemies3D = [];
let resourceNodes = [];
let treeNodes = [];
let currentLayer = 'surface';
let rupees = 0;
let activeGravityCoreId = null;
let miniMapTimer = 0;
let gameBooted = false;
let torchLight = null;
let isAiming = false;
let targetEnemy = null;
let activeBombs = [];
let isTorchEquipped = false;
window.playerHasTorch = false;

let horizonGroup = null;
let distantGroundMesh = null;

const _tempCorePos = new THREE.Vector3();
const _tempGravityDir = new THREE.Vector3();

const proceduralTextures = {};

const playerInventory = {
    gold: 2, uranium: 1, iron: 5, copper: 3, silicon: 4,
    hydrogen: 10, oxygen: 10, carbon: 5, wood: 8, arrows: 15, portables: 1, torch: 0, bombs: 3
};

const player = {
    hp: 5, maxHp: 5,
    stamina: 100, maxStamina: 100,
    isSprinting: false,
    invulnTimer: 0,
    interactCooldown: 0,
    jumpGraceTimer: 0
};

let input = { x: 0, y: 0 };
let keys = { w: false, a: false, s: false, d: false, shift: false, space: false };
let isMobile = false, velocityY = 0, isGrounded = true;
let cameraAngleYaw = 0, cameraAnglePitch = 0.35, cameraDistance = 7.0;

let mapCanvas, mapCtx, hudMiniMapCanvas, hudMiniMapCtx;
let isMapOpen = false;
let fpsAccumulator = 0, fpsFrames = 0, currentFps = 60;

    
/* ============================================================
 * HORIZONTE ESTILO BOTW
 * ============================================================ */// 👈 Esta llave cierra la función anterior (initCozyDecorations)

function initBotwHorizon() {
    horizonGroup = new THREE.Group();
    scene.add(horizonGroup);

    const groundGeo = new THREE.PlaneGeometry(320, 320, 40, 40);
    groundGeo.rotateX(-Math.PI / 2);
    const posAttr = groundGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i), vz = posAttr.getZ(i);
        const vy = (Math.sin(vx * 0.08) * Math.cos(vz * 0.08) * 4 + 4) - 0.65;
        posAttr.setY(i, vy);
    }
    groundGeo.computeVertexNormals();
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x3a7d44, flatShading: true });
    distantGroundMesh = new THREE.Mesh(groundGeo, groundMat);
    horizonGroup.add(distantGroundMesh);

    // ✅ REVERTIDO: Volvemos a las montañas individuales para recuperar la variación
    const mountainMat = new THREE.MeshLambertMaterial({ color: 0x4a5c75, flatShading: true });
    const mountainCount = 32;
    for (let i = 0; i < mountainCount; i++) {
        const angle = (i / mountainCount) * Math.PI * 2;
        const dist = 90 + (i % 4) * 20;
        const height = 40 + (i % 5) * 15;
        const radius = 30 + (i % 3) * 12;

        const mGeo = new THREE.ConeGeometry(radius, height, 5);
        const mountain = new THREE.Mesh(mGeo, mountainMat);
        mountain.position.set(Math.cos(angle) * dist, (height / 2) - 4, Math.sin(angle) * dist);
        mountain.rotation.y = Math.random() * Math.PI;
        horizonGroup.add(mountain);
    }
    }

/* ============================================================
 * TEXTURAS Y DECORACIÓN
 * ============================================================ */
function generateStylizedTexture(colorTop, colorBottom, detailColor, size = 32) {
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, colorTop); grad.addColorStop(1, colorBottom);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 14; i++) {
        const x = Math.random() * size, y = Math.random() * size, radius = 3 + Math.random() * 6;
        const radGrad = ctx.createRadialGradient(x, y, 0, x, y, radius);
        radGrad.addColorStop(0, detailColor); radGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = radGrad; ctx.fillRect(0, 0, size, size);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.RepeatWrapping;
    return texture;
}

function initProceduralTextures() {
    if (proceduralTextures[1]) return;
    proceduralTextures[1] = generateStylizedTexture('#4e9a51', '#38763d', 'rgba(134, 239, 172, 0.18)');
    proceduralTextures[2] = generateStylizedTexture('#7c6f64', '#504945', 'rgba(214, 211, 209, 0.15)');
    proceduralTextures[3] = generateStylizedTexture('#f8fafc', '#e2e8f0', 'rgba(186, 230, 253, 0.25)');
    proceduralTextures[4] = generateStylizedTexture('#3b235a', '#1e1132', 'rgba(192, 132, 252, 0.20)');
}

let decorGroup = null, ambientParticles = null;
function initCozyDecorations() {
    decorGroup = new THREE.Group(); scene.add(decorGroup);
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    
    // ✅ PATCH-37: InstancedMesh para las 35 rocas
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 35);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 35; i++) {
        const angle = Math.random() * Math.PI * 2, dist = 6 + Math.random() * 55;
        const rx = Math.cos(angle) * dist, rz = Math.sin(angle) * dist;
        const ry = getTerrainHeight(rx, rz);
        const scale = 0.5 + Math.random() * 1.1;
        
        dummy.position.set(rx, ry + (scale * 0.35), rz);
        dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        dummy.scale.set(scale * 1.2, scale * 0.75, scale * 1.0);
        dummy.updateMatrix();
        rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.castShadow = true; rocks.receiveShadow = true;
    decorGroup.add(rocks);

    // Partículas (igual que antes)
    const count = 120, positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 45;
        positions[i * 3 + 1] = 1 + Math.random() * 8;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 45;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xfef08a, size: 0.18, transparent: true, opacity: 0.85 });
    ambientParticles = new THREE.Points(pGeo, pMat); scene.add(ambientParticles);
}

/* ============================================================
 * UTILIDADES Y BOOT
 * ============================================================ */
function safeCall(label, fn) {
    try { fn(); } catch (err) { console.warn(`[${label}] Error controlado:`, err); }
}

function isGamePaused() {
    if (isMapOpen) return true;
    if (window.TotkMgr && typeof window.TotkMgr.isModalOpen === 'function' && window.TotkMgr.isModalOpen()) return true;
    const gameOverEl = document.getElementById('game-over');
    if (gameOverEl && gameOverEl.style.display === 'flex') return true;
    return false;
}

function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg; t.style.opacity = 1;
    clearTimeout(t._timer); t._timer = setTimeout(() => t.style.opacity = 0, 2500);
}

function updateChemistryUI() {
    // Función para actualizar la UI del laboratorio en el futuro
}

function bootGame() {
    if (gameBooted) return;
    gameBooted = true;

    if (typeof THREE === 'undefined') { showToast("Three.js no cargó."); return; }

    init3D();
    initMapCanvases();
    safeCall('CelestialCores', initCelestialCores);

    if (window.AudioMgr) {
        safeCall('AudioSystem', () => window.AudioMgr.init());
        document.body.addEventListener('click', () => {
            if (window.AudioMgr && window.AudioMgr.audioCtx && window.AudioMgr.audioCtx.state === 'suspended') {
                window.AudioMgr.audioCtx.resume();
                if (!window.AudioMgr.isUnlocked) {
                    window.AudioMgr.isUnlocked = true;
                    window.AudioMgr.startMusic(currentLayer || 'surface');
                }
            }
        }, { once: true });
    }

    if (window.SaveManager) {     setTimeout(() => {         safeCall('SaveManager', () => console.log('💾 [SaveManager] Listo.'));     }, 100); }
    if (window.TerrainMgr) safeCall('TerrainMgr', () => window.TerrainMgr.init());
    if (window.SelfHealer) safeCall('SelfHealer', () => window.SelfHealer.init());
    if (window.RealTimeAgent) safeCall('RealTimeAgent', () => window.RealTimeAgent.init());
    if (window.ClimateMgr) safeCall('ClimateMgr', () => window.ClimateMgr.init());
  if (window.SkyMgr) {
    try { window.SkyMgr.init(scene, dirLight, hemiLight); } 
    catch(e) { console.error('❌ Error dentro de SkyManager.init:', e); }
} else {
    console.error('❌ SkyManager no existe en window. Revisa el index.html');
  }
  if (window.ProgressionMgr) {     safeCall('ProgressionMgr', () => {         try { window.ProgressionMgr.init(); }          catch(e) { console.warn('⚠️ Error en ProgressionMgr.init:', e); }     }); }
    if (window.WorldLifeMgr) safeCall('WorldLifeMgr', () => window.WorldLifeMgr.init(scene));
    if (window.TotkMgr) safeCall('TotkMgr', () => window.TotkMgr.init(scene));
    if (window.ClockMgr) safeCall('WorldClock', () => window.ClockMgr.init(scene, dirLight, hemiLight));
    if (window.CelestialEngine) safeCall('CelestialEngine', () => console.log("🪐 [Sistema Solar] Motor de relatividad activo."));
    if (window.AtmosPhysics) safeCall('AtmosPhysics', () => console.log("🌍 [Atmósfera] Física de fluidos y termodinámica activa."));
    // ✅ FIX S2: forzar primer tick de AtmosPhysics antes de cycleWeather
if (window.AtmosPhysics && playerGroup) {
    safeCall('AtmosPhysicsFirstTick', () => 
        window.AtmosPhysics.update(0.016, playerGroup.position));
}
  // ✅ FASE 0: Universo Vivo
if (window.UniversalEngine && window.UniversalEngine.init) {
    safeCall('UniversalEngineInit', () => window.UniversalEngine.init(scene));
}
if (window.UniversePersistence) {
    safeCall('UniversePersistence', () => window.UniversePersistence.init());
}
    if (window.WaterMgr) safeCall('WaterMgr', () => console.log("💧 [Agua] Sistema de humedad activo."));
    if (window.ChemistryMgr) safeCall('ChemistryMgr', () => console.log("🧪 [Química] Laboratorio de reacciones listo."));
    if (window.SeasonMgr) safeCall('SeasonMgr', () => console.log("🍂 [Estaciones] Ciclo orbital activo."));
    if (window.TotkChestMgr) safeCall('TotkChestMgr', () => window.TotkChestMgr.init(scene, getTerrainHeight));
    
    if (window.ObserverBridge) {
        safeCall('ObserverBridge', () => window.ObserverBridge.init(scene));
    } else {
        console.warn('⚠️ ObserverBridge no cargado.');
    }
    
    if (window.EnemyAISystem) {
        safeCall('EnemyAISystem', () => {
            window.EnemyAISystem.init();
            setTimeout(() => { if (enemies3D.length === 0) spawnLayerEnemies(currentLayer); }, 1000);
        });
    }

    safeCall('ResourceNodes', () => spawnResourceNodes(currentLayer));
    safeCall('TreeNodes', () => spawnTreesForLayer(currentLayer));
    updateHeartsUI(); updateRupeesUI(); updateInventoryUI(); updateAdventureUI();

    if (playerGroup) {
        updateChunks(playerGroup.position.x, playerGroup.position.z);
        if (window.WorldLifeMgr) {
            safeCall('WorldLifeUpdate', () => window.WorldLifeMgr.update(0, playerGroup.position, currentLayer, getTerrainHeight));
        }
    }

    renderMaps(true);
  // ✅ PATCH-23/24/25: Sistema de vista panorámica + impostores + islas
if (window.DistantLOD) safeCall('DistantLOD', () => window.DistantLOD.init(scene));
if (window.SkyIslands) safeCall('SkyIslands', () => window.SkyIslands.init(scene));
if (window.Panorama) safeCall('Panorama', () => window.Panorama.init(scene, camera, window.SkyMgr));
    animate();
    showToast("Mundo 3D cargado correctamente");
    setTimeout(checkAudioUnlock, 2500);
}

function checkAudioUnlock() {
    if (!window.AudioMgr || window.AudioMgr.isUnlocked) return;
    if (document.getElementById('audio-unlock-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'audio-unlock-btn'; btn.innerHTML = '🔊 Toca aquí para activar el audio';
    btn.style.cssText = `position:fixed; bottom:50%; left:50%; transform:translate(-50%,50%); z-index:9999; background:rgba(13,17,23,0.98); color:#8AD3CC; border:2px solid #8AD3CC; padding:15px 30px; border-radius:10px; font-size:16px; cursor:pointer; font-family:'Cinzel', serif; box-shadow:0 0 25px rgba(138,211,204,0.7); font-weight:bold;`;
    btn.onclick = () => {
        if (window.AudioMgr.audioCtx && window.AudioMgr.audioCtx.state === 'suspended') window.AudioMgr.audioCtx.resume();
        if (!window.AudioMgr.isUnlocked) {
            window.AudioMgr.isUnlocked = true;
            window.AudioMgr.startMusic(window.AudioMgr.currentLayer || 'surface');
            showToast("🔊 Audio Activado");
        }
        btn.remove();
    };
    document.body.appendChild(btn);
}



/* ============================================================
 * JUGADOR Y TERRENO
 * ============================================================ */
function triggerJump() {
    if (isGamePaused() || !playerGroup) return;

    if (targetEnemy && (input.x !== 0 || input.y !== 0)) {
        const enemyPos = targetEnemy.group.position;
        const dist = playerGroup.position.distanceTo(enemyPos);

        const enemyAttacking = targetEnemy.isAttacking === true;
        const perfectWindow = enemyAttacking && dist < 4.0;
        // ✅ FIX S3: solo un perfect dodge cada 5s por enemigo
        const now = performance.now();
        const lastDodge = targetEnemy._lastPerfectDodge || 0;
        const canPerfectDodge = (now - lastDodge) > 5000;

            if (perfectWindow && canPerfectDodge) {
        targetEnemy._lastPerfectDodge = now;
        window.flurryRushActive = true;
        window.flurryRushTimer = 3.0;
        window._flurryCollapseDone = false; // ✅ reset AQUÍ, antes del return
        showToast("💨 ¡PERFECT DODGE! ¡Flurry Rush activado!");
        if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('portal');
        player.invulnTimer = 1.5;
    } else {
        player.invulnTimer = 0.6;
        showToast("💨 Esquivando...");
    }
    
    const dodgeDir = new THREE.Vector3(input.x, 0, -input.y).normalize();
    playerGroup.position.addScaledVector(dodgeDir, 20.0 * 0.15);

    if (input.y < 0) playerGroup.rotation.x = 0.5;
    else playerGroup.rotation.z = input.x * 0.5;
    setTimeout(() => {
        if (playerGroup) { playerGroup.rotation.x = 0; playerGroup.rotation.z = 0; }
    }, 300);
    return;
}

    // Salto normal
    if (isGrounded) {
        velocityY = CONFIG.JUMP_FORCE;
        isGrounded = false;
        player.jumpGraceTimer = 0.08;
        playerGroup.position.y += 0.05;
        if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('jump');
    }
}

function respawnPlayer() {
    player.hp = player.maxHp; player.stamina = player.maxStamina;
    player.invulnTimer = 1.5; player.jumpGraceTimer = 0; velocityY = 0; isGrounded = true;
    const spawnY = getTerrainHeight(0, 0) + 2.0;
    if (playerGroup) { playerGroup.position.set(0, spawnY, 0); playerGroup.visible = true; }
    const gameOverEl = document.getElementById('game-over'); if (gameOverEl) gameOverEl.style.display = 'none';
    updateHeartsUI(); updateStaminaUI(); showToast("Has reaparecido");
}

function damagePlayer(amount, reasonText) {
    if (player.invulnTimer > 0 || player.hp <= 0) return;

    let defense = window.EquipmentMgr ? window.EquipmentMgr.getDefense() : 0;
    let finalDamage = Math.max(1, amount - defense);
    player.hp -= finalDamage;

    // ✅ FIX B2: invulnerabilidad post-golpe (0.8s estilo BOTW)
    player.invulnTimer = 0.8;

    updateHeartsUI();
    if (reasonText) showToast(reasonText);

    if (player.hp <= 0) {
        player.hp = 0;
        if (playerGroup) playerGroup.visible = true;
        updateHeartsUI();
        const gameOverEl = document.getElementById('game-over');
        if (gameOverEl) gameOverEl.style.display = 'flex';
    // ✅ NUEVO: El Oráculo aprende de la muerte
    if (window.OracleBrain) {
        window.OracleBrain.registerDeath(reasonText || "Causas desconocidas");
    }
    }
}

function getTerrainHeight(wx, wz) {
    let base = Math.sin(wx * 0.08) * Math.cos(wz * 0.08) * 4 + 4;
    if (currentLayer === 'sky') base += 40;
    if (currentLayer === 'depths') base -= 25;
    let editDelta = 0;
    if (window.TerrainMgr && typeof window.TerrainMgr.getHeightDelta === 'function') {
        editDelta = window.TerrainMgr.getHeightDelta(currentLayer, wx, wz);
    }
    return Math.max(1, base + editDelta);
}

function getBlock(wx, wy, wz) {
    let surfaceY = Math.floor(getTerrainHeight(wx, wz));
    if (wy < surfaceY) return 2;
    if (wy === surfaceY) {
        if (currentLayer === 'sky') return 3;
        if (currentLayer === 'depths') return 4;
        return 1;
    }
    return 0;
}

function isBlockExposed(wx, wy, wz) {
    const neighbors = [[wx+1,wy,wz],[wx-1,wy,wz],[wx,wy+1,wz],[wx,wy-1,wz],[wx,wy,wz+1],[wx,wy,wz-1]];
    for (let i = 0; i < neighbors.length; i++) {
        if (getBlock(neighbors[i][0], neighbors[i][1], neighbors[i][2]) === 0) return true;
    }
    return false;
}

function modifyTerrainUnderPlayer(deltaHeight) {
    if (isGamePaused() || !playerGroup) return;
    const wx = Math.round(playerGroup.position.x + Math.sin(playerGroup.rotation.y) * 2.0);
    const wz = Math.round(playerGroup.position.z + Math.cos(playerGroup.rotation.y) * 2.0);
    if (window.TerrainMgr) window.TerrainMgr.modifyHeight(currentLayer, wx, wz, deltaHeight);
    const cx = Math.floor(wx / CONFIG.CHUNK_SIZE), cz = Math.floor(wz / CONFIG.CHUNK_SIZE);
    for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
            const cKey = `${cx+dx},${cz+dz}`, oldChunk = activeChunks.get(cKey);
            if (oldChunk) {
                worldGroup.remove(oldChunk); disposeMesh(oldChunk);
                const rebuilt = buildChunkMesh(cx+dx, cz+dz); worldGroup.add(rebuilt); activeChunks.set(cKey, rebuilt);
            }
        }
    }
    treeNodes.forEach(t => { if (t.mesh && t.mesh.visible) t.mesh.position.y = getTerrainHeight(t.x, t.z); });
    showToast(deltaHeight < 0 ? "⛏️ Terreno excavado." : "🧱 Terreno elevado.");
}

/* ============================================================
 * CHUNKS
 * ============================================================ */
let _lastChunkKey = '';

function updateChunks(playerX, playerZ) {
    if (!worldGroup) return;
    const newKey = `${Math.floor(playerX / CONFIG.CHUNK_SIZE)},${Math.floor(playerZ / CONFIG.CHUNK_SIZE)}`;
    if (newKey === _lastChunkKey) return; // ✅ FIX P5: solo si cambia de chunk
    _lastChunkKey = newKey;
    // ... resto igual

    let pChunkX = Math.floor(playerX / CONFIG.CHUNK_SIZE), pChunkZ = Math.floor(playerZ / CONFIG.CHUNK_SIZE);
    let neededChunks = new Set();
    for (let cx = pChunkX - CONFIG.RENDER_DISTANCE; cx <= pChunkX + CONFIG.RENDER_DISTANCE; cx++) {
        for (let cz = pChunkZ - CONFIG.RENDER_DISTANCE; cz <= pChunkZ + CONFIG.RENDER_DISTANCE; cz++) {
            let key = `${cx},${cz}`; neededChunks.add(key);
            if (!activeChunks.has(key)) {
                let chunkMesh = buildChunkMesh(cx, cz); worldGroup.add(chunkMesh); activeChunks.set(key, chunkMesh);
            }
        }
    }
    for (let [key, chunkMesh] of activeChunks.entries()) {
        if (!neededChunks.has(key)) { worldGroup.remove(chunkMesh); disposeMesh(chunkMesh); activeChunks.delete(key); }
    }
    const chunkCountEl = document.getElementById('chunk-count'); if (chunkCountEl) chunkCountEl.textContent = activeChunks.size;
    activeChunks.forEach((chunk) => {
        if (chunk.userData.fade !== undefined && chunk.userData.fade < 1.0) {
            chunk.userData.fade = Math.min(1.0, chunk.userData.fade + 0.05);
            chunk.traverse(child => { if (child.isMesh && child.material) child.material.opacity = chunk.userData.fade; });
        }
    });
}

// ✅ PATCH-35: Materiales cacheados (solo se crean 1 vez)
const cachedChunkMaterials = {};
function getChunkMaterial(type) {
    if (cachedChunkMaterials[type]) return cachedChunkMaterials[type];
    
    let map = proceduralTextures[type];
    // ✅ FIX: Añadir flatShading a MeshLambertMaterial (aunque Three.js se queje, da un toque estilizado)
    let opts = { map: map, transparent: true, opacity: 0 };
    
    // En Three.js r128, MeshLambertMaterial ignora flatShading, 
    // pero podemos simularlo con MeshPhongMaterial para los bloques
    cachedChunkMaterials[type] = new THREE.MeshPhongMaterial({ 
        map: map, 
        transparent: true, 
        opacity: 0,
        shininess: 10,
        flatShading: true
    });
    return cachedChunkMaterials[type];
}

function buildChunkMesh(cx, cz) {
    const chunkGroup = new THREE.Group(); 
    chunkGroup.userData.fade = 0.0;
    const mats = { 1: getChunkMaterial(1), 2: getChunkMaterial(2), 3: getChunkMaterial(3), 4: getChunkMaterial(4) };
    
    let startX = cx * CONFIG.CHUNK_SIZE, startZ = cz * CONFIG.CHUNK_SIZE;
    let positions = { 1: [], 2: [], 3: [], 4: [] };
    let indices = { 1: [], 2: [], 3: [], 4: [] };
    let uvs = { 1: [], 2: [], 3: [], 4: [] };
    let vertexCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };

    // Plantilla de un cubo (vértices, uvs, índices)
    const cubeVerts = [
        [-0.5, -0.5,  0.5], [ 0.5, -0.5,  0.5], [ 0.5,  0.5,  0.5], [-0.5,  0.5,  0.5], // Frente
        [ 0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5,  0.5, -0.5], [ 0.5,  0.5, -0.5], // Atrás
        [-0.5,  0.5,  0.5], [ 0.5,  0.5,  0.5], [ 0.5,  0.5, -0.5], [-0.5,  0.5, -0.5], // Arriba
        [-0.5, -0.5, -0.5], [ 0.5, -0.5, -0.5], [ 0.5, -0.5,  0.5], [-0.5, -0.5,  0.5], // Abajo
        [ 0.5, -0.5,  0.5], [ 0.5, -0.5, -0.5], [ 0.5,  0.5, -0.5], [ 0.5,  0.5,  0.5], // Derecha
        [-0.5, -0.5, -0.5], [-0.5, -0.5,  0.5], [-0.5,  0.5,  0.5], [-0.5,  0.5, -0.5]  // Izquierda
    ];
    const cubeUvs = [ 0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0 ];
    const cubeIndices = [ 0,1,2, 0,2,3,  4,5,6, 4,6,7,  8,9,10, 8,10,11,  12,13,14, 12,14,15,  16,17,18, 16,18,19,  20,21,22, 20,22,23 ];

    for (let x = 0; x < CONFIG.CHUNK_SIZE; x++) {
        for (let z = 0; z < CONFIG.CHUNK_SIZE; z++) {
            let wx = startX + x, wz = startZ + z;
            let surfaceY = Math.floor(getTerrainHeight(wx, wz));
            let minY = Math.max(0, surfaceY - 2);
            
            for (let y = minY; y <= surfaceY; y++) {
                let type = getBlock(wx, y, wz);
                // ✅ Solo construimos bloques expuestos (los de abajo no se ven)
                if (type > 0 && isBlockExposed(wx, y, wz)) {
                    const offset = vertexCounts[type];
                    for (let i = 0; i < 24; i++) {
                        positions[type].push(cubeVerts[i][0] + wx, cubeVerts[i][1] + y, cubeVerts[i][2] + wz);
                    }
                    // ✅ FIX: Mapeo de UV correcto para texturas repetidas
const uvTemplate = [0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0,  0,1, 1,1, 1,0, 0,0];
for (let i = 0; i < 48; i += 2) {
    uvs[type].push(uvTemplate[i], uvTemplate[i+1]);
}
                    for (let i = 0; i < 36; i++) {
                        indices[type].push(cubeIndices[i] + offset);
                    }
                    vertexCounts[type] += 24;
                }
            }
        }
    }

    for (let type in positions) {
        if (positions[type].length > 0) {
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(positions[type], 3));
            geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs[type], 2));
            geo.setIndex(indices[type]);
            geo.computeVertexNormals();
            chunkGroup.add(new THREE.Mesh(geo, mats[type]));
        }
    }
    return chunkGroup;
}

function disposeMesh(mesh) {
    mesh.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
            else child.material.dispose();
        }
    });
}

/* ============================================================
 * ÁRBOLES Y RECURSOS
 * ============================================================ */
function createTreeMesh(x, y, z, layerKey) {
    const group = new THREE.Group();
    const trunkColor = layerKey === 'depths' ? 0x4c1d95 : 0x6b3e26;
    const canopyColor = layerKey === 'sky' ? 0x7dd3fc : (layerKey === 'depths' ? 0x9333ea : 0x2d6a4f);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.8, 7), new THREE.MeshLambertMaterial({ color: trunkColor }));
    trunk.position.y = 0.9; group.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.3, 7), new THREE.MeshLambertMaterial({ color: canopyColor, flatShading: true }));
    crown.position.y = 2.6; group.add(crown);
    group.position.set(x, y, z); return group;
}

function clearTrees() {
    if (!treeGroup) return;
    while (treeGroup.children.length > 0) { const child = treeGroup.children[0]; treeGroup.remove(child); disposeMesh(child); }
    treeNodes = [];
}

function spawnTreesForLayer(layerKey) {
    clearTrees(); if (!treeGroup) return;
    const centerX = playerGroup ? playerGroup.position.x : 0, centerZ = playerGroup ? playerGroup.position.z : 0;
    for (let i = 0; i < CONFIG.TREE_COUNT; i++) {
        const angle = (i / CONFIG.TREE_COUNT) * Math.PI * 2 + 0.25, radius = 7 + (i % 4) * 5;
        const tx = Math.round(centerX + Math.cos(angle) * radius), tz = Math.round(centerZ + Math.sin(angle) * radius);
        const ty = getTerrainHeight(tx, tz);
        const mesh = createTreeMesh(tx, ty, tz, layerKey); treeGroup.add(mesh);
        treeNodes.push({ id: `tree_${i}`, x: tx, z: tz, chopped: false, respawnTimer: 0, mesh });
    }
}

function plantTreeAtPlayer() {
    if (isGamePaused() || !playerGroup || !treeGroup) return;
    if ((playerInventory.wood || 0) < 2) { showToast("Necesitas 2 Madera."); return; }
    const tx = Math.round(playerGroup.position.x + Math.sin(playerGroup.rotation.y) * 2.2);
    const tz = Math.round(playerGroup.position.z + Math.cos(playerGroup.rotation.y) * 2.2);
    const ty = getTerrainHeight(tx, tz);
    playerInventory.wood -= 2; updateInventoryUI();
    const mesh = createTreeMesh(tx, ty, tz, currentLayer); treeGroup.add(mesh);
    treeNodes.push({ id: `tree_custom_${Date.now()}`, x: tx, z: tz, chopped: false, respawnTimer: 0, mesh });
    showToast("🌱 Árbol plantado (-2 Madera).");
}

function updateTrees(dt) {
    if (!treeGroup || treeNodes.length === 0) return;
    treeNodes.forEach(tree => {
        if (!tree.chopped || !tree.mesh) return;
        tree.respawnTimer -= dt;
        if (tree.respawnTimer <= 0) {
            tree.chopped = false; tree.mesh.position.y = getTerrainHeight(tree.x, tree.z); tree.mesh.visible = true;
            showToast("🌲 Un árbol ha vuelto a brotar.");
        }
    });
}

function getResourcePoolForLayer(layerKey) {
    if (layerKey === 'sky') return [ { key: 'gold', symbol: 'Au', label: 'Oro', color: 0xffd700 }, { key: 'copper', symbol: 'Cu', label: 'Cobre', color: 0xf97316 }, { key: 'hydrogen', symbol: 'H', label: 'Hidrógeno', color: 0xa855f7 } ];
    if (layerKey === 'depths') return [ { key: 'uranium', symbol: 'U', label: 'Uranio', color: 0xff3344 }, { key: 'iron', symbol: 'Fe', label: 'Hierro', color: 0x58a6ff }, { key: 'silicon', symbol: 'Si', label: 'Silicio', color: 0x38bdf8 } ];
    return [ { key: 'iron', symbol: 'Fe', label: 'Hierro', color: 0x58a6ff }, { key: 'copper', symbol: 'Cu', label: 'Cobre', color: 0xf97316 }, { key: 'silicon', symbol: 'Si', label: 'Silicio', color: 0x38bdf8 }, { key: 'wood', symbol: 'Madera', label: 'Madera', color: 0xd97706 }, { key: 'gold', symbol: 'Au', label: 'Oro', color: 0xffd700 } ];
}

function clearResourceNodes() {
    if (!resourceGroup) return;
    while (resourceGroup.children.length > 0) { const child = resourceGroup.children[0]; resourceGroup.remove(child); disposeMesh(child); }
    resourceNodes = [];
}

function spawnResourceNodes(layerKey) {
    clearResourceNodes(); if (!resourceGroup) return;
    const pool = getResourcePoolForLayer(layerKey), centerX = playerGroup ? playerGroup.position.x : 0, centerZ = playerGroup ? playerGroup.position.z : 0;
    for (let i = 0; i < CONFIG.RESOURCE_NODE_COUNT; i++) {
        const res = pool[i % pool.length], angle = (i / CONFIG.RESOURCE_NODE_COUNT) * Math.PI * 2 + (Math.random() * 0.4);
        const radius = 5 + Math.random() * 24, rx = centerX + Math.cos(angle) * radius, rz = centerZ + Math.sin(angle) * radius;
        const ry = getTerrainHeight(rx, rz) + 0.55;
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshLambertMaterial({ color: res.color }));
        mesh.position.set(rx, ry, rz); resourceGroup.add(mesh);
        resourceNodes.push({ ...res, baseY: ry, phase: Math.random() * Math.PI * 2, respawnTimer: 0, mesh });
    }
}

function updateResourceNodes(dt) {
    if (!playerGroup || resourceNodes.length === 0) return;
    const now = performance.now() * 0.003;
    resourceNodes.forEach(node => {
        if (!node.mesh) return;
        if (!node.mesh.visible) {
            node.respawnTimer -= dt;
            if (node.respawnTimer <= 0) {
                const angle = Math.random() * Math.PI * 2, dist = 6 + Math.random() * 22;
                const nx = playerGroup.position.x + Math.cos(angle) * dist, nz = playerGroup.position.z + Math.sin(angle) * dist;
                const ny = getTerrainHeight(nx, nz) + 0.55;
                node.mesh.position.set(nx, ny, nz); node.baseY = ny; node.mesh.visible = true;
            }
            return;
        }
        node.mesh.rotation.y += 1.5 * dt; node.mesh.position.y = node.baseY + Math.sin(now + node.phase) * 0.08;
    });
}

/* ============================================================
 * ENEMIGOS Y CELESTIAL
 * ============================================================ */
function spawnLayerEnemies(layerKey) {
    if (!window.EnemyAISystem || !enemyGroup) return;
    enemies3D.forEach(e => { if (e.group) { enemyGroup.remove(e.group); disposeMesh(e.group); } });
    enemies3D = [];
    const biomeByLayer = { sky: 'plains', surface: 'plains', depths: 'depths' };
    const biome = biomeByLayer[layerKey] || 'plains', playerLevel = window.ProgressionMgr ? window.ProgressionMgr.level : 1;
    const centerX = playerGroup ? playerGroup.position.x : 0, centerZ = playerGroup ? playerGroup.position.z : 0;
    for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2, dist = 12 + i * 4;
        const ex = centerX + Math.cos(angle) * dist, ez = centerZ + Math.sin(angle) * dist;
        const ey = getTerrainHeight(ex, ez) + 0.55;
        const enemy = window.EnemyAISystem.spawnEnemyForBiome(biome, playerLevel, ex, ey, ez);
        enemies3D.push(enemy); enemyGroup.add(enemy.group);
    }
}

function spawnBloodMoonEnemies() {
    if (!window.EnemyAISystem || !enemyGroup) return;
    enemies3D.forEach(e => { if (e.group) { enemyGroup.remove(e.group); disposeMesh(e.group); } });
    enemies3D = [];
    const playerLevel = window.ProgressionMgr ? window.ProgressionMgr.level : 1;
    const centerX = playerGroup ? playerGroup.position.x : 0, centerZ = playerGroup ? playerGroup.position.z : 0;
    for (let i = 0; i < 15; i++) {
        const angle = (i / 15) * Math.PI * 2, dist = 10 + Math.random() * 20;
        const ex = centerX + Math.cos(angle) * dist, ez = centerZ + Math.sin(angle) * dist;
        const ey = getTerrainHeight(ex, ez) + 0.55;
        const enemy = window.EnemyAISystem.spawnEnemyForBiome('depths', playerLevel, ex, ey, ez);
        enemy.name = `[LUNA DE SANGRE] ${enemy.name}`;
        enemy.hp *= 2; enemy.maxHp *= 2; enemy.speed *= 1.3; enemy.rewardXp *= 2; enemy.rewardRupees *= 2;
        enemies3D.push(enemy); enemyGroup.add(enemy.group);
    }
}

function clearBloodMoonEnemies() {
    if (!enemyGroup) return;
    enemies3D.forEach(e => { if (e.group) { enemyGroup.remove(e.group); disposeMesh(e.group); } });
    enemies3D = []; spawnLayerEnemies(currentLayer);
}

function initCelestialCores() {
    celestialCores = [
        { id: 'mini_sun', x: 0, z: 0, y: 1200, type: 'mini_sun', name: 'Núcleo Solar Alfa', mass: 80000, density: 4.5, radius: 40 },
        { id: 'black_hole', x: 0, z: 0, y: -600, type: 'black_hole', name: 'Singularidad Abisal', mass: 150000, density: 22.0, radius: 60 }
    ];
    celestialCores.forEach(core => {
        const geo = new THREE.SphereGeometry(12.0, 16, 16);
        const mat = new THREE.MeshBasicMaterial({ color: core.type === 'black_hole' ? 0x220044 : 0xffaa00, wireframe: core.type === 'black_hole' });
        const mesh = new THREE.Mesh(geo, mat); mesh.position.set(core.x, core.y, core.z); scene.add(mesh); core.mesh = mesh;
    });
}

function updateCelestialGravityPhysics(dt) {
    if (!playerGroup) return;
    let strongestCore = null, strongestInfluence = 0;
    celestialCores.forEach(core => {
        if (core.mesh) { core.mesh.rotation.y += 0.4 * dt; if (core.type === 'black_hole') core.mesh.rotation.x += 0.25 * dt; }
        const isRelevant = (core.type === 'mini_sun' && currentLayer === 'sky') || (core.type === 'black_hole' && currentLayer === 'depths');
        if (!isRelevant) return;
        _tempCorePos.set(core.x, playerGroup.position.y, core.z);
        const horizDist = playerGroup.position.distanceTo(_tempCorePos);
        if (horizDist < CONFIG.CELESTIAL_INFLUENCE_RADIUS && horizDist > 0.2) {
            _tempGravityDir.subVectors(_tempCorePos, playerGroup.position).normalize();
            const force = (1.0 - (horizDist / CONFIG.CELESTIAL_INFLUENCE_RADIUS))**2 * 14.0 * dt;
            if (force > strongestInfluence) { strongestInfluence = force; strongestCore = core; }
            if (core.type === 'black_hole') {
                playerGroup.position.addScaledVector(_tempGravityDir, force);
                if (horizDist < 2.2) { playerGroup.position.set(0, getTerrainHeight(0, 0) + 2, 0); damagePlayer(1, "¡Atracción de la Singularidad Abisal!"); }
            } else if (core.type === 'mini_sun') { playerGroup.position.addScaledVector(_tempGravityDir, -force * 0.85); }
        }
    });
    const nextActiveId = strongestCore ? strongestCore.id : null;
    if (nextActiveId !== activeGravityCoreId) {
        activeGravityCoreId = nextActiveId;
        if (strongestCore?.type === 'black_hole') showToast("Campo gravitacional: La Singularidad te atrae.");
        else if (strongestCore?.type === 'mini_sun') showToast("Campo solar: El Núcleo Solar empuja hacia afuera.");
    }
}

/* ============================================================
 * ACCIONES: PORTALES, INTERACCIÓN Y ATAQUE
 * ============================================================ */
function usePortablePortal() {
    if (isGamePaused() || !playerGroup) return;
    if (playerInventory.portables <= 0) { showToast("Sin Portales Portátiles."); return; }
    playerInventory.portables -= 1; updateInventoryUI();
    if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('portal');
    const pPos = playerGroup.position;
    if (portalGroup) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.16, 10, 24), new THREE.MeshBasicMaterial({ color: 0x00ffcc }));
        ring.position.set(pPos.x, pPos.y + 0.5, pPos.z); portalGroup.add(ring);
    }
    const nextX = pPos.x + Math.sin(playerGroup.rotation.y) * 14, nextZ = pPos.z + Math.cos(playerGroup.rotation.y) * 14;
    pPos.set(nextX, getTerrainHeight(nextX, nextZ) + 2.0, nextZ);
    if (window.WorldLifeMgr) window.WorldLifeMgr.resolveHouseCollisions(pPos, 0.42);
    updateChunks(nextX, nextZ); renderMaps(true);
    showToast(`¡Salto con Portal Portátil! (Restantes: ${playerInventory.portables})`);
}

function updatePortals(dt) {
    if (!portalGroup) return;
    portalGroup.children.forEach(ring => { ring.rotation.z += 2.2 * dt; ring.rotation.y += 0.8 * dt; });
}

function executeInteract() {
    if (isGamePaused() || player.interactCooldown > 0 || !playerGroup) return;
    player.interactCooldown = 0.25;
    if (window.TotkChestMgr && typeof window.TotkChestMgr.tryOpenNearestChest === 'function') {
        if (window.TotkChestMgr.tryOpenNearestChest(playerGroup.position)) { if (window.SaveMgr) window.SaveMgr.saveGame(true); return; }
    }
    if (window.TotkMgr && typeof window.TotkMgr.interactWithTotkStructures === 'function') {
        if (window.TotkMgr.interactWithTotkStructures(playerGroup.position)) return;
    }
    for (let i = 0; i < treeNodes.length; i++) {
        const tree = treeNodes[i];
        if (!tree || tree.chopped || !tree.mesh || !tree.mesh.visible) continue;
        const dx = playerGroup.position.x - tree.x, dz = playerGroup.position.z - tree.z;
        if (dx * dx + dz * dz <= CONFIG.COLLECT_RANGE * CONFIG.COLLECT_RANGE) {
            tree.chopped = true; tree.respawnTimer = 18.0; tree.mesh.visible = false;
            playerInventory.wood = (playerInventory.wood || 0) + 3; updateInventoryUI();
            if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('chop');
            showToast("🪓 Árbol talado: +3 Madera (brotará en 18s)."); return;
        }
    }
    if (window.WorldLifeMgr && typeof window.WorldLifeMgr.tryInteractWithNearbyNpc === 'function') {
        const talked = window.WorldLifeMgr.tryInteractWithNearbyNpc(playerGroup.position, {
            getRupees: () => rupees,
            addRupees: (val) => { rupees += val; updateRupeesUI(); },
            addArrows: (val) => { playerInventory.arrows += val; updateInventoryUI(); },
            addIron: (val) => { playerInventory.iron += val; updateInventoryUI(); },
            addSilicon: (val) => { playerInventory.silicon += val; updateInventoryUI(); },
            addCopper: (val) => { playerInventory.copper += val; updateInventoryUI(); },
            addUranium: (val) => { playerInventory.uranium += val; updateInventoryUI(); }
        });
        if (talked) return;
    }
    let nearestNode = null, bestDist = CONFIG.COLLECT_RANGE;
    for (let i = 0; i < resourceNodes.length; i++) {
        const n = resourceNodes[i];
        if (!n || !n.mesh || !n.mesh.visible) continue;
        const d = playerGroup.position.distanceTo(n.mesh.position);
        if (d <= bestDist) { bestDist = d; nearestNode = n; }
    }
    if (!nearestNode) { showToast("Acércate a un cofre, recurso, árbol, NPC, Atalaya o Santuario."); return; }
    playerInventory[nearestNode.key] = (playerInventory[nearestNode.key] || 0) + 1;
    nearestNode.mesh.visible = false; nearestNode.respawnTimer = 14.0; updateInventoryUI();
    if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('gather');
    showToast(`Recolectado: ${nearestNode.label} [${nearestNode.symbol}] +1`);
}

function executeAttack() {
    if (isGamePaused()) return;
    if (playerInventory.arrows <= 0) { showToast("¡Sin flechas! Fabrica en Crafteo."); return; }
    playerInventory.arrows -= 1; updateInventoryUI();
    if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('attack');
    if (!playerGroup || enemies3D.length === 0) { showToast(`Flecha disparada (${playerInventory.arrows} restantes)`); return; }
    let hitEnemy = null, bestDist = CONFIG.ATTACK_RANGE;
    for (let i = 0; i < enemies3D.length; i++) {
        const e = enemies3D[i];
        if (!e || !e.group || e.hp <= 0) continue;
        const d = playerGroup.position.distanceTo(e.group.position);
        if (d <= bestDist) { bestDist = d; hitEnemy = e; }
    }
    let dmg = window.ProgressionMgr ? window.ProgressionMgr.getAttackDamage(CONFIG.ATTACK_DAMAGE) : CONFIG.ATTACK_DAMAGE;
    if (window.bonusDamage) { dmg += window.bonusDamage; window.bonusDamage = Math.max(0, window.bonusDamage - 0.5); }
    if (hitEnemy) {
        hitEnemy.hp -= dmg;
        if (window.EnemyAISystem) window.EnemyAISystem.flashEnemyHit(hitEnemy, playerGroup.position, 1.6);
        if (hitEnemy.hp <= 0) {
            const gainedRupees = hitEnemy.rewardRupees || 5, gainedXp = hitEnemy.rewardXp || 8;
            rupees += gainedRupees; updateRupeesUI();
            if (window.ProgressionMgr) { window.ProgressionMgr.addEnemyXp(gainedXp); updateAdventureUI(); }
            showToast(`${hitEnemy.name} derrotado! +${gainedRupees} Rupias`);
            if (hitEnemy.group) { enemyGroup.remove(hitEnemy.group); disposeMesh(hitEnemy.group); }
            enemies3D = enemies3D.filter(item => item !== hitEnemy);
            if (window.SaveMgr) window.SaveMgr.saveGame(true);
            if (enemies3D.length === 0) spawnLayerEnemies(currentLayer);
        } else { showToast(`-${dmg} Daño a ${hitEnemy.name}! (${hitEnemy.hp}/${hitEnemy.maxHp} HP)`); }
    } else { showToast(`Flecha disparada (${playerInventory.arrows} restantes)`); }
}

let meleeCombo = 0;
let meleeComboTimer = 0;

function executeMelee() {
    if (isGamePaused() || !playerGroup) return;
    if (meleeComboTimer <= 0) meleeCombo = 0;
    if (player.interactCooldown > 0) return;
    player.interactCooldown = 0.3;

    meleeCombo = (meleeCombo % 3) + 1;
    meleeComboTimer = 1.5;

    if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('chop');

    if (meleeCombo === 3) {
        playerGroup.rotation.y += Math.PI * 2;
        showToast("⚔️ ¡Espadazo giratorio!");
    } else if (playerGroup.children[0]) {
        playerGroup.children[0].rotation.z = (meleeCombo % 2 === 0 ? -0.6 : 0.6);
        setTimeout(() => {
            if (playerGroup && playerGroup.children[0]) playerGroup.children[0].rotation.z = 0;
        }, 150);
    }

    // 🛡️ PARRY primero (reemplaza al golpe normal)
    if (window.shieldActive && targetEnemy) {
        showToast("🛡️ ¡PERFECT PARRY!");
        targetEnemy.hp -= 10;
        if (window.EnemyAISystem) window.EnemyAISystem.flashEnemyHit(targetEnemy, playerGroup.position, 5.0);
        return;
    }

    let hitEnemy = null, bestDist = 3.5;
    if (window.enemies3D) {
        for (let i = 0; i < window.enemies3D.length; i++) {
            const e = window.enemies3D[i];
            if (!e || !e.group || e.hp <= 0) continue;
            const d = playerGroup.position.distanceTo(e.group.position);
            if (d <= bestDist) { bestDist = d; hitEnemy = e; }
        }
    }

    let dmg = window.EquipmentMgr ? window.EquipmentMgr.getAttackDamage() + (meleeCombo * 2) : 5;

    if (hitEnemy) {
        hitEnemy.hp -= dmg;
        if (window.EnemyAISystem) window.EnemyAISystem.flashEnemyHit(hitEnemy, playerGroup.position, 2.0 + meleeCombo);
        showToast(`⚔️ Combo ${meleeCombo}! -${dmg} HP`);

        if (hitEnemy.hp <= 0) {
            if (hitEnemy.group) { enemyGroup.remove(hitEnemy.group); disposeMesh(hitEnemy.group); }
            window.enemies3D = window.enemies3D.filter(item => item !== hitEnemy);
            if (window.ProgressionMgr) window.ProgressionMgr.addEnemyXp(hitEnemy.rewardXp || 10);
        }
    }

    // ⚛️ Flurry Rush + empuje universal (independiente del hit)
   // En executeMelee, reemplaza el bloque flurry por:
if (window.QuantumBridge && window.flurryRushActive && !window._flurryCollapseDone) {
    window._flurryCollapseDone = true;
    const result = window.QuantumBridge.triggerMeasurementCollapse(playerGroup.position);
    window.flurryRushDamageBonus = result.energyReleased / 100;
}
// Y al final de triggerJump cuando activas flurry, resetea:
// window._flurryCollapseDone = false;
    if (window.UniversalEngine) {
        const agents = window.UniversalEngine.microAgents;
        for (let i = 0; i < agents.length; i++) {
            const a = agents[i];
            const dx = a.position.x - playerGroup.position.x;
            const dz = a.position.z - playerGroup.position.z;
            const dist = Math.sqrt(dx * dx + dz * dz);
            if (dist < 5.0 && dist > 0.01) {
                a.velocity.x += (dx / dist) * 5;
                a.velocity.z += (dz / dist) * 5;
            }
        }
    }
}

function toggleTorch() {
    if (isGamePaused()) return;
    if (playerInventory.torch <= 0) { showToast("No tienes antorchas."); return; }
    isTorchEquipped = !isTorchEquipped; window.playerHasTorch = isTorchEquipped;
    if (torchLight) torchLight.intensity = isTorchEquipped ? 2.0 : 0;
    if (isTorchEquipped) { showToast("🔦 Antorcha Encendida."); }
    else showToast("Antorcha apagada.");
}

/* ============================================================
 * SPRINT 14: COMBATE AVANZADO Y CÁMARA
 * ============================================================ */
function toggleTarget() {
    if (isGamePaused()) return;

    if (targetEnemy) {
        targetEnemy = null;
        if (window.playerShieldMesh) window.playerShieldMesh.visible = false;
        showToast("🎯 Objetivo liberado.");
        return;
    }

    let closestDist = 22.0;   // ✅ FIX GD3: 22 en vez de 40
    let closestEnemy = null;
    if (window.enemies3D) {
        for (let i = 0; i < window.enemies3D.length; i++) {
            const e = window.enemies3D[i];
            if (!e.group || e.hp <= 0) continue;
            const d = playerGroup.position.distanceTo(e.group.position);
            if (d < closestDist) { closestDist = d; closestEnemy = e; }
        }
    }

    if (closestEnemy) {
        targetEnemy = closestEnemy;
        if (window.playerShieldMesh) window.playerShieldMesh.visible = true;
        showToast(`🎯 Fijado: ${closestEnemy.name}`);
        if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('ui_click');
    } else {
        showToast("No hay enemigos cerca para fijar.");
    }
}


function throwBomb() {
    if (isGamePaused() || !playerGroup) return;
    if ((playerInventory.bombs || 0) <= 0) { showToast("No tienes bombas."); return; }
    playerInventory.bombs -= 1; updateInventoryUI();

    const bombGeo = new THREE.SphereGeometry(0.4, 8, 8);
    const bombMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xff0000, emissiveIntensity: 0.5 });
    const bombMesh = new THREE.Mesh(bombGeo, bombMat);
    
    const startPos = playerGroup.position.clone(); startPos.y += 1.5;
    bombMesh.position.copy(startPos); scene.add(bombMesh);

    const dir = new THREE.Vector3(Math.sin(playerGroup.rotation.y), 0.5, Math.cos(playerGroup.rotation.y));
    activeBombs.push({ mesh: bombMesh, velocity: dir.multiplyScalar(15.0), timer: 2.5 });
    if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('portal');
}

function updateBombs(dt) {
    for (let i = activeBombs.length - 1; i >= 0; i--) {
        let bomb = activeBombs[i];
        bomb.velocity.y -= 20.0 * dt;
        bomb.mesh.position.addScaledVector(bomb.velocity, dt);
        bomb.mesh.rotation.x += 5 * dt; bomb.mesh.rotation.z += 5 * dt;
        bomb.timer -= dt;
        let groundY = getTerrainHeight(bomb.mesh.position.x, bomb.mesh.position.z) + 0.4;
        if (bomb.mesh.position.y <= groundY || bomb.timer <= 0) {
            explodeBomb(bomb.mesh.position);
            scene.remove(bomb.mesh); bomb.mesh.geometry.dispose(); bomb.mesh.material.dispose();
            activeBombs.splice(i, 1);
        }
    }
}

function explodeBomb(position) {
    showToast("💥 ¡EXPLOSIÓN!");
    if (window.AudioMgr && window.AudioMgr.isUnlocked) window.AudioMgr.playSFX('thunder');

    const explosionGeo = new THREE.SphereGeometry(1, 16, 16);
    const explosionMat = new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.8 });
    const explosionMesh = new THREE.Mesh(explosionGeo, explosionMat);
    explosionMesh.position.copy(position); scene.add(explosionMesh);

    let scale = 1;
    const animInterval = setInterval(() => {
        scale += 1.5; explosionMesh.scale.set(scale, scale, scale); explosionMesh.material.opacity -= 0.1;
        if (explosionMesh.material.opacity <= 0) {
            clearInterval(animInterval); scene.remove(explosionMesh); explosionMesh.geometry.dispose(); explosionMesh.material.dispose();
        }
    }, 30);

    if (window.enemies3D) {
        window.enemies3D.forEach(enemy => {
            if (!enemy.group || enemy.hp <= 0) return;
            const dist = enemy.group.position.distanceTo(position);
            if (dist < 6.0) {
                const dmg = Math.round(20 - dist * 2);
                enemy.hp -= dmg;
                window.EnemyAISystem.flashEnemyHit(enemy, position, 5.0);
                enemy.knockbackX = (enemy.group.position.x - position.x) * 2;
                enemy.knockbackZ = (enemy.group.position.z - position.z) * 2;
                enemy.knockbackY = 5.0;
                if (enemy.hp <= 0) {
                    if (enemy.group) { enemyGroup.remove(enemy.group); disposeMesh(enemy.group); }
                    window.enemies3D = window.enemies3D.filter(e => e !== enemy);
                    if (window.ProgressionMgr) window.ProgressionMgr.addEnemyXp(enemy.rewardXp || 10);
                }
            }
        });
    }
}

/* ============================================================
 * UI / HUD
 * ============================================================ */
function updateHeartsUI() {
    const container = document.getElementById('hearts-container'); if (!container) return;
    container.innerHTML = '';
    for (let i = 0; i < player.maxHp; i++) {
        const heart = document.createElement('div'); heart.className = 'heart' + (i < player.hp ? '' : ' empty'); container.appendChild(heart);
    }
}
function updateRupeesUI() { const r = document.getElementById('rupees'); if (r) r.textContent = `💎 ${rupees} Rupias`; }
function updateStaminaUI() {
    const fillPath = document.querySelector('.stamina-fill');
    if (fillPath) { const pct = Math.max(0, Math.min(100, (player.stamina / player.maxStamina) * 100)); fillPath.style.strokeDasharray = `${pct}, 100`; }
}
function updateInventoryUI() {
    const el = id => document.getElementById(id);
    if (el('inv-torch')) el('inv-torch').textContent = playerInventory.torch; 
    if (el('inv-gold')) el('inv-gold').textContent = playerInventory.gold;
    if (el('inv-uranium')) el('inv-uranium').textContent = playerInventory.uranium;
    if (el('inv-iron')) el('inv-iron').textContent = playerInventory.iron;
    if (el('inv-copper')) el('inv-copper').textContent = playerInventory.copper;
    if (el('inv-silicon')) el('inv-silicon').textContent = playerInventory.silicon;
    if (el('inv-hydrogen')) el('inv-hydrogen').textContent = playerInventory.hydrogen;
    if (el('inv-arrows')) el('inv-arrows').textContent = playerInventory.arrows;
    if (el('inv-portables')) el('inv-portables').textContent = playerInventory.portables;
    if (el('inv-wood')) el('inv-wood').textContent = playerInventory.wood;
}
function updateAdventureUI() {
    if (!window.ProgressionMgr) return;
    const el = id => document.getElementById(id);
    if (el('adv-level')) el('adv-level').textContent = window.ProgressionMgr.level;
    if (el('adv-xp')) el('adv-xp').textContent = `${window.ProgressionMgr.xp} / ${window.ProgressionMgr.nextLevelXp}`;
    if (el('adv-stat-points')) el('adv-stat-points').textContent = window.ProgressionMgr.statPoints;
    if (el('stat-vit-lvl')) el('stat-vit-lvl').textContent = window.ProgressionMgr.stats.vitality;
    if (el('stat-str-lvl')) el('stat-str-lvl').textContent = window.ProgressionMgr.stats.strength;
    if (el('stat-agi-lvl')) el('stat-agi-lvl').textContent = window.ProgressionMgr.stats.agility;
}
function spendStatPoint(statKey) {
    if (!window.ProgressionMgr) return;
    if (window.ProgressionMgr.upgradeStat(statKey)) { updateAdventureUI(); if (window.SaveMgr) window.SaveMgr.saveGame(true); }
}
function updateCompendiumUI() {
    const list = document.getElementById('compendium-list'); if (!list || !window.EnemyAISystem) return;
    list.innerHTML = '';
    Object.keys(window.EnemyAISystem.biomeDifficulty).forEach(biomeKey => {
        const data = window.EnemyAISystem.biomeDifficulty[biomeKey];
        const div = document.createElement('div'); div.style.cssText = `background:rgba(22,27,34,0.8); border:1px solid #38bdf8; border-radius:6px; padding:6px; margin-bottom: 4px;`;
        div.innerHTML = `<div style="display:flex; justify-content:space-between;"><strong style="color:${data.color}">${data.namePrefix} Ente</strong><span style="font-size:9px; color:#8b949e;">Bioma: ${biomeKey}</span></div><div style="font-size:9px; color:#cbd5e1; margin-top:4px;"><strong>Comportamiento:</strong> ${data.aggression} (Mult. Nivel: x${data.levelMultiplier})</div>`;
        list.appendChild(div);
    });
}
function updateSystemUI() {
    const list = document.getElementById('autosave-list'); if (!list) return;
    list.innerHTML = '';
    if (!window.SaveManager) { list.innerHTML = '<div style="color:#ff3344;">Error: SaveManager no cargado.</div>'; return; }
    const manualData = window.SaveManager.getManualSlot(), autoData = window.SaveManager.getAutoSlots();
    if (!manualData && autoData.length === 0) { list.innerHTML = '<div style="color:#8b949e;">No hay partidas guardadas aún.</div>'; return; }
    if (manualData) {
        const date = new Date(manualData.timestamp).toLocaleTimeString();
        list.innerHTML += `<div style="padding:6px; border:1px solid #d4af37; border-radius:4px; background:rgba(212,175,55,0.1); margin-bottom:4px;"><div style="display:flex; justify-content:space-between; align-items:center;"><div><strong style="color:#d4af37;">💾 Manual</strong><br><span style="font-size:10px;">Nv.${manualData.level} | ${manualData.layer.toUpperCase()} | ${date}</span></div><button class="hud-btn" style="padding:4px 8px; font-size:10px;" onclick="window.SaveMgr.loadGame('manual')">Cargar</button></div></div>`;
    }
    autoData.slice(0, 3).forEach((slot) => {
        const date = new Date(slot.timestamp).toLocaleTimeString();
        list.innerHTML += `<div style="padding:6px; border:1px solid #30363d; border-radius:4px; margin-top:2px;"><div style="display:flex; justify-content:space-between; align-items:center;"><div><strong style="color:#8AD3CC;">⏱️ Auto #${slot.index + 1}</strong><br><span style="font-size:10px;">Nv.${slot.level} | ${slot.layer.toUpperCase()} | ${date}</span></div><button class="hud-btn" style="padding:4px 8px; font-size:10px;" onclick="window.SaveMgr.loadGame('auto', ${slot.index})">Cargar</button></div></div>`;
    });
}

/* ============================================================
 * INIT 3D
 * ============================================================ */
function init3D() {
    const canvas = document.getElementById('game-canvas'); if (!canvas) return;
    initProceduralTextures(); scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 220);
    renderer = new THREE.WebGLRenderer({ canvas: canvas, powerPreference: "high-performance", antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    hemiLight = new THREE.HemisphereLight(0x9d4edd, 0x3a1c4d, 0.6); hemiLight.position.set(0, 50, 0); scene.add(hemiLight);
    dirLight = new THREE.DirectionalLight(0xffaa00, 1.5); dirLight.position.set(-30, 20, 30); 
    dirLight.castShadow = true; dirLight.shadow.mapSize.width = 1024; dirLight.shadow.mapSize.height = 1024; scene.add(dirLight);

    if (window.SkyMgr) window.SkyMgr.init(scene, dirLight, hemiLight);
    else console.error('❌ SkyManager no cargado.');

    worldGroup = new THREE.Group();
    enemyGroup = new THREE.Group();
    portalGroup = new THREE.Group();
    resourceGroup = new THREE.Group();
    treeGroup = new THREE.Group();
    scene.add(worldGroup, enemyGroup, portalGroup, resourceGroup, treeGroup);

    initBotwHorizon();
    initCozyDecorations();
    createPlayerCharacter();

    // Forzamos la detección de móvil
    isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || ('ontouchstart' in window);
    if (isMobile) {
        document.getElementById('touch-controls')?.classList.remove('hidden');
        initAndroidControls(); initTouchCameraLook();
    } else { initKeyboardControls(); }
    window.addEventListener('resize', onWindowResize);
// ✅ FIX S9: exponer grupos al window para el Oráculo y debug
window.playerGroup = playerGroup;
window.worldGroup = worldGroup;
window.enemyGroup = enemyGroup;
window.portalGroup = portalGroup;
window.resourceGroup = resourceGroup;
window.treeGroup = treeGroup;
window.scene = scene;
window.camera = camera;
window.renderer = renderer;
}

function createPlayerCharacter() {
    const pGroup = new THREE.Group();
    const bodyCanvas = document.createElement('canvas'); bodyCanvas.width = 16; bodyCanvas.height = 16;
    const bctx = bodyCanvas.getContext('2d');
    bctx.fillStyle = '#2d6a4f'; bctx.fillRect(0, 0, 16, 16);
    bctx.fillStyle = '#5c3a21'; bctx.fillRect(0, 12, 16, 4);
    bctx.fillStyle = '#ffd700'; bctx.fillRect(7, 13, 2, 2);
    bctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let i = 0; i < 20; i++) bctx.fillRect(Math.random() * 16, Math.random() * 12, 1, 1);
    const bodyTexture = new THREE.CanvasTexture(bodyCanvas); bodyTexture.magFilter = THREE.NearestFilter; bodyTexture.needsUpdate = true;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.4), new THREE.MeshLambertMaterial({ map: bodyTexture, color: 0xffffff }));
    body.position.y = 0.5; pGroup.add(body);

    const headCanvas = document.createElement('canvas'); headCanvas.width = 16; headCanvas.height = 16;
    const hctx = headCanvas.getContext('2d');
    hctx.fillStyle = '#ffdbac'; hctx.fillRect(0, 0, 16, 16);
    hctx.fillStyle = '#6b3e26'; hctx.fillRect(0, 0, 16, 5);
    hctx.fillStyle = '#6b3e26'; hctx.fillRect(2, 5, 3, 2); hctx.fillRect(8, 5, 4, 2);
    hctx.fillStyle = '#000000'; hctx.fillRect(4, 8, 2, 2); hctx.fillRect(10, 8, 2, 2);
    const headTexture = new THREE.CanvasTexture(headCanvas); headTexture.magFilter = THREE.NearestFilter;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshLambertMaterial({ map: headTexture }));
    head.position.y = 1.2; pGroup.add(head);

    const marker = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 4), new THREE.MeshBasicMaterial({ color: 0xff3344 }));
    marker.position.y = 1.6; pGroup.add(marker);

    pGroup.position.set(0, getTerrainHeight(0, 0) + 2.2, 0);
    torchLight = new THREE.PointLight(0xffaa00, 0, 15); torchLight.position.set(0, 1.5, 0); torchLight.castShadow = true; pGroup.add(torchLight); 
   // 🛡️ SPRINT 18: Escudo Visual (Se activa con Z-Target)
const shieldGeo = new THREE.BoxGeometry(0.6, 0.8, 0.1);
const shieldMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8, emissive: 0x0a3a5c });
const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
shieldMesh.position.set(0, 0.8, 0.4); // Delante del personaje
shieldMesh.visible = false;
pGroup.add(shieldMesh);
window.playerShieldMesh = shieldMesh; // Guardar referencia global
  scene.add(pGroup); playerGroup = pGroup;
}

function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight);
}

/* ============================================================
 * CONTROLES
 * ============================================================ */
function initKeyboardControls() {
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Escape') { if (isMapOpen) { toggleMap(); return; } }
        if (e.code === 'KeyF') executeMelee();
        if (e.code === 'KeyG') toggleTorch();
        if (e.code === 'KeyW') keys.w = true; if (e.code === 'KeyA') keys.a = true; if (e.code === 'KeyS') keys.s = true; if (e.code === 'KeyD') keys.d = true;
        if (e.code === 'KeyShiftLeft') player.isSprinting = true;
        if (e.code === 'Space') triggerJump(); if (e.code === 'KeyK') executeInteract();
        if (e.code === 'KeyJ' && !e.repeat) { isAiming = true; document.getElementById('crosshair').style.display = 'block'; }
        if (e.code === 'KeyP') throwBomb();
        if (e.code === 'Tab') { e.preventDefault(); toggleTarget(); }
        if (e.code === 'KeyM') toggleMap(); if (e.code === 'KeyT') plantTreeAtPlayer();
        if (e.code === 'KeyQ') modifyTerrainUnderPlayer(-1); if (e.code === 'KeyE') modifyTerrainUnderPlayer(1);
        if (e.code === 'KeyB') { if (window.QuantumBridge) { const res = window.QuantumBridge.triggerMeasurementCollapse(playerGroup.position); showToast(`⚛️ ¡Colapso Cuántico!`); } }
    });
    window.addEventListener('keyup', (e) => {
        if (e.code === 'KeyJ') { if (isAiming) { isAiming = false; document.getElementById('crosshair').style.display = 'none'; executeAttack(); } }
        if (e.code === 'KeyW') keys.w = false; if (e.code === 'KeyA') keys.a = false; if (e.code === 'KeyS') keys.s = false; if (e.code === 'KeyD') keys.d = false;
        if (e.code === 'KeyShiftLeft') player.isSprinting = false;
    });
}

function initAndroidControls() {
    const base = document.getElementById('joystick-base'), stick = document.getElementById('joystick-stick');
    if (!base || !stick) return;
    let maxDist = 35, touchId = null, baseRect, centerX, centerY;
    base.addEventListener('touchstart', (e) => { if (touchId === null) { touchId = e.changedTouches[0].identifier; baseRect = base.getBoundingClientRect(); centerX = baseRect.left + baseRect.width / 2; centerY = baseRect.top + baseRect.height / 2; } });
    window.addEventListener('touchmove', (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
            let t = e.changedTouches[i];
            if (t.identifier === touchId) {
                let dx = t.clientX - centerX, dy = t.clientY - centerY, dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > maxDist) { dx = (dx / dist) * maxDist; dy = (dy / dist) * maxDist; }
                stick.style.transform = `translate(${dx}px, ${dy}px)`; input.x = dx / maxDist; input.y = dy / maxDist;
            }
        }
    });
    window.addEventListener('touchend', (e) => { for (let i = 0; i < e.changedTouches.length; i++) { if (e.changedTouches[i].identifier === touchId) { touchId = null; stick.style.transform = `translate(0px, 0px)`; input.x = 0; input.y = 0; } } });
    
    document.getElementById('btn-jump')?.addEventListener('touchstart', (e) => { e.preventDefault(); triggerJump(); });
    document.getElementById('btn-sprint')?.addEventListener('touchstart', (e) => { e.preventDefault(); player.isSprinting = true; });
    document.getElementById('btn-sprint')?.addEventListener('touchend', (e) => { e.preventDefault(); player.isSprinting = false; });
    document.getElementById('btn-sword')?.addEventListener('touchstart', (e) => { e.preventDefault(); executeMelee(); });
    
    const btnAttack = document.getElementById('btn-attack');
    btnAttack?.addEventListener('touchstart', (e) => { e.preventDefault(); isAiming = true; document.getElementById('crosshair').style.display = 'block'; });
    btnAttack?.addEventListener('touchend', (e) => { e.preventDefault(); if(isAiming) { isAiming = false; document.getElementById('crosshair').style.display = 'none'; executeAttack(); } });
    
    document.getElementById('btn-portal')?.addEventListener('touchstart', (e) => { e.preventDefault(); throwBomb(); });
    document.getElementById('btn-action')?.addEventListener('touchstart', (e) => { e.preventDefault(); executeInteract(); });
    document.getElementById('btn-target')?.addEventListener('touchstart', (e) => { e.preventDefault(); toggleTarget(); });
}

function initTouchCameraLook() {
    let isDragging = false, lastX = 0;
    window.addEventListener('touchstart', (e) => { if (e.touches[0].clientX > window.innerWidth * 0.35) { isDragging = true; lastX = e.touches[0].clientX; } });
    window.addEventListener('touchmove', (e) => { if (!isDragging) return; cameraAngleYaw -= (e.touches[0].clientX - lastX) * 0.007; lastX = e.touches[0].clientX; });
    window.addEventListener('touchend', () => { isDragging = false; });
}

/* ============================================================
 * CAMBIO DE CAPA Y MAPAS
 * ============================================================ */
function changeLayer(layerKey) {
    currentLayer = layerKey; activeGravityCoreId = null;
    activeChunks.forEach((mesh) => { worldGroup.remove(mesh); disposeMesh(mesh); });
    activeChunks.clear();
    _lastChunkKey = ''; // Resetear caché de chunks
    
    if (window.AudioMgr) window.AudioMgr.startMusic(layerKey);
    if (window.WorldLifeMgr) safeCall('WorldLifeClear', () => window.WorldLifeMgr.clearAll());

    if (window.SkyMgr) {
        if (layerKey === 'sky') { window.SkyMgr.requestSkyAndFog(0x1c2b3a, 0x8ecae6, 0.010); showToast("Reino del Cielo"); }
        else if (layerKey === 'depths') { window.SkyMgr.requestSkyAndFog(0x0b0612, 0x160b24, 0.035); showToast("Subsuelo"); }
        else { window.SkyMgr.requestSkyAndFog(0x87ceeb, 0x87ceeb, 0.015); showToast("Superficie de Hyrule"); }
    }

    if (playerGroup) {
        playerGroup.position.y = getTerrainHeight(playerGroup.position.x, playerGroup.position.z) + 2.0;
        velocityY = 0; isGrounded = true; player.jumpGraceTimer = 0;
        
        // ✅ PATCH-36: Generar chunks progresivamente para no congelar el juego
        let pChunkX = Math.floor(playerGroup.position.x / CONFIG.CHUNK_SIZE);
        let pChunkZ = Math.floor(playerGroup.position.z / CONFIG.CHUNK_SIZE);
        let chunksToBuild = [];
        for (let cx = pChunkX - CONFIG.RENDER_DISTANCE; cx <= pChunkX + CONFIG.RENDER_DISTANCE; cx++) {
            for (let cz = pChunkZ - CONFIG.RENDER_DISTANCE; cz <= pChunkZ + CONFIG.RENDER_DISTANCE; cz++) {
                chunksToBuild.push({cx, cz});
            }
        }
        
        let index = 0;
        function buildNextChunk(deadline) {
            while (index < chunksToBuild.length && (deadline.timeRemaining() > 2 || deadline.didTimeout)) {
                const {cx, cz} = chunksToBuild[index];
                let key = `${cx},${cz}`;
                if (!activeChunks.has(key)) {
                    let chunkMesh = buildChunkMesh(cx, cz); 
                    worldGroup.add(chunkMesh); 
                    activeChunks.set(key, chunkMesh);
                }
                index++;
            }
            if (index < chunksToBuild.length) {
                requestIdleCallback(buildNextChunk);
            } else {
                _lastChunkKey = `${pChunkX},${pChunkZ}`;
            }
        }
        if (window.requestIdleCallback) requestIdleCallback(buildNextChunk);
        else updateChunks(playerGroup.position.x, playerGroup.position.z); // Fallback

        if (window.WorldLifeMgr) safeCall('WorldLifeLayerUpdate', () => window.WorldLifeMgr.update(0, playerGroup.position, currentLayer, getTerrainHeight));
    }

    if (window.TotkChestMgr) safeCall('TotkChestSpawn', () => window.TotkChestMgr.spawnChestsForLayer(layerKey, getTerrainHeight));
    safeCall('SpawnNodes', () => spawnResourceNodes(layerKey));
    safeCall('SpawnTrees', () => spawnTreesForLayer(layerKey));
    safeCall('SpawnEnemies', () => spawnLayerEnemies(layerKey));

    if (window.SaveManager) safeCall('AutoSaveLayer', () => window.SaveManager.save(true));
    renderMaps(true);
}

function updateMapLayersUI(layerKey) {
    document.querySelectorAll('.layer-btns button').forEach(btn => btn.classList.remove('active'));
    if (layerKey === 'sky') document.getElementById('btn-sky')?.classList.add('active');
    if (layerKey === 'surface') document.getElementById('btn-surface')?.classList.add('active');
    if (layerKey === 'depths') document.getElementById('btn-depths')?.classList.add('active');
    changeLayer(layerKey);
}

function worldToMapRatio(wx, wz) {
    const span = CONFIG.WORLD_MAP_RADIUS * 2;
    return { rx: (wx + CONFIG.WORLD_MAP_RADIUS) / span, ry: (wz + CONFIG.WORLD_MAP_RADIUS) / span };
}

function initMapCanvases() {
    hudMiniMapCanvas = document.getElementById('hudMiniMapCanvas');
    if (hudMiniMapCanvas) hudMiniMapCtx = hudMiniMapCanvas.getContext('2d');
    mapCanvas = document.getElementById('mapCanvas');
    if (mapCanvas) mapCtx = mapCanvas.getContext('2d');
}

function renderMaps(includeLargeMap = false) {
    const layerData = (typeof HYRULE_TOTK_MAP !== 'undefined' && HYRULE_TOTK_MAP[currentLayer]) ? HYRULE_TOTK_MAP[currentLayer] : null;
    const sk = window.SkillProgression;
    const isSatellite = sk ? sk.skills.satelliteMap : false;

    // --- MINIMAPA ---
    if (hudMiniMapCtx && hudMiniMapCanvas) {
        hudMiniMapCanvas.width = 90; hudMiniMapCanvas.height = 90;
        let w = 90, h = 90;
        hudMiniMapCtx.fillStyle = layerData ? layerData.bg : '#0d1117'; 
        hudMiniMapCtx.fillRect(0, 0, w, h);

        // Dibujar regiones
        if (layerData && Array.isArray(layerData.regions)) {
            layerData.regions.forEach(reg => {
                hudMiniMapCtx.fillStyle = reg.color; hudMiniMapCtx.globalAlpha = 0.4;
                hudMiniMapCtx.beginPath(); hudMiniMapCtx.arc(reg.rx * w, reg.ry * h, Math.max(2.5, reg.r * 0.1), 0, Math.PI * 2); hudMiniMapCtx.fill();
            });
            hudMiniMapCtx.globalAlpha = 1.0;
        }

        // Dibujar Atalayas
        if (window.TotkMgr && typeof window.TotkMgr.drawOnMaps === 'function') safeCall('DrawMiniMapTotk', () => window.TotkMgr.drawOnMaps(hudMiniMapCtx, w, h, currentLayer, worldToMapRatio, false));
        
        // ✅ NUEVO: Niebla de Guerra en Minimapa
        if (!isSatellite && sk && layerData && layerData.atalayas) {
            hudMiniMapCtx.fillStyle = 'rgba(10, 14, 20, 0.85)'; // Oscurecer
            hudMiniMapCtx.fillRect(0, 0, w, h);
            hudMiniMapCtx.globalCompositeOperation = 'destination-out'; // Hacer agujeros
            
            layerData.atalayas.forEach(at => {
                if (sk.unlockedTowers.has(at.id)) {
                    const pt = worldToMapRatio(at.x, at.z);
                    const px = pt.rx * w, py = pt.ry * h;
                    const radius = 15; // Radio de visión
                    const grad = hudMiniMapCtx.createRadialGradient(px, py, 0, px, py, radius);
                    grad.addColorStop(0, 'rgba(0,0,0,1)');
                    grad.addColorStop(1, 'rgba(0,0,0,0)');
                    hudMiniMapCtx.fillStyle = grad;
                    hudMiniMapCtx.beginPath(); hudMiniMapCtx.arc(px, py, radius, 0, Math.PI * 2); hudMiniMapCtx.fill();
                }
            });
            hudMiniMapCtx.globalCompositeOperation = 'source-over'; // Restaurar
        }

        // Jugador
        if (playerGroup) {
            let pRatio = worldToMapRatio(playerGroup.position.x, playerGroup.position.z);
            hudMiniMapCtx.fillStyle = currentLayer === 'depths' ? '#a855f7' : '#ff3344';
            if (pRatio.rx >= 0 && pRatio.rx <= 1 && pRatio.ry >= 0 && pRatio.ry <= 1) {
                hudMiniMapCtx.beginPath(); hudMiniMapCtx.arc(pRatio.rx * w, pRatio.ry * h, 3.5, 0, Math.PI * 2); hudMiniMapCtx.fill();
                hudMiniMapCtx.strokeStyle = '#ffffff'; hudMiniMapCtx.lineWidth = 1; hudMiniMapCtx.stroke();
            }
        }
    }

    // --- MAPA GRANDE ---
    if (mapCtx && mapCanvas && (isMapOpen || includeLargeMap)) {
        mapCanvas.width = mapCanvas.parentElement.clientWidth || 320; mapCanvas.height = mapCanvas.parentElement.clientHeight || 240;
        let mw = mapCanvas.width, mh = mapCanvas.height;
        mapCtx.fillStyle = layerData ? layerData.bg : '#080c10'; mapCtx.fillRect(0, 0, mw, mh);
        mapCtx.strokeStyle = 'rgba(212, 175, 55, 0.4)'; mapCtx.lineWidth = 1.5; mapCtx.strokeRect(10, 10, mw - 20, mh - 20);
        
        // Regiones y Estructuras
        if (layerData && Array.isArray(layerData.regions)) {
            layerData.regions.forEach(reg => {
                const cx = reg.rx * mw, cy = reg.ry * mh, rad = Math.max(12, reg.r * 0.25);
                mapCtx.fillStyle = reg.color; mapCtx.globalAlpha = 0.22;
                mapCtx.beginPath(); mapCtx.arc(cx, cy, rad, 0, Math.PI * 2); mapCtx.fill();
                mapCtx.globalAlpha = 0.85; mapCtx.strokeStyle = reg.color; mapCtx.lineWidth = 1.2; mapCtx.stroke();
                mapCtx.fillStyle = '#f8fafc'; mapCtx.font = 'bold 8px sans-serif'; mapCtx.textAlign = 'center'; mapCtx.fillText(reg.name, cx, cy + 3);
                mapCtx.globalAlpha = 1.0;
            });
            mapCtx.textAlign = 'left';
        }
        if (window.TotkMgr && typeof window.TotkMgr.drawOnMaps === 'function') safeCall('DrawBigMapTotk', () => window.TotkMgr.drawOnMaps(mapCtx, mw, mh, currentLayer, worldToMapRatio, true));
        if (window.WorldLifeMgr && typeof window.WorldLifeMgr.drawOnMaps === 'function') safeCall('DrawBigMapLife', () => window.WorldLifeMgr.drawOnMaps(mapCtx, mw, mh, currentLayer, worldToMapRatio, true));

        // ✅ NUEVO: Niebla de Guerra en Mapa Grande
        if (!isSatellite && sk && layerData && layerData.atalayas) {
            mapCtx.fillStyle = 'rgba(10, 14, 20, 0.92)'; // Muy oscuro
            mapCtx.fillRect(0, 0, mw, mh);
            mapCtx.globalCompositeOperation = 'destination-out';
            
            layerData.atalayas.forEach(at => {
                if (sk.unlockedTowers.has(at.id)) {
                    const pt = worldToMapRatio(at.x, at.z);
                    const px = pt.rx * mw, py = pt.ry * mh;
                    const radius = 60; // Radio de visión más grande
                    const grad = mapCtx.createRadialGradient(px, py, 0, px, py, radius);
                    grad.addColorStop(0, 'rgba(0,0,0,1)');
                    grad.addColorStop(0.7, 'rgba(0,0,0,0.8)');
                    grad.addColorStop(1, 'rgba(0,0,0,0)');
                    mapCtx.fillStyle = grad;
                    mapCtx.beginPath(); mapCtx.arc(px, py, radius, 0, Math.PI * 2); mapCtx.fill();
                }
            });
            mapCtx.globalCompositeOperation = 'source-over';
        }

        // Jugador
        if (playerGroup) {
            let pRatio = worldToMapRatio(playerGroup.position.x, playerGroup.position.z);
            const px = pRatio.rx * mw, py = pRatio.ry * mh;
            mapCtx.fillStyle = '#ff3344'; mapCtx.beginPath(); mapCtx.arc(px, py, 5.5, 0, Math.PI * 2); mapCtx.fill();
            mapCtx.strokeStyle = '#ffffff'; mapCtx.lineWidth = 2; mapCtx.stroke();
            mapCtx.fillStyle = '#ffd700'; mapCtx.font = 'bold 9px monospace';
            mapCtx.fillText(`CAPA: ${currentLayer.toUpperCase()} | X: ${Math.round(playerGroup.position.x)}  Z: ${Math.round(playerGroup.position.z)}`, 18, 26);
        }
    }
}

function toggleMap() {
    isMapOpen = !isMapOpen;
    const modal = document.getElementById('map-modal');
    if (modal) {
        modal.classList.toggle('hidden', !isMapOpen);
        if (isMapOpen) { updateInventoryUI(); updateAdventureUI(); setTimeout(() => renderMaps(true), 20); }
    }
}

/* ============================================================
 * LOOP PRINCIPAL (UPDATE)
 * ============================================================ */
function update(dt) {
    // ✅ FIX B4: dt real para el timer de Flurry (protegido)
    const realDt = dt;
    let timeScale = 1.0;
    if (window.flurryRushActive) {
        timeScale = 0.2;
        dt *= timeScale;
        window.flurryRushTimer -= realDt;
        if (window.flurryRushTimer <= 0) {
            window.flurryRushActive = false;
            showToast("⏳ Tiempo normalizado.");
        }
    }

    if (isGamePaused() || !playerGroup) return;

    if (horizonGroup && playerGroup) {
        horizonGroup.position.x = playerGroup.position.x; horizonGroup.position.z = playerGroup.position.z;
        horizonGroup.visible = (currentLayer === 'surface');
    }

    if (player.invulnTimer > 0) {
        player.invulnTimer = Math.max(0, player.invulnTimer - dt);
        playerGroup.visible = Math.floor(player.invulnTimer * 10) % 2 === 0;
    } else if (!playerGroup.visible) { playerGroup.visible = true; }

    if (player.interactCooldown > 0) player.interactCooldown = Math.max(0, player.interactCooldown - dt);
    if (player.jumpGraceTimer > 0) player.jumpGraceTimer = Math.max(0, player.jumpGraceTimer - dt);

    if (window.ClimateMgr) safeCall('ClimateUpdate', () => window.ClimateMgr.update(dt, playerGroup.position, scene, dirLight));
    
    if (window.ClockMgr) safeCall('WorldClockUpdate', () => window.ClockMgr.update(dt, playerGroup));
// ✅ NUEVO: Actualizar el Universo Vivo y el Oráculo
    if (window.ZoneEvolution) safeCall('ZoneEvolution', () => window.ZoneEvolution.update(dt));
    if (window.CelestialCoupling) safeCall('CelestialCoupling', () => window.CelestialCoupling.update(dt));
  
    updatePortals(dt); updateResourceNodes(dt); updateTrees(dt);
    if (window.TotkChestMgr) safeCall('TotkChestUpdate', () => window.TotkChestMgr.update(playerGroup.position));

    if (player.isSprinting && player.stamina > 0) { player.stamina -= 40 * dt; if (player.stamina <= 0) player.isSprinting = false; }
    else if (!player.isSprinting && player.stamina < 100) player.stamina += 25 * dt;
    updateStaminaUI();

    let rawX = isMobile ? input.x : ((keys.d ? 1 : 0) - (keys.a ? 1 : 0));
    let rawY = isMobile ? -input.y : ((keys.w ? 1 : 0) - (keys.s ? 1 : 0));

    const baseMoveSpeed = window.ProgressionMgr ? window.ProgressionMgr.getMoveSpeed(CONFIG.BASE_SPEED) : CONFIG.BASE_SPEED;
    let currentSpeed = player.isSprinting && player.stamina > 5 ? baseMoveSpeed * 1.85 : baseMoveSpeed;

    if (window.WaterMgr && playerGroup) {
        const wetness = window.WaterMgr.getWetness(playerGroup.position.x, playerGroup.position.z);
        if (wetness > 0.6) currentSpeed *= 0.6;
    }

    if (rawX !== 0 || rawY !== 0) {
        let forwardX = Math.sin(cameraAngleYaw);
        let forwardZ = Math.cos(cameraAngleYaw);
        let rightX = Math.cos(cameraAngleYaw);
        let rightZ = -Math.sin(cameraAngleYaw);

        let dirX = (rawX * rightX) + (rawY * forwardX);
        let dirZ = (rawX * rightZ) + (rawY * forwardZ);

        let len = Math.sqrt(dirX * dirX + dirZ * dirZ);
        if (len > 0) {
            dirX /= len; dirZ /= len;
            playerGroup.position.x += dirX * currentSpeed * dt;
            playerGroup.position.z += dirZ * currentSpeed * dt;
            if (!targetEnemy && !isAiming) playerGroup.rotation.y = Math.atan2(dirX, dirZ);
        }
    }

    updateCelestialGravityPhysics(dt);
    if (window.WorldLifeMgr) safeCall('HouseCollisions', () => window.WorldLifeMgr.resolveHouseCollisions(playerGroup.position, 0.42));
    
    if (window.ObserverBridge && playerGroup) {
        safeCall('ObserverBridgeUpdate', () => {
            window.ObserverBridge.update(dt, playerGroup.position, getTerrainHeight);
        });
    }
    if (window.QuantumBridge && playerGroup) {
        try { window.QuantumBridge.update(dt, playerGroup.position); } catch (err) {}
    }
    if (window.CelestialEngine) safeCall('CelestialUpdate', () => window.CelestialEngine.update(dt));
    if (window.AtmosPhysics && playerGroup) safeCall('AtmosPhysicsUpdate', () => window.AtmosPhysics.update(dt, playerGroup.position));
    if (window.WaterMgr && playerGroup) safeCall('WaterUpdate', () => window.WaterMgr.update(dt, playerGroup.position));
    if (window.SeasonMgr) safeCall('SeasonUpdate', () => window.SeasonMgr.update(dt));
    if (window.AtmosBridge && playerGroup) safeCall('AtmosUpdate', () => window.AtmosBridge.update(dt, playerGroup.position));
// ✅ FASE 0: Universo Vivo (tick de zonas)
if (window.QuantumField) safeCall('QuantumField', () => window.QuantumField.update(dt));
  
    let groundY = getTerrainHeight(playerGroup.position.x, playerGroup.position.z) + 1.8;
    if (player.jumpGraceTimer > 0 || playerGroup.position.y > groundY + 0.02 || !isGrounded) {
        isGrounded = false; velocityY = Math.max(CONFIG.MAX_FALL_SPEED, velocityY + CONFIG.GRAVITY * dt);
        playerGroup.position.y += velocityY * dt;
        if (player.jumpGraceTimer <= 0 && velocityY <= 0 && playerGroup.position.y <= groundY) {
            playerGroup.position.y = groundY; velocityY = 0; isGrounded = true;
        }
    } else { playerGroup.position.y = groundY; velocityY = 0; isGrounded = true; }

    if (window.EnemyAISystem && enemies3D.length > 0) {
        safeCall('EnemyAI', () => {
            enemies3D.forEach(enemy => {
                if (!enemy.group) return;
                if (enemy.knockbackX !== undefined || enemy.knockbackY !== undefined) {
                    enemy.group.position.x += enemy.knockbackX * dt;
                    enemy.group.position.z += enemy.knockbackZ * dt;
                    enemy.group.position.y += enemy.knockbackY * dt;
                    enemy.knockbackY -= 25.0 * dt; 
                    enemy.knockbackX *= 0.95; enemy.knockbackZ *= 0.95;
                    let gY = getTerrainHeight(enemy.group.position.x, enemy.group.position.z) + 0.55;
                    if (enemy.group.position.y <= gY) {
                        enemy.group.position.y = gY; enemy.knockbackX = 0; enemy.knockbackY = 0; enemy.knockbackZ = 0;
                    }
                } else {
                    window.EnemyAISystem.updateEnemyAI(enemy, playerGroup.position, dt, (attacker) => {
                        damagePlayer(1, `¡Golpeado por ${attacker.name}!`);
                    }, getTerrainHeight); 
                }
            });
        });
    }

    if (window.WorldLifeMgr) safeCall('WorldLifeUpdate', () => window.WorldLifeMgr.update(dt, playerGroup.position, currentLayer, getTerrainHeight));
    updateChunks(playerGroup.position.x, playerGroup.position.z);

    miniMapTimer += dt;
    if (miniMapTimer >= 0.1) { miniMapTimer = 0; renderMaps(false); }

    if (ambientParticles && playerGroup) {
        ambientParticles.position.x = playerGroup.position.x; ambientParticles.position.z = playerGroup.position.z;
        ambientParticles.rotation.y += 0.08 * dt; ambientParticles.position.y = Math.sin(performance.now() * 0.0015) * 0.35;
    }
    if (torchLight && isTorchEquipped) {
        const flicker = Math.sin(performance.now() * 0.015) * 0.25 + Math.cos(performance.now() * 0.03) * 0.15;
        torchLight.intensity = 2.2 + flicker; torchLight.color.setHex(0xff9933);
    }
    if (window.SkyMgr) window.SkyMgr.update(dt);
    
    updateBombs(dt);

    // 📷 Cámara Estilo TotK (Normal, Apuntar, Z-Target)
if (isAiming) {
    const offset = new THREE.Vector3(0.8, 1.5, -3.5); 
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), playerGroup.rotation.y);
    const targetPos = playerGroup.position.clone().add(offset);

    camera.position.lerp(targetPos, 15 * dt);
    const forward = new THREE.Vector3(Math.sin(playerGroup.rotation.y), 0, Math.cos(playerGroup.rotation.y));
    camera.lookAt(playerGroup.position.clone().add(forward));
    camera.fov = THREE.MathUtils.lerp(camera.fov, 45, 10 * dt); 

} else if (targetEnemy && targetEnemy.group && targetEnemy.hp > 0) {
    const enemyPos = targetEnemy.group.position;
    const dirToEnemy = new THREE.Vector3().subVectors(enemyPos, playerGroup.position).normalize();
    
    const right = new THREE.Vector3(-dirToEnemy.z, 0, dirToEnemy.x);
    const targetPos = playerGroup.position.clone()
        .addScaledVector(dirToEnemy, -4.0) 
        .add(new THREE.Vector3(0, 2.2, 0)) 
        .addScaledVector(right, 0.8);      

    camera.position.lerp(targetPos, 12 * dt);
    camera.lookAt(enemyPos.x, enemyPos.y + 1, enemyPos.z);

    playerGroup.rotation.y = Math.atan2(dirToEnemy.x, dirToEnemy.z);

    if (targetEnemy.hp <= 0 || playerGroup.position.distanceTo(enemyPos) > 30.0) {
        targetEnemy = null;
        if (window.playerShieldMesh) window.playerShieldMesh.visible = false;
        showToast("🎯 Objetivo liberado.");
    }
    camera.fov = THREE.MathUtils.lerp(camera.fov, 55, 8 * dt);

} else {
    const targetPos = new THREE.Vector3(
        playerGroup.position.x - Math.sin(cameraAngleYaw) * cameraDistance,
        playerGroup.position.y + 3.5,
        playerGroup.position.z - Math.cos(cameraAngleYaw) * cameraDistance
    );
    camera.position.lerp(targetPos, 8 * dt);
    camera.lookAt(playerGroup.position.x, playerGroup.position.y + 1, playerGroup.position.z);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 60, 8 * dt);
}
      // ✅ PATCH: El Oráculo susurra consejos basados en su memoria y el Lore
    if (window.AIAgent && window.OracleLore && !isGamePaused()) {
        window.AIAgent._whisperTimer = (window.AIAgent._whisperTimer || 0) + dt;
        
        if (window.AIAgent._whisperTimer >= (window.AIAgent._whisperInterval || 45)) {
            window.AIAgent._whisperTimer = 0;
            window.AIAgent._whisperInterval = 45 + Math.random() * 30;
            
            let spoke = false;
            if (window.OracleBrain) {
                const warning = window.OracleBrain.getWarning();
                if (warning && Math.random() > 0.4) { 
                    window.AIAgent.showWhisper(warning);
                    spoke = true;
                }
            }
            if (!spoke) {
                const lore = window.OracleLore.getRandomWhisper();
                window.AIAgent.showWhisper(lore);
            }
        }
    }
    
    camera.updateProjectionMatrix();
} // 👈 ESTA LLAVE CIERRA update(dt). Asegúrate de que esté justo antes de animate()
/* ============================================================
 * ANIMATE
 * ============================================================ */
function animate() {
    requestAnimationFrame(animate);
    if (!renderer || !scene || !camera) return;
    
    let dt = clock.getDelta(); 
    if (dt > 0.1) dt = 0.1; 

    try {
        if (isNaN(camera.position.x) || isNaN(camera.position.y) || isNaN(camera.position.z)) {
            console.warn("⚠️ Cámara fuera de límites. Reseteando...");
            camera.position.set(0, 10, 10);
            camera.lookAt(0, 0, 0);
            if (playerGroup) playerGroup.position.set(0, getTerrainHeight(0, 0) + 2, 0);
        }
        update(dt);
        renderer.render(scene, camera);
    } catch (e) {
        console.error("Error crítico en el bucle:", e);
    }

    fpsAccumulator += dt; fpsFrames++;
    if (fpsAccumulator >= 0.5) {
        currentFps = Math.round(fpsFrames / fpsAccumulator);
        const fpsEl = document.getElementById('fps'); if (fpsEl) fpsEl.textContent = currentFps;
        if (window.SelfHealer) safeCall('SelfHealerPerf', () => window.SelfHealer.monitorPerformance(currentFps));
        if (window.RealTimeAgent) {
            safeCall('RealTimeAgentMetrics', () => {
                const draws = renderer.info && renderer.info.render ? renderer.info.render.calls : 0;
                window.RealTimeAgent.updateMetrics(currentFps, activeChunks.size, draws);
            });
        }
        fpsAccumulator = 0; fpsFrames = 0;
    }
}

// ✅ FIX CRÍTICO: La función de arranque debe estar en el ámbito GLOBAL
window.startGameFromBoot = function() {
    console.log("🚀 [game.js] Señal recibida desde el Oráculo. Despertando Hyrule.");
    bootGame();
};