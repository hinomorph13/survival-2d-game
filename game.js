// 2.5D Isometric Survival & Craft Game (Full Refactor)

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 60;
let player = { wx: 50, wy: 50, targetWx: null, targetWy: null, hp: 100, hunger: 100, inventory: {wood:0, stone:0, berries:0, axe:false}, isAttacking: false, attackTimer: 0 };
let entities = []; 
let lastT = performance.now();

function worldToScreen(wx, wy) {
    return { x: (wx - wy) * (TILE_SIZE / 2), y: (wx + wy) * (TILE_SIZE / 4) };
}

function screenToWorld(sx, sy) {
    return { wx: (sx / (TILE_SIZE / 2) + sy / (TILE_SIZE / 4)) / 2, wy: (sy / (TILE_SIZE / 4) - sx / (TILE_SIZE / 2)) / 2 };
}

function initWorld() {
    entities = [];
    for(let i=0; i<40; i++) entities.push({ wx: Math.random()*100, wy: Math.random()*100, type: 'tree', hp: 3 });
    for(let i=0; i<20; i++) entities.push({ wx: Math.random()*100, wy: Math.random()*100, type: 'rock', hp: 4 });
}

function drawPlayer(wx, wy) {
    const s = worldToScreen(wx, wy);
    ctx.fillStyle = '#9b1b1b'; // Cloak
    ctx.fillRect(s.x - 10, s.y - 50, 20, 30);
    ctx.fillStyle = '#4a3828'; // Armor
    ctx.fillRect(s.x - 8, s.y - 30, 16, 20);
    ctx.fillStyle = '#1a1612'; // Pants
    ctx.fillRect(s.x - 8, s.y - 10, 16, 12);
    ctx.fillStyle = '#e6dfd5'; // Head
    ctx.beginPath(); ctx.arc(s.x, s.y - 55, 8, 0, Math.PI*2); ctx.fill();
}

function drawTree(wx, wy) {
    const s = worldToScreen(wx, wy);
    ctx.fillStyle = '#4a3828'; ctx.fillRect(s.x - 10, s.y - 40, 20, 40);
    ctx.fillStyle = '#2b3d26'; ctx.beginPath(); ctx.arc(s.x, s.y - 60, 30, 0, Math.PI*2); ctx.fill();
}

function drawRock(wx, wy) {
    const s = worldToScreen(wx, wy);
    ctx.fillStyle = '#777'; ctx.beginPath(); ctx.moveTo(s.x, s.y-20); ctx.lineTo(s.x+20, s.y); ctx.lineTo(s.x, s.y+10); ctx.lineTo(s.x-20, s.y); ctx.fill();
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#2b3d26'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const cam = worldToScreen(player.wx, player.wy);
    ctx.save(); ctx.translate(canvas.width/2 - cam.x, canvas.height/4 - cam.y);

    ctx.strokeStyle = '#243320';
    for(let i=-50; i<150; i+=10) {
        let p1 = worldToScreen(i, -50), p2 = worldToScreen(i, 150);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        p1 = worldToScreen(-50, i), p2 = worldToScreen(150, i);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }

    [...entities, player].sort((a,b) => (a.wx + a.wy) - (b.wx + b.wy)).forEach(o => {
        if(o === player) drawPlayer(o.wx, o.wy);
        else if(o.type === 'tree') drawTree(o.wx, o.wy);
        else drawRock(o.wx, o.wy);
    });
    ctx.restore();
}

function update(dt) {
    if(player.targetWx !== null) {
        let dx = player.targetWx - player.wx, dy = player.targetWy - player.wy;
        let dist = Math.hypot(dx, dy);
        if(dist > 1) { player.wx += (dx/dist) * 2 * dt; player.wy += (dy/dist) * 2 * dt; }
        else player.targetWx = null;
    }
}

function loop(ts) {
    let dt = (ts - lastT)/1000; lastT = ts;
    update(dt); render(); requestAnimationFrame(loop);
}

canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const cam = worldToScreen(player.wx, player.wy);
    const pos = screenToWorld(e.clientX - rect.left - canvas.width/2 + cam.x, e.clientY - rect.top - canvas.height/4 + cam.y);
    player.targetWx = pos.wx; player.targetWy = pos.wy;
});

initWorld(); requestAnimationFrame(loop);
