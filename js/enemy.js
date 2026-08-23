// Goomba tarzı düşman: devriye gezer, üstüne basılınca yok olur,
// yandan/alttan temas edilirse oyuncuya hasar verir.

const ENEMY_WIDTH = 32;
const ENEMY_HEIGHT = 30;
const ENEMY_SPEED = 60; // px/s
const ENEMY_GRAVITY = 1500;

class Enemy {
  constructor(x, y, patrolMinX, patrolMaxX) {
    this.x = x;
    this.y = y;
    this.w = ENEMY_WIDTH;
    this.h = ENEMY_HEIGHT;
    this.vx = -ENEMY_SPEED;
    this.vy = 0;
    this.patrolMinX = patrolMinX;
    this.patrolMaxX = patrolMaxX;
    this.alive = true;
    this.squashTime = 0;
    this.walkTime = Math.random() * 10;
  }

  get bounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  update(dt, solids) {
    if (!this.alive) {
      this.squashTime += dt;
      return;
    }

    this.walkTime += dt;

    // Devriye sınırlarına ulaşınca yön değiştir
    if (this.x <= this.patrolMinX) {
      this.x = this.patrolMinX;
      this.vx = ENEMY_SPEED;
    } else if (this.x + this.w >= this.patrolMaxX) {
      this.x = this.patrolMaxX - this.w;
      this.vx = -ENEMY_SPEED;
    }

    this.vy += ENEMY_GRAVITY * dt;
    if (this.vy > 900) this.vy = 900;

    this.x += this.vx * dt;
    for (const solid of solids) {
      if (!aabbIntersect(this.bounds, solid)) continue;
      if (this.vx > 0) this.x = solid.x - this.w;
      else if (this.vx < 0) this.x = solid.x + solid.w;
      this.vx *= -1;
    }

    this.y += this.vy * dt;
    let onGround = false;
    for (const solid of solids) {
      if (!aabbIntersect(this.bounds, solid)) continue;
      if (this.vy > 0) {
        this.y = solid.y - this.h;
        onGround = true;
      } else if (this.vy < 0) {
        this.y = solid.y + solid.h;
      }
      this.vy = 0;
    }
    this._onGround = onGround;
  }

  squash() {
    this.alive = false;
    this.squashTime = 0;
  }

  get isFinished() {
    // Ezildikten belli bir süre sonra sahneden tamamen kaldırılır
    return !this.alive && this.squashTime > 0.4;
  }

  draw(ctx, cameraX) {
    const screenX = Math.round(this.x - cameraX);
    const screenY = Math.round(this.y);

    ctx.save();
    if (!this.alive) {
      // Ezilme animasyonu: yassılaşır ve solar
      const squashRatio = Math.min(1, this.squashTime / 0.4);
      ctx.globalAlpha = 1 - squashRatio;
      ctx.translate(screenX + this.w / 2, screenY + this.h);
      ctx.scale(1 + squashRatio * 0.4, 1 - squashRatio * 0.8);
      this.drawBody(ctx);
      ctx.restore();
      return;
    }

    const wobble = Math.sin(this.walkTime * 10) * 2;
    ctx.translate(screenX + this.w / 2, screenY + this.h / 2 + wobble * 0.2);
    this.drawBody(ctx);
    ctx.restore();
  }

  drawBody(ctx) {
    const w = this.w;
    const h = this.h;

    // Gövde (kahverengi mantar şekli)
    ctx.fillStyle = "#8b5a2b";
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ayaklar
    ctx.fillStyle = "#4a2c17";
    ctx.fillRect(-w / 2 + 2, h / 2 - 6, 10, 8);
    ctx.fillRect(w / 2 - 12, h / 2 - 6, 10, 8);

    // Kaşlar (öfkeli)
    ctx.fillStyle = "#2a1608";
    ctx.fillRect(-w / 2 + 5, -6, 9, 3);
    ctx.fillRect(w / 2 - 14, -6, 9, 3);

    // Gözler
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(-6, -2, 5, 0, Math.PI * 2);
    ctx.arc(6, -2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(-6, 0, 2.2, 0, Math.PI * 2);
    ctx.arc(6, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
