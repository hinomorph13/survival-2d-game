// 2D Survival & Craft Game Logic

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const hpValEl = document.getElementById('hp-val');
const hungerValEl = document.getElementById('hunger-val');
const timeValEl = document.getElementById('time-val');
const clockValEl = document.getElementById('clock-val');
const woodValEl = document.getElementById('wood-val');
const stoneValEl = document.getElementById('stone-val');
const berriesValEl = document.getElementById('berries-val');
const axeValEl = document.getElementById('axe-val');
const eatBtn = document.getElementById('eat-btn');
const craftAxeBtn = document.getElementById('craft-axe-btn');
const craftFireBtn = document.getElementById('craft-fire-btn');
const craftWallBtn = document.getElementById('craft-wall-btn');
const gameOverScreen = document.getElementById('game-over-screen');
const deathReasonEl = document.getElementById('death-reason');
const restartBtn = document.getElementById('restart-btn');

const WORLD_WIDTH = 1800;
const WORLD_HEIGHT = 1080;

let gameRunning = true;
let deathReasonText = '';

const player = {
    x: WORLD_WIDTH / 2,
    y: WORLD_HEIGHT / 2,
    radius: 14,
    speed: 3.2,
    hp: 100,
    maxHp: 100,
    hunger: 100,
    maxHunger: 100,
    inventory: { wood: 0, stone: 0, berries: 0, axe: false }
};

const keys = {};
let timeOfDay = 20;
const DAY_DURATION = 120;

let trees = [];
let stones = [];
let bushes = [];
let campfires = [];
let walls = [];

function initWorld() {
    player.x = WORLD_WIDTH / 2;
    player.y = WORLD_HEIGHT / 2;
    player.hp = 100;
    player.hunger = 100;
    player.inventory.wood = 0;
    player.inventory.stone = 0;
    player.inventory.berries = 0;
    player.inventory.axe = false;
    timeOfDay = 20;
    gameRunning = true;
    gameOverScreen.classList.add('hidden');

    trees = [];
    stones = [];
    bushes = [];
    campfires = [];
    walls = [];

    for (let i = 0; i < 45; i++) {
        trees.push({
            x: Math.random() * (WORLD_WIDTH - 100) + 50,
            y: Math.random() * (WORLD_HEIGHT - 100) + 50,
            radius: 22,
            hp: 3,
            maxHp: 3
        });
    }

    for (let i = 0; i < 30; i++) {
        stones.push({
            x: Math.random() * (WORLD_WIDTH - 100) + 50,
            y: Math.random() * (WORLD_HEIGHT - 100) + 50,
            radius: 16,
            hp: 4,
            maxHp: 4
        });
    }

    for (let i = 0; i < 25; i++) {
        bushes.push({
            x: Math.random() * (WORLD_WIDTH - 100) + 50,
            y: Math.random() * (WORLD_HEIGHT - 100) + 50,
            radius: 16,
            berries: 3,
            maxBerries: 3,
            regrowTimer: 0
        });
    }
}

window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyE') { eatBerry(); }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
        const rect = canvas.getBoundingClientRect();
        handleWorldClick((e.clientX - rect.left) + (player.x - canvas.width / 2), (e.clientY - rect.top) + (player.y - canvas.height / 2));
    }
});
eatBtn.addEventListener('click', eatBerry);
craftAxeBtn.addEventListener('click', craftAxe);
craftFireBtn.addEventListener('click', craftCampfire);
craftWallBtn.addEventListener('click', craftWall);
restartBtn.addEventListener('click', initWorld);

function eatBerry() {
    if (!gameRunning) return;
    if (player.inventory.berries > 0) { player.inventory.berries--; player.hunger = Math.min(player.maxHunger, player.hunger + 30); updateHUD(); }
}
function craftAxe() {
    if (!gameRunning) return;
    if (player.inventory.wood >= 3 && player.inventory.stone >= 2 && !player.inventory.axe) { player.inventory.wood -= 3; player.inventory.stone -= 2; player.inventory.axe = true; updateHUD(); }
}
function craftCampfire() {
    if (!gameRunning) return;
    if (player.inventory.wood >= 5 && player.inventory.stone >= 3) { player.inventory.wood -= 5; player.inventory.stone -= 3; campfires.push({ x: player.x + 35, y: player.y, radius: 18 }); updateHUD(); }
}
function craftWall() {
    if (!gameRunning) return;
    if (player.inventory.wood >= 4) { player.inventory.wood -= 4; walls.push({ x: player.x + 35, y: player.y, width: 40, height: 16 }); updateHUD(); }
}


