// UI Elements
const healthFluid = document.getElementById('health-fluid');
const healthValue = document.getElementById('health-value');
const manaFluid = document.getElementById('mana-fluid');
const manaValue = document.getElementById('mana-value');
const expBarFill = document.getElementById('exp-bar-fill');
const levelDisplay = document.getElementById('level-display');
const scoreDisplay = document.getElementById('score-display');
const gameOverScreen = document.getElementById('game-over');
const restartBtn = document.getElementById('restart-btn');
const finalScore = document.getElementById('final-score');
const statsPanel = document.getElementById('stats-panel');

function addDamageText(x, y, text, color) {
    damageTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0, floatSpeed: 40 });
}

function giveExp(amount) {
    exp += amount;
    if (exp >= expToNextLevel) {
        levelUp();
    }
}

function levelUp() {
    level++;
    exp -= expToNextLevel;
    expToNextLevel = Math.floor(expToNextLevel * 1.6);
    
    player.statPoints += 5;
    player.hp = player.maxHp;
    player.mana = player.maxMana;
    if (isStatsOpen && typeof updateStatsUI === 'function') updateStatsUI();
    
    addDamageText(player.x, player.y - 60, "LEVEL UP!", '#ffff00');
    // Golden glow explosion
    for(let i=0; i<50; i++) {
        particles.push(new Particle(player.x, player.y, (Math.random()-0.5)*300, -150 - Math.random()*200, '#ffff55', 1.5));
    }
}

function updateUI() {
    let hpPercent = Math.max(0, player.hp) / player.maxHp * 100;
    healthFluid.style.height = `${hpPercent}%`;
    healthValue.innerText = `${Math.floor(player.hp)} / ${player.maxHp}`;
    
    let manaPercent = Math.max(0, player.mana) / player.maxMana * 100;
    manaFluid.style.height = `${manaPercent}%`;
    manaValue.innerText = `${Math.floor(player.mana)} / ${player.maxMana}`;

    let expPercent = (exp / expToNextLevel) * 100;
    expBarFill.style.width = `${expPercent}%`;

    levelDisplay.innerText = `Level ${level}`;
    scoreDisplay.innerText = `Kills: ${score}`;
    
    document.getElementById('cd-lmb').style.height = `${Math.max(0, player.attackTimer / player.attackCooldown) * 100}%`;
    document.getElementById('cd-1').style.height = `${Math.max(0, player.iceNovaTimer / player.iceNovaCooldown) * 100}%`;
    document.getElementById('cd-2').style.height = `${Math.max(0, player.teleportTimer / player.teleportCooldown) * 100}%`;
    document.getElementById('cd-rmb').style.height = `${Math.max(0, player.spellTimer / player.spellCooldown) * 100}%`;
}

function die() {
    isGameOver = true;
    gameOverScreen.classList.remove('hidden');
    finalScore.innerText = `You reached Level ${level} and vanquished ${score} foes.`;
}

function updateStatsUI() {
    if (!player) return;
    document.getElementById('stat-level').innerText = level;
    document.getElementById('stat-points').innerText = player.statPoints;
    
    document.getElementById('stat-str').innerText = player.stats.str + (player.bonusStats.str > 0 ? " (+" + player.bonusStats.str + ")" : "");
    document.getElementById('stat-dex').innerText = player.stats.dex + (player.bonusStats.dex > 0 ? " (+" + player.bonusStats.dex + ")" : "");
    document.getElementById('stat-int').innerText = player.stats.int + (player.bonusStats.int > 0 ? " (+" + player.bonusStats.int + ")" : "");
    document.getElementById('stat-vit').innerText = player.stats.vit + (player.bonusStats.vit > 0 ? " (+" + player.bonusStats.vit + ")" : "");

    document.getElementById('stat-atk').innerText = Math.floor(player.attackDamage);
    document.getElementById('stat-maxhp').innerText = Math.floor(player.maxHp);
    document.getElementById('stat-maxmana').innerText = Math.floor(player.maxMana);

    document.querySelectorAll('.btn-stat').forEach(btn => {
        btn.disabled = player.statPoints <= 0;
    });
}

