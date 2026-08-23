(function () {
  'use strict';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlayText = document.getElementById('overlay-text');

  const TILE = 32;
  const GRAVITY = 0.55;
  const FRICTION = 0.82;
  const WORLD_WIDTH = 120 * TILE;

  const COLORS = {
    sky: '#5c94fc',
    ground: '#c84c0c',
    groundDark: '#a0400a',
    brick: '#b85c38',
    brickDark: '#8b4513',
    question: '#f8b800',
    questionDark: '#c89000',
    pipe: '#00a800',
    pipeDark: '#007800',
    marioRed: '#e52521',
    marioBlue: '#049cd8',
    marioSkin: '#f8b878',
    marioBrown: '#6b3a0a',
    goomba: '#c84c0c',
    coin: '#f8d878',
    cloud: '#fff',
    bush: '#00a800',
    flag: '#e52521',
    castle: '#888',
    castleDark: '#555',
    white: '#fff',
    black: '#000'
  };

  const keys = {};
  let gameState = 'menu';
  let camera = { x: 0 };
  let score = 0;
  let coins = 0;
  let lives = 3;
  let timeLeft = 400;
  let timerAccumulator = 0;
  let particles = [];
  let floatingTexts = [];

  const level = buildLevel();

  const player = {
    x: 80,
    y: 300,
    w: 28,
    h: 32,
    vx: 0,
    vy: 0,
    speed: 4.5,
    runSpeed: 6.5,
    jumpForce: -12.5,
    grounded: false,
    facing: 1,
    animFrame: 0,
    animTimer: 0,
    invincible: 0,
    big: false,
    dead: false,
    won: false
  };

  const enemies = [];
  const coinsList = [];
  const blocks = [];
  const pipes = [];
  let flag = null;
  let castle = null;

  function buildLevel() {
    const tiles = [];
    for (let y = 0; y < 15; y++) {
      tiles[y] = new Array(120).fill(0);
    }

    for (let x = 0; x < 120; x++) {
      tiles[14][x] = 1;
      if (x > 5 && x < 15) tiles[13][x] = 1;
    }

  for (let x = 18; x < 22; x++) tiles[11][x] = 2;
  for (let x = 24; x < 28; x++) tiles[11][x] = 2;
  tiles[11][20] = 3;
  tiles[11][25] = 3;

  for (let x = 32; x < 38; x++) tiles[10][x] = 2;
  tiles[10][35] = 3;

  for (let x = 42; x < 48; x++) tiles[9][x] = 2;
  tiles[9][45] = 3;

  tiles[13][52] = 4; tiles[13][53] = 5;
  tiles[12][52] = 6; tiles[12][53] = 7;
  tiles[11][52] = 6; tiles[11][53] = 7;

  for (let x = 58; x < 64; x++) tiles[11][x] = 2;
  tiles[11][61] = 3;

  tiles[13][70] = 4; tiles[13][71] = 5;
  tiles[12][70] = 6; tiles[12][71] = 7;
  tiles[11][70] = 6; tiles[11][71] = 7;
  tiles[10][70] = 6; tiles[10][71] = 7;

  for (let x = 78; x < 84; x++) tiles[10][x] = 2;
  for (let x = 86; x < 92; x++) tiles[9][x] = 2;
  tiles[9][89] = 3;

  for (let x = 95; x < 105; x++) tiles[12][x] = 2;

  for (let x = 108; x < 120; x++) tiles[14][x] = 1;

    return tiles;
  }

  function initEntities() {
    enemies.length = 0;
    coinsList.length = 0;
    blocks.length = 0;
    pipes.length = 0;
    particles.length = 0;
    floatingTexts.length = 0;

    const spawnEnemy = (x, y, range) => {
      enemies.push({ x, y, w: 28, h: 28, vx: -1.2, range, startX: x, alive: true, squished: false, squishTimer: 0 });
    };

    spawnEnemy(400, 14 * TILE - 28, 120);
    spawnEnemy(700, 14 * TILE - 28, 100);
    spawnEnemy(1100, 14 * TILE - 28, 80);
    spawnEnemy(1500, 14 * TILE - 28, 100);
    spawnEnemy(1900, 14 * TILE - 28, 60);
    spawnEnemy(2200, 14 * TILE - 28, 80);

    const spawnCoin = (x, y) => coinsList.push({ x, y, w: 20, h: 20, collected: false, anim: 0 });

    spawnCoin(650, 350);
    spawnCoin(680, 320);
    spawnCoin(710, 290);
    spawnCoin(1000, 280);
    spawnCoin(1030, 250);
    spawnCoin(1300, 300);
    spawnCoin(1600, 260);
    spawnCoin(1630, 230);
    spawnCoin(2000, 280);
    spawnCoin(2400, 250);
    spawnCoin(2700, 300);

    for (let y = 0; y < level.length; y++) {
      for (let x = 0; x < level[y].length; x++) {
        const tile = level[y][x];
        const px = x * TILE;
        const py = y * TILE;
        if (tile === 2 || tile === 3) {
          blocks.push({
            x: px, y: py, w: TILE, h: TILE,
            type: tile === 3 ? 'question' : 'brick',
            hit: false, bounce: 0, coinInside: tile === 3
          });
        }
        if (tile >= 4 && tile <= 7) {
          pipes.push({ x: px, y: py, w: TILE, h: TILE, type: tile });
        }
      }
    }

    flag = { x: 112 * TILE, y: 3 * TILE, w: 8, h: 11 * TILE };
    castle = { x: 113 * TILE, y: 6 * TILE, w: 5 * TILE, h: 8 * TILE };
  }

  function resetPlayer() {
    player.x = 80;
    player.y = 300;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.facing = 1;
    player.invincible = 0;
    player.big = false;
    player.dead = false;
    player.won = false;
    player.h = 32;
    camera.x = 0;
  }

  function startGame() {
    score = 0;
    coins = 0;
    lives = 3;
    timeLeft = 400;
    timerAccumulator = 0;
    gameState = 'playing';
    overlay.classList.add('hidden');
    resetPlayer();
    initEntities();
  }

  function showOverlay(title, text) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    overlay.classList.remove('hidden');
  }

  function getSolidTiles() {
    const solids = [];
    for (let y = 0; y < level.length; y++) {
      for (let x = 0; x < level[y].length; x++) {
        const t = level[y][x];
        if (t === 1 || t === 2 || t === 3 || (t >= 4 && t <= 7)) {
          solids.push({ x: x * TILE, y: y * TILE, w: TILE, h: TILE, tile: t });
        }
      }
    }
    blocks.forEach(b => {
      if (!b.hit || b.type === 'brick') {
        solids.push({ x: b.x, y: b.y - b.bounce, w: b.w, h: b.h, block: b });
      }
    });
    pipes.forEach(p => solids.push(p));
    return solids;
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function resolveCollision(entity, solids) {
    entity.grounded = false;
    entity.vy += GRAVITY;
    entity.x += entity.vx;
    for (const s of solids) {
      if (aabb(entity, s)) {
        if (entity.vx > 0) entity.x = s.x - entity.w;
        else if (entity.vx < 0) entity.x = s.x + s.w;
        entity.vx = 0;
      }
    }
    entity.y += entity.vy;
    for (const s of solids) {
      if (aabb(entity, s)) {
        if (entity.vy > 0) {
          entity.y = s.y - entity.h;
          entity.vy = 0;
          entity.grounded = true;
          if (s.block && s.block.type === 'question' && !s.block.hit) {
            hitBlock(s.block);
          }
        } else if (entity.vy < 0) {
          entity.y = s.y + s.h;
          entity.vy = 0;
          if (s.block) {
            if (s.block.type === 'brick') {
              s.block.hit = true;
              score += 50;
              spawnParticles(s.block.x + 16, s.block.y + 16, COLORS.brick);
            } else if (s.block.type === 'question' && !s.block.hit) {
              hitBlock(s.block);
            }
          }
        }
      }
    }
    if (entity.y > canvas.height + 50) {
      killPlayer();
    }
  }

  function hitBlock(block) {
    block.hit = true;
    block.bounce = 8;
    if (block.coinInside) {
      coins++;
      score += 200;
      floatingTexts.push({ x: block.x, y: block.y - 20, text: '200', life: 60 });
      spawnParticles(block.x + 16, block.y, COLORS.coin);
    }
    setTimeout(() => { block.bounce = 0; }, 200);
  }

  function spawnParticles(x, y, color) {
    for (let i = 0; i < 8; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6 - 2,
        life: 30 + Math.random() * 20,
        color,
        size: 3 + Math.random() * 4
      });
    }
  }

  function killPlayer() {
    if (player.invincible > 0 || player.dead) return;
    lives--;
    if (lives <= 0) {
      gameState = 'gameover';
      showOverlay('OYUN BİTTİ', `Skor: ${score} — Tekrar için SPACE`);
    } else {
      resetPlayer();
      player.invincible = 120;
    }
  }

  function winGame() {
    if (player.won) return;
    player.won = true;
    score += timeLeft * 10;
    gameState = 'won';
    showOverlay('TEBRİKLER!', `Kaleye ulaştın! Skor: ${score} — Tekrar için SPACE`);
  }

  function updatePlayer() {
    if (player.dead || player.won) return;

    const speed = keys['Shift'] ? player.runSpeed : player.speed;
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
      player.vx = -speed;
      player.facing = -1;
    } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
      player.vx = speed;
      player.facing = 1;
    } else {
      player.vx *= FRICTION;
      if (Math.abs(player.vx) < 0.1) player.vx = 0;
    }

    if ((keys[' '] || keys['ArrowUp'] || keys['w'] || keys['W']) && player.grounded) {
      player.vy = player.jumpForce;
      player.grounded = false;
    }

    resolveCollision(player, getSolidTiles());

    if (player.invincible > 0) player.invincible--;

    player.animTimer++;
    if (Math.abs(player.vx) > 0.5 && player.grounded) {
      if (player.animTimer > 6) { player.animFrame = (player.animFrame + 1) % 3; player.animTimer = 0; }
    } else {
      player.animFrame = 0;
    }

    if (flag && player.x + player.w > flag.x && player.x < flag.x + 40) {
      winGame();
    }

    camera.x = Math.max(0, Math.min(player.x - canvas.width / 3, WORLD_WIDTH - canvas.width));
  }

  function updateEnemies() {
    const solids = getSolidTiles();
    enemies.forEach(e => {
      if (!e.alive) return;
      if (e.squished) {
        e.squishTimer++;
        if (e.squishTimer > 30) e.alive = false;
        return;
      }
      e.vx = e.vx < 0 ? -1.2 : 1.2;
      e.x += e.vx;
      for (const s of solids) {
        if (aabb(e, s)) {
          if (e.vx > 0) { e.x = s.x - e.w; e.vx = -1.2; }
          else { e.x = s.x + s.w; e.vx = 1.2; }
        }
      }
      if (Math.abs(e.x - e.startX) > e.range) e.vx *= -1;

      if (aabb(player, e)) {
        if (player.vy > 0 && player.y + player.h - 10 < e.y + e.h / 2) {
          e.squished = true;
          e.h = 14;
          e.y += 14;
          player.vy = -8;
          score += 100;
          floatingTexts.push({ x: e.x, y: e.y - 10, text: '100', life: 50 });
          spawnParticles(e.x + 14, e.y, COLORS.goomba);
        } else if (player.invincible <= 0) {
          killPlayer();
        }
      }
    });
  }

  function updateCoins() {
    coinsList.forEach(c => {
      if (c.collected) return;
      c.anim += 0.1;
      if (aabb(player, c)) {
        c.collected = true;
        coins++;
        score += 100;
        floatingTexts.push({ x: c.x, y: c.y - 10, text: '100', life: 50 });
        spawnParticles(c.x + 10, c.y + 10, COLORS.coin);
      }
    });
  }

  function updateBlocks() {
    blocks.forEach(b => { if (b.bounce > 0) b.bounce *= 0.85; });
  }

  function updateParticles() {
    particles = particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.2;
      p.life--;
      return p.life > 0;
    });
    floatingTexts = floatingTexts.filter(t => { t.y -= 1; t.life--; return t.life > 0; });
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#5c94fc');
    grad.addColorStop(1, '#4a7fd4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = COLORS.cloud;
    const cloudOffset = -camera.x * 0.3;
    [[100, 60, 80], [350, 90, 60], [600, 50, 100], [900, 70, 70], [1200, 55, 90]].forEach(([bx, by, bw]) => {
      const cx = (bx + cloudOffset) % (canvas.width + 200) - 100;
      ctx.beginPath();
      ctx.arc(cx, by, bw * 0.3, 0, Math.PI * 2);
      ctx.arc(cx + bw * 0.25, by - 10, bw * 0.35, 0, Math.PI * 2);
      ctx.arc(cx + bw * 0.5, by, bw * 0.3, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = COLORS.bush;
    [[200, 430], [500, 430], [800, 430], [1100, 430], [1400, 430], [1700, 430], [2000, 430], [2300, 430], [2600, 430], [2900, 430], [3200, 430]].forEach(([bx, by]) => {
      const hx = bx - camera.x * 0.5;
      if (hx > -100 && hx < canvas.width + 100) {
        ctx.fillRect(hx, by, 60, 20);
        ctx.beginPath();
        ctx.arc(hx + 15, by, 18, 0, Math.PI * 2);
        ctx.arc(hx + 35, by - 5, 22, 0, Math.PI * 2);
        ctx.arc(hx + 50, by, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  function drawTiles() {
    const startCol = Math.floor(camera.x / TILE);
    const endCol = startCol + Math.ceil(canvas.width / TILE) + 1;

    for (let y = 0; y < level.length; y++) {
      for (let x = startCol; x <= endCol && x < level[y].length; x++) {
        const tile = level[y][x];
        const px = x * TILE - camera.x;
        const py = y * TILE;
        if (px < -TILE || px > canvas.width) continue;

        if (tile === 1) drawGround(px, py);
        else if (tile === 2) drawBrick(px, py);
        else if (tile === 3) drawQuestion(px, py, false);
        else if (tile >= 4 && tile <= 7) drawPipePart(px, py, tile);
      }
    }

    blocks.forEach(b => {
      const px = b.x - camera.x;
      const py = b.y - b.bounce;
      if (px < -TILE || px > canvas.width + TILE) return;
      if (b.hit && b.type === 'question') drawQuestion(px, py, true);
      else if (!b.hit) b.type === 'question' ? drawQuestion(px, py, false) : drawBrick(px, py);
    });
  }

  function drawGround(x, y) {
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = COLORS.groundDark;
    ctx.fillRect(x, y, TILE, 4);
    ctx.strokeStyle = COLORS.groundDark;
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.strokeRect(x + i * 8, y + 4, 8, 8);
      ctx.strokeRect(x + i * 8, y + 14, 8, 8);
      ctx.strokeRect(x + i * 8, y + 24, 8, 8);
    }
  }

  function drawBrick(x, y) {
    ctx.fillStyle = COLORS.brick;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = COLORS.brickDark;
    ctx.fillRect(x, y + 14, TILE, 2);
    ctx.fillRect(x + 15, y, 2, 14);
    ctx.fillRect(x + 7, y + 16, 2, 16);
    ctx.fillRect(x + 23, y + 16, 2, 16);
  }

  function drawQuestion(x, y, used) {
    ctx.fillStyle = used ? '#8b7355' : COLORS.question;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = used ? '#6b5335' : COLORS.questionDark;
    ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    if (!used) {
      ctx.fillStyle = COLORS.black;
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('?', x + TILE / 2, y + 22);
    }
  }

  function drawPipePart(x, y, type) {
    ctx.fillStyle = COLORS.pipe;
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = COLORS.pipeDark;
    if (type === 4 || type === 5) {
      ctx.fillRect(x, y, TILE, 6);
      ctx.fillRect(x + (type === 4 ? TILE - 4 : 0), y, 4, TILE);
    } else {
      ctx.fillRect(x + (type === 6 ? TILE - 4 : 0), y, 4, TILE);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(x + 6, y + 4, 6, TILE - 8);
  }

  function drawMario(x, y) {
    if (player.invincible > 0 && Math.floor(player.invincible / 4) % 2 === 0) return;
    const f = player.facing;
    ctx.save();
    if (f < 0) { ctx.translate(x + player.w, y); ctx.scale(-1, 1); x = 0; y = 0; }

    ctx.fillStyle = COLORS.marioRed;
    ctx.fillRect(x + 6, y, 16, 10);
    ctx.fillRect(x + 4, y + 10, 20, 8);
    ctx.fillStyle = COLORS.marioSkin;
    ctx.fillRect(x + 8, y + 4, 12, 10);
    ctx.fillStyle = COLORS.marioBrown;
    ctx.fillRect(x + 6, y + 2, 16, 4);
    ctx.fillRect(x + 10, y + 6, 8, 3);
    ctx.fillStyle = COLORS.marioBlue;
    ctx.fillRect(x + 4, y + 18, 20, 10);
    ctx.fillStyle = COLORS.marioBrown;
    const legOff = player.animFrame === 1 ? 2 : player.animFrame === 2 ? -2 : 0;
    ctx.fillRect(x + 6 + legOff, y + 28, 7, 4);
    ctx.fillRect(x + 15 - legOff, y + 28, 7, 4);
    ctx.restore();
  }

  function drawGoomba(e) {
  const px = e.x - camera.x;
  if (px < -50 || px > canvas.width + 50) return;
  if (e.squished) {
    ctx.fillStyle = COLORS.goomba;
    ctx.fillRect(px, e.y + 14, e.w, 14);
    return;
  }
  ctx.fillStyle = COLORS.goomba;
  ctx.beginPath();
  ctx.ellipse(px + 14, e.y + 16, 14, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.groundDark;
  ctx.fillRect(px + 4, e.y + 22, 8, 6);
  ctx.fillRect(px + 16, e.y + 22, 8, 6);
  ctx.fillStyle = COLORS.white;
  ctx.fillRect(px + 6, e.y + 10, 6, 8);
  ctx.fillRect(px + 16, e.y + 10, 6, 8);
  ctx.fillStyle = COLORS.black;
  ctx.fillRect(px + 8, e.y + 12, 3, 4);
  ctx.fillRect(px + 18, e.y + 12, 3, 4);
  ctx.fillStyle = '#f8d878';
  ctx.fillRect(px + 10, e.y + 20, 8, 4);
}

  function drawCoins() {
    coinsList.forEach(c => {
      if (c.collected) return;
      const px = c.x - camera.x;
      if (px < -30 || px > canvas.width + 30) return;
      const wobble = Math.abs(Math.sin(c.anim)) * 8 + 8;
      ctx.fillStyle = COLORS.coin;
      ctx.beginPath();
      ctx.ellipse(px + 10, c.y + 10, wobble / 2, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c8a000';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('C', px + 10, c.y + 14);
    });
  }

  function drawFlag() {
    if (!flag) return;
    const px = flag.x - camera.x;
    ctx.fillStyle = '#ccc';
    ctx.fillRect(px, flag.y, 6, flag.h);
    ctx.fillStyle = COLORS.flag;
    ctx.beginPath();
    ctx.moveTo(px + 6, flag.y + 20);
    ctx.lineTo(px + 50, flag.y + 35);
    ctx.lineTo(px + 6, flag.y + 50);
    ctx.fill();
    ctx.fillStyle = COLORS.castle;
    const cx = castle.x - camera.x;
    ctx.fillRect(cx, castle.y, castle.w, castle.h);
    ctx.fillStyle = COLORS.castleDark;
    ctx.fillRect(cx + 20, castle.y + 40, 30, 50);
    ctx.fillRect(cx + 70, castle.y + 30, 25, 25);
    ctx.fillRect(cx + 90, castle.y + 30, 25, 25);
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(cx + i * 22, castle.y - 10, 18, 12);
    }
  }

  function drawHUD() {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, canvas.width, 36);
    ctx.fillStyle = COLORS.white;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`MARIO`, 16, 16);
    ctx.fillText(`${String(score).padStart(6, '0')}`, 16, 30);
    ctx.fillText(`×${coins}`, 180, 22);
    ctx.fillStyle = COLORS.coin;
    ctx.beginPath();
    ctx.arc(165, 18, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.white;
    ctx.textAlign = 'center';
    ctx.fillText('WORLD 1-1', canvas.width / 2, 22);
    ctx.textAlign = 'right';
    ctx.fillText(`TIME`, canvas.width - 80, 16);
    ctx.fillText(`${String(Math.max(0, Math.floor(timeLeft))).padStart(3, '0')}`, canvas.width - 80, 30);
    ctx.fillText(`×${lives}`, canvas.width - 16, 22);
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life / 50;
      ctx.fillRect(p.x - camera.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;
    floatingTexts.forEach(t => {
      ctx.fillStyle = COLORS.white;
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.globalAlpha = t.life / 50;
      ctx.fillText(t.text, t.x - camera.x + 10, t.y);
    });
    ctx.globalAlpha = 1;
  }

  function update(dt) {
    if (gameState !== 'playing') return;
    timerAccumulator += dt;
    if (timerAccumulator >= 1000) {
      timerAccumulator -= 1000;
      timeLeft--;
      if (timeLeft <= 0) killPlayer();
    }
    updatePlayer();
    updateEnemies();
    updateCoins();
    updateBlocks();
    updateParticles();
  }

  function draw() {
    drawBackground();
    drawTiles();
    drawFlag();
    drawCoins();
    enemies.forEach(drawGoomba);
    drawMario(player.x - camera.x, player.y);
    drawParticles();
    drawHUD();
  }

  let lastTime = 0;
  function gameLoop(timestamp) {
    const dt = timestamp - lastTime;
    lastTime = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(gameLoop);
  }

  document.addEventListener('keydown', e => {
    keys[e.key] = true;
    if (e.key === ' ' && (gameState === 'menu' || gameState === 'gameover' || gameState === 'won')) {
      e.preventDefault();
      startGame();
    }
  });
  document.addEventListener('keyup', e => { keys[e.key] = false; });

  initEntities();
  showOverlay('SUPER MARIO', 'Başlamak için SPACE tuşuna bas');
  requestAnimationFrame(gameLoop);
})();