function handleWorldClick(wx, wy) {
    if (!gameRunning) return;
    const reach = 70;
    for (let i = trees.length - 1; i >= 0; i--) {
        let t = trees[i];
        if (Math.hypot(wx - t.x, wy - t.y) <= t.radius + 15 && Math.hypot(player.x - t.x, player.y - t.y) <= reach + t.radius) {
            t.hp -= (player.inventory.axe ? 2 : 1);
            if (t.hp <= 0) { player.inventory.wood += 2; trees.splice(i, 1); }
            updateHUD(); return;
        }
    }
    for (let i = stones.length - 1; i >= 0; i--) {
        let s = stones[i];
        if (Math.hypot(wx - s.x, wy - s.y) <= s.radius + 15 && Math.hypot(player.x - s.x, player.y - s.y) <= reach + s.radius) {
            s.hp -= 1;
            if (s.hp <= 0) { player.inventory.stone += 2; stones.splice(i, 1); }
            updateHUD(); return;
        }
    }
    for (let i = 0; i < bushes.length; i++) {
        let b = bushes[i];
        if (Math.hypot(wx - b.x, wy - b.y) <= b.radius + 15 && Math.hypot(player.x - b.x, player.y - b.y) <= reach + b.radius) {
            if (b.berries > 0) { player.inventory.berries += b.berries; b.berries = 0; b.regrowTimer = 30; updateHUD(); }
            return;
        }
    }
}



let lastTime = performance.now();
function update(dt) {
    if (!gameRunning) return;
    timeOfDay += dt;
    if (timeOfDay >= DAY_DURATION) timeOfDay = 0;
    const isNight = timeOfDay >= (DAY_DURATION / 2);

    for (let b of bushes) {
        if (b.berries === 0) {
            b.regrowTimer -= dt;
            if (b.regrowTimer <= 0) b.berries = b.maxBerries;
        }
    }

    player.hunger -= (dt / 1.5);
    if (player.hunger < 0) player.hunger = 0;
    if (player.hunger === 0) {
        player.hp -= dt * 3;
        deathReasonText = 'Вы умерли от голода.';
    }
    if (isNight) {
        let nearCampfire = false;
        for (let cf of campfires) {
            if (Math.hypot(player.x - cf.x, player.y - cf.y) < 130) { nearCampfire = true; break; }
        }
        if (!nearCampfire) {
            player.hp -= dt * 4;
            deathReasonText = 'Вы замерзли ночью в темноте без костра.';
        }
    }
    if (player.hp <= 0) {
        player.hp = 0; gameRunning = false;
        deathReasonEl.textContent = deathReasonText;
        gameOverScreen.classList.remove('hidden');
    }

    let dx = 0, dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }

    let newX = Math.max(player.radius, Math.min(WORLD_WIDTH - player.radius, player.x + dx * player.speed));
    let newY = Math.max(player.radius, Math.min(WORLD_HEIGHT - player.radius, player.y + dy * player.speed));

    let collided = false;
    for (let w of walls) {
        if (newX + player.radius > w.x - w.width/2 && newX - player.radius < w.x + w.width/2 &&
            newY + player.radius > w.y - w.height/2 && newY - player.radius < w.y + w.height/2) {
            collided = true; break;
        }
    }
    if (!collided) { player.x = newX; player.y = newY; }
    updateHUD();
}