document.querySelectorAll('.btn-stat').forEach(btn => {
    btn.addEventListener('click', (e) => {
        if (player && player.statPoints > 0) {
            let stat = e.target.getAttribute('data-stat');
            player.stats[stat]++;
            player.statPoints--;
            player.updateDerivedStats();
            updateStatsUI();
            updateUI();
        }
    });
});

let draggedItemType = null;
let draggedItemSource = null;
let draggedItemIndex = -1;

const itemTooltip = document.getElementById('item-tooltip');

function showTooltip(e, item) {
    if (!item) return;
    itemTooltip.classList.remove('hidden');
    let html = `<h3 style="color:${item.color}">${item.name}</h3>`;
    if (item.type === 'equipment') {
        html += `<p style="color:#888">${item.rarity} ${item.slotType.toUpperCase()}</p><hr style="border-color:#333; margin: 8px 0;">`;
        for (let stat in item.stats) {
            if (item.stats[stat] > 0) {
                let statName = stat.toUpperCase();
                if (stat === 'hp') statName = 'Max HP';
                else if (stat === 'mp') statName = 'Max Mana';
                else if (stat === 'atk') statName = 'Attack';
                html += `<p>${statName}: <span class="stat-bonus">+${item.stats[stat]}</span></p>`;
            }
        }
        if (item.specialOptions && item.specialOptions.length > 0) {
            html += `<hr style="border-color:#333; margin: 8px 0;">`;
            for (let sp of item.specialOptions) {
                html += `<p class="special-opt">※ ${sp.desc}</p>`;
            }
        }
    } else {
        html += `<p style="color:#888">Consumable</p>`;
        html += `<p>Restores ${item.amount} ${item.action === 'heal' ? 'HP' : 'Mana'}</p>`;
    }
    itemTooltip.innerHTML = html;
    
    let x = e.clientX + 15;
    let y = e.clientY + 15;
    if (x + itemTooltip.offsetWidth > window.innerWidth) x = window.innerWidth - itemTooltip.offsetWidth - 10;
    if (y + itemTooltip.offsetHeight > window.innerHeight) y = window.innerHeight - itemTooltip.offsetHeight - 10;
    itemTooltip.style.left = x + 'px';
    itemTooltip.style.top = y + 'px';
}

function hideTooltip() {
    itemTooltip.classList.add('hidden');
}

function getIcon(item) {
    if (!item) return '❓';
    if (item.id === 'hp_potion') return '♥️';
    if (item.id === 'mp_potion') return '🔷';
    if (item.slotType === 'weapon') return '🗡️';
    if (item.slotType === 'armor') return '🛡️';
    if (item.slotType === 'amulet') return '💍';
    return '📦';
}

function getSlotType(item) {
    return item ? item.slotType : null;
}

