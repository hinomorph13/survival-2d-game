const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight - 110;
}
window.addEventListener('resize', resize);
resize();

const state = {
  hp: 100, maxHp: 100, hunger: 100, maxHunger: 100,
  wood: 0, stone: 0, berries: 2, hasAxe: false,
  time: 480, gameOver: false
};

const player = {
  x: 0, y: 0, tx: 0, ty: 0, speed: 3.6,
  facing: 1, walkAnim: 0, swingAnim: 0, targetObj: null
};

const resources = [], buildings = [], particles = [], floatingTexts = [], enemies = [], decor = [];

function initWorld() {
  // Декор ландшафта (пучки травы, цветы, мелкие камешки)
  for (let i = 0; i < 220; i++) {
    const a = Math.random() * Math.PI * 2, d = Math.random() * 1400;
    const types = ['grass', 'grass', 'flower', 'pebble'];
    decor.push({
      type: types[Math.floor(Math.random() * types.length)],
      x: Math.cos(a) * d, y: Math.sin(a) * d,
      color: Math.random() > 0.5 ? '#eab308' : '#38bdf8'
    });
  }
  // Деревья разных пород (дуб и ель)
  for (let i = 0; i < 50; i++) {
    const a = Math.random() * Math.PI * 2, d = 130 + Math.random() * 1200;
    resources.push({
      type: 'tree', kind: Math.random() > 0.35 ? 'oak' : 'pine',
      x: Math.cos(a) * d, y: Math.sin(a) * d, hp: 4, shake: 0, scale: 0.85 + Math.random() * 0.35
    });
  }
  // Скалы
  for (let i = 0; i < 28; i++) {
    const a = Math.random() * Math.PI * 2, d = 150 + Math.random() * 1200;
    resources.push({ type: 'rock', x: Math.cos(a) * d, y: Math.sin(a) * d, hp: 5, shake: 0 });
  }
  // Ягодные кусты
  for (let i = 0; i < 28; i++) {
    const a = Math.random() * Math.PI * 2, d = 110 + Math.random() * 1100;
    resources.push({ type: 'bush', x: Math.cos(a) * d, y: Math.sin(a) * d, hp: 1, shake: 0 });
  }
}
initWorld();

function worldToScreen(wx, wy) {
  const dx = wx - player.x, dy = wy - player.y;
  return { x: canvas.width / 2 + (dx - dy), y: canvas.height / 2 + (dx + dy) * 0.5 };
}

function screenToWorld(sx, sy) {
  const ix = sx - canvas.width / 2, iy = (sy - canvas.height / 2) * 2;
  return { x: player.x + (ix + iy) / 2, y: player.y + (iy - ix) / 2 };
}

const keys = {};
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Digit1') eatBerry();
  if (e.code === 'Digit2') craftAxe();
  if (e.code === 'Digit3') craftCampfire();
  if (e.code === 'Digit4') craftWall();
});
window.addEventListener('keyup', e => keys[e.code] = false);

['eatBtn', 'craftAxeBtn', 'craftFireBtn', 'craftWallBtn'].forEach((id, i) => {
  const el = document.getElementById(id);
  if (el) el.onclick = [eatBerry, craftAxe, craftCampfire, craftWall][i];
});

let mouseDown = false;
canvas.addEventListener('mousedown', e => { if (!state.gameOver && e.button === 0) { mouseDown = true; handlePointer(e); } });
canvas.addEventListener('mousemove', e => { if (mouseDown && !state.gameOver) handlePointer(e); });
window.addEventListener('mouseup', () => mouseDown = false);

function handlePointer(e) {
  const rect = canvas.getBoundingClientRect();
  const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
  const worldPos = screenToWorld(sx, sy);
  let target = enemies.find(en => Math.hypot(sx - worldToScreen(en.x, en.y).x, sy - (worldToScreen(en.x, en.y).y - 24)) < 34)
    || resources.find(r => Math.hypot(sx - worldToScreen(r.x, r.y).x, sy - (worldToScreen(r.x, r.y).y - 24)) < 38);
  player.targetObj = target || null;
  player.tx = target ? target.x : worldPos.x;
  player.ty = target ? target.y : worldPos.y;
}