function updateHUD() {
    hpValEl.textContent = Math.ceil(player.hp);
    hungerValEl.textContent = Math.ceil(player.hunger);
    woodValEl.textContent = player.inventory.wood;
    stoneValEl.textContent = player.inventory.stone;
    berriesValEl.textContent = player.inventory.berries;
    axeValEl.textContent = player.inventory.axe ? 'Есть' : 'Нет';

    const isNight = timeOfDay >= (DAY_DURATION / 2);
    timeValEl.textContent = isNight ? 'Ночь' : 'День';
    let minsTotal = 480 + Math.floor((timeOfDay / DAY_DURATION) * 24 * 60);
    let h = Math.floor(minsTotal / 60) % 24;
    let m = minsTotal % 60;
    clockValEl.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

    eatBtn.disabled = player.inventory.berries <= 0;
    craftAxeBtn.disabled = player.inventory.axe || player.inventory.wood < 3 || player.inventory.stone < 2;
    craftFireBtn.disabled = player.inventory.wood < 5 || player.inventory.stone < 3;
    craftWallBtn.disabled = player.inventory.wood < 4;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const camX = player.x - canvas.width / 2;
    const camY = player.y - canvas.height / 2;

    ctx.save();
    ctx.translate(-camX, -camY);

    ctx.fillStyle = '#2f3e1b';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.strokeStyle = '#384d22';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    for (let cf of campfires) {
        let grad = ctx.createRadialGradient(cf.x, cf.y, 5, cf.x, cf.y, 130);
        grad.addColorStop(0, 'rgba(255, 140, 0, 0.35)');
        grad.addColorStop(1, 'rgba(255, 140, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(cf.x, cf.y, 130, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#5c4033';
        ctx.beginPath(); ctx.arc(cf.x, cf.y, cf.radius, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff4500';
        ctx.beginPath(); ctx.arc(cf.x + 2, cf.y - 2, cf.radius * 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd700';
        ctx.beginPath(); ctx.arc(cf.x, cf.y, cf.radius * 0.3, 0, Math.PI * 2); ctx.fill();
    }

    for (let w of walls) {
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(w.x - w.width / 2, w.y - w.height / 2, w.width, w.height);
        ctx.strokeStyle = '#5c3818'; ctx.lineWidth = 2;
        ctx.strokeRect(w.x - w.width / 2, w.y - w.height / 2, w.width, w.height);
    }

    for (let b of bushes) {
        ctx.fillStyle = '#1e4620';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#112612'; ctx.lineWidth = 2; ctx.stroke();
        if (b.berries > 0) {
            ctx.fillStyle = '#e63946';
            for (let i = 0; i < b.berries; i++) {
                let angle = (i / b.maxBerries) * Math.PI * 2;
                ctx.beginPath(); ctx.arc(b.x + Math.cos(angle) * 6, b.y + Math.sin(angle) * 6, 3.5, 0, Math.PI * 2); ctx.fill();
            }
        }
    }

    for (let s of stones) {
        ctx.fillStyle = '#6c757d';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#495057'; ctx.lineWidth = 2; ctx.stroke();
        if (s.hp < s.maxHp) {
            ctx.fillStyle = '#fff'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`${s.hp}/${s.maxHp}`, s.x, s.y - s.radius - 4);
        }
    }

    for (let t of trees) {
        ctx.fillStyle = '#3a5a40';
        ctx.beginPath(); ctx.arc(t.x, t.y, t.radius + 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#283618';
        ctx.beginPath(); ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#132210'; ctx.lineWidth = 3; ctx.stroke();
        if (t.hp < t.maxHp) {
            ctx.fillStyle = '#fff'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`${t.hp}/${t.maxHp}`, t.x, t.y - t.radius - 4);
        }
    }

    ctx.fillStyle = '#457b9d';
    ctx.beginPath(); ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 3; ctx.stroke();
    if (player.inventory.axe) {
        ctx.fillStyle = '#e0a96d';
        ctx.fillRect(player.x + 10, player.y - 4, 10, 4);
    }

    ctx.restore();

    const isNight = timeOfDay >= (DAY_DURATION / 2);
    let darkness = 0;
    if (isNight) {
        let np = (timeOfDay - (DAY_DURATION / 2)) / (DAY_DURATION / 2);
        darkness = np < 0.2 ? np * 4 : (np > 0.8 ? (1 - np) * 4 : 0.8);
    } else {
        let dp = timeOfDay / (DAY_DURATION / 2);
        darkness = dp < 0.15 ? (0.15 - dp) * 2 : (dp > 0.85 ? (dp - 0.85) * 2 : 0);
    }

    if (darkness > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(10, 15, 30, ${darkness})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'destination-out';
        
        let lightR = 70;
        let nearFire = campfires.some(cf => Math.hypot(player.x - cf.x, player.y - cf.y) < 130);
        if (nearFire) lightR = 160;

        let grad = ctx.createRadialGradient(canvas.width/2, canvas.height/2, 10, canvas.width/2, canvas.height/2, lightR);
        grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(canvas.width/2, canvas.height/2, lightR, 0, Math.PI * 2); ctx.fill();

        for (let cf of campfires) {
            let cx = cf.x - camX, cy = cf.y - camY;
            if (cx > -150 && cx < canvas.width + 150 && cy > -150 && cy < canvas.height + 150) {
                let fGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 140);
                fGrad.addColorStop(0, 'rgba(0,0,0,1)'); fGrad.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = fGrad; ctx.beginPath(); ctx.arc(cx, cy, 140, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
    }
}

function gameLoop(ts) {
    let dt = (ts - lastTime) / 1000;
    lastTime = ts;
    if (dt < 0.1) { update(dt); draw(); }
    requestAnimationFrame(gameLoop);
}

initWorld();
requestAnimationFrame(gameLoop);

