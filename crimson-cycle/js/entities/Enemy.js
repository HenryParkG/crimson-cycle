class Enemy {
    constructor(x, y, levelMultiplier) {
        this.x = x;
        this.y = y;
        let rand = Math.random();
        if (rand < 0.05) this.enemyType = 'boss';
        else if (rand < 0.25) this.enemyType = 'ranged';
        else if (rand < 0.5) this.enemyType = 'fast';
        else this.enemyType = 'melee';

        if (this.enemyType === 'boss') {
            this.radius = 25 + Math.random()*10;
            this.speed = 80 + Math.random()*20 + (levelMultiplier*1.5);
            this.maxHp = 300 + levelMultiplier*50;
            this.damage = 30 + levelMultiplier*5;
            this.attackCooldown = 1.5;
            this.color = '#800080';
            this.expValue = 20 + Math.floor(levelMultiplier*2);
        } else if (this.enemyType === 'fast') {
            this.radius = 12 + Math.random()*4;
            this.speed = 220 + Math.random()*60 + (levelMultiplier*3);
            this.maxHp = 30 + levelMultiplier*8;
            this.damage = 10 + levelMultiplier*2;
            this.attackCooldown = 0.8;
            this.color = '#ff9900';
            this.expValue = 4 + Math.floor(levelMultiplier/2);
        } else if (this.enemyType === 'ranged') {
            this.radius = 14 + Math.random()*4;
            this.speed = 100 + Math.random()*30 + (levelMultiplier*1.5);
            this.maxHp = 40 + levelMultiplier*10;
            this.damage = 18 + levelMultiplier*3;
            this.attackCooldown = 2.0;
            this.color = '#4d88ff';
            this.expValue = 5 + Math.floor(levelMultiplier/2);
            this.attackRange = 400;
        } else {
            this.radius = 16 + Math.random()*4;
            this.speed = 120 + Math.random()*40 + (levelMultiplier*2);
            this.maxHp = 60 + levelMultiplier*15;
            this.damage = 15 + levelMultiplier*3;
            this.attackCooldown = 1.2;
            this.color = '#cc0000';
            this.expValue = 3 + Math.floor(levelMultiplier/2);
        }
        this.hp = this.maxHp;
        this.attackTimer = 0;
    }

    update(dt) {
        if (this.attackTimer > 0) this.attackTimer -= dt;

        let dx = player.x - this.x;
        let dy = player.y - this.y;
        let dist = Math.sqrt(dx*dx + dy*dy);

        if (this.enemyType === 'ranged') {
            if (dist > this.attackRange) {
                this.x += (dx/dist) * this.speed * dt;
                this.y += (dy/dist) * this.speed * dt;
            } else if (dist < this.attackRange * 0.4) {
                this.x -= (dx/dist) * this.speed * 0.5 * dt;
                this.y -= (dy/dist) * this.speed * 0.5 * dt;
            }
            if (this.attackTimer <= 0 && dist <= this.attackRange) {
                this.attackTimer = this.attackCooldown;
                let angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.2;
                enemyProjectiles.push(new EnemyProjectile(this.x, this.y, Math.cos(angle), Math.sin(angle), this.damage));
            }
        } else {
            // Move towards player
            if (dist > player.radius + this.radius + 5) {
                this.x += (dx/dist) * this.speed * dt;
                this.y += (dy/dist) * this.speed * dt;
            } else {
                if (this.attackTimer <= 0) {
                    this.attackTimer = this.attackCooldown;
                    player.takeDamage(this.damage);
                }
            }
        }
    }

    takeDamage(amount) {
        this.hp -= amount;
        addDamageText(this.x, this.y - 20, Math.floor(amount), '#ffffff');
        // impact particles
        for(let i=0; i<8; i++) {
            particles.push(new Particle(this.x, this.y, (Math.random()-0.5)*200, (Math.random()-0.5)*200, this.color, 0.4));
        }
    }

    draw(ctx) {
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + this.radius, this.radius, this.radius*0.5, 0, 0, Math.PI*2);
        ctx.fill();

        // Body Sprites
        ctx.save();
        ctx.translate(this.x, this.y);
        let lookX = player.x - this.x;
        
        let img = this.enemyType === 'boss' ? images['boss'] : images['zombie'];
        
        if (this.enemyType === 'fast') ctx.filter = 'hue-rotate(90deg) brightness(1.2) drop-shadow(0 0 5px orange)';
        else if (this.enemyType === 'ranged') ctx.filter = 'hue-rotate(180deg) brightness(1.5) drop-shadow(0 0 5px cyan)';
        else ctx.filter = 'drop-shadow(0 0 8px red)';

        if (img) {
            if (lookX < 0) ctx.scale(-1, 1);
            ctx.drawImage(img, -this.radius*1.8, -this.radius*1.8, this.radius*3.6, this.radius*3.6);
        } else {
            ctx.filter = 'none';
            ctx.fillStyle = this.color;
            ctx.beginPath(); ctx.arc(0, 0, this.radius, 0, Math.PI*2); ctx.fill();
            ctx.lineWidth = 2; ctx.strokeStyle = '#111'; ctx.stroke();
        }
        ctx.restore();

        // Health bar
        if (this.hp < this.maxHp) {
            ctx.fillStyle = '#000';
            ctx.fillRect(this.x - 15, this.y - this.radius - 12, 30, 5);
            ctx.fillStyle = '#ff1a1a';
            ctx.fillRect(this.x - 15, this.y - this.radius - 12, 30 * (Math.max(0, this.hp) / this.maxHp), 5);
        }
        
        // Target highlight
        if (player.targetEnemy === this) {
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 6, 0, Math.PI*2);
            ctx.stroke();
        }
    }
}
