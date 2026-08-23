// Oyuncu karakteri: hareket, zıplama, yerçekimi ve katı nesnelerle çarpışma.

const PLAYER_WIDTH = 30;
const PLAYER_HEIGHT = 44;
const MOVE_SPEED = 240; // px/s
const JUMP_VELOCITY = -660; // px/s
const GRAVITY = 1500; // px/s^2
const MAX_FALL_SPEED = 900;
const INVULNERABLE_TIME = 1.2; // saniye, hasar sonrası dokunulmazlık
const SPAWN_GRACE_TIME = 1.0; // saniye, doğduktan/yeniden doğduktan hemen sonraki dokunulmazlık

class Player {
  constructor(x, y) {
    this.startX = x;
    this.startY = y;
    this.reset();
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.w = PLAYER_WIDTH;
    this.h = PLAYER_HEIGHT;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.facing = 1; // 1 = sağ, -1 = sol
    this.invulnerable = SPAWN_GRACE_TIME;
    this.dead = false;
    this.walkTime = 0;
    this.winPose = false;
    this.knockbackTimer = 0;
  }

  get bounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  update(dt, solids, worldWidthPx) {
    if (this.dead || this.winPose) {
      // Ölüm animasyonu: yukarı zıplayıp ekrandan düşer
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      return;
    }

    if (this.invulnerable > 0) this.invulnerable = Math.max(0, this.invulnerable - dt);

    // --- Yatay hareket ---
    if (this.knockbackTimer > 0) {
      this.knockbackTimer = Math.max(0, this.knockbackTimer - dt);
    } else {
      let moveDir = 0;
      if (Input.isDown("left")) moveDir -= 1;
      if (Input.isDown("right")) moveDir += 1;

      this.vx = moveDir * MOVE_SPEED;
      if (moveDir !== 0) this.facing = moveDir;

      if (moveDir !== 0) this.walkTime += dt;
      else this.walkTime = 0;
    }

    // --- Zıplama ---
    if (Input.wasJustPressed("jump") && this.onGround) {
      this.vy = JUMP_VELOCITY;
      this.onGround = false;
    }

    // --- Yerçekimi ---
    this.vy += GRAVITY * dt;
    if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;

    // X ekseninde hareket ettir ve çarpışmaları çöz
    this.x += this.vx * dt;
    this.x = Math.max(0, Math.min(this.x, worldWidthPx - this.w));
    this.resolveAxisCollisions(solids, "x");

    // Y ekseninde hareket ettir ve çarpışmaları çöz
    this.onGround = false;
    this.y += this.vy * dt;
    this.resolveAxisCollisions(solids, "y");
  }

  resolveAxisCollisions(solids, axis) {
    for (const solid of solids) {
      if (!aabbIntersect(this.bounds, solid)) continue;

      if (axis === "x") {
        if (this.vx > 0) this.x = solid.x - this.w;
        else if (this.vx < 0) this.x = solid.x + solid.w;
        this.vx = 0;
      } else {
        if (this.vy > 0) {
          this.y = solid.y - this.h;
          this.onGround = true;
        } else if (this.vy < 0) {
          this.y = solid.y + solid.h;
        }
        this.vy = 0;
      }
    }
  }

  takeDamage() {
    if (this.invulnerable > 0 || this.dead) return false;
    this.invulnerable = INVULNERABLE_TIME;
    this.knockbackTimer = 0.35;
    return true;
  }

  kill() {
    this.dead = true;
    this.vy = -500;
    this.vx = 0;
  }

  triggerWin() {
    this.winPose = true;
    this.vy = -300;
  }

  draw(ctx, cameraX) {
    const screenX = Math.round(this.x - cameraX);
    const screenY = Math.round(this.y);

    // Hasar aldıktan sonra yanıp sönme efekti
    if (this.invulnerable > 0 && Math.floor(this.invulnerable * 12) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(screenX + this.w / 2, screenY + this.h / 2);
    ctx.scale(this.facing, 1);

    const bob = this.onGround && this.vx !== 0 ? Math.sin(this.walkTime * 14) * 2 : 0;

    // Bacaklar (mavi tulum pantolonu)
    ctx.fillStyle = "#2a5fd6";
    ctx.fillRect(-this.w / 2 + 4, this.h / 2 - 16 + bob, 8, 16);
    ctx.fillRect(this.w / 2 - 12, this.h / 2 - 16 - bob, 8, 16);

    // Gövde (mavi tulum)
    ctx.fillStyle = "#3a6df0";
    ctx.fillRect(-this.w / 2 + 2, -2, this.w - 4, this.h / 2);

    // Kollar / eldiven
    ctx.fillStyle = "#f4c28a";
    ctx.fillRect(-this.w / 2 - 3, 0, 6, 12);
    ctx.fillRect(this.w / 2 - 3, 0, 6, 12);

    // Gömlek (kırmızı) görünen kısım
    ctx.fillStyle = "#e5342b";
    ctx.fillRect(-this.w / 2 + 2, -this.h / 2 + 14, this.w - 4, 10);

    // Yüz
    ctx.fillStyle = "#f4c28a";
    ctx.fillRect(-this.w / 2 + 4, -this.h / 2 + 6, this.w - 8, 12);

    // Şapka (kırmızı)
    ctx.fillStyle = "#e5342b";
    ctx.fillRect(-this.w / 2 + 2, -this.h / 2 - 2, this.w - 4, 8);
    ctx.fillRect(2, -this.h / 2 + 2, this.w / 2, 5);

    // Bıyık
    ctx.fillStyle = "#4a2c17";
    ctx.fillRect(-2, -this.h / 2 + 14, 8, 3);

    ctx.restore();
  }
}

function aabbIntersect(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
