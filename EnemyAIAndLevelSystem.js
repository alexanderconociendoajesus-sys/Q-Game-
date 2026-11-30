/**
 * EnemyAIAndLevelSystem.js - IA, Escalado y Acechadores Nocturnos
 * v2.0 - Sprint 3: Colisiones de terreno, fix antorcha, flash de daño reseteable
 */

class EnemyAIAndLevelSystem {
    constructor() {
        this.biomeDifficulty = {
            'plains': { levelMultiplier: 1.0, aggression: 'normal', color: 0xdc2626, namePrefix: 'Salvaje' },
            'snow': { levelMultiplier: 1.3, aggression: 'tactical', color: 0x38bdf8, namePrefix: 'Glaciar' },
            'depths': { levelMultiplier: 2.0, aggression: 'elite', color: 0xa855f7, namePrefix: 'Maligno' },
            'night_stalker': { levelMultiplier: 1.8, aggression: 'stalker', color: 0x111111, namePrefix: 'Acechador' }
        };
        this._tempDir = new THREE.Vector3();
    }

    init() { console.log("👹 [EnemyAI] IA, Acechadores y Niveles inicializados."); }

    createEnemyMesh(colorHex, x, y, z, isStalker = false) {
        const group = new THREE.Group();
        
        if (isStalker) {
            const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.1, metalness: 0.8 });
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.8, 5), bodyMat);
            body.position.y = 0.9;
            group.add(body);
            
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 5, 5), bodyMat);
            head.position.y = 1.9;
            group.add(head);

            const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
            const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 4, 4), eyeMat);
            eyeL.position.set(-0.1, 1.95, 0.25);
            group.add(eyeL);
            const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 4, 4), eyeMat);
            eyeR.position.set(0.1, 1.95, 0.25);
            group.add(eyeR);
        } else {
            const body = new THREE.Mesh(
                new THREE.BoxGeometry(0.75, 1.1, 0.5),
                new THREE.MeshLambertMaterial({ color: colorHex })
            );
            body.position.y = 0.55;
            group.add(body);
        }
        
        group.position.set(x, y, z);
        return group;
    }

    spawnEnemyForBiome(biomeKey, playerLevel = 1, x = 0, y = 1, z = 0) {
        const profile = this.biomeDifficulty[biomeKey] || this.biomeDifficulty['plains'];
        const isStalker = biomeKey === 'night_stalker';
        
        const enemyLevel = Math.max(1, Math.floor(playerLevel * profile.levelMultiplier + Math.random() * 2));
        const baseHp = isStalker ? 10 : 3;
        const finalHp = baseHp + (enemyLevel * 2);
        const group = this.createEnemyMesh(profile.color, x, y, z, isStalker);

        return {
            name: `${profile.namePrefix} Nv.${enemyLevel}`,
            level: enemyLevel,
            hp: finalHp,
            maxHp: finalHp,
            speed: isStalker ? 4.5 : (2.5 + (enemyLevel * 0.2)),
            aggressionType: profile.aggression,
            color: profile.color,
            rewardXp: isStalker ? 25 : (6 + (enemyLevel * 3)),
            rewardRupees: isStalker ? 15 : (4 * enemyLevel),
            attackCooldown: 0,
            hitFlashTimer: 0,
            isStalker: isStalker,
            group
        };
    }

    flashEnemyHit(enemy, originPos = null, knockbackForce = 1.6) {
        if (!enemy || !enemy.group) return;
        enemy.hitFlashTimer = 0.15;
        enemy.group.traverse(child => {
            if (child.isMesh && child.material && child.material.color) {
                if (!child.userData.origColor) child.userData.origColor = child.material.color.getHex();
                child.material.color.setHex(0xffffff);
            }
        });
        if (originPos) {
            this._tempDir.subVectors(enemy.group.position, originPos).setY(0);
            if (this._tempDir.lengthSq() > 0.0001) {
                this._tempDir.normalize();
                enemy.group.position.addScaledVector(this._tempDir, knockbackForce);
            }
        }
    }

    /**
     * Sprint 3: Ahora recibe getTerrainHeightFn para respetar el suelo.
     */
    updateEnemyAI(enemy, playerPos, dt, onPlayerHit, getTerrainHeightFn) {
    if (!enemy || !enemy.group || !playerPos) return;

    // 🌪️ SPRINT 12: Efecto del Clima en el Enemigo
    let weatherSpeedMod = 1.0;
    if (window.AtmosPhysics) {
        // El frío extremo o el calor extremo ralentizan
        if (window.AtmosPhysics.temperature > 30) weatherSpeedMod = 0.7; 
        if (window.AtmosPhysics.temperature < 0) weatherSpeedMod = 0.8;
        
        // El viento los empuja físicamente
        if (window.AtmosPhysics.windVector) {
            enemy.group.position.x += window.AtmosPhysics.windVector.x * 0.5 * dt;
            enemy.group.position.z += window.AtmosPhysics.windVector.z * 0.5 * dt;
        }
    }
    
    // Aplicar el modificador de velocidad
    let currentSpeedBase = enemy.speed * weatherSpeedMod;

    // ... (resto de la lógica de ataqueCooldown y hitFlashTimer) ...
        if (enemy.attackCooldown > 0) enemy.attackCooldown -= dt;
        
        // B30: Resetear el flash correctamente
        if (enemy.hitFlashTimer > 0) {
            enemy.hitFlashTimer -= dt;
            if (enemy.hitFlashTimer <= 0) {
                enemy.group.traverse(child => {
                    if (child.isMesh && child.material && child.userData.origColor !== undefined) {
                        child.material.color.setHex(child.userData.origColor);
                    }
                });
            }
        }

        const enemyPos = enemy.group.position;
        const distanceToPlayer = enemyPos.distanceTo(playerPos);

        let detectionRadius = 18.0;
        let currentSpeed = currentSpeedBase;

        // B7: Fix race condition antorcha
        const playerHasTorch = (typeof window.playerHasTorch !== 'undefined') ? window.playerHasTorch : false;

        if (enemy.isStalker) {
            detectionRadius = 30.0;
            
            // Mecánica de miedo a la antorcha
            if (playerHasTorch && distanceToPlayer < 8) {
                currentSpeed = -2.0; // Retrocede asustado
            }
        } else if (enemy.aggressionType === 'ferocious') {
            detectionRadius = 25.0;
        }

        if (distanceToPlayer < detectionRadius && distanceToPlayer > 1.35) {
            this._tempDir.subVectors(playerPos, enemyPos).normalize();
            
            // B5: Calcular movimiento tentativo
            const nextX = enemyPos.x + this._tempDir.x * currentSpeed * dt;
            const nextZ = enemyPos.z + this._tempDir.z * currentSpeed * dt;

            // B5: Comprobar si el terreno es escalable (diferencia máxima de 1.5 unidades)
            if (getTerrainHeightFn) {
                const currentTerrainY = getTerrainHeightFn(enemyPos.x, enemyPos.z);
                const nextTerrainY = getTerrainHeightFn(nextX, nextZ);
                
                // Si el escalón es muy alto, el enemigo no avanza (choca contra la pared)
                if (Math.abs(nextTerrainY - currentTerrainY) < 1.5) {
                    enemyPos.x = nextX;
                    enemyPos.z = nextZ;
                    // B5: Pegar al enemigo al suelo (evita que floten o se hundan)
                    enemyPos.y = nextTerrainY + 0.55; 
                }
            } else {
                // Fallback si no hay función de terreno
                enemyPos.x = nextX;
                enemyPos.z = nextZ;
            }

            enemy.group.rotation.y = Math.atan2(this._tempDir.x, this._tempDir.z);
        } else if (distanceToPlayer <= 1.35 && enemy.attackCooldown <= 0) {
    enemy.attackCooldown = enemy.isStalker ? 1.0 : 1.4;
    // ✅ NUEVO GD2: exponer estado de ataque para Perfect Dodge
    enemy.isAttacking = true;
    enemy.attackStartTime = performance.now();
    if (typeof onPlayerHit === 'function') onPlayerHit(enemy);
    // Ventana de 0.3s para el Perfect Dodge
    const thisEnemy = enemy;
    setTimeout(() => { if (thisEnemy) thisEnemy.isAttacking = false; }, 300);
}
    }
}
window.EnemyAISystem = new EnemyAIAndLevelSystem();