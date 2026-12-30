// Diablo-style ARPG Survival & Craft Logic

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const hpValEl = document.getElementById('hp-val');
const hungerValEl = document.getElementById('hunger-val');
const hpLiquid = document.getElementById('hp-liquid');
const hungerLiquid = document.getElementById('hunger-liquid');
const woodValEl = document.getElementById('wood-val');
const stoneValEl = document.getElementById('stone-val');
const axeValEl = document.getElementById('axe-val');
const eatBtn = document.getElementById('eat-btn');
const craftAxeBtn = document.getElementById('craft-axe-btn');
const craftFireBtn = document.getElementById('craft-fire-btn');
const craftWallBtn = document.getElementById('craft-wall-btn');
const gameOverScreen = document.getElementById('game-over-screen');
const restartBtn = document.getElementById('restart-btn');

const WORLD_WIDTH = 2400;
const WORLD_HEIGHT = 1600;

let gameRunning = true;
let particles = [];
let floatingTexts = [];

const player = {
    x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2,
    targetX: null, targetY: null, target: null,
    radius: 12, speed: 3.5,
    hp: 100, hunger: 100,
    inventory: { wood: 0, stone: 0, berries: 0, axe: false },
    isAttacking: false, attackTimer: 0
};

let timeOfDay = 40;
const DAY_DURATION = 200;

let trees = [], stones = [], bushes = [], campfires = [], walls = [];

function initWorld() {
    Object.assign(player, { x: WORLD_WIDTH/2, y: WORLD_HEIGHT/2, targetX: null, targetY: null, target: null, hp: 100, hunger: 100, inventory: { wood: 0, stone: 0, berries: 0, axe: false } });
    trees = Array.from({length: 40}, () => ({ x: Math.random()*WORLD_WIDTH, y: Math.random()*WORLD_HEIGHT, radius: 25, hp: 3, maxHp: 3, type: 'tree' }));
    stones = Array.from({length: 30}, () => ({ x: Math.random()*WORLD_WIDTH, y: Math.random()*WORLD_HEIGHT, radius: 18, hp: 4, maxHp: 4, type: 'stone' }));
    bushes = Array.from({length: 20}, () => ({ x: Math.random()*WORLD_WIDTH, y: Math.random()*WORLD_HEIGHT, radius: 14, berries: 3, type: 'bush' }));
    campfires = []; walls = [];
    gameRunning = true;
    gameOverScreen.classList.add('hidden');
    updateHUD();
}

function update(dt) {
    if (!gameRunning) return;
    timeOfDay = (timeOfDay + dt) % DAY_DURATION;
    player.hunger = Math.max(0, player.hunger - dt / 2);
    if (player.hunger === 0) player.hp -= dt * 2;
    const isNight = timeOfDay > DAY_DURATION / 2;
    const nearFire = campfires.some(cf => Math.hypot(player.x - cf.x, player.y - cf.y) < 150);
    if (isNight && !nearFire) player.hp -= dt * 3;
    
    if (player.target) {
        let d = Math.hypot(player.target.x - player.x, player.target.y - player.y);
        if (d > 70) {
            player.x += (player.target.x - player.x)/d * player.speed;
            player.y += (player.target.y - player.y)/d * player.speed;
        } else if (!player.isAttacking) {
            player.isAttacking = true; player.attackTimer = 15;
            player.target.hp -= (player.inventory.axe ? 2 : 1);
            if(player.target.hp <= 0) {
                if(player.target.type === 'tree') player.inventory.wood += 2;
                else player.inventory.stone += 2;
                trees = trees.filter(t => t !== player.target);
                stones = stones.filter(s => s !== player.target);
                player.target = null;
            }
        }
    } else if (player.targetX !== null) {
        let dx = player.targetX - player.x, dy = player.targetY - player.y;
        if (Math.hypot(dx, dy) > 5) {
            player.x += (dx / Math.hypot(dx, dy)) * player.speed;
            player.y += (dy / Math.hypot(dx, dy)) * player.speed;
        } else player.targetX = null;
    }
    
    if(player.attackTimer > 0) player.attackTimer--;
    else player.isAttacking = false;
    
    player.hp = Math.max(0, Math.min(100, player.hp));
    if(player.hp <= 0) gameRunning = false;
    updateHUD();
}

function updateHUD() {
    hpValEl.textContent = Math.ceil(player.hp);
    hungerValEl.textContent = Math.ceil(player.hunger);
    hpLiquid.style.height = player.hp + '%';
    hungerLiquid.style.height = player.hunger + '%';
    woodValEl.textContent = player.inventory.wood;
    stoneValEl.textContent = player.inventory.stone;
    axeValEl.textContent = player.inventory.axe ? 'Да' : 'Нет';
}

function draw() {
    ctx.fillStyle = '#050406'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save(); ctx.translate(canvas.width/2 - player.x, canvas.height/2 - player.y);
    
    ctx.fillStyle = '#1a1815'; ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    [...trees, ...stones, ...bushes].forEach(o => {
        ctx.fillStyle = o.type === 'tree' ? '#2d251d' : '#454035';
        ctx.beginPath(); ctx.arc(o.x, o.y, o.radius, 0, Math.PI*2); ctx.fill();
    });
    
    ctx.fillStyle = '#e6dfd5';
    ctx.beginPath(); ctx.arc(player.x, player.y, player.radius, 0, Math.PI*2); ctx.fill();
    ctx.restore();
    
    const grad = ctx.createRadialGradient(canvas.width/2, canvas.height/2, 20, canvas.width/2, canvas.height/2, 300);
    grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,0.9)');
    ctx.fillStyle = grad; ctx.fillRect(0,0, canvas.width, canvas.height);
}

function gameLoop(ts) {
    let dt = (ts - (window.lastT || ts))/1000; window.lastT = ts;
    update(dt); draw(); requestAnimationFrame(gameLoop);
}

canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) + (player.x - canvas.width/2);
    const my = (e.clientY - rect.top) + (player.y - canvas.height/2);
    let target = [...trees, ...stones, ...bushes].find(o => Math.hypot(mx - o.x, my - o.y) < o.radius + 20);
    if(target) { player.target = target; player.targetX = null; } 
    else { player.target = null; player.targetX = mx; player.targetY = my; }
});

initWorld(); requestAnimationFrame(gameLoop);


