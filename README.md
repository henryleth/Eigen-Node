# Süper Kardeşler - Platform Oyunu

Tarayıcıda çalışan, hiçbir bağımlılık gerektirmeyen basit bir Super Mario tarzı 2D platform oyunu. Saf HTML5 Canvas ve vanilla JavaScript ile yazılmıştır.

## Nasıl Oynanır

1. `index.html` dosyasını doğrudan bir tarayıcıda açabilir **veya** proje klasöründe basit bir statik sunucu çalıştırabilirsiniz:

   ```bash
   npx serve .
   # veya
   python3 -m http.server 8000
   ```

2. Ardından tarayıcıda açılan sayfada **BAŞLAT** butonuna tıklayın.

## Kontroller

| Tuş | Aksiyon |
| --- | --- |
| `←` / `A` | Sola yürü |
| `→` / `D` | Sağa yürü |
| `↑` / `W` / `Boşluk` | Zıpla |
| `R` | Oyunu yeniden başlat |

## Oyun Mekanikleri

- Düşmanların (goomba) üzerine zıplayarak onları yenebilirsiniz; yandan temas ederseniz can kaybedersiniz.
- Coinleri toplayarak skor kazanın.
- Çukurlara düşmek can kaybettirir.
- Seviyenin sonundaki bayrağa ulaşınca oyunu kazanırsınız.
- 3 canınız var; canlarınız biterse oyun biter ve yeniden başlatabilirsiniz.

## Proje Yapısı

- `index.html` — Sayfa iskeleti, canvas ve HUD
- `style.css` — Görsel stil
- `js/input.js` — Klavye giriş yönetimi
- `js/level.js` — Seviye/tile verisi (zemin, platformlar, borular, coin ve düşman konumları, bayrak)
- `js/player.js` — Oyuncu fiziği, çarpışma ve çizim
- `js/enemy.js` — Düşman (goomba) davranışı ve çizim
- `js/coin.js` — Coin animasyonu ve toplama mantığı
- `js/main.js` — Oyun döngüsü, durum makinesi (başlangıç/oynanış/kazandın/kaybettin), kamera ve arka plan çizimi