function updateInventoryUI() {
    let grid = document.getElementById('inventory-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    let renderedSlots = 0;
    let consumables = {};
    let equipments = [];
    
    for (let i = 0; i < player.inventory.length; i++) {
        let item = player.inventory[i];
        if (item.type === 'consumable') {
            if (!consumables[item.id]) consumables[item.id] = { item: item, count: 0, indices: [] };
            consumables[item.id].count++;
            consumables[item.id].indices.push(i);
        } else {
            equipments.push({ item: item, index: i });
        }
    }
    
    for (let id in consumables) {
        let group = consumables[id];
        grid.appendChild(createInvSlot(group.item, group.indices[0], group.count));
        renderedSlots++;
    }
    
    for (let eq of equipments) {
        grid.appendChild(createInvSlot(eq.item, eq.index, 0));
        renderedSlots++;
    }
    
    for(let i = renderedSlots; i < 16; i++) {
        let slot = document.createElement('div');
        slot.className = 'inv-slot';
        slot.addEventListener('dragover', (e) => e.preventDefault());
        slot.addEventListener('drop', (e) => {
            if (draggedItemSource && draggedItemSource !== 'inventory') {
                let itemObj = player.equipment[draggedItemSource];
                if (itemObj) {
                    player.equipment[draggedItemSource] = null;
                    player.inventory.push(itemObj);
                    player.updateDerivedStats();
                    updateUI();
                    updateStatsUI();
                    updateInventoryUI();
                    updateEquipmentUI();
                }
            }
        });
        grid.appendChild(slot);
    }
}

function createInvSlot(item, invIndex, count) {
    let slot = document.createElement('div');
    slot.className = 'inv-slot';
    if (item.rarity) slot.classList.add('rarity-' + item.rarity);
    
    let itemDiv = document.createElement('div');
    itemDiv.className = 'inv-item';
    itemDiv.draggable = true;
    itemDiv.innerText = getIcon(item);
    itemDiv.style.fontSize = '32px';
    itemDiv.style.cursor = 'grab';
    
    itemDiv.addEventListener('dragstart', (e) => {
        draggedItemType = item;
        draggedItemSource = 'inventory';
        draggedItemIndex = invIndex;
        hideTooltip();
    });
    
    itemDiv.addEventListener('mousemove', (e) => showTooltip(e, item));
    itemDiv.addEventListener('mouseout', hideTooltip);
    
    itemDiv.oncontextmenu = (e) => { e.preventDefault(); useItem(invIndex); hideTooltip(); };
    itemDiv.onclick = () => { useItem(invIndex); hideTooltip(); };
    
    slot.appendChild(itemDiv);
    
    if (count > 1) {
        let qty = document.createElement('div');
        qty.className = 'item-qty';
        qty.innerText = count;
        slot.appendChild(qty);
    }
    return slot;
}

function updateEquipmentUI() {
    ['weapon', 'armor', 'amulet'].forEach(slotType => {
        let slotEl = document.querySelector(`.equip-slot[data-slot-type="${slotType}"]`);
        if (!slotEl) return;
        
        let item = player.equipment[slotType];
        let icon = item ? getIcon(item) : 'None';
        let name = item ? item.name : '';
        
        slotEl.className = 'equip-slot';
        if (item && item.rarity) slotEl.classList.add('rarity-' + item.rarity);
        
        slotEl.innerHTML = `<strong>${slotType.toUpperCase()}</strong>: <span style="margin-left: 10px; font-size:24px; cursor:${item?'grab':'default'};" draggable="${!!item}"> ${item ? icon + ' <span style="font-size:16px; color:'+item.color+'">' + name + '</span>' : icon}</span>`;
        
        let dragEl = slotEl.querySelector('span');
        if (item && dragEl) {
            dragEl.addEventListener('dragstart', (e) => {
                draggedItemType = item;
                draggedItemSource = slotType;
                hideTooltip();
            });
            dragEl.addEventListener('mousemove', (e) => showTooltip(e, item));
            dragEl.addEventListener('mouseout', hideTooltip);
            
            dragEl.oncontextmenu = (e) => {
                e.preventDefault();
                player.equipment[slotType] = null;
                player.inventory.push(item);
                player.updateDerivedStats();
                updateUI();
                updateStatsUI();
                updateInventoryUI();
                updateEquipmentUI();
                hideTooltip();
            };
        }
        
        let newSlotEl = slotEl.cloneNode(true);
        slotEl.parentNode.replaceChild(newSlotEl, slotEl);
        slotEl = newSlotEl;
        
        slotEl.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (draggedItemType && draggedItemType.slotType === slotType) {
                slotEl.classList.add('drag-over');
            }
        });
        slotEl.addEventListener('dragleave', () => slotEl.classList.remove('drag-over'));
        
        slotEl.addEventListener('drop', (e) => {
            slotEl.classList.remove('drag-over');
            if (draggedItemSource === 'inventory' && draggedItemType && draggedItemType.slotType === slotType) {
                player.inventory.splice(draggedItemIndex, 1);
                if (player.equipment[slotType]) {
                    player.inventory.push(player.equipment[slotType]);
                }
                player.equipment[slotType] = draggedItemType;
                player.updateDerivedStats();
                player.hp = player.maxHp;
                updateUI();
                updateStatsUI();
                updateInventoryUI();
                updateEquipmentUI();
                addDamageText(player.x, player.y - 40, "EQUIPPED", '#ffff00');
            }
        });
    });
}

