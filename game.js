// 2.5D Isometric Survival & Craft Game Logic

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// World Configuration
const TILE_SIZE = 40; 

// Helper: Convert World to Screen (Isometric)
function worldToScreen(wx, wy) {
    return {
        x: (wx - wy) * (TILE_SIZE / 2),
        y: (wx + wy) * (TILE_SIZE / 4)
    };
}

// Helper: Convert Screen to World (Isometric)
function screenToWorld(sx, sy) {
    const wx = (sx / (TILE_SIZE / 2) + sy / (TILE_SIZE / 4)) / 2;
    const wy = (sy / (TILE_SIZE / 4) - sx / (TILE_SIZE / 2)) / 2;
    return {wx, wy};
}

// Entities & State
let player = { wx: 50, wy: 50, targetWx: null, targetWy: null, hp: 100, hunger: 100, inventory: {wood:0, stone:0, berries:0, axe:false} };
let entities = []; 

function initEntities() {
    for(let i=0; i<30; i++) {
        entities.push({ wx: Math.random()*100, wy: Math.random()*100, type: 'tree', hp: 3 });
    }
}

// Interaction
canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const cam = worldToScreen(player.wx, player.wy);
    const pos = screenToWorld(e.clientX - rect.left - canvas.width/2 + cam.x, 
                              e.clientY - rect.top - canvas.height/4 + cam.y);
    player.targetWx = pos.wx;
    player.targetWy = pos.wy;
});

function drawIsometricChar(wx, wy) {
    const screen = worldToScreen(wx, wy);
    // Body / Armor
    ctx.fillStyle = '#2c2620';
    ctx.fillRect(screen.x - 8, screen.y - 30, 16, 20);
    // Legs
    ctx.fillStyle = '#1a1612';
    ctx.fillRect(screen.x - 8, screen.y - 10, 16, 12);
    // Hood/Head
    ctx.fillStyle = '#3d3228';
    ctx.beginPath(); ctx.arc(screen.x, screen.y - 35, 10, 0, Math.PI*2); ctx.fill();
    // Weapon (Axe placeholder)
    ctx.fillStyle = '#a0a0a0';
    ctx.fillRect(screen.x + 8, screen.y - 25, 10, 5);
}

function drawIsometricChar(wx, wy) {
    const screen = worldToScreen(wx, wy);
    ctx.fillStyle = '#4a3828'; // Hood/Cloak
    ctx.fillRect(screen.x - 10, screen.y - 40, 20, 40);
    ctx.fillStyle = '#c8b79b'; // Face
    ctx.fillRect(screen.x - 5, screen.y - 45, 10, 10);
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cam = worldToScreen(player.wx, player.wy);
    ctx.save();
    ctx.translate(canvas.width/2 - cam.x, canvas.height/4 - cam.y);

    // Draw Ground
    ctx.fillStyle = '#2c3b28';
    ctx.fillRect(-1000, -1000, 2000, 2000); // Simplistic ground coverage
    
    // Draw Isometric Tiles
    ctx.strokeStyle = '#34452f';
    ctx.lineWidth = 1;

    // Draw Ground
    ctx.strokeStyle = '#222';
    for(let i=-50; i<50; i+=5) {
        let p1 = worldToScreen(i, -50), p2 = worldToScreen(i, 50);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        p1 = worldToScreen(-50, i), p2 = worldToScreen(50, i);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }

    // Sort entities
    const renderList = [...entities, player].sort((a,b) => (a.wx + a.wy) - (b.wx + b.wy));

    renderList.forEach(obj => {
        if(obj === player) drawIsometricChar(player.wx, player.wy);
        else {
            const screen = worldToScreen(obj.wx, obj.wy);
            ctx.fillStyle = obj.type === 'tree' ? '#2d251d' : '#6c757d';
            ctx.fillRect(screen.x - 15, screen.y - 30, 30, 30);
        }
    });

    ctx.restore();
}

function gameLoop() {
    if(player.targetWx !== null) {
        let dx = player.targetWx - player.wx, dy = player.targetWy - player.wy;
        let dist = Math.hypot(dx, dy);
        if(dist > 1) {
            player.wx += (dx/dist) * 0.3;
            player.wy += (dy/dist) * 0.3;
        } else player.targetWx = null;
    }
    render();
    requestAnimationFrame(gameLoop);
}

initEntities();
requestAnimationFrame(gameLoop);

