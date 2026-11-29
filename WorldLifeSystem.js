/**
 * WorldLifeSystem.js - Asentamientos (Ciudades, Pueblos, Puestos), Colisiones y NPCs Vivos
 * v2.0 - Sprint 2: SaveManager, NPCs corregidos y colisiones por capas
 */

class WorldLifeSystem {
    constructor() {
        this.group = null;
        this.spawnedSettlements = new Map();
        this.activeNpcs = [];
        this.houseColliders = [];
        this.dialogBox = null;
        this.spawnRadius = 75;

        this.settlements = [
            // --- SUPERFICIE ---
            {
                id: 'central_city',
                name: 'Ciudadela de Hyrule',
                layer: 'surface',
                type: 'city',
                x: 16,
                z: 14,
                color: '#ffd700',
                houses: [
                    { dx: -6, dz: -5, w: 4.5, h: 3.2, d: 4.5, wallColor: 0xe2e8f0, roofColor: 0x991b1b },
                    { dx: 6, dz: -5, w: 4.5, h: 3.2, d: 4.5, wallColor: 0xe2e8f0, roofColor: 0x1e40af },
                    { dx: -6, dz: 6, w: 4.0, h: 2.8, d: 4.0, wallColor: 0xfef3c7, roofColor: 0x92400e },
                    { dx: 6, dz: 6, w: 5.0, h: 3.6, d: 4.5, wallColor: 0xe2e8f0, roofColor: 0x166534 }
                ],
                npcs: [
                    {
                        id: 'npc_merchant_1',
                        name: 'Kaelen (Mercader Cósmico)',
                        role: 'merchant',
                        dx: 0,
                        dz: 2,
                        color: 0xfacc15,
                        greeting: '¡Saludos, viajero! Por 10 Rupias te doy +5 Flechas y +1 Hierro [Fe].',
                        rewardRupeesCost: 10,
                        giveArrows: 5,
                        giveIron: 1
                    },
                    {
                        id: 'npc_guard_1',
                        name: 'Vael (Guardia de la Ciudadela)',
                        role: 'guard',
                        dx: 2,
                        dz: -2,
                        color: 0x38bdf8,
                        greeting: 'La Llanura está tranquila hoy, pero los núcleos celestes alteran la gravedad.'
                    }
                ]
            },
            {
                id: 'hatelia_village',
                name: 'Aldea de Hatelia',
                layer: 'surface',
                type: 'village',
                x: 120,
                z: 110,
                color: '#4ade80',
                houses: [
                    { dx: -4, dz: -3, w: 4.0, h: 2.8, d: 4.0, wallColor: 0xf8fafc, roofColor: 0xb45309 },
                    { dx: 5, dz: 3, w: 4.2, h: 3.0, d: 4.0, wallColor: 0xfef9c3, roofColor: 0x0f766e }
                ],
                npcs: [
                    {
                        id: 'npc_villager_1',
                        name: 'Mira (Alquimista de Hatelia)',
                        role: 'alchemist',
                        dx: 0,
                        dz: 0,
                        color: 0x34d399,
                        greeting: 'Recolecta minerales con [K] o [⚛️] y combínalos en Crafteo.',
                        giveSilicon: 2
                    }
                ]
            },
            {
                id: 'hebra_outpost',
                name: 'Refugio de Hebra',
                layer: 'surface',
                type: 'outpost',
                x: -130,
                z: -140,
                color: '#bae6fd',
                houses: [
                    { dx: 0, dz: -4, w: 4.6, h: 3.0, d: 4.2, wallColor: 0xcbd5e1, roofColor: 0x1d4ed8 }
                ],
                npcs: [
                    {
                        id: 'npc_hebra_1',
                        name: 'Bram (Explorador de las Nieves)',
                        role: 'scout',
                        dx: 1,
                        dz: 1,
                        color: 0x60a5fa,
                        greeting: 'El frío de Hebra es duro, pero aquí arriba se ven bien las islas celestes.'
                    }
                ]
            },

            // --- CIELO ---
            {
                id: 'sky_sanctuary',
                name: 'Santuario Solar del Cielo',
                layer: 'sky',
                type: 'sky_island',
                x: 0,
                z: 0,
                color: '#ffaa00',
                houses: [
                    { dx: -5, dz: 0, w: 4.2, h: 3.4, d: 4.2, wallColor: 0xfef08a, roofColor: 0xd97706 },
                    { dx: 5, dz: 0, w: 4.2, h: 3.4, d: 4.2, wallColor: 0xfef08a, roofColor: 0xd97706 }
                ],
                npcs: [
                    {
                        id: 'npc_sky_1',
                        name: 'Aurelia (Guardián del Cielo)',
                        role: 'sage',
                        dx: 0,
                        dz: 3,
                        color: 0xfbbf24,
                        greeting: 'Los Mini Soles empujan suavemente; ¡ten cuidado de no caer al vacío!',
                        giveCopper: 2
                    }
                ]
            },

            // --- SUBSUELO ---
            {
                id: 'depths_base',
                name: 'Base del Abismo',
                layer: 'depths',
                type: 'outpost',
                x: 0,
                z: 0,
                color: '#a855f7',
                houses: [
                    { dx: -5, dz: -4, w: 4.5, h: 3.0, d: 4.5, wallColor: 0x3b0764, roofColor: 0x7e22ce },
                    { dx: 5, dz: 4, w: 4.5, h: 3.0, d: 4.5, wallColor: 0x3b0764, roofColor: 0x6b21a8 }
                ],
                npcs: [
                    {
                        id: 'npc_depths_1',
                        name: 'Zarek (Minero del Abismo)',
                        role: 'miner',
                        dx: 0,
                        dz: 2,
                        color: 0xc084fc,
                        greeting: 'La Singularidad tira con fuerza. Usa tu Portal Portátil [P] si necesitas escapar.',
                        giveUranium: 1
                    }
                ]
            }
        ];
    }

