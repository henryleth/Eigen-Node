// Seviye tanımı: zemin, platformlar, borular, coin'ler, düşman başlangıç
// noktaları ve bitiş bayrağını içeren basit bir tile (kare) tabanlı dünya.

const TILE = 40;
const LEVEL_COLS = 70;
const LEVEL_ROWS = 14; // 14 * 40 = 560px -> canvas yüksekliğiyle eşleşir
const GROUND_ROW = 12; // zeminin üst satırı (12 ve 13. satırlar zemin)

// Oyuncunun düşüp öleceği çukurlar (kolon aralıkları, [başlangıç, bitiş] dahil)
const PITS = [
  [14, 16],
  [30, 32],
  [48, 50],
];

// Havada duran tuğla platformlar: {row, col, width}
// Not: zemin y=480px olduğundan, tek zıplamayla ~140px yükseğe kadar
// (yaklaşık row9) doğrudan ulaşılabilir. Daha yüksek satırlar (row8/7/6)
// bu yüzden zeminden değil, komşu bir platform/borudan basamak basamak
// tırmanılacak şekilde yerleştirilmiştir.
const PLATFORMS = [
  { row: 9, col: 6, width: 3 },
  { row: 9, col: 19, width: 4 },
  { row: 10, col: 27, width: 2 },
  { row: 9, col: 38, width: 4 },
  { row: 10, col: 44, width: 3 },
  { row: 9, col: 56, width: 4 },
  { row: 10, col: 61, width: 3 },
];

// Borular (yeşil, katı engeller): {col, height} - zeminden yükseklik (tile cinsinden)
// Platform kolon aralıklarıyla çakışmayacak şekilde, zemin yolunun üzerine
// bağımsız engeller olarak yerleştirilmiştir.
const PIPES = [
  { col: 11, height: 2 },
  { col: 24, height: 3 },
  { col: 35, height: 2 },
  { col: 53, height: 3 },
  { col: 65, height: 2 },
];

// Coin konumları (col, row) - tile koordinatlarında. Her küme, altındaki
// platformun/zeminin en fazla ~120px (3 tile) üzerinde olacak şekilde
// hesaplanmıştır, böylece tek zıplamayla ulaşılabilirler.
const COIN_SPOTS = [
  [5, 10], [7, 10],
  [6, 7], [7, 7], [8, 7],
  [19, 6], [20, 6], [21, 6], [22, 6],
  [27, 8], [28, 8],
  [38, 7], [39, 7], [40, 7], [41, 7],
  [44, 8], [45, 8], [46, 8],
  [56, 7], [57, 7], [58, 7], [59, 7],
  [57, 6], [58, 6],
  [61, 8], [62, 8], [63, 8],
  [55, 10],
];

// Düşman başlangıç konumları (col, zeminRow'a göre "row" değeri o kolonun
// zemin/platform yüksekliğine göre otomatik hesaplanır)
const ENEMY_SPOTS = [
  { col: 4 },
  { col: 10 },
  { col: 20, onPlatform: true, platformIndex: 1 },
  { col: 26 },
  { col: 39, onPlatform: true, platformIndex: 3 },
  { col: 45 },
  { col: 52 },
  { col: 57, onPlatform: true, platformIndex: 5 },
  { col: 62 },
];

const FLAG_COL = 67;
const LEVEL_WIDTH_PX = LEVEL_COLS * TILE;
const LEVEL_HEIGHT_PX = LEVEL_ROWS * TILE;

function isPit(col) {
  return PITS.some(([start, end]) => col >= start && col <= end);
}

// Verilen kolonu içeren çukursuz zemin bölümünün [başlangıç, bitiş] kolon
// aralığını döndürür. Düşmanların devriye sınırlarını hesaplamak için kullanılır.
function getGroundSegmentBounds(col) {
  let start = col;
  while (start > 0 && !isPit(start - 1)) start--;
  let end = col;
  while (end < LEVEL_COLS - 1 && !isPit(end + 1)) end++;
  return [start, end];
}

// Bir kolonda zeminin dünya Y koordinatını döndürür (çukursa null).
function groundTopY(col) {
  if (isPit(col)) return null;
  return GROUND_ROW * TILE;
}

function buildSolids() {
  const solids = [];

  // Zemin blokları
  for (let col = 0; col < LEVEL_COLS; col++) {
    if (isPit(col)) continue;
    solids.push({ x: col * TILE, y: GROUND_ROW * TILE, w: TILE, h: TILE * 2, type: "ground" });
  }

  // Platformlar
  for (const p of PLATFORMS) {
    solids.push({ x: p.col * TILE, y: p.row * TILE, w: p.width * TILE, h: TILE, type: "platform" });
  }

  // Borular
  for (const pipe of PIPES) {
    const top = GROUND_ROW - pipe.height;
    solids.push({ x: pipe.col * TILE, y: top * TILE, w: TILE * 1.5, h: pipe.height * TILE, type: "pipe" });
  }

  return solids;
}

function buildLevel() {
  return {
    widthPx: LEVEL_WIDTH_PX,
    heightPx: LEVEL_HEIGHT_PX,
    solids: buildSolids(),
    flagX: FLAG_COL * TILE,
    flagTopY: 2 * TILE,
    flagBottomY: GROUND_ROW * TILE,
    playerStart: { x: 2 * TILE, y: (GROUND_ROW - 2) * TILE },
  };
}

function platformTopY(index) {
  return PLATFORMS[index].row * TILE;
}
