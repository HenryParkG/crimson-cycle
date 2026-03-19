function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}
window.addEventListener('resize', resize);
resize();

restartBtn.addEventListener('click', init);

function buildEnvironment() {
    groundDebris = [];
    for(let i=0; i<400; i++) {
        groundDebris.push({
            x: (Math.random()-0.5)*8000,
            y: (Math.random()-0.5)*8000,
            r: Math.random()*15+5,
            type: Math.random() > 0.7 ? 'rock' : 'blood'
        });
    }
}

function init() {
    player = new Player(0, 0, selectedClass);
    enemies = [];
    particles = [];
    projectiles = [];
    enemyProjectiles = [];
    droppedItems = [];
    damageTexts = [];
    exp = 0;
    level = 1;
    expToNextLevel = 10;
    score = 0;
    isGameOver = false;
    gameOverScreen.classList.add('hidden');
    enemySpawnTimer = 0;
    enemySpawnRate = 3.0;
    
    buildEnvironment();

    lastTime = performance.now();
}

function drawEnvironment(ctx) {
    ctx.strokeStyle = '#151515';
    ctx.lineWidth = 1;
    let gridSize = 100;
    let startX = Math.floor(cameraX / gridSize) * gridSize;
    let startY = Math.floor(cameraY / gridSize) * gridSize;

    for (let x = startX; x < startX + width; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, cameraY); ctx.lineTo(x, cameraY + height); ctx.stroke();
    }
    for (let y = startY; y < startY + height; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(cameraX, y); ctx.lineTo(cameraX + width, y); ctx.stroke();
    }

    let viewLeft = cameraX - 100;
    let viewRight = cameraX + width + 100;
    let viewTop = cameraY - 100;
    let viewBottom = cameraY + height + 100;

    for (let d of groundDebris) {
        if (d.x > viewLeft && d.x < viewRight && d.y > viewTop && d.y < viewBottom) {
            if (d.type === 'rock') {
                ctx.fillStyle = '#222';
                ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI*2); ctx.fill();
            } else {
                ctx.fillStyle = 'rgba(50,0,0,0.5)';
                ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r*2, d.r, 0, 0, Math.PI*2); ctx.fill();
            }
        }
    }
}

function spawnEnemies(dt) {
    enemySpawnTimer -= dt;
    if (enemySpawnTimer <= 0) {
        let maxEnemies = 50 + level*5;
        if (enemies.length < maxEnemies) {
            let spawnCount = 1 + Math.floor(level/3);
            for(let i=0; i<spawnCount; i++) {
                let angle = Math.random() * Math.PI * 2;
                let dist = Math.max(width, height) / 2 + 200;
                let ex = player.x + Math.cos(angle) * dist;
                let ey = player.y + Math.sin(angle) * dist;
                enemies.push(new Enemy(ex, ey, level));
            }
        }
        enemySpawnRate = Math.max(0.8, 3.0 - level * 0.1);
        enemySpawnTimer = enemySpawnRate;
    }
}

function gameLoop(timestamp) {
    let dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    if (dt > 0.1) dt = 0.1;

    ctx.clearRect(0, 0, width, height);

    if (gameState !== 'PLAYING') {
        ctx.fillStyle = '#0a0806';
        ctx.fillRect(0, 0, width, height);
        requestAnimationFrame(gameLoop);
        return;
    }

    if (isGameOver) return;

    player.update(dt);
    
    cameraX += (player.x - width / 2 - cameraX) * 5 * dt;
    cameraY += (player.y - height / 2 - cameraY) * 5 * dt;

    spawnEnemies(dt);

    for(let i=enemies.length-1; i>=0; i--) {
        let enemy = enemies[i];
        enemy.update(dt);
        if (enemy.hp <= 0) {
            giveExp(enemy.expValue);
            
            // Drop rate handling
            if (Math.random() < 0.25) { 
                let dropObj = ItemFactory.rollDrop(enemy.level || level, enemy.enemyType);
                if (dropObj) {
                    droppedItems.push(new ItemDrop(enemy.x, enemy.y, dropObj));
                }
            }

            enemies.splice(i, 1);
            score++;
            for(let j=0; j<8; j++) {
                particles.push(new Particle(enemy.x, enemy.y, (Math.random()-0.5)*60, (Math.random()-0.5)*60, '#660000', 15.0));
            }
        }
    }

    for(let i=projectiles.length-1; i>=0; i--) {
        projectiles[i].update(dt);
        if (projectiles[i].life <= 0) projectiles.splice(i, 1);
    }

    for(let i=enemyProjectiles.length-1; i>=0; i--) {
        enemyProjectiles[i].update(dt);
        if (enemyProjectiles[i].life <= 0) enemyProjectiles.splice(i, 1);
    }

    for(let i=droppedItems.length-1; i>=0; i--) {
        droppedItems[i].update(dt);
        if (droppedItems[i].life <= 0) droppedItems.splice(i, 1);
    }

    for(let i=particles.length-1; i>=0; i--) {
        particles[i].update(dt);
        if (particles[i].life <= 0) particles.splice(i, 1);
    }

    for(let i=damageTexts.length-1; i>=0; i--) {
        damageTexts[i].life -= dt;
        damageTexts[i].y -= damageTexts[i].floatSpeed * dt;
        if (damageTexts[i].life <= 0) damageTexts.splice(i, 1);
    }

    ctx.clearRect(0, 0, width, height);
    
    ctx.fillStyle = '#0a0806';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(-cameraX, -cameraY);

    drawEnvironment(ctx);

    particles.filter(p => p.life > 1.5).forEach(p => p.draw(ctx)); 

    let renderables = [player, ...enemies, ...projectiles, ...enemyProjectiles, ...droppedItems, ...particles.filter(p => p.life <= 1.5)];
    renderables.sort((a,b) => (a.y - b.y));
    for(let r of renderables) {
        r.draw(ctx);
    }

    for(let dt of damageTexts) {
        ctx.fillStyle = dt.color;
        ctx.globalAlpha = dt.life / dt.maxLife;
        ctx.font = "bold 18px 'Cinzel', serif";
        ctx.textAlign = "center";
        
        ctx.shadowColor = "black";
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        ctx.shadowBlur = 3;
        
        ctx.fillText(dt.text, dt.x, dt.y);
        ctx.shadowColor = "transparent";
        ctx.globalAlpha = 1.0;
    }

    ctx.restore();
    
    updateUI();
    requestAnimationFrame(gameLoop);
}

// Start loop (will stay in menu state until started)
lastTime = performance.now();
if (typeof initAssets === 'function') {
    initAssets().then(() => {
        requestAnimationFrame(gameLoop);
    });
} else {
    requestAnimationFrame(gameLoop);
}