function addFloatText(x, y, text, color) { floatingTexts.push({ x, y, text, color, life: 55 }); }
function spawnParticles(x, y, color) {
  for (let i = 0; i < 7; i++) particles.push({ x, y, vx: (Math.random() - 0.5) * 4.5, vy: -2 - Math.random() * 3.5, color, life: 26 });
}

function eatBerry() {
  if (state.berries > 0 && state.hunger < state.maxHunger) {
    state.berries--; state.hunger = Math.min(state.maxHunger, state.hunger + 25); state.hp = Math.min(state.maxHp, state.hp + 10);
    addFloatText(player.x, player.y, '+25 Сытость', '#4ade80');
  }
}
function craftAxe() {
  if (!state.hasAxe && state.wood >= 3 && state.stone >= 2) {
    state.wood -= 3; state.stone -= 2; state.hasAxe = true;
    addFloatText(player.x, player.y, 'Скрафчен Топор!', '#facc15');
  }
}
function craftCampfire() {
  if (state.wood >= 5 && state.stone >= 3) {
    state.wood -= 5; state.stone -= 3; buildings.push({ type: 'campfire', x: player.x + 28, y: player.y + 28, fuel: 2400 });
    addFloatText(player.x, player.y, 'Костёр построен', '#fb923c');
  }
}
function craftWall() {
  if (state.wood >= 4) {
    state.wood -= 4; buildings.push({ type: 'wall', x: player.x + (player.facing * 38), y: player.y });
    addFloatText(player.x, player.y, 'Стена построена', '#a16207');
  }
}
let tick = 0;
function update() {
  if (state.gameOver) return;
  tick++;
  let kx = 0, ky = 0;
  if (keys['KeyW'] || keys['ArrowUp']) { kx -= 1; ky -= 1; }
  if (keys['KeyS'] || keys['ArrowDown']) { kx += 1; ky += 1; }
  if (keys['KeyA'] || keys['ArrowLeft']) { kx -= 1; ky += 1; }
  if (keys['KeyD'] || keys['ArrowRight']) { kx += 1; ky -= 1; }

  if (kx !== 0 || ky !== 0) {
    player.targetObj = null;
    const len = Math.hypot(kx, ky);
    player.x += (kx / len) * player.speed; player.y += (ky / len) * player.speed;
    player.tx = player.x; player.ty = player.y;
    if (kx - ky !== 0) player.facing = (kx - ky) > 0 ? 1 : -1;
    player.walkAnim += 0.25;
  } else {
    const dx = player.tx - player.x, dy = player.ty - player.y, dist = Math.hypot(dx, dy);
    if (dist > (player.targetObj ? 44 : 4)) {
      player.x += (dx / dist) * player.speed; player.y += (dy / dist) * player.speed;
      if (Math.abs(dx - dy) > 0.1) player.facing = (dx - dy) > 0 ? 1 : -1;
      player.walkAnim += 0.25;
    } else if (player.targetObj && player.swingAnim <= 0) {
      player.swingAnim = 18;
      const obj = player.targetObj;
      if (obj.isEnemy) {
        const dmg = state.hasAxe ? 35 : 22; obj.hp -= dmg;
        addFloatText(obj.x, obj.y, `-${dmg} HP`, '#f87171'); spawnParticles(obj.x, obj.y, '#ef4444');
        if (obj.hp <= 0) { enemies.splice(enemies.indexOf(obj), 1); state.berries++; addFloatText(obj.x, obj.y, '+1 Ягода', '#facc15'); player.targetObj = null; }
      } else {
        const idx = resources.indexOf(obj);
        if (idx !== -1) {
          obj.hp -= (obj.type === 'tree' && state.hasAxe) ? 2 : 1; obj.shake = 8;
          spawnParticles(obj.x, obj.y, obj.type === 'tree' ? '#78350f' : '#94a3b8');
          if (obj.hp <= 0) {
            if (obj.type === 'tree') { state.wood += 3; addFloatText(obj.x, obj.y, '+3 Дерево', '#fde047'); }
            if (obj.type === 'rock') { state.stone += 2; addFloatText(obj.x, obj.y, '+2 Камень', '#cbd5e1'); }
            if (obj.type === 'bush') { state.berries += 2; addFloatText(obj.x, obj.y, '+2 Ягоды', '#f87171'); }
            resources.splice(idx, 1); player.targetObj = null;
          }
        }
      }
    }
  }
  if (player.swingAnim > 0) player.swingAnim--;
  if (tick % 4 === 0) state.time = (state.time + 1) % 1440;
  const hour = Math.floor(state.time / 60), isNight = hour >= 20 || hour < 6;

  if (isNight && tick % 240 === 0 && enemies.length < 5) {
    const a = Math.random() * Math.PI * 2;
    enemies.push({ isEnemy: true, x: player.x + Math.cos(a) * 440, y: player.y + Math.sin(a) * 440, hp: 60, cooldown: 0, walkAnim: 0 });
  }
  for (const en of enemies) {
    const dx = player.x - en.x, dy = player.y - en.y, d = Math.hypot(dx, dy);
    if (d > 38) { en.x += (dx / d) * 1.8; en.y += (dy / d) * 1.8; en.walkAnim += 0.2; }
    else if (en.cooldown <= 0) { state.hp = Math.max(0, state.hp - 6); addFloatText(player.x, player.y, '-6 HP (Броня)', '#ef4444'); en.cooldown = 60; }
    if (en.cooldown > 0) en.cooldown--;
  }
  for (let i = buildings.length - 1; i >= 0; i--) if (buildings[i].type === 'campfire' && --buildings[i].fuel <= 0) buildings.splice(i, 1);
  if (tick % 45 === 0) {
    state.hunger = Math.max(0, state.hunger - 0.7);
    if (state.hunger <= 0) state.hp = Math.max(0, state.hp - 2);
    if (isNight && !buildings.some(b => b.type === 'campfire' && Math.hypot(b.x - player.x, b.y - player.y) < 160)) state.hp = Math.max(0, state.hp - 1.5);
  }
  if (state.hp <= 0) state.gameOver = true;
  resources.forEach(r => { if (r.shake > 0) r.shake--; });
  for (let i = particles.length - 1; i >= 0; i--) { particles[i].x += particles[i].vx; particles[i].y += particles[i].vy; if (--particles[i].life <= 0) particles.splice(i, 1); }
  for (let i = floatingTexts.length - 1; i >= 0; i--) { floatingTexts[i].y -= 0.6; if (--floatingTexts[i].life <= 0) floatingTexts.splice(i, 1); }

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('hpVal', Math.ceil(state.hp)); setTxt('hungerVal', Math.ceil(state.hunger));
  setTxt('woodVal', state.wood); setTxt('stoneVal', state.stone);
  setTxt('axeVal', state.hasAxe ? 'Есть' : 'Нет'); setTxt('berryCount', state.berries);
  setTxt('timeVal', `${isNight ? 'Ночь' : 'День'} ${String(hour).padStart(2, '0')}:${String(state.time % 60).padStart(2, '0')}`);
}