function useItem(idx) {
    if (idx < 0 || idx >= player.inventory.length) return;
    let item = player.inventory[idx];
    
    if (item.type === 'equipment') {
        let slotType = item.slotType;
        player.inventory.splice(idx, 1);
        if (player.equipment[slotType]) {
            player.inventory.push(player.equipment[slotType]);
        }
        player.equipment[slotType] = item;
        player.updateDerivedStats();
        player.hp = player.maxHp;
        addDamageText(player.x, player.y - 40, "EQUIPPED", '#ffff00');
        updateEquipmentUI();
    } else if (item.action === 'heal') {
        player.inventory.splice(idx, 1);
        player.hp = Math.min(player.hp + item.amount, player.maxHp);
        addDamageText(player.x, player.y - 40, "+" + item.amount + " HP", '#00ff00');
    } else if (item.action === 'mana') {
        player.inventory.splice(idx, 1);
        player.mana = Math.min(player.mana + item.amount, player.maxMana);
        addDamageText(player.x, player.y - 40, "+" + item.amount + " MP", '#3333ff');
    }
    
    updateStatsUI();
    updateUI();
    updateInventoryUI();
}

// Chronicle Logic
let isChronicleOpen = false;
let currentChronicleTab = 'weapon';

function toggleChronicle() {
    isChronicleOpen = !isChronicleOpen;
    document.getElementById('chronicle-panel').classList.toggle('hidden', !isChronicleOpen);
    if (isChronicleOpen) updateChronicleUI();
}

function setChronicleTab(tab) {
    currentChronicleTab = tab;
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.innerText.toLowerCase().includes(tab));
    });
    updateChronicleUI();
}

const rarityOrder = ['Common', 'Magic', 'Rare', 'Legendary', 'Mythic', 'Ancient', 'Unique'];
const rarityColors = {
    'Common': '#ffffff', 'Magic': '#0088ff', 'Rare': '#ffff00', 
    'Legendary': '#ff8800', 'Mythic': '#ff2222', 'Ancient': '#00ffff', 'Unique': '#ff00ff'
};

function updateChronicleUI() {
    let grid = document.getElementById('chronicle-grid');
    if (!grid) return;
    grid.innerHTML = '';

    // Define all possible base IDs (manually for now to show locked ones)
    const allBases = {
        'weapon': ['dagger', 'shortsword', 'broadsword', 'zweihander', 'rapier', 'katana', 'staff', 'wand', 'grimoire', 'halberd'],
        'armor': ['cloth', 'robe', 'leather', 'chainmail', 'plate', 'mythril', 'archmage'],
        'amulet': ['ring', 'pendant', 'charm', 'necklace', 'signet']
    };

    allBases[currentChronicleTab].forEach(baseId => {
        let discovered = discoveryData.discoveredBases[baseId];
        let slot = document.createElement('div');
        slot.className = 'discovery-item' + (discovered ? '' : ' locked');
        
        let icon = discovered ? getIcon({ slotType: currentChronicleTab, id: baseId }) : '❓';
        let name = discovered ? (baseId.charAt(0).toUpperCase() + baseId.slice(1).replace('_', ' ')) : '???';
        
        slot.innerHTML = `
            <div class="icon">${icon}</div>
            <div class="name">${name}</div>
            <div class="rarity-dots">
                ${rarityOrder.map(r => {
                    let hasRarity = discovered && discovered.rarities.includes(r);
                    return `<div class="rarity-dot ${hasRarity ? 'unlocked' : ''}" style="color:${rarityColors[r]}"></div>`;
                }).join('')}
            </div>
        `;
        
        grid.appendChild(slot);
    });
}

// Menu Logic
const mainMenu = document.getElementById('main-menu');
const classSelectMenu = document.getElementById('class-select');

document.getElementById('btn-new-game')?.addEventListener('click', () => {
    mainMenu.classList.add('hidden');
    classSelectMenu.classList.remove('hidden');
});

document.getElementById('btn-back-menu')?.addEventListener('click', () => {
    classSelectMenu.classList.add('hidden');
    mainMenu.classList.remove('hidden');
});

const classCards = document.querySelectorAll('.class-card');
const btnStartAdventure = document.getElementById('btn-start-adventure');

classCards.forEach(card => {
    card.addEventListener('click', () => {
        classCards.forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedClass = card.getAttribute('data-class');
        if (btnStartAdventure) btnStartAdventure.disabled = false;
    });
});

btnStartAdventure?.addEventListener('click', () => {
    classSelectMenu.classList.add('hidden');
    gameState = 'PLAYING';
    if (typeof init === 'function') init();
});
