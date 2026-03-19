window.addEventListener('keydown', e => {
    let key = e.key.toLowerCase();
    keys[key] = true;
    if (key === 'c') {
        isStatsOpen = !isStatsOpen;
        if (isStatsOpen) {
            document.getElementById('stats-panel').classList.remove('hidden');
            if (typeof updateStatsUI === 'function') updateStatsUI();
            if (typeof updateEquipmentUI === 'function') updateEquipmentUI();
        } else {
            document.getElementById('stats-panel').classList.add('hidden');
        }
    }
    if (key === 'i') {
        isInvOpen = !isInvOpen;
        if (isInvOpen) {
            document.getElementById('inventory-panel').classList.remove('hidden');
            if (typeof updateInventoryUI === 'function') updateInventoryUI();
        } else {
            document.getElementById('inventory-panel').classList.add('hidden');
        }
    }
    if (key === 'k') {
        if (typeof toggleChronicle === 'function') toggleChronicle();
    }
    if (key === 'escape') {
        isStatsOpen = false;
        isInvOpen = false;
        if (typeof isChronicleOpen !== 'undefined') isChronicleOpen = false;
        document.getElementById('stats-panel').classList.add('hidden');
        document.getElementById('inventory-panel').classList.add('hidden');
        let cp = document.getElementById('chronicle-panel');
        if (cp) cp.classList.add('hidden');
    }
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
canvas.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});
canvas.addEventListener('mousedown', e => {
    if (e.button === 0) mouseDown = true;
    if (e.button === 2) rightMouseDown = true;
});
canvas.addEventListener('mouseup', e => {
    if (e.button === 0) mouseDown = false;
    if (e.button === 2) rightMouseDown = false;
});
// Disable context menu
window.addEventListener('contextmenu', e => e.preventDefault());