    init(scene) {
        if (!scene) return;
        this.group = new THREE.Group();
        scene.add(this.group);
        this.createDialogHUD();

        // Sprint 2: registrar con SaveManager
        if (window.SaveManager) {
            window.SaveManager.registerProvider('worldLife', {
                getData: () => ({
                    spawnedSettlementIds: Array.from(this.spawnedSettlements.keys()),
                }),
                setData: (data) => {
                    // Los asentamientos se respawnean al cargar capa,
                    // pero preservamos qué asentamientos ya fueron visitados.
                    this._visitedSettlements = new Set(data.spawnedSettlementIds || []);
                }
            });
        }

        console.log("🏘️ [WorldLifeSystem] Ciudades, pueblos, colisiones y NPCs inicializados.");
    }

    createDialogHUD() {
        if (document.getElementById('npc-dialog-box')) return;

        const box = document.createElement('div');
        box.id = 'npc-dialog-box';
        box.style.cssText = `
            position: fixed;
            bottom: 120px;
            left: 50%;
            transform: translateX(-50%);
            width: 90%;
            max-width: 420px;
            background: rgba(13, 17, 23, 0.96);
            border: 2px solid #d4af37;
            border-radius: 10px;
            padding: 10px 14px;
            color: #f8fafc;
            font-family: 'Rajdhani', sans-serif;
            font-size: 13px;
            z-index: 60;
            box-shadow: 0 6px 24px rgba(0, 0, 0, 0.75);
            display: none;
        `;
        box.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <strong id="npc-dialog-name" style="color:#ffd700; font-family:'Cinzel',serif; font-size:12px;">NPC</strong>
                <button id="npc-dialog-close" style="background:none; border:none; color:#94a3b8; font-size:14px; cursor:pointer;">✖</button>
            </div>
            <div id="npc-dialog-text" style="line-height:1.35; color:#e2e8f0;"></div>
        `;
        document.body.appendChild(box);
        this.dialogBox = box;

        document.getElementById('npc-dialog-close')?.addEventListener('click', () => {
            this.hideDialog();
        });
    }

    showDialog(npcName, text) {
        if (!this.dialogBox) this.createDialogHUD();
        const nameEl = document.getElementById('npc-dialog-name');
        const textEl = document.getElementById('npc-dialog-text');
        if (nameEl) nameEl.textContent = npcName;
        if (textEl) textEl.textContent = text;
        this.dialogBox.style.display = 'block';

        clearTimeout(this._dialogTimer);
        this._dialogTimer = setTimeout(() => this.hideDialog(), 5500);
    }

    hideDialog() {
        if (this.dialogBox) {
            this.dialogBox.style.display = 'none';
        }
    }

    clearAll() {
        this.hideDialog();
        if (this.group) {
            while (this.group.children.length > 0) {
                const child = this.group.children[0];
                this.group.remove(child);
                child.traverse(obj => {
                    if (obj.geometry) obj.geometry.dispose();
                    if (obj.material) obj.material.dispose();
                });
            }
        }
        this.spawnedSettlements.clear();
        this.activeNpcs = [];
        this.houseColliders = [];
    }

    buildHouseMesh(hCfg, wx, wy, wz) {
        const house = new THREE.Group();

        const walls = new THREE.Mesh(
            new THREE.BoxGeometry(hCfg.w, hCfg.h, hCfg.d),
            new THREE.MeshLambertMaterial({ color: hCfg.wallColor })
        );
        walls.position.y = hCfg.h / 2;
        house.add(walls);

        const roofRadius = Math.max(hCfg.w, hCfg.d) * 0.75;
        const roof = new THREE.Mesh(
            new THREE.ConeGeometry(roofRadius, 1.8, 4),
            new THREE.MeshLambertMaterial({ color: hCfg.roofColor })
        );
        roof.position.y = hCfg.h + 0.9;
        roof.rotation.y = Math.PI / 4;
        house.add(roof);

        house.position.set(wx, wy, wz);

        // Sprint 2: Añadido 'layer' al collider para evitar colisiones fantasma (B28)
        this.houseColliders.push({
            minX: wx - hCfg.w / 2,
            maxX: wx + hCfg.w / 2,
            minZ: wz - hCfg.d / 2,
            maxZ: wz + hCfg.d / 2,
            baseY: wy,
            topY: wy + hCfg.h,
            layer: (typeof currentLayer !== 'undefined') ? currentLayer : 'surface'
        });

        return house;
    }

    // Sprint 2: Función corregida completa (tu código anterior estaba cortado)
    resolveHouseCollisions(pos, playerRadius = 0.42) {
        if (!pos || this.houseColliders.length === 0) return;

        for (let i = 0; i < this.houseColliders.length; i++) {
            const box = this.houseColliders[i];
            
            // B28: Ignorar colisiones si estamos en otra capa
            if (box.layer && typeof currentLayer !== 'undefined' && box.layer !== currentLayer) continue;
            
            // Verificación con margen vertical
            if (pos.y < box.baseY - 0.5 || pos.y > box.topY + 0.3) continue;

            const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
            const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
            const dx = pos.x - closestX;
            const dz = pos.z - closestZ;
            const distSq = dx * dx + dz * dz;

            if (distSq < playerRadius * playerRadius) {
                const dist = Math.sqrt(distSq);
                if (dist > 0.0001) {
                    const overlap = playerRadius - dist;
                    pos.x += (dx / dist) * overlap;
                    pos.z += (dz / dist) * overlap;
                } else {
                    const penLeft = Math.abs(pos.x - box.minX);
                    const penRight = Math.abs(box.maxX - pos.x);
                    const penTop = Math.abs(pos.z - box.minZ);
                    const penBottom = Math.abs(box.maxZ - pos.z);
                    const minPen = Math.min(penLeft, penRight, penTop, penBottom);

                    if (minPen === penLeft) pos.x = box.minX - playerRadius;
                    else if (minPen === penRight) pos.x = box.maxX + playerRadius;
                    else if (minPen === penTop) pos.z = box.minZ - playerRadius;
                    else pos.z = box.maxZ + playerRadius;
                }
            }
        }
    }

    buildNpcMesh(npcCfg, wx, wy, wz) {
        const npcGroup = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.34, 0.95, 10),
            new THREE.MeshLambertMaterial({ color: npcCfg.color })
        );
        body.position.y = 0.475;
        npcGroup.add(body);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.25, 10, 10),
            new THREE.MeshLambertMaterial({ color: 0xffdbac })
        );
        head.position.y = 1.15;
        npcGroup.add(head);

        const badge = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.14, 0),
            new THREE.MeshBasicMaterial({ color: 0x00ffcc })
        );
        badge.position.y = 1.55;
        npcGroup.add(badge);

        npcGroup.position.set(wx, wy, wz);
        return {
            ...npcCfg,
            baseY: wy,
            phase: Math.random() * Math.PI * 2,
            group: npcGroup
        };
    }

    spawnSettlement(loc, getTerrainHeightFn) {
        if (!this.group || this.spawnedSettlements.has(loc.id)) return;

        const container = new THREE.Group();

        if (Array.isArray(loc.houses)) {
            loc.houses.forEach(h => {
                const hx = loc.x + h.dx;
                const hz = loc.z + h.dz;
                const hy = getTerrainHeightFn(hx, hz);
                container.add(this.buildHouseMesh(h, hx, hy, hz));
            });
        }

        if (Array.isArray(loc.npcs)) {
            loc.npcs.forEach(n => {
                const nx = loc.x + n.dx;
                const nz = loc.z + n.dz;
                const ny = getTerrainHeightFn(nx, nz);
                const npcObj = this.buildNpcMesh(n, nx, ny, nz);
                container.add(npcObj.group);
                this.activeNpcs.push(npcObj);
            });
        }

        this.group.add(container);
        this.spawnedSettlements.set(loc.id, container);
    }

    update(dt, playerPos, currentLayer, getTerrainHeightFn) {
        if (!playerPos || !this.group) return;

        this.settlements.forEach(loc => {
            if (loc.layer !== currentLayer) return;
            const dx = playerPos.x - loc.x;
            const dz = playerPos.z - loc.z;
            const distSq = dx * dx + dz * dz;
            if (distSq <= this.spawnRadius * this.spawnRadius && !this.spawnedSettlements.has(loc.id)) {
                this.spawnSettlement(loc, getTerrainHeightFn);
            }
        });

        const now = performance.now() * 0.003;
        this.activeNpcs.forEach(npc => {
            if (!npc.group) return;

            // B22: recalcular baseY contra el terreno real cada frame
            if (getTerrainHeightFn) {
                npc.baseY = getTerrainHeightFn(npc.group.position.x, npc.group.position.z);
            }
            npc.group.position.y = npc.baseY + Math.sin(now + npc.phase) * 0.05;

            const dist = npc.group.position.distanceTo(playerPos);
            if (dist < 10) {
                npc.group.rotation.y = Math.atan2(playerPos.x - npc.group.position.x, playerPos.z - npc.group.position.z);
            }
        });
    }

    tryInteractWithNearbyNpc(playerPos, context) {
        if (!playerPos || this.activeNpcs.length === 0) return false;

        let closest = null;
        let bestDist = 3.5;

        for (let i = 0; i < this.activeNpcs.length; i++) {
            const npc = this.activeNpcs[i];
            if (!npc || !npc.group) continue;
            const d = npc.group.position.distanceTo(playerPos);
            if (d <= bestDist) {
                bestDist = d;
                closest = npc;
            }
        }

        if (!closest) return false;

        let extraMsg = '';
        if (closest.role === 'merchant' && closest.rewardRupeesCost && context.getRupees() >= closest.rewardRupeesCost) {
            context.addRupees(-closest.rewardRupeesCost);
            context.addArrows(closest.giveArrows || 0);
            context.addIron(closest.giveIron || 0);
            extraMsg = ` [Intercambio realizado: +${closest.giveArrows} Flechas, +${closest.giveIron} Fe]`;
        } else {
            if (closest.giveSilicon && context.addSilicon) {
                context.addSilicon(closest.giveSilicon);
                extraMsg = ` [+${closest.giveSilicon} Silicio]`;
            }
            if (closest.giveCopper && context.addCopper) {
                context.addCopper(closest.giveCopper);
                extraMsg = ` [+${closest.giveCopper} Cobre]`;
            }
            if (closest.giveUranium && context.addUranium) {
                context.addUranium(closest.giveUranium);
                extraMsg = ` [+${closest.giveUranium} Uranio]`;
            }
        }

        this.showDialog(closest.name, closest.greeting + extraMsg);
        return true;
    }

    drawOnMaps(ctx, w, h, currentLayer, worldToMapRatioFn, isLargeMap = false) {
        if (!ctx || !worldToMapRatioFn) return;

        this.settlements.forEach(loc => {
            if (loc.layer !== currentLayer) return;
            const pt = worldToMapRatioFn(loc.x, loc.z);
            const px = pt.rx * w;
            const py = pt.ry * h;

            ctx.fillStyle = loc.color || '#ffd700';
            ctx.beginPath();
            ctx.arc(px, py, isLargeMap ? 4.5 : 2.5, 0, Math.PI * 2);
            ctx.fill();

            if (isLargeMap) {
                ctx.fillStyle = '#fef08a';
                ctx.font = '8px sans-serif';
                ctx.fillText(`🏠 ${loc.name}`, px + 6, py + 3);
            }
        });
    }
}

window.WorldLifeMgr = new WorldLifeSystem();