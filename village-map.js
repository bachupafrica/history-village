// 고양이 마을 지도 데이터 (그림 없이 순수 계산만: 테스트에서도 불러 씀)
export const T = 16;            // 타일 한 칸 = 16px
export const MW = 56, MH = 40;  // 지도 크기(칸)
export const G = { GRASS: 0, DIRT: 1, WATER: 2, DECK: 3, FIELD: 4, GARDEN: 5 };

// 이웃 자리 (게임 목록 순서대로 배정). x,y = 이웃이 서는 칸
export const SPOTS = [
  { x: 6, y: 18, face: "down" },   // 서쪽 모닥불
  { x: 13, y: 13, face: "left" },  // 북서쪽 꽃밭 옆 집
  { x: 30, y: 5, face: "down" },   // 북쪽 언덕 광장
  { x: 23, y: 26, face: "left" },  // 해바라기 밭
  { x: 38, y: 9, face: "down" },   // 연못 나무 데크
  { x: 47, y: 23, face: "down" },  // 동남쪽 집
  { x: 16, y: 33, face: "right" }, // 남서쪽 작은 연못 (예비)
  { x: 41, y: 31, face: "left" },  // 남동쪽 숲길 (예비)
];
export const START = { x: 37, y: 13 };

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildVillage(neighborCount = SPOTS.length) {
  const R = rng(7733);
  const grid = () => Array.from({ length: MH }, () => new Uint8Array(MW));
  const ground = grid(), block = grid(), keep = grid(); // keep: 무작위 소품 금지 칸
  const objects = [], decor = [];
  const inside = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
  const rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y)) fn(x, y); };
  const paint = (x0, y0, x1, y1, t) => rect(x0, y0, x1, y1, (x, y) => { ground[y][x] = t; block[y][x] = 0; keep[y][x] = 1; });
  const ellipse = (cx, cy, rx, ry) => rect(Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(cx + rx), Math.ceil(cy + ry), (x, y) => {
    if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) { ground[y][x] = G.WATER; block[y][x] = 1; keep[y][x] = 1; }
  });
  const put = (type, x, y, w = 1, h = 1, extra = {}) => {
    objects.push({ type, x, y, w, h, ...extra });
    rect(x, y, x + w - 1, y + h - 1, (a, b) => { block[b][a] = 1; keep[b][a] = 1; });
  };
  const near = (x, y, r) => { for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) if (inside(a, b) && keep[b][a]) return true; return false; };

  // 1) 연못
  ellipse(43, 8.5, 8, 4.6);
  ellipse(7, 33, 3.8, 2.7);
  // 2) 흙길과 광장
  paint(3, 20, 52, 21, G.DIRT);          // 동서 큰길
  paint(27, 4, 28, 35, G.DIRT);          // 남북 큰길
  paint(23, 17, 32, 23, G.DIRT);         // 가운데 광장
  paint(24, 4, 32, 6, G.DIRT);           // 북쪽 광장
  paint(11, 11, 12, 19, G.DIRT);         // 북서 갈래길
  paint(21, 22, 22, 29, G.DIRT);         // 해바라기 밭 길
  paint(37, 14, 38, 19, G.DIRT);         // 연못 가는 길
  paint(45, 22, 46, 30, G.DIRT);         // 동남 갈래길
  paint(12, 33, 26, 34, G.DIRT);         // 남서 작은 길
  paint(29, 30, 44, 31, G.DIRT);         // 남동 숲길
  paint(4, 17, 9, 19, G.DIRT);           // 모닥불 터
  // 3) 나무 데크(연못 위)
  paint(37, 8, 38, 13, G.DECK);
  paint(35, 7, 40, 8, G.DECK);
  paint(9, 33, 11, 34, G.DECK);          // 작은 연못 낚시터
  // 4) 울타리 꽃밭 (북서)
  paint(4, 5, 10, 10, G.GARDEN);
  for (let x = 4; x <= 10; x++) { put("fence", x, 4, 1, 1, { dir: "h" }); if (x !== 7) put("fence", x, 11, 1, 1, { dir: "h" }); }
  for (let y = 5; y <= 10; y++) { put("fence", 3, y, 1, 1, { dir: "v" }); put("fence", 11, y, 1, 1, { dir: "v" }); }
  put("fence", 3, 4, 1, 1, { dir: "c" }); put("fence", 11, 4, 1, 1, { dir: "c" });
  put("fence", 3, 11, 1, 1, { dir: "c" }); put("fence", 11, 11, 1, 1, { dir: "c" });
  paint(7, 11, 7, 11, G.DIRT); block[11][7] = 0;
  // 5) 해바라기 밭 (남쪽)
  paint(13, 25, 20, 30, G.FIELD);
  for (let x = 13; x <= 20; x++) put("sunflower", x, 24);
  for (let y = 25; y <= 30; y++) put("fence", 12, y, 1, 1, { dir: "v" });
  for (let x = 12; x <= 20; x++) put("fence", x, 31, 1, 1, { dir: x === 12 ? "c" : "h" });
  // 6) 집·우물·모닥불·바위
  put("house", 14, 9, 3, 2, { roof: 0 });
  put("house", 24, 8, 3, 2, { roof: 1 });
  put("house", 48, 26, 3, 2, { roof: 2 });
  put("house", 31, 25, 3, 2, { roof: 0 });
  put("well", 30, 18, 2, 2);
  put("campfire", 8, 17);
  put("rock", 4, 17); put("rock", 9, 19, 1, 1, { v: 1 });
  put("stump", 5, 19);
  put("sign", 26, 19);
  put("lamp", 33, 19); put("lamp", 22, 19);

  // 7) 이웃 자리 확보
  const spots = SPOTS.slice(0, neighborCount);
  for (const s of spots) { rect(s.x - 1, s.y - 1, s.x + 1, s.y + 1, (x, y) => { keep[y][x] = 1; }); block[s.y][s.x] = 1; }
  rect(START.x - 1, START.y - 1, START.x + 1, START.y + 1, (x, y) => { keep[y][x] = 1; });

  // 8) 가장자리 숲 (지나갈 수 없음)
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const edge = Math.min(x, y, MW - 1 - x, MH - 1 - y);
    if (edge < 3) {
      block[y][x] = 1;
      if (!objects.some(o => Math.abs(o.x - x) < 2 && o.y === y && o.type === "tree") && R() < 0.62)
        objects.push({ type: "tree", x, y, w: 1, h: 1, v: R() < 0.3 ? 1 : 0, edge: true });
      keep[y][x] = 1;
    }
  }
  // 9) 안쪽에 나무·덤불·바위 흩뿌리기 (빽빽하게, 길은 막지 않게)
  // 4x4칸 단위로 '숲 덩어리'와 '빈터'를 정해 나무가 모여 자라게 함
  const grove = Array.from({ length: Math.ceil(MH / 4) }, () => Array.from({ length: Math.ceil(MW / 4) }, () => R()));
  const tree = (x, y) => objects.some(o => o.type === "tree" && Math.abs(o.x - x) + Math.abs(o.y - y) < 2);
  for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) {
    if (keep[y][x] || ground[y][x] !== G.GRASS) continue;
    const dense = grove[y >> 2][x >> 2] > 0.55, r = R();
    const pTree = dense ? 0.42 : 0.08;
    if (r < pTree && !near(x, y, 1) && !tree(x, y)) { objects.push({ type: "tree", x, y, w: 1, h: 1, v: R() < 0.35 ? 1 : 0 }); block[y][x] = 1; }
    else if (r < pTree + 0.07 && !near(x, y, 0)) { objects.push({ type: "bush", x, y, w: 1, h: 1, v: R() < 0.5 ? 1 : 0 }); block[y][x] = 1; }
    else if (r < pTree + 0.09 && !near(x, y, 0)) { objects.push({ type: "rock", x, y, w: 1, h: 1, v: R() < 0.5 ? 1 : 0 }); block[y][x] = 1; }
  }
  // 10) 바닥 장식: 꽃·풀잎·수련
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const g = ground[y][x];
    if (g === G.GRASS) {
      if (R() < 0.3) decor.push({ type: "flower", x, y, c: Math.floor(R() * 4), ox: 2 + Math.floor(R() * 10), oy: 2 + Math.floor(R() * 10) });
      if (R() < 0.45) decor.push({ type: "tuft", x, y, ox: Math.floor(R() * 12), oy: Math.floor(R() * 12) });
    } else if (g === G.WATER) {
      const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a, y + b) && ground[y + b][x + a] !== G.WATER);
      if (!shore && R() < 0.22) decor.push({ type: "lily", x, y, ox: 2 + Math.floor(R() * 6), oy: 2 + Math.floor(R() * 6), bloom: R() < 0.35 });
    }
  }
  objects.sort((a, b) => (a.y + a.h) - (b.y + b.h));
  return { ground, block, objects, decor, spots, start: START };
}

// 칸 단위 길찾기(4방향 BFS). 목표에 갈 수 없으면 '갈 수 있는 칸 중 목표에 가장 가까운 칸'으로 간다.
export function findPath(block, sx, sy, tx, ty) {
  const H = block.length, W = block[0].length, ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !block[y][x];
  const prev = new Int32Array(W * H).fill(-1), q = [sy * W + sx]; prev[sy * W + sx] = sy * W + sx;
  let goal = -1, best = sy * W + sx, bd = (sx - tx) ** 2 + (sy - ty) ** 2;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % W, y = (c / W) | 0;
    if (x === tx && y === ty) { goal = c; break; }
    const d = (x - tx) ** 2 + (y - ty) ** 2;
    if (d < bd) { bd = d; best = c; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + a, ny = y + b, n = ny * W + nx;
      if (ok(nx, ny) && prev[n] < 0) { prev[n] = c; q.push(n); }
    }
  }
  if (goal < 0) goal = best;
  if (goal === sy * W + sx) return [];
  const path = []; for (let c = goal; c !== sy * W + sx; c = prev[c]) path.push([c % W, (c / W) | 0]);
  return path.reverse();
}
