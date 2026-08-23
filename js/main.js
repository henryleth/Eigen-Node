// Ana oyun döngüsü, durum makinesi (start/playing/gameover/win) ve çizim.

(function () {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const livesEl = document.getElementById("lives");
  const overlayEl = document.getElementById("overlay");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlayMessageEl = document.getElementById("overlay-message");
  const overlayButtonEl = document.getElementById("overlay-button");

  const STOMP_BOUNCE = -480;
  const DAMAGE_KNOCKBACK = 220;
  const FALL_DEATH_Y = LEVEL_HEIGHT_PX + 200;
  const STARTING_LIVES = 3;
  const PLAYER_SPAWN_SAFE_MARGIN = 4 * TILE; // düşmanların spawn/devriye yaklaşamayacağı güvenli mesafe

  let level, player, enemies, coins, camera;
  let bgClouds = [];
  let bgHills = [];

  const state = {
    status: "start", // start | playing | gameover | win
    score: 0,
    lives: STARTING_LIVES,
  };

  function buildBackground() {
    bgClouds = [];
    for (let i = 0; i < 14; i++) {
      bgClouds.push({
        x: Math.random() * LEVEL_WIDTH_PX,
        y: 40 + Math.random() * 140,
        scale: 0.6 + Math.random() * 0.8,
      });
    }
    bgHills = [];
    for (let i = 0; i < 10; i++) {
      bgHills.push({
        x: i * 420 + Math.random() * 100,
        scale: 0.8 + Math.random() * 0.6,
      });
    }
  }

  function setupWorld() {
    level = buildLevel();
    player = new Player(level.playerStart.x, level.playerStart.y);

    enemies = ENEMY_SPOTS.map((spot) => {
      let minX, maxX, y;
      if (spot.onPlatform) {
        const p = PLATFORMS[spot.platformIndex];
        minX = p.col * TILE;
        maxX = (p.col + p.width) * TILE;
        y = platformTopY(spot.platformIndex) - ENEMY_HEIGHT;
      } else {
        const [segStart, segEnd] = getGroundSegmentBounds(spot.col);
        minX = segStart * TILE;
        maxX = (segEnd + 1) * TILE;
        // Oyuncunun başlangıç noktasıyla aynı zemin bölümündeki düşmanların
        // spawn anında oyuncuyla çakışmasını/anında öldürmesini önlemek için
        // devriye alanını başlangıç noktasından güvenli bir mesafede tut.
        const safeZoneEnd = level.playerStart.x + PLAYER_SPAWN_SAFE_MARGIN;
        if (minX < safeZoneEnd && safeZoneEnd < maxX - ENEMY_WIDTH) {
          minX = safeZoneEnd;
        }
        y = GROUND_ROW * TILE - ENEMY_HEIGHT;
      }
      const x = Math.min(Math.max(spot.col * TILE, minX), maxX - ENEMY_WIDTH);
      return new Enemy(x, y, minX, maxX);
    });

    coins = COIN_SPOTS.map(([col, row]) => new Coin(col * TILE + (TILE - COIN_SIZE) / 2, row * TILE));

    camera = 0;
    buildBackground();
  }

  function resetGame() {
    setupWorld();
    state.score = 0;
    state.lives = STARTING_LIVES;
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = state.score;
    livesEl.textContent = Math.max(0, state.lives);
  }

  function showOverlay(title, message, buttonText) {
    overlayTitleEl.textContent = title;
    overlayMessageEl.innerHTML = message;
    overlayButtonEl.textContent = buttonText;
    overlayEl.classList.remove("hidden");
  }

  function hideOverlay() {
    overlayEl.classList.add("hidden");
  }

  function startGame() {
    resetGame();
    state.status = "playing";
    hideOverlay();
  }

  function respawnAfterDeath() {
    if (state.lives <= 0) {
      state.status = "gameover";
      showOverlay(
        "OYUN BİTTİ",
        "Tüm canlarını kaybettin!<br />Skor: " + state.score,
        "TEKRAR DENE"
      );
      return;
    }
    player.reset();
    camera = 0;
  }

  function winLevel() {
    state.status = "win";
    showOverlay(
      "TEBRİKLER, KAZANDIN!",
      "Bayrağa ulaştın!<br />Skor: " + state.score,
      "TEKRAR OYNA"
    );
  }

  overlayButtonEl.addEventListener("click", startGame);

  function handleEnemyCollisions(dt) {
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      if (!aabbIntersect(player.bounds, enemy.bounds)) continue;

      const playerBottom = player.y + player.h;
      const enemyMid = enemy.y + enemy.h * 0.45;
      const isStomp = player.vy > 0 && playerBottom <= enemyMid + 10;

      if (isStomp) {
        enemy.squash();
        player.vy = STOMP_BOUNCE;
        state.score += 100;
        updateHud();
      } else {
        const applied = player.takeDamage();
        if (applied) {
          state.lives -= 1;
          updateHud();
          player.vx = player.x < enemy.x ? -DAMAGE_KNOCKBACK : DAMAGE_KNOCKBACK;
          player.vy = -300;
          if (state.lives <= 0) {
            player.kill();
          }
        }
      }
    }
  }

  function handleCoinCollisions() {
    for (const coin of coins) {
      if (coin.collected) continue;
      if (aabbIntersect(player.bounds, coin.bounds)) {
        coin.collect();
        state.score += 50;
        updateHud();
      }
    }
  }

  function update(dt) {
    if (Input.wasJustPressed("restart") && state.status !== "start") {
      startGame();
      Input.endFrame();
      return;
    }

    if (state.status !== "playing") {
      Input.endFrame();
      return;
    }

    player.update(dt, level.solids, level.widthPx);

    for (const enemy of enemies) {
      enemy.update(dt, level.solids);
    }
    for (const coin of coins) coin.update(dt);

    if (!player.dead && !player.winPose) {
      handleEnemyCollisions(dt);
      handleCoinCollisions();

      if (player.y > FALL_DEATH_Y) {
        state.lives -= 1;
        updateHud();
        if (state.lives <= 0) {
          player.kill();
        } else {
          respawnAfterDeath();
        }
      }

      if (player.x + player.w >= level.flagX) {
        player.triggerWin();
      }
    }

    if (player.dead && player.y > FALL_DEATH_Y + 300) {
      respawnAfterDeath();
    }

    if (player.winPose && player.y > level.flagBottomY - 10 && player.vy >= 0) {
      player.vy = 0;
      if (state.status === "playing") winLevel();
    }

    // Kamera oyuncuyu takip eder, dünya sınırlarının dışına çıkmaz
    const targetCamera = player.x - canvas.width / 2 + player.w / 2;
    camera = Math.max(0, Math.min(targetCamera, level.widthPx - canvas.width));

    Input.endFrame();
  }

  function drawBackground() {
    ctx.fillStyle = "#5c94fc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Uzak tepeler (paralaks)
    ctx.fillStyle = "#3fae4a";
    for (const hill of bgHills) {
      const sx = hill.x - camera * 0.5;
      if (sx < -200 || sx > canvas.width + 200) continue;
      const r = 90 * hill.scale;
      ctx.beginPath();
      ctx.ellipse(sx, canvas.height - 90, r, r * 0.7, 0, Math.PI, 0);
      ctx.fill();
    }

    // Bulutlar (paralaks)
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (const cloud of bgClouds) {
      const sx = cloud.x - camera * 0.3;
      if (sx < -100 || sx > canvas.width + 100) continue;
      drawCloud(sx, cloud.y, cloud.scale);
    }
  }

  function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.arc(20, -6, 14, 0, Math.PI * 2);
    ctx.arc(-20, -4, 14, 0, Math.PI * 2);
    ctx.arc(10, 6, 16, 0, Math.PI * 2);
    ctx.arc(-10, 6, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSolid(solid) {
    const sx = Math.round(solid.x - camera);
    if (sx + solid.w < 0 || sx > canvas.width) return;
    const sy = Math.round(solid.y);

    if (solid.type === "pipe") {
      ctx.fillStyle = "#2fae3a";
      ctx.fillRect(sx, sy, solid.w, solid.h);
      ctx.fillStyle = "#1f8a29";
      ctx.fillRect(sx, sy, 6, solid.h);
      ctx.fillRect(sx + solid.w - 6, sy, 6, solid.h);
      ctx.fillStyle = "#3fcf4d";
      ctx.fillRect(sx - 4, sy, solid.w + 8, 12);
      ctx.fillStyle = "#1f8a29";
      ctx.fillRect(sx - 4, sy + 9, solid.w + 8, 3);
      return;
    }

    const colorMain = solid.type === "ground" ? "#b06a2c" : "#c8863f";
    const colorLine = solid.type === "ground" ? "#8a4f1e" : "#a86a2b";

    for (let ty = sy; ty < sy + solid.h; ty += TILE) {
      for (let tx = sx; tx < sx + solid.w; tx += TILE) {
        ctx.fillStyle = colorMain;
        ctx.fillRect(tx, ty, TILE, TILE);
        ctx.strokeStyle = colorLine;
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 1, ty + 1, TILE - 2, TILE - 2);
        ctx.beginPath();
        ctx.moveTo(tx + TILE / 2, ty + 1);
        ctx.lineTo(tx + TILE / 2, ty + TILE / 2);
        ctx.moveTo(tx, ty + TILE / 2);
        ctx.lineTo(tx + TILE, ty + TILE / 2);
        ctx.moveTo(tx + TILE / 4, ty + TILE / 2);
        ctx.lineTo(tx + TILE / 4, ty + TILE - 1);
        ctx.moveTo(tx + (TILE * 3) / 4, ty + TILE / 2);
        ctx.lineTo(tx + (TILE * 3) / 4, ty + TILE - 1);
        ctx.stroke();
      }
    }
  }

  function drawFlag() {
    const sx = Math.round(level.flagX - camera);
    if (sx < -50 || sx > canvas.width + 50) return;

    ctx.fillStyle = "#c7c7c7";
    ctx.fillRect(sx + TILE / 2 - 3, level.flagTopY, 6, level.flagBottomY - level.flagTopY);

    ctx.beginPath();
    ctx.arc(sx + TILE / 2, level.flagTopY, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd93d";
    ctx.fill();

    const flagY = player && player.winPose ? level.flagTopY + 10 : level.flagTopY + 14;
    ctx.fillStyle = state.status === "win" ? "#2fae3a" : "#ff5252";
    ctx.beginPath();
    ctx.moveTo(sx + TILE / 2 + 3, flagY);
    ctx.lineTo(sx + TILE / 2 + 34, flagY + 10);
    ctx.lineTo(sx + TILE / 2 + 3, flagY + 20);
    ctx.closePath();
    ctx.fill();

    // Bayrak direği dibindeki kale bloğu
    ctx.fillStyle = "#8a8a8a";
    ctx.fillRect(sx - 10, level.flagBottomY, TILE + 20, canvas.height - level.flagBottomY);
  }

  function draw() {
    drawBackground();

    for (const solid of level.solids) drawSolid(solid);
    drawFlag();

    for (const coin of coins) coin.draw(ctx, camera);
    for (const enemy of enemies) {
      if (enemy.isFinished) continue;
      enemy.draw(ctx, camera);
    }
    if (player) player.draw(ctx, camera);
  }

  let lastTime = null;
  function loop(timestamp) {
    if (lastTime === null) lastTime = timestamp;
    let dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    dt = Math.min(dt, 1 / 30); // sekme değişimi gibi büyük atlamaları sınırla

    update(dt);
    draw();

    requestAnimationFrame(loop);
  }

  // İlk kurulum: overlay'in arkasında boş görünmemesi için dünyayı hazırla
  setupWorld();
  updateHud();
  showOverlay(
    "SÜPER KARDEŞLER",
    "Ok tuşları veya A/D ile yürü, Yukarı Ok / W / Boşluk ile zıpla.<br />" +
      "Düşmanların üstüne basarak onları yen, coinleri topla ve bayrağa ulaş!",
    "BAŞLAT"
  );

  requestAnimationFrame(loop);
})();