// Рыцарь в полных латных доспехах, шлеме с забралом, плаще и со щитом
function drawArmoredKnight(sx, sy, facing, walkAnim, swingAnim, hasAxe) {
  const step = Math.sin(walkAnim) * 4.5;
  const bob = Math.abs(Math.cos(walkAnim)) * 2;

  // Тень на земле
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath(); ctx.ellipse(sx, sy, 16, 8, 0, 0, Math.PI * 2); ctx.fill();

  // Алый королевский плащ с золотой каймой
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.moveTo(sx - facing * 4, sy - 38 - bob);
  ctx.lineTo(sx - facing * 20, sy - 6 + step * 0.4);
  ctx.lineTo(sx + facing * 2, sy - 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.5; ctx.stroke();

  // Латные поножи и стальные сапоги
  ctx.fillStyle = '#475569';
  ctx.fillRect(sx - 7, sy - 16 + step, 6, 16);
  ctx.fillRect(sx + 1, sy - 16 - step, 6, 16);
  // Наколенники с бликом
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(sx - 6, sy - 11 + step, 4, 3);
  ctx.fillRect(sx + 2, sy - 11 - step, 4, 3);

  // Стальная кираса (нагрудник) с золотой отделкой
  const gradArmor = ctx.createLinearGradient(sx - 10, sy - 38, sx + 10, sy - 16);
  gradArmor.addColorStop(0, '#94a3b8');
  gradArmor.addColorStop(0.5, '#e2e8f0');
  gradArmor.addColorStop(1, '#475569');
  ctx.fillStyle = gradArmor;
  ctx.beginPath();
  ctx.moveTo(sx - 10, sy - 36 - bob);
  ctx.lineTo(sx + 10, sy - 36 - bob);
  ctx.lineTo(sx + 8, sy - 16 - bob);
  ctx.lineTo(sx - 8, sy - 16 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.5; ctx.stroke();

  // Пояс с золотой пряжкой
  ctx.fillStyle = '#451a03'; ctx.fillRect(sx - 8, sy - 20 - bob, 16, 4);
  ctx.fillStyle = '#facc15'; ctx.fillRect(sx - 2, sy - 20 - bob, 4, 4);

  // Массивные наплечники (паульдроны)
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath(); ctx.arc(sx - 10, sy - 34 - bob, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(sx + 10, sy - 34 - bob, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Рыцарский шлем (топфхельм / армет) с плюмажем и прорезью забрала
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(sx, sy - 44 - bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e293b'; ctx.stroke();
  // Гребень / плюмаж на шлеме
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.ellipse(sx - facing * 2, sy - 53 - bob, 7, 3, -0.3 * facing, 0, Math.PI * 2); ctx.fill();
  // Забрало и тёмная прорезь для глаз
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(sx + (facing > 0 ? 1 : -8), sy - 45 - bob, 7, 3);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(sx + (facing > 0 ? 2 : -7), sy - 41 - bob, 5, 4);

  // Щит на левой руке
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.ellipse(sx - facing * 9, sy - 25 - bob, 6, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2; ctx.stroke();

  // Оружие в правой руке (двуручный меч или боевой топор)
  ctx.save();
  ctx.translate(sx + facing * 8, sy - 26 - bob);
  ctx.rotate(facing * (swingAnim > 0 ? (swingAnim / 18) * 2.1 - 0.9 : -0.35));
  ctx.fillStyle = '#78350f'; ctx.fillRect(0, -2, 14, 4);
  ctx.fillStyle = '#facc15'; ctx.fillRect(11, -5, 3, 10); // Гарда
  if (hasAxe) {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.moveTo(13, -2); ctx.lineTo(22, -10); ctx.lineTo(24, 6); ctx.lineTo(13, 2); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(14, -2.5, 20, 5);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(14, 0, 18, 2);
  }
  ctx.restore();

  if (swingAnim > 8) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(sx + facing * 16, sy - 26, 28, -0.9, 0.9); ctx.stroke();
  }
}

// Выразительные деревья с корнями, фактурой коры и объёмной листвой
function drawDetailedTree(p, kind, scale) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(scale, scale);

  // Длинная падающая тень
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath(); ctx.ellipse(12, 4, 34, 14, -0.2, 0, Math.PI * 2); ctx.fill();

  // Ствол и корни
  ctx.fillStyle = '#451a03';
  ctx.beginPath();
  ctx.moveTo(-12, 2); ctx.lineTo(-6, -12); ctx.lineTo(-7, -45);
  ctx.lineTo(7, -45); ctx.lineTo(6, -12); ctx.lineTo(12, 2);
  ctx.closePath();
  ctx.fill();
  // Полосы коры (блик)
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-3, -42, 4, 38);

  if (kind === 'oak') {
    // Пышная многоярусная крона дуба
    const puffs = [
      { x: -16, y: -46, r: 22, c: '#064e3b' },
      { x: 16, y: -46, r: 22, c: '#064e3b' },
      { x: 0, y: -42, r: 26, c: '#14532d' },
      { x: -12, y: -58, r: 20, c: '#166534' },
      { x: 12, y: -58, r: 20, c: '#15803d' },
      { x: 0, y: -68, r: 22, c: '#22c55e' }
    ];
    for (const pf of puffs) {
      ctx.fillStyle = pf.c;
      ctx.beginPath(); ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Ярусная хвойная ель
    const tiers = [
      { y: -32, w: 34, h: 28, c: '#064e3b' },
      { y: -50, w: 28, h: 26, c: '#065f46' },
      { y: -66, w: 20, h: 24, c: '#047857' },
      { y: -80, w: 12, h: 20, c: '#10b981' }
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.c;
      ctx.beginPath();
      ctx.moveTo(-t.w, t.y);
      ctx.lineTo(0, t.y - t.h);
      ctx.lineTo(t.w, t.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function draw() {
  ctx.fillStyle = '#1f2e1c'; ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Изометрический ландшафт: луга + извилистая земляная тропинка
  const tileW = 64, tileH = 32;
const sc = Math.floor((player.x - 950) / tileW), ec = Math.floor((player.x + 950) / tileW);
const sr = Math.floor((player.y - 950) / tileW), er = Math.floor((player.y + 950) / tileW);
for (let c = sc; c <= ec; c++) {
for (let r = sr; r <= er; r++) {
const wx = c * tileW, wy = r * tileW;
const p = worldToScreen(wx, wy);
if (p.x < -80 || p.x > canvas.width + 80 || p.y < -60 || p.y > canvas.height + 60) continue;
// Процедурная земляная дорога через мир
const roadDist = Math.abs(Math.sin(c * 0.18) * 3 - r);
const isRoad = roadDist < 1.3;
if (isRoad) {
ctx.fillStyle = (c + r) % 2 === 0 ? '#574633' : '#4d3e2d';
} else {
const hash = Math.abs((c * 37 + r * 17) % 3);
ctx.fillStyle = hash === 0 ? '#283b23' : (hash === 1 ? '#23341f' : '#2d4227');
}
ctx.beginPath();
ctx.moveTo(p.x, p.y - tileH); ctx.lineTo(p.x + tileW, p.y);
ctx.lineTo(p.x, p.y + tileH); ctx.lineTo(p.x - tileW, p.y);
ctx.closePath();
ctx.fill();
ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1; ctx.stroke();
}
}
// Детали ландшафта (травинки, полевые цветы, камешки)
for (const d of decor) {
const p = worldToScreen(d.x, d.y);
if (p.x < -20 || p.x > canvas.width + 20 || p.y < -20 || p.y > canvas.height + 20) continue;
if (d.type === 'grass') {
ctx.strokeStyle = '#3f6212'; ctx.lineWidth = 1.5;
ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y - 6); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 3, p.y - 5); ctx.stroke();
} else if (d.type === 'flower') {
ctx.fillStyle = '#3f6212'; ctx.fillRect(p.x, p.y - 4, 1.5, 4);
ctx.fillStyle = d.color; ctx.beginPath(); ctx.arc(p.x, p.y - 5, 2.5, 0, Math.PI * 2); ctx.fill();
} else {
ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
}
}
// Сортировка объектов по глубине
const list = [
...resources.map(r => ({ d: r.x + r.y, k: 'res', data: r })),
...buildings.map(b => ({ d: b.x + b.y, k: 'bld', data: b })),
...enemies.map(e => ({ d: e.x + e.y, k: 'en', data: e })),
{ d: player.x + player.y, k: 'pl' }
].sort((a, b) => a.d - b.d);
for (const it of list) {
if (it.k === 'pl') {
const p = worldToScreen(player.x, player.y);
drawArmoredKnight(p.x, p.y, player.facing, player.walkAnim, player.swingAnim, state.hasAxe);
} else if (it.k === 'en') {
const p = worldToScreen(it.data.x, it.data.y), st = Math.sin(it.data.walkAnim) * 4;
ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#e2e8f0'; ctx.fillRect(p.x - 5, p.y - 14 + st, 3, 14); ctx.fillRect(p.x + 2, p.y - 14 - st, 3, 14); ctx.fillRect(p.x - 6, p.y - 30, 12, 15);
ctx.beginPath(); ctx.arc(p.x, p.y - 37, 7, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#ef4444'; ctx.fillRect(p.x - 3, p.y - 38, 2, 2); ctx.fillRect(p.x + 1, p.y - 38, 2, 2);
} else if (it.k === 'res') {
const r = it.data, p = worldToScreen(r.x, r.y);
if (r.shake > 0) p.x += (Math.random() - 0.5) * 6;
if (r.type === 'tree') {
drawDetailedTree(p, r.kind, r.scale);
} else if (r.type === 'rock') {
ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(p.x + 4, p.y + 2, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.moveTo(p.x - 22, p.y); ctx.lineTo(p.x - 12, p.y - 26); ctx.lineTo(p.x + 8, p.y - 30); ctx.lineTo(p.x + 22, p.y - 6); ctx.lineTo(p.x + 12, p.y + 4); ctx.closePath(); ctx.fill();
ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(p.x - 12, p.y - 26); ctx.lineTo(p.x + 8, p.y - 30); ctx.lineTo(p.x, p.y - 12); ctx.closePath(); ctx.fill();
} else {
ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(p.x, p.y - 10, 16, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(p.x - 4, p.y - 14, 10, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(p.x - 6, p.y - 12, 3, 0, Math.PI * 2); ctx.arc(p.x + 6, p.y - 8, 3, 0, Math.PI * 2); ctx.arc(p.x, p.y - 17, 3, 0, Math.PI * 2); ctx.fill();
}
} else if (it.k === 'bld') {
const p = worldToScreen(it.data.x, it.data.y);
if (it.data.type === 'campfire') {
ctx.fillStyle = 'rgba(251,146,60,0.24)'; ctx.beginPath(); ctx.arc(p.x, p.y, 140, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#78350f'; ctx.fillRect(p.x - 14, p.y - 3, 28, 6); ctx.fillRect(p.x - 3, p.y - 9, 6, 18);
ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(p.x, p.y - 9, 11 + Math.sin(tick * 0.3) * 2, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(p.x, p.y - 7, 5, 0, Math.PI * 2); ctx.fill();
} else {
ctx.fillStyle = '#713f12'; ctx.fillRect(p.x - 18, p.y - 38, 36, 38);
ctx.strokeStyle = '#422006'; ctx.lineWidth = 2; ctx.strokeRect(p.x - 18, p.y - 38, 36, 38);
}
}
}
particles.forEach(pt => { const p = worldToScreen(pt.x, pt.y); ctx.fillStyle = pt.color; ctx.fillRect(p.x, p.y - 15, 4, 4); });
ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
floatingTexts.forEach(ft => { const p = worldToScreen(ft.x, ft.y); ctx.fillStyle = ft.color; ctx.fillText(ft.text, p.x, p.y - 52); });
const hour = Math.floor(state.time / 60);
if (hour >= 20 || hour < 6) {
ctx.fillStyle = 'rgba(10,18,40,0.36)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
const hp = worldToScreen(player.x, player.y), g = ctx.createRadialGradient(hp.x, hp.y - 20, 20, hp.x, hp.y - 20, 190);
g.addColorStop(0, 'rgba(255,210,120,0.25)'); g.addColorStop(1, 'rgba(255,210,120,0)');
ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
}
if (state.gameOver) {
ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.fillStyle = '#ef4444'; ctx.font = 'bold 34px serif'; ctx.fillText('ВЫ ПОГИБЛИ', canvas.width / 2, canvas.height / 2);
}
}
function loop() { update(); draw(); requestAnimationFrame(loop); }
loop();
