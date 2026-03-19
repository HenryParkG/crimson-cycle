class Player {
    constructor(x, y, characterClass) {
        this.x = x;
        this.y = y;
        this.radius = 20;
        this.hpRegen = 1;
        this.manaRegen = 5;
        
        this.targetX = null;
        this.targetY = null;
        this.targetEnemy = null;
        
        this.attackRange = 65;
        this.attackCooldown = 0.5; // seconds
        this.attackTimer = 0;

        this.characterClass = characterClass || 'warrior';
        this.equipment = { weapon: null, armor: null, amulet: null };
        this.inventory = [];
        this.bonusStats = { atk: 0, hp: 0, mp: 0, str: 0, dex: 0, int: 0, vit: 0, speed: 0 };
        
        let hpPot = { type: 'consumable', id: 'hp_potion', name: 'Health Potion', action: 'heal', amount: 50, color: '#ff3333' };
        let mpPot = { type: 'consumable', id: 'mp_potion', name: 'Mana Potion', action: 'mana', amount: 30, color: '#3333ff' };
        
        if (this.characterClass === 'warrior') {
            this.stats = { str: 16, dex: 10, int: 5, vit: 14 };
            this.inventory.push({...hpPot}, {...hpPot}, {...hpPot});
            this.equipment.weapon = ItemFactory.generateEquipment(1, 'warrior');
            if (this.equipment.weapon) { this.equipment.weapon.id = 'broadsword'; this.equipment.weapon.name = 'Rusty Broadsword'; this.equipment.weapon.rarity = 'Common'; this.equipment.weapon.color = '#ffffff'; }
            this.colorSkin = '#b08d57';
        } else if (this.characterClass === 'mage') {
            this.stats = { str: 6, dex: 10, int: 20, vit: 8 };
            this.inventory.push({...mpPot}, {...mpPot}, {...mpPot});
            this.equipment.weapon = ItemFactory.generateEquipment(1, 'mage');
            if (this.equipment.weapon) { this.equipment.weapon.id = 'staff'; this.equipment.weapon.name = 'Wooden Staff'; this.equipment.weapon.rarity = 'Common'; this.equipment.weapon.color = '#ffffff'; }
            this.colorSkin = '#8daab0';
        } else if (this.characterClass === 'rogue') {
            this.stats = { str: 10, dex: 18, int: 8, vit: 10 };
            this.inventory.push({...hpPot}, {...mpPot});
            this.equipment.weapon = ItemFactory.generateEquipment(1, 'rogue');
            if (this.equipment.weapon) { this.equipment.weapon.id = 'dagger'; this.equipment.weapon.name = 'Iron Dagger'; this.equipment.weapon.rarity = 'Common'; this.equipment.weapon.color = '#ffffff'; }
            this.colorSkin = '#a0a08d';
        } else {
            this.stats = { str: 10, dex: 10, int: 10, vit: 10 };
            this.colorSkin = '#b08d57';
        }

        this.statPoints = 0;
        this.updateDerivedStats();
        this.hp = this.maxHp;
        this.mana = this.maxMana;
        
        // Spell
        this.spellCooldown = 1.0;
        this.spellTimer = 0;
        
        // Ice Nova
        this.iceNovaCooldown = 4.0;
        this.iceNovaTimer = 0;
        
        // Teleport
        this.teleportCooldown = 5.0;
        this.teleportTimer = 0;
    }

    updateDerivedStats() {
        let oldMaxHp = this.maxHp;
        this.maxHp = 100 + (this.stats.vit * 10) + (this.stats.str * 2);

        let oldMaxMana = this.maxMana;
        this.maxMana = 50 + (this.stats.int * 5);
        
        this.attackDamage = 15 + (this.stats.str * 2);
        this.speed = 180 + (this.stats.dex * 10);
        this.attackCooldown = 0.5;
        this.iceNovaCooldown = 4.0;
        this.teleportCooldown = 5.0;

        // Apply Equipment Bonuses
        let bonus = { atk: 0, hp: 0, mp: 0, str: 0, dex: 0, int: 0, vit: 0, speed: 0 };
        this.activeSpecials = { lifesteal: 0, atk_speed: 0, move_speed: 0, cdr: 0, bonus_dmg: 0, mana_steal: 0 };

        ['weapon', 'armor', 'amulet'].forEach(slot => {
            let eq = this.equipment[slot];
            if (eq && eq.stats) {
                bonus.atk += eq.stats.atk || 0;
                bonus.hp += eq.stats.hp || 0;
                bonus.mp += eq.stats.mp || 0;
                bonus.str += eq.stats.str || 0;
                bonus.dex += eq.stats.dex || 0;
                bonus.int += eq.stats.int || 0;
                bonus.vit += eq.stats.vit || 0;
                bonus.speed += eq.stats.speed || 0;
                
                if (eq.specialOptions) {
                    for (let sp of eq.specialOptions) {
                        if (this.activeSpecials[sp.type] !== undefined) {
                            this.activeSpecials[sp.type] += sp.value;
                        }
                    }
                }
            }
        });
        
        this.bonusStats = bonus;

        // Apply raw stat bonuses to derived
        this.maxHp += bonus.hp + (bonus.vit * 10) + (bonus.str * 2);
        this.maxMana += bonus.mp + (bonus.int * 5);
        this.attackDamage += bonus.atk + (bonus.str * 2);
        if (this.activeSpecials.bonus_dmg > 0) {
            this.attackDamage *= (1 + this.activeSpecials.bonus_dmg / 100);
        }

        this.speed += bonus.speed + (bonus.dex * 10);
        if (this.activeSpecials.move_speed > 0) {
            this.speed *= (1 + this.activeSpecials.move_speed / 100);
        }

        if (this.activeSpecials.atk_speed > 0) {
            this.attackCooldown *= (1 - Math.min(0.8, this.activeSpecials.atk_speed / 100));
        }
        
        if (this.activeSpecials.cdr > 0) {
            let cdrMult = (1 - Math.min(0.8, this.activeSpecials.cdr / 100));
            this.iceNovaCooldown *= cdrMult;
            this.teleportCooldown *= cdrMult;
        }

        if (oldMaxHp) {
            let diff = this.maxHp - oldMaxHp;
            if (diff > 0) this.hp += diff;
        }
        if (oldMaxMana) {
            let diff = this.maxMana - oldMaxMana;
            if (diff > 0) this.mana += diff;
        }
    }

    update(dt) {
        if (this.hp <= 0) {
            die();
            return;
        }

        this.hp = Math.min(this.maxHp, this.hp + this.hpRegen * dt);
        this.mana = Math.min(this.maxMana, this.mana + this.manaRegen * dt);

        for (let i = droppedItems.length - 1; i >= 0; i--) {
            let item = droppedItems[i];
            let dx = item.x - this.x;
            let dy = item.y - this.y;
            if (dx * dx + dy * dy < (this.radius + item.radius + 15) ** 2) {
                this.inventory.push(item.item);
                droppedItems.splice(i, 1);
                if (isInvOpen && typeof updateInventoryUI === 'function') updateInventoryUI();
            }
        }
        
        if (this.attackTimer > 0) this.attackTimer -= dt;
        if (this.spellTimer > 0) this.spellTimer -= dt;
        if (this.iceNovaTimer > 0) this.iceNovaTimer -= dt;
        if (this.teleportTimer > 0) this.teleportTimer -= dt;

        worldMouseX = mouseX + cameraX;
        worldMouseY = mouseY + cameraY;

        // Find hovered enemy
        let hoveredEnemy = null;
        for (let enemy of enemies) {
            let dx = worldMouseX - enemy.x;
            let dy = worldMouseY - enemy.y;
            if (dx*dx + dy*dy < (enemy.radius + 15)**2) {
                hoveredEnemy = enemy;
                break;
            }
        }

        // Handle Input
        if (mouseDown) {
            if (keys['shift']) {
                this.targetX = null;
                this.targetY = null;
                this.targetEnemy = null;
                if (this.attackTimer <= 0) {
                    this.attack(worldMouseX, worldMouseY);
                }
            } else if (hoveredEnemy) {
                this.targetEnemy = hoveredEnemy;
                this.targetX = null;
                this.targetY = null;
            } else {
                this.targetX = worldMouseX;
                this.targetY = worldMouseY;
                this.targetEnemy = null;
            }
        }
        
        if (rightMouseDown && this.spellTimer <= 0 && this.mana >= 20) {
            this.castSpell(worldMouseX, worldMouseY);
            rightMouseDown = false; // Require multiple clicks or prevent spam
        }
        
        // Handle New Skills
        if (keys['1'] && this.iceNovaTimer <= 0 && this.mana >= 30) {
            this.castIceNova();
        }
        if (keys['2'] && this.teleportTimer <= 0 && this.mana >= 40) {
            this.castTeleport(worldMouseX, worldMouseY);
        }

        // Movement Logic
        let moveTargetX = this.x;
        let moveTargetY = this.y;

        if (this.targetEnemy) {
            if (this.targetEnemy.hp <= 0) {
                this.targetEnemy = null;
            } else {
                let dx = this.targetEnemy.x - this.x;
                let dy = this.targetEnemy.y - this.y;
                let dist = Math.sqrt(dx*dx + dy*dy);
                
                if (dist > this.attackRange) {
                    moveTargetX = this.targetEnemy.x;
                    moveTargetY = this.targetEnemy.y;
                } else {
                    if (this.attackTimer <= 0) {
                        this.attack(this.targetEnemy.x, this.targetEnemy.y, this.targetEnemy);
                    }
                }
            }
        } else if (this.targetX !== null && this.targetY !== null) {
            moveTargetX = this.targetX;
            moveTargetY = this.targetY;
            
            let dx = this.targetX - this.x;
            let dy = this.targetY - this.y;
            if (dx*dx + dy*dy < 25) {
                this.targetX = null;
                this.targetY = null;
            }
        }

        // Apply movement
        if (moveTargetX !== this.x || moveTargetY !== this.y) {
            let dx = moveTargetX - this.x;
            let dy = moveTargetY - this.y;
            let dist = Math.sqrt(dx*dx + dy*dy);
            if (dist > 0) {
                let moveDist = Math.min(this.speed * dt, dist);
                this.x += (dx / dist) * moveDist;
                this.y += (dy / dist) * moveDist;
            }
        }
    }

    attack(tx, ty, targetEntity = null) {
        if (this.attackTimer > 0) return;
        this.attackTimer = this.attackCooldown;
        
        let dx = tx - this.x;
        let dy = ty - this.y;
        let angle = Math.atan2(dy, dx);
        
        // Attack Sweep Effect
        for(let i=0; i<6; i++) {
            let spread = (Math.random() - 0.5) * 1.5;
            particles.push(new Particle(
                this.x + Math.cos(angle)*this.radius, 
                this.y + Math.sin(angle)*this.radius, 
                Math.cos(angle + spread) * 400, 
                Math.sin(angle + spread) * 400, 
                '#dddddd', 0.15
            ));
        }

        let dmg = this.attackDamage * (0.8 + Math.random()*0.4);
        
        let applyHitEffects = () => {
            if (this.activeSpecials && this.activeSpecials.lifesteal > 0) {
                let heal = dmg * (this.activeSpecials.lifesteal / 100);
                this.hp = Math.min(this.maxHp, this.hp + heal);
                addDamageText(this.x, this.y - 20, "+" + Math.floor(heal) + " HP", "#00ff00");
            }
            if (this.activeSpecials && this.activeSpecials.mana_steal > 0) {
                let steal = dmg * (this.activeSpecials.mana_steal / 100);
                this.mana = Math.min(this.maxMana, this.mana + steal);
                addDamageText(this.x, this.y - 10, "+" + Math.floor(steal) + " MP", "#3333ff");
            }
        };

        if (targetEntity) {
            targetEntity.takeDamage(dmg);
            applyHitEffects();
        } else {
            // AoE semi-circle check
            let hitAny = false;
            for(let enemy of enemies) {
                let edx = enemy.x - this.x;
                let edy = enemy.y - this.y;
                let dist = Math.sqrt(edx*edx + edy*edy);
                if (dist <= this.attackRange + enemy.radius + 15) {
                    let eAngle = Math.atan2(edy, edx);
                    let angleDiff = Math.abs(eAngle - angle);
                    if (angleDiff > Math.PI) angleDiff = 2*Math.PI - angleDiff;
                    if (angleDiff < Math.PI/3) {
                        enemy.takeDamage(dmg);
                        hitAny = true;
                    }
                }
            }
            if (hitAny) applyHitEffects();
        }
    }

    castSpell(tx, ty) {
        this.spellTimer = this.spellCooldown;
        this.mana -= 20;
        
        let dx = tx - this.x;
        let dy = ty - this.y;
        let dist = Math.sqrt(dx*dx + dy*dy);
        let dirX = dx/dist;
        let dirY = dy/dist;
        
        projectiles.push(new Fireball(this.x, this.y, dirX, dirY, level));
    }

    castIceNova() {
        this.iceNovaTimer = this.iceNovaCooldown;
        this.mana -= 30;
        
        for(let i=0; i<60; i++) {
            let angle = Math.random() * Math.PI * 2;
            let speed = 100 + Math.random() * 300;
            particles.push(new Particle(this.x, this.y, Math.cos(angle)*speed, Math.sin(angle)*speed, '#88ccff', 0.8));
        }

        let range = 250;
        let dmg = 40 + (this.stats.int * 3);
        for(let enemy of enemies) {
            let dx = enemy.x - this.x;
            let dy = enemy.y - this.y;
            if (dx*dx + dy*dy < range*range) {
                enemy.takeDamage(dmg);
                enemy.attackTimer += 2.0; 
                for(let j=0; j<8; j++) {
                    particles.push(new Particle(enemy.x, enemy.y, (Math.random()-0.5)*100, (Math.random()-0.5)*100, '#ffffff', 2.0));
                }
            }
        }
    }

    castTeleport(tx, ty) {
        this.teleportTimer = this.teleportCooldown;
        this.mana -= 40;
        
        for(let i=0; i<30; i++) {
            particles.push(new Particle(this.x, this.y, (Math.random()-0.5)*200, (Math.random()-0.5)*200, '#aa55ff', 0.5));
        }
        
        let dx = tx - this.x;
        let dy = ty - this.y;
        let dist = Math.sqrt(dx*dx + dy*dy);
        let maxDist = 400;
        
        if (dist > maxDist) {
            this.x += (dx/dist) * maxDist;
            this.y += (dy/dist) * maxDist;
        } else {
            this.x = tx;
            this.y = ty;
        }
        
        this.targetX = null;
        this.targetY = null;
        this.targetEnemy = null;
        
        for(let i=0; i<30; i++) {
            particles.push(new Particle(this.x, this.y, (Math.random()-0.5)*200, (Math.random()-0.5)*200, '#eebbaa', 0.5));
        }
    }

    takeDamage(amount) {
        this.hp -= amount;
        addDamageText(this.x, this.y - 30, Math.floor(amount), '#ff3333');
        // Blood particles
        for(let i=0; i<15; i++) {
            particles.push(new Particle(this.x, this.y, (Math.random()-0.5)*300, (Math.random()-0.5)*300, '#ff0000', 0.6));
        }
    }

    draw(ctx) {
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + this.radius, this.radius, this.radius*0.5, 0, 0, Math.PI*2);
        ctx.fill();

        // Target Indicator
        if (this.targetX !== null && this.targetY !== null && !this.targetEnemy) {
            ctx.strokeStyle = 'rgba(0, 255, 0, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.targetX, this.targetY, 15 + Math.sin(Date.now()/100)*5, 0, Math.PI*2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(this.targetX - 5, this.targetY - 5);
            ctx.lineTo(this.targetX + 5, this.targetY + 5);
            ctx.moveTo(this.targetX + 5, this.targetY - 5);
            ctx.lineTo(this.targetX - 5, this.targetY + 5);
            ctx.stroke();
        }

        // Draw image or fallback
        ctx.save();
        ctx.translate(this.x, this.y);
        
        let lookX = worldMouseX - this.x;
        let lookY = worldMouseY - this.y;
        let aimDist = Math.sqrt(lookX*lookX + lookY*lookY);
        let angle = Math.atan2(lookY, lookX);

        let img = images[this.characterClass];
        if (img) {
            // Flip sprite depending on mouse position (right/left)
            if (lookX < 0) ctx.scale(-1, 1);
            ctx.drawImage(img, -this.radius*2, -this.radius*2, this.radius*4, this.radius*4);
        } else {
            // Body Fallback
            ctx.fillStyle = this.colorSkin || '#b08d57';
            ctx.beginPath(); ctx.arc(0, 0, this.radius, 0, Math.PI*2); ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = '#222'; ctx.stroke();
            
            // Directional line
            if (aimDist > 0) {
                ctx.strokeStyle = '#eee'; ctx.lineWidth = 3; ctx.beginPath();
                ctx.moveTo(0, 0); ctx.lineTo((lookX/aimDist)*this.radius*1.2, (lookY/aimDist)*this.radius*1.2); ctx.stroke();
            }
        }
        ctx.restore();
    }
}
