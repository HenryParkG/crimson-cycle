class Fireball {
    constructor(x, y, vx, vy, pLevel) {
        this.x = x;
        this.y = y;
        this.vx = vx * 500;
        this.vy = vy * 500;
        this.radius = 12 + pLevel;
        this.life = 1.5;
        this.damage = 80 + pLevel * 20 + Math.random()*20;
    }
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
        
        // Trail
        particles.push(new Particle(this.x, this.y, (Math.random()-0.5)*80, (Math.random()-0.5)*80, '#ffaa00', 0.3));

        // Collision
        for(let i=enemies.length-1; i>=0; i--) {
            let enemy = enemies[i];
            let dx = enemy.x - this.x;
            let dy = enemy.y - this.y;
            if (dx*dx + dy*dy < (enemy.radius + this.radius)**2) {
                enemy.takeDamage(this.damage);
                
                // Explosion
                for(let j=0; j<30; j++) {
                    particles.push(new Particle(this.x, this.y, (Math.random()-0.5)*400, (Math.random()-0.5)*400, '#ff5500', 0.6));
                }
                this.life = 0;
                break;
            }
        }
    }
    draw(ctx) {
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ff3300';
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

class ItemDrop {
    constructor(x, y, itemObj) {
        this.x = x;
        this.y = y;
        this.radius = 10;
        this.item = itemObj;
        this.life = 30.0;
        this.color = itemObj.color || '#ffffff';
    }
    update(dt) {
        this.life -= dt;
    }
    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

const discoveryData = JSON.parse(localStorage.getItem('discoveryData')) || {
    discoveredBases: {}, // { id: { name, slotType, icon, rarities: [] } }
    totalFound: 0
};

function saveDiscovery() {
    localStorage.setItem('discoveryData', JSON.stringify(discoveryData));
}

function recordDiscovery(item) {
    if (!item || item.type !== 'equipment') return;
    
    let baseId = item.id.split('_')[0]; // Extract base id from generated id
    if (!discoveryData.discoveredBases[baseId]) {
        discoveryData.discoveredBases[baseId] = {
            name: baseId.charAt(0).toUpperCase() + baseId.slice(1).replace('_', ' '),
            slotType: item.slotType,
            icon: '', // Will be set by UI or passed down
            rarities: []
        };
    }
    
    if (!discoveryData.discoveredBases[baseId].rarities.includes(item.rarity)) {
        discoveryData.discoveredBases[baseId].rarities.push(item.rarity);
        discoveryData.totalFound++;
        saveDiscovery();
        
        // Notification (optional, but nice)
        if (typeof addDamageText === 'function') {
            addDamageText(player.x, player.y - 80, "NEW CHRONICLE UNLOCKED!", '#ffcc00');
        }
    }
}

class ItemFactory {
    static rollDrop(level, enemyType) {
        let rand = Math.random();
        if (rand < 0.3) return null; // 70% overall drop chance
        
        if (Math.random() < 0.4) {
            return { type: 'consumable', id: 'hp_potion', name: 'Health Potion', action: 'heal', amount: 50, color: '#ff3333' };
        }
        if (Math.random() < 0.3) {
            return { type: 'consumable', id: 'mp_potion', name: 'Mana Potion', action: 'mana', amount: 30, color: '#3333ff' };
        }

        let equipment = ItemFactory.generateEquipment(level, enemyType);
        recordDiscovery(equipment);
        return equipment;
    }

    static generateEquipment(level, enemyType) {
        let typeRoll = Math.random();
        let slotType = typeRoll < 0.4 ? 'weapon' : (typeRoll < 0.8 ? 'armor' : 'amulet');
        
        let bases = {
            'weapon': [
                { id: 'dagger', name: 'Dagger', baseAtk: 5, baseDex: 5 },
                { id: 'shortsword', name: 'Shortsword', baseAtk: 8, baseStr: 3, baseDex: 2 },
                { id: 'broadsword', name: 'Broadsword', baseAtk: 14, baseStr: 8 },
                { id: 'zweihander', name: 'Zweihander', baseAtk: 22, baseStr: 15 },
                { id: 'rapier', name: 'Rapier', baseAtk: 10, baseDex: 12 },
                { id: 'katana', name: 'Katana', baseAtk: 16, baseDex: 8 },
                { id: 'staff', name: 'Wooden Staff', baseAtk: 4, baseInt: 10 },
                { id: 'wand', name: 'Magic Wand', baseAtk: 6, baseInt: 15 },
                { id: 'grimoire', name: 'Dark Grimoire', baseAtk: 2, baseInt: 25 },
                { id: 'halberd', name: 'Halberd', baseAtk: 20, baseStr: 10, baseVit: 5 }
            ],
            'armor': [
                { id: 'cloth', name: 'Cloth Shirt', baseHp: 10, baseSpeed: 5 },
                { id: 'robe', name: 'Apprentice Robe', baseHp: 15, baseMp: 30, baseInt: 5 },
                { id: 'leather', name: 'Leather Tunic', baseHp: 25, baseDex: 5 },
                { id: 'chainmail', name: 'Chainmail', baseHp: 45, baseStr: 5 },
                { id: 'plate', name: 'Plate Mail', baseHp: 70, baseVit: 10 },
                { id: 'mythril', name: 'Mythril Armor', baseHp: 60, baseVit: 15, baseDex: 10 },
                { id: 'archmage', name: 'Archmage Robe', baseHp: 30, baseMp: 100, baseInt: 20 }
            ],
            'amulet': [
                { id: 'ring', name: 'Silver Ring', baseAtk: 3, baseHp: 15 },
                { id: 'pendant', name: 'Ruby Pendant', baseStr: 5, baseVit: 5 },
                { id: 'charm', name: 'Mystic Charm', baseInt: 8, baseMp: 25 },
                { id: 'necklace', name: 'Gold Necklace', baseDex: 8, baseSpeed: 10 },
                { id: 'signet', name: 'Elder Signet', baseStr: 10, baseInt: 10, baseVit: 10 }
            ]
        };

        let prefixes = ['Savage', 'Fierce', 'Swift', 'Mystic', 'Sturdy', 'Vampiric', 'Ancient', 'Blessed', 'Cursed', 'Radiant'];
        let suffixes = ['of the Bear', 'of the Eagle', 'of the Owl', 'of Chaos', 'of the Sun', 'of Doom', 'of Life', 'of Magic'];

        let base = bases[slotType][Math.floor(Math.random() * bases[slotType].length)];
        
        let rRoll = Math.random();
        if (enemyType === 'boss') rRoll += 0.5; // Massive boost for bosses
        
        let rarity, rColor, affixCount, statMult = 1.0;
        let specialCount = 0;
        
        if (rRoll > 1.3) { rarity = 'Unique'; rColor = '#ff00ff'; affixCount = 6; statMult = 4.0; specialCount = 3; }
        else if (rRoll > 1.1) { rarity = 'Ancient'; rColor = '#00ffff'; affixCount = 5; statMult = 3.0; specialCount = 2; }
        else if (rRoll > 0.95) { rarity = 'Mythic'; rColor = '#ff2222'; affixCount = 4; statMult = 2.0; specialCount = 1; }
        else if (rRoll > 0.8) { rarity = 'Legendary'; rColor = '#ff8800'; affixCount = 4; statMult = 1.5; specialCount = 1; }
        else if (rRoll > 0.5) { rarity = 'Rare'; rColor = '#ffff00'; affixCount = 3; }
        else if (rRoll > 0.2) { rarity = 'Magic'; rColor = '#0088ff'; affixCount = 1; }
        else { rarity = 'Common'; rColor = '#ffffff'; affixCount = 0; }

        let itemName = base.name;
        if (rarity === 'Magic' || rarity === 'Rare') {
            let pre = Math.random() > 0.5 ? prefixes[Math.floor(Math.random()*prefixes.length)] + ' ' : '';
            let suf = Math.random() > 0.5 ? ' ' + suffixes[Math.floor(Math.random()*suffixes.length)] : '';
            if (!pre && !suf) pre = prefixes[0] + ' ';
            itemName = pre + base.name + suf;
        } else if (rarity === 'Legendary' || rarity === 'Mythic' || rarity === 'Ancient' || rarity === 'Unique') {
            let epicNames = ['The Crimson Cycle', "Archmage's Final Breath", "Doombringer", "WorldSlayer", "Tears of the Goddess", "Whisper of Death", "Leviathan's Scale", "Soul Drinker"];
            itemName = epicNames[Math.floor(Math.random() * epicNames.length)];
        }

        let eq = {
            type: 'equipment',
            slotType: slotType,
            id: base.id + '_' + Date.now(),
            name: itemName,
            rarity: rarity,
            color: rColor,
            stats: {
                atk: Math.floor(((base.baseAtk || 0) + level * 1.5) * statMult),
                hp: Math.floor(((base.baseHp || 0) + level * 5) * statMult),
                mp: Math.floor(((base.baseMp || 0) + level * 2) * statMult),
                str: Math.floor((base.baseStr || 0) * statMult),
                dex: Math.floor((base.baseDex || 0) * statMult),
                int: Math.floor((base.baseInt || 0) * statMult),
                vit: Math.floor((base.baseVit || 0) * statMult),
                speed: Math.floor((base.baseSpeed || 0) * statMult)
            },
            specialOptions: []
        };

        let possibleAffixes = ['str', 'dex', 'int', 'vit', 'atk', 'hp', 'mp', 'speed'];
        for(let i=0; i<affixCount; i++) {
            let aff = possibleAffixes[Math.floor(Math.random() * possibleAffixes.length)];
            let power = 1 + Math.floor(Math.random() * level * statMult);
            if (aff === 'atk') power = Math.floor(power * 2);
            if (aff === 'hp' || aff === 'mp') power = Math.floor(power * 10);
            if (aff === 'speed') power = Math.floor(power * 5);
            eq.stats[aff] += power;
        }
        
        let possibleSpecials = [
            { type: 'lifesteal', value: 5 + Math.floor(Math.random() * 15), desc: 'Lifesteal' },
            { type: 'atk_speed', value: 10 + Math.floor(Math.random() * 40), desc: 'Attack Speed' },
            { type: 'move_speed', value: 20 + Math.floor(Math.random() * 80), desc: 'Movement Speed' },
            { type: 'cdr', value: 10 + Math.floor(Math.random() * 30), desc: 'Cooldown Reduction' },
            { type: 'bonus_dmg', value: 20 + Math.floor(Math.random() * 50), desc: 'Bonus Damage %' },
            { type: 'mana_steal', value: 2 + Math.floor(Math.random() * 8), desc: 'Mana Steal' }
        ];
        
        possibleSpecials.sort(() => Math.random() - 0.5);
        for(let i=0; i<specialCount; i++) {
            let sp = possibleSpecials[i];
            eq.specialOptions.push({
                desc: `${sp.desc} +${sp.value}%`,
                type: sp.type,
                value: sp.value
            });
        }

        return eq;
    }
}

class EnemyProjectile {
    constructor(x, y, vx, vy, damage) {
        this.x = x;
        this.y = y;
        this.vx = vx * 350;
        this.vy = vy * 350;
        this.radius = 6;
        this.life = 2.0;
        this.damage = damage;
    }
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
        
        particles.push(new Particle(this.x, this.y, (Math.random()-0.5)*40, (Math.random()-0.5)*40, '#00ffff', 0.2));

        let dx = player.x - this.x;
        let dy = player.y - this.y;
        if (dx*dx + dy*dy < (player.radius + this.radius)**2) {
            player.takeDamage(this.damage);
            for(let j=0; j<15; j++) {
                particles.push(new Particle(this.x, this.y, (Math.random()-0.5)*200, (Math.random()-0.5)*200, '#00aaff', 0.4));
            }
            this.life = 0;
        }
    }
    draw(ctx) {
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#0055ff';
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

class Particle {
    constructor(x, y, vx, vy, color, life) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.life = life;
        this.maxLife = life;
    }
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
    }
    draw(ctx) {
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.fillStyle = this.color;
        let size = this.life > 1.0 ? 8 : 4; // blood pool becomes larger
        ctx.fillRect(this.x - size/2, this.y - size/2, size, size);
        ctx.globalAlpha = 1.0;
    }
}
