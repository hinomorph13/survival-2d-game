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
  x: 0, y: 0, tx: 0, ty: 0, speed: 3.5,
  facing: 1, walkAnim: 0, swingAnim: 0, targetObj: null
};

const resources = [], buildings = [], particles = [], floatingTexts = [], enemies = [];

function initWorld() {
  for (let i = 0; i < 45; i++) {
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 1100;
    resources.push({ type: 'tree', x: Math.cos(a) * d, y: Math.sin(a) * d, hp: 4, shake: 0 });
  }
  for (let i = 0; i < 25; i++) {
    const a = Math.random() * Math.PI * 2, d = 140 + Math.random() * 1100;
    resources.push({ type: 'rock', x: Math.cos(a) * d, y: Math.sin(a) * d, hp: 5, shake: 0 });
  }
  for (let i = 0; i < 25; i++) {
    const a = Math.random() * Math.PI * 2, d = 100 + Math.random() * 1000;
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
  let target = enemies.find(en => Math.hypot(sx - worldToScreen(en.x, en.y).x, sy - (worldToScreen(en.x, en.y).y - 20)) < 32)
    || resources.find(r => Math.hypot(sx - worldToScreen(r.x, r.y).x, sy - (worldToScreen(r.x, r.y).y - 20)) < 36);
  player.targetObj = target || null;
  player.tx = target ? target.x : worldPos.x;
  player.ty = target ? target.y : worldPos.y;
}

function addFloatText(x, y, text, color) { floatingTexts.push({ x, y, text, color, life: 55 }); }
function spawnParticles(x, y, color) {
  for (let i = 0; i < 6; i++) particles.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: -2 - Math.random() * 3, color, life: 25 });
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
    state.wood -= 5; state.stone -= 3; buildings.push({ type: 'campfire', x: player.x + 25, y: player.y + 25, fuel: 2400 });
    addFloatText(player.x, player.y, 'Костёр построен', '#fb923c');
  }
}
function craftWall() {
  if (state.wood >= 4) {
    state.wood -= 4; buildings.push({ type: 'wall', x: player.x + (player.facing * 35), y: player.y });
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
    if (dist > (player.targetObj ? 42 : 4)) {
      player.x += (dx / dist) * player.speed; player.y += (dy / dist) * player.speed;
      if (Math.abs(dx - dy) > 0.1) player.facing = (dx - dy) > 0 ? 1 : -1;
      player.walkAnim += 0.25;
    } else if (player.targetObj && player.swingAnim <= 0) {
      player.swingAnim = 18;
      const obj = player.targetObj;
      if (obj.isEnemy) {
        const dmg = state.hasAxe ? 35 : 20; obj.hp -= dmg;
        addFloatText(obj.x, obj.y, `-${dmg} HP`, '#f87171'); spawnParticles(obj.x, obj.y, '#ef4444');
        if (obj.hp <= 0) { enemies.splice(enemies.indexOf(obj), 1); state.berries++; addFloatText(obj.x, obj.y, '+1 Ягода', '#facc15'); player.targetObj = null; }
      } else {
        const idx = resources.indexOf(obj);
        if (idx !== -1) {
          obj.hp -= (obj.type === 'tree' && state.hasAxe) ? 2 : 1; obj.shake = 8;
          spawnParticles(obj.x, obj.y, obj.type === 'tree' ? '#854d0e' : '#94a3b8');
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
    enemies.push({ isEnemy: true, x: player.x + Math.cos(a) * 420, y: player.y + Math.sin(a) * 420, hp: 60, cooldown: 0, walkAnim: 0 });
  }
  for (const en of enemies) {
    const dx = player.x - en.x, dy = player.y - en.y, d = Math.hypot(dx, dy);
    if (d > 38) { en.x += (dx / d) * 1.8; en.y += (dy / d) * 1.8; en.walkAnim += 0.2; }
    else if (en.cooldown <= 0) { state.hp = Math.max(0, state.hp - 8); addFloatText(player.x, player.y, '-8 HP', '#ef4444'); en.cooldown = 60; }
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

function drawCharacter(sx, sy, facing, walkAnim, swingAnim, hasAxe) {
  const step = Math.sin(walkAnim) * 4;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(sx, sy, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.moveTo(sx, sy - 34); ctx.lineTo(sx - facing * 15, sy - 8 + step * 0.5); ctx.lineTo(sx + facing * 4, sy - 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1e293b'; ctx.fillRect(sx - 6, sy - 14 + step, 5, 14); ctx.fillRect(sx + 1, sy - 14 - step, 5, 14);
  ctx.fillStyle = '#334155'; ctx.fillRect(sx - 8, sy - 32, 16, 19); ctx.strokeStyle = '#94a3b8'; ctx.strokeRect(sx - 8, sy - 32, 16, 19);
  ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(sx, sy - 39, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fed7aa'; ctx.fillRect(sx + (facing > 0 ? 1 : -5), sy - 41, 4, 5);
  ctx.save(); ctx.translate(sx + facing * 6, sy - 24);
  ctx.rotate(facing * (swingAnim > 0 ? (swingAnim / 18) * 1.8 - 0.8 : -0.3));
  ctx.fillStyle = '#78350f'; ctx.fillRect(0, -2, 14, 4);
  ctx.fillStyle = '#e2e8f0'; if (hasAxe) ctx.fillRect(10, -8, 7, 12); else ctx.fillRect(12, -2, 16, 4);
  ctx.restore();
  if (swingAnim > 8) { ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx + facing * 14, sy - 24, 24, -0.8, 0.8); ctx.stroke(); }
}

function draw() {
  ctx.fillStyle = '#263622'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const tileW = 64, tileH = 32;
  const sc = Math.floor((player.x - 900) / tileW), ec = Math.floor((player.x + 900) / tileW);
  const sr = Math.floor((player.y - 900) / tileW), er = Math.floor((player.y + 900) / tileW);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
  for (let c = sc; c <= ec; c++) {
    for (let r = sr; r <= er; r++) {
      const p = worldToScreen(c * tileW, r * tileW);
      if (p.x < -80 || p.x > canvas.width + 80 || p.y < -60 || p.y > canvas.height + 60) continue;
      ctx.fillStyle = (c + r) % 2 === 0 ? '#2b3d26' : '#243320';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - tileH); ctx.lineTo(p.x + tileW, p.y); ctx.lineTo(p.x, p.y + tileH); ctx.lineTo(p.x - tileW, p.y); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  const list = [
    ...resources.map(r => ({ d: r.x + r.y, k: 'res', data: r })),
    ...buildings.map(b => ({ d: b.x + b.y, k: 'bld', data: b })),
    ...enemies.map(e => ({ d: e.x + e.y, k: 'en', data: e })),
    { d: player.x + player.y, k: 'pl' }
  ].sort((a, b) => a.d - b.d);

  for (const it of list) {
    if (it.k === 'pl') { const p = worldToScreen(player.x, player.y); drawCharacter(p.x, p.y, player.facing, player.walkAnim, player.swingAnim, state.hasAxe); }
    else if (it.k === 'en') {
      const p = worldToScreen(it.data.x, it.data.y), st = Math.sin(it.data.walkAnim) * 4;
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(p.x - 5, p.y - 14 + st, 3, 14); ctx.fillRect(p.x + 2, p.y - 14 - st, 3, 14); ctx.fillRect(p.x - 6, p.y - 30, 12, 15);
      ctx.beginPath(); ctx.arc(p.x, p.y - 37, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444'; ctx.fillRect(p.x - 3, p.y - 38, 2, 2); ctx.fillRect(p.x + 1, p.y - 38, 2, 2);
    } else if (it.k === 'res') {
      const r = it.data, p = worldToScreen(r.x, r.y);
      if (r.shake > 0) p.x += (Math.random() - 0.5) * 6;
      ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
      if (r.type === 'tree') {
        ctx.fillStyle = '#5c3a21'; ctx.fillRect(p.x - 6, p.y - 28, 12, 28);
        ctx.fillStyle = '#14532d'; ctx.beginPath(); ctx.arc(p.x, p.y - 42, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#166534'; ctx.beginPath(); ctx.arc(p.x - 8, p.y - 48, 18, 0, Math.PI * 2); ctx.fill();
      } else if (r.type === 'rock') {
        ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.moveTo(p.x - 20, p.y); ctx.lineTo(p.x - 10, p.y - 25); ctx.lineTo(p.x + 10, p.y - 25); ctx.lineTo(p.x + 20, p.y); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(p.x, p.y - 10, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(p.x - 5, p.y - 12, 3, 0, Math.PI * 2); ctx.arc(p.x + 5, p.y - 8, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (it.k === 'bld') {
      const p = worldToScreen(it.data.x, it.data.y);
      if (it.data.type === 'campfire') {
        ctx.fillStyle = 'rgba(251,146,60,0.22)'; ctx.beginPath(); ctx.arc(p.x, p.y, 130, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(p.x, p.y - 8, 10, 0, Math.PI * 2); ctx.fill();
      } else { ctx.fillStyle = '#713f12'; ctx.fillRect(p.x - 16, p.y - 34, 32, 34); }
    }
  }
  particles.forEach(pt => { const p = worldToScreen(pt.x, pt.y); ctx.fillStyle = pt.color; ctx.fillRect(p.x, p.y - 15, 4, 4); });
  ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  floatingTexts.forEach(ft => { const p = worldToScreen(ft.x, ft.y); ctx.fillStyle = ft.color; ctx.fillText(ft.text, p.x, p.y - 45); });
  const hour = Math.floor(state.time / 60);
  if (hour >= 20 || hour < 6) {
    ctx.fillStyle = 'rgba(10,18,40,0.38)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const hp = worldToScreen(player.x, player.y), g = ctx.createRadialGradient(hp.x, hp.y - 20, 20, hp.x, hp.y - 20, 180);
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
