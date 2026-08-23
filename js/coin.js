// Toplanabilir coin: hafifçe yukarı-aşağı süzülür, oyuncuya değince skor kazandırır.

const COIN_SIZE = 22;

class Coin {
  constructor(x, y) {
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.w = COIN_SIZE;
    this.h = COIN_SIZE;
    this.collected = false;
    this.time = Math.random() * Math.PI * 2;
  }

  get bounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  update(dt) {
    if (this.collected) return;
    this.time += dt * 3;
    this.y = this.baseY + Math.sin(this.time) * 4;
  }

  collect() {
    this.collected = true;
  }

  draw(ctx, cameraX) {
    if (this.collected) return;
    const screenX = Math.round(this.x - cameraX);
    const screenY = Math.round(this.y);

    // Dönme efekti: yatayda genişliği periyodik değiştirerek 3D dönme hissi verir
    const squish = Math.abs(Math.cos(this.time * 1.2));

    ctx.save();
    ctx.translate(screenX + this.w / 2, screenY + this.h / 2);
    ctx.scale(Math.max(0.15, squish), 1);

    ctx.fillStyle = "#ffd93d";
    ctx.beginPath();
    ctx.arc(0, 0, this.w / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#c99a1f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.w / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#c99a1f";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$", 0, 1);

    ctx.restore();
  }
}
