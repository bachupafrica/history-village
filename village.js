// 역사 마을 — 픽셀 그림 생성, 이동, 미니맵, 이웃 사람들과 대화
// 모든 그림은 이 파일 안에서 코드로 직접 그립니다(외부 이미지 없음).
import { T, MW, MH, G, buildVillage, findPath } from "./village-map.js";

/* ---------- 팔레트 (따뜻한 자연색 제한 팔레트) ---------- */
const C = {
  grass: "#6ab04c", grassL: "#7cc35b", grassD: "#559b3e", grassDD: "#3f7f32",
  leaf: "#3f8a46", leafL: "#5aa85a", leafH: "#8fd16a", leafD: "#2f6b3a", leafO: "#24502c",
  dirt: "#e2c48e", dirtD: "#c9a56b", dirtL: "#f0d9a8",
  water: "#3fb0b4", waterD: "#2a8a92", waterL: "#8fe0d8",
  wood: "#b07a45", woodD: "#7a4b2a", woodL: "#d29a5e", bark: "#5a3620",
  cream: "#f4e4c4", stone: "#9aa3a8", stoneD: "#6f7a80",
  red: "#c8553d", redD: "#94392a", yellow: "#f2c14e", orange: "#e8833a", pink: "#f28aa8", purple: "#a98be0",
  navy: "#1f2a44", white: "#fffaf0", soil: "#9c6b3c", soilD: "#7f5530",
};

/* ---------- 작은 도구 ---------- */
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
function blobs(g, list, w, h, paint) {
  // list: [cx,cy,r] 원 여러 개를 합친 모양 — paint(x,y,{inner,outline,light}) 로 색을 정함
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let inner = false, outer = false, light = false;
    for (const [cx, cy, r] of list) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d <= r) inner = true;
      if (d <= r + 1) outer = true;
      if (Math.hypot(x + 0.5 - (cx - 2.5), y + 0.5 - (cy - 3)) <= r - 2.5) light = true;
    }
    if (outer) { const col = paint(x, y, inner, light); if (col) px(g, col, x, y); }
  }
}
function shadow(g, cx, cy, rx, ry, a = 0.22) {
  g.fillStyle = `rgba(30,40,20,${a})`;
  for (let y = -ry; y <= ry; y++) { const half = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2)); g.fillRect(cx - half, cy + y, half * 2, 1); }
}

/* ---------- 소품 그림 (한 번만 만들어 재사용) ---------- */
function makeSprites() {
  const S = {};
  // 둥근 나무
  S.tree0 = (() => {
    const c = cv(40, 50), g = c.getContext("2d");
    shadow(g, 20, 46, 13, 3);
    px(g, C.woodD, 17, 30, 6, 16); px(g, "#8a5a33", 17, 30, 2, 16); px(g, C.bark, 21, 30, 2, 16);
    px(g, C.bark, 15, 44, 2, 2); px(g, C.bark, 23, 44, 2, 2);
    blobs(g, [[20, 15, 12], [11, 22, 8.5], [29, 22, 8.5], [20, 27, 9]], 40, 40, (x, y, inn, light) => {
      if (!inn) return C.leafO;
      const n = hash(x, y, 3);
      if (light) return n < 0.12 ? C.leafH : C.leafL;
      return y > 24 && n < 0.3 ? C.leafD : C.leaf;
    });
    return c;
  })();
  // 뾰족한 나무
  S.tree1 = (() => {
    const c = cv(40, 50), g = c.getContext("2d");
    shadow(g, 20, 46, 11, 3);
    px(g, C.woodD, 18, 36, 4, 10); px(g, C.bark, 20, 36, 2, 10);
    const layers = [[4, 12], [12, 16], [20, 19], [28, 22]];
    for (const [top, half] of layers) for (let y = 0; y < 12; y++) {
      const w = Math.round((half * (y + 1)) / 12);
      for (let x = 20 - w; x < 20 + w; x++) {
        const edge = x === 20 - w || x === 20 + w - 1 || y === 11;
        px(g, edge ? C.leafO : x < 20 - w / 3 ? C.leafL : hash(x, top + y, 5) < 0.2 ? C.leafD : C.leaf, x, top + y);
      }
    }
    return c;
  })();
  // 덤불
  for (const v of [0, 1]) S["bush" + v] = (() => {
    const c = cv(22, 18), g = c.getContext("2d");
    shadow(g, 11, 15, 9, 2);
    blobs(g, [[11, 9, 6], [5.5, 11, 4.5], [16.5, 11, 4.5]], 22, 17, (x, y, inn, light) => {
      if (!inn) return C.leafO;
      if (v && hash(x, y, 9) < 0.08) return C.red;
      return light ? (hash(x, y, 4) < 0.15 ? C.leafH : C.leafL) : C.leaf;
    });
    return c;
  })();
  // 바위
  for (const v of [0, 1]) S["rock" + v] = (() => {
    const c = cv(18, 14), g = c.getContext("2d");
    shadow(g, 9, 11, 8, 2);
    blobs(g, [[9, 7.5, 5.5], [5, 9, 3.5], [13, 9, 3.5]], 18, 13, (x, y, inn, light) => {
      if (!inn) return "#4b5358";
      if (v && y < 7 && hash(x, y, 2) < 0.45) return C.leafL;
      return light ? "#c3c9cc" : y > 9 ? C.stoneD : C.stone;
    });
    return c;
  })();
  // 해바라기
  S.sunflower = (() => {
    const c = cv(16, 34), g = c.getContext("2d");
    shadow(g, 8, 31, 5, 2);
    px(g, C.leafD, 7, 12, 2, 20); px(g, C.leaf, 7, 12, 1, 20);
    px(g, C.leafL, 3, 21, 4, 2); px(g, C.leaf, 4, 22, 3, 1);
    px(g, C.leafL, 9, 25, 4, 2); px(g, C.leaf, 9, 26, 3, 1);
    blobs(g, [[8, 8, 6]], 16, 16, (x, y, inn) => (inn ? C.yellow : "#c98a1a"));
    blobs(g, [[8, 8, 2.6]], 16, 16, (x, y, inn) => (inn ? (hash(x, y) < 0.3 ? C.woodD : C.bark) : null));
    return c;
  })();
  // 울타리
  const post = (g, x, y, h) => { px(g, C.woodD, x - 1, y - 1, 5, h + 2); px(g, C.cream, x, y, 3, h); px(g, "#d8bf92", x + 2, y, 1, h); };
  S.fence_h = (() => { const c = cv(16, 20), g = c.getContext("2d");
    px(g, C.woodD, 0, 6, 16, 4); px(g, C.cream, 0, 7, 16, 2); px(g, C.woodD, 0, 12, 16, 4); px(g, C.cream, 0, 13, 16, 2);
    post(g, 1, 4, 14); shadow(g, 8, 18, 7, 1, 0.15); return c; })();
  S.fence_v = (() => { const c = cv(16, 20), g = c.getContext("2d");
    px(g, C.woodD, 6, 0, 4, 18); px(g, C.cream, 7, 0, 2, 18); post(g, 6, 6, 11); return c; })();
  S.fence_c = (() => { const c = cv(16, 20), g = c.getContext("2d"); post(g, 6, 4, 14); return c; })();
  // 집 (지붕 3종)
  const ROOFS = [[C.red, C.redD, "#df7a5f"], ["#58719a", "#3c5276", "#7c95bb"], ["#d9a441", "#a9782a", "#ecc56b"]];
  ROOFS.forEach(([r, rd, rl], i) => {
    const c = cv(52, 60), g = c.getContext("2d");
    shadow(g, 26, 56, 24, 3);
    px(g, C.woodD, 3, 30, 46, 27); px(g, C.cream, 4, 31, 44, 25);
    px(g, "#e3cfa6", 4, 50, 44, 6);
    px(g, C.wood, 4, 31, 3, 25); px(g, C.wood, 45, 31, 3, 25);
    px(g, C.woodD, 21, 40, 10, 16); px(g, C.wood, 22, 41, 8, 15); px(g, C.woodL, 22, 41, 1, 15); px(g, C.yellow, 28, 48, 1, 2);
    for (const wx of [9, 35]) { px(g, C.woodD, wx, 38, 9, 9); px(g, "#8fc9e0", wx + 1, 39, 7, 7); px(g, C.woodD, wx + 4, 39, 1, 7); px(g, C.woodD, wx + 1, 42, 7, 1); px(g, C.white, wx + 1, 39, 2, 1); }
    for (let y = 4; y < 34; y++) {
      const inset = Math.round((33 - y) * 0.22);
      for (let x = inset; x < 52 - inset; x++) {
        let col = (y - 4) % 5 === 4 ? rd : (x + ((y / 5) | 0) * 3) % 8 === 0 ? rd : r;
        if (y === 4 || x === inset || x === 51 - inset) col = rd;
        if (y === 5) col = rl;
        if (y >= 32) col = rd;
        px(g, col, x, y);
      }
    }
    px(g, C.stoneD, 37, 0, 6, 9); px(g, C.stone, 38, 0, 4, 8);
    S["house" + i] = c;
  });
  // 우물
  S.well = (() => {
    const c = cv(34, 44), g = c.getContext("2d");
    shadow(g, 17, 40, 15, 3);
    px(g, C.woodD, 5, 8, 3, 22); px(g, C.woodD, 26, 8, 3, 22); px(g, C.wood, 6, 8, 1, 22); px(g, C.wood, 27, 8, 1, 22);
    for (let y = 0; y < 9; y++) { const w = 4 + y * 2; px(g, y === 8 ? C.redD : y % 3 === 2 ? C.redD : C.red, 17 - w, y + 2, w * 2, 1); }
    px(g, C.bark, 8, 13, 18, 2); px(g, "#d8bf92", 16, 15, 1, 8); px(g, C.wood, 14, 22, 5, 4); px(g, C.woodD, 14, 22, 5, 1);
    px(g, "#4b5358", 2, 26, 30, 15); px(g, C.stone, 3, 27, 28, 13);
    for (let y = 27; y < 40; y += 4) for (let x = 3 + ((y / 4) % 2) * 3; x < 31; x += 6) px(g, C.stoneD, x, y, 1, 3);
    px(g, C.stoneD, 3, 37, 28, 3);
    px(g, "#4b5358", 5, 24, 24, 5); px(g, "#2a4f5a", 6, 25, 22, 3); px(g, C.waterD, 8, 26, 10, 1);
    return c;
  })();
  // 모닥불 (불꽃 2장)
  for (const f of [0, 1]) S["fire" + f] = (() => {
    const c = cv(20, 22), g = c.getContext("2d");
    shadow(g, 10, 19, 9, 2);
    for (const [x, y] of [[2, 16], [6, 18], [11, 18], [15, 16], [4, 13], [14, 13]]) { px(g, "#4b5358", x, y, 4, 3); px(g, C.stone, x, y, 3, 2); }
    px(g, C.bark, 4, 15, 12, 2); px(g, C.woodD, 6, 13, 8, 2);
    const flame = f ? [[9, 3, 2, 3], [7, 6, 6, 4], [6, 9, 8, 5]] : [[10, 2, 2, 4], [7, 5, 6, 5], [5, 9, 9, 5]];
    flame.forEach(([x, y, w, h], i) => px(g, [C.yellow, C.orange, C.red][2 - i] || C.red, x, y, w, h));
    px(g, C.yellow, 8, 9, 4, 4); px(g, C.white, 9, 11, 2, 2);
    return c;
  })();
  S.stump = (() => { const c = cv(16, 14), g = c.getContext("2d"); shadow(g, 8, 11, 7, 2);
    px(g, C.bark, 2, 4, 12, 8); px(g, C.woodD, 3, 5, 10, 6); px(g, C.woodL, 3, 2, 10, 4); px(g, C.wood, 5, 3, 6, 2); px(g, C.woodD, 7, 3, 2, 1); return c; })();
  S.sign = (() => { const c = cv(16, 22), g = c.getContext("2d"); shadow(g, 8, 20, 5, 1);
    px(g, C.bark, 7, 10, 2, 10); px(g, C.woodD, 1, 2, 14, 10); px(g, C.woodL, 2, 3, 12, 8);
    for (const y of [5, 8]) px(g, C.woodD, 4, y, 8, 1); return c; })();
  S.lamp = (() => { const c = cv(12, 30), g = c.getContext("2d"); shadow(g, 6, 28, 4, 1);
    px(g, C.navy, 5, 8, 2, 20); px(g, C.navy, 2, 2, 8, 8); px(g, C.yellow, 3, 3, 6, 6); px(g, C.white, 4, 4, 2, 2); px(g, C.navy, 3, 0, 6, 2); return c; })();
  // 이웃 머리 위 '!' 말풍선
  S.bang = (() => { const c = cv(11, 14), g = c.getContext("2d");
    px(g, C.navy, 1, 0, 9, 11); px(g, C.navy, 0, 1, 11, 9); px(g, C.yellow, 1, 1, 9, 9);
    px(g, C.navy, 4, 11, 3, 1); px(g, C.navy, 5, 12, 1, 1); px(g, C.yellow, 5, 10, 1, 1);
    px(g, C.navy, 5, 2, 1, 5); px(g, C.navy, 5, 8, 1, 1); px(g, C.navy, 4, 2, 1, 4); px(g, C.navy, 4, 8, 1, 1); return c; })();
  S.catShadow = (() => { const c = cv(14, 5), g = c.getContext("2d"); shadow(g, 7, 2, 6, 2, 0.25); return c; })();
  return S;
}

/* ---------- 사람 스프라이트 (16×16, 방향 4 × 걸음 2) ----------
   look = { skin, hair, style:"short"|"long"|"knot", top, topD, bottom, shoe, hat, neck }
   o 테두리 · h 머리 · s 피부 · e 눈 · t 윗옷 · d 윗옷 그늘 · b 아래옷 · f 신발 */
const P_FRONT = [
  "................", ".....oooooo.....", "....ohhhhhho....", "...ohhhhhhhho...",
  "...ohhhhhhhho...", "...ohssssssho...", "...osesssseso...", "...osssssssso...",
  "....osssssso....", "....otddddto....", "...otttttttto...", "..osttttttttso..",
  "...obbbbbbbbo...", "...obbbbbbbbo...", "....obbo.obbo...", "....offo.offo...",
];
const P_FRONT_STEP = ["....obbo.obbo...", "....oooo.offo..."];
const P_BACK = P_FRONT.map((r, i) => i === 5 || i === 6 || i === 7 ? "...ohhhhhhhho..." : i === 8 ? "....ohhhhhho...." : i === 9 ? "....otttttto...." : r);
const P_SIDE = [
  "................", "......ooooo.....", ".....ohhhhho....", "....ohhhhhhho...",
  "....ohhhhhhho...", "....osshhhhho...", "...osesshhhho...", "....ossshhhho...",
  ".....ossssho....", ".....otddto.....", "....otttttto....", "....osttttto....",
  "....obbbbbbo....", "....obbbbbbo....",
];
const P_SIDE_LEGS = [[".....obbbo......", ".....offfo......"], ["....obo.obo.....", "....ofo.ofo....."]];
/* 머리 모양 (머리색 h) */
const HAIR = {
  long: { front: { 8: "...h........h...", 9: "...h........h...", 10: "...h........h..." }, back: { 8: "....hhhhhhhh....", 9: "....hhhhhhhh....", 10: "....hhhhhhhh...." }, side: { 8: "..........hh....", 9: "..........hh....", 10: "..........hh...." } },
  knot: { all: { 0: ".......hh.......", 1: "......ohho......" } },
  braid: { back: { 8: ".......hh.......", 9: ".......hh.......", 10: ".......rr.......", 11: ".......hh......." }, side: { 8: "..........hh....", 9: "...........h....", 10: "...........r...." } },
};
/* 모자·목 장식 (색이 정해진 글자) */
const ACC_COL = { k: "#2b2233", K: "#4a4458", y: "#f2c14e", Y: "#c99a2a", r: "#d0453a", p: "#f28aa8", w: "#fffaf0", g: "#5aa85a", l: "#ecd48a", L: "#b98f3e", u: "#3f6fb0", n: "#1f2a44" };
const HATS = {
  band:   { 4: "...rrrrrrrrrr..." },
  ribbon: { 1: "..........pp.pp.", 2: "...........ppp..", 3: "..........pp.pp." },
  flower: { 3: "...pygrpwypgr..." },
  straw:  { 1: ".....kllllk.....", 2: "....klrrrrlk....", 3: ".kllllllllllllk.", 4: "..kLLLLLLLLLLk.." },
  gat:    { 0: "......kkkk......", 1: ".....kKKKKk.....", 2: ".....kKKKKk.....", 3: ".kkkkkkkkkkkkkk." },
  helmet: { 0: ".......yy.......", 1: ".....kKKKKk.....", 2: "....kKKKKKKk....", 3: "...kKKKKKKKKk...", 4: "...kK......Kk..." },
  student:{ 1: "....nnnnnnnn....", 2: "...nnnnnnnnnn...", 3: "...nnnyynnnnn...", 4: "...kkkkkkkkkk..." },
  crown:  { 0: "....y..yy..y....", 1: "....yyyyyyyy....", 2: "....yrYyyYry....", 3: "...kYYYYYYYYk..." },
};
const NECKS = {
  scarf: { all: { 9: "....rrrrrrrr...." }, front: { 10: "........rr......" } },
  beads: { front: { 9: "....yg.rr.gy....", 10: ".......yy......." } },
  flag:  { front: { 10: "......wru......." } },
};
const DEFAULT_LOOK = { skin: "#f6cfa8", hair: "#2b2233", style: "short", top: "#f2c14e", topD: "#d9a535", bottom: "#3f6fb0", shoe: "#5a3620", hat: null, neck: null };
const lookCache = new Map();
export function makePersonSheet(look) {
  const L = { ...DEFAULT_LOOK, ...look };
  const key = JSON.stringify(L);
  if (lookCache.has(key)) return lookCache.get(key);
  const sheet = cv(16 * 8, 16), g = sheet.getContext("2d");
  const pal = { o: "#2b2233", h: L.hair, s: L.skin, e: "#1f2a44", t: L.top, d: L.topD, b: L.bottom, f: L.shoe };
  const put = (rows, col, colors, flip) => { for (const [y, r] of Object.entries(rows)) [...r].forEach((ch, x) => {
    if (ch === "." || !colors[ch]) return; px(g, colors[ch], col * 16 + (flip ? 15 - x : x), +y);
  }); };
  const accColors = { ...ACC_COL, h: L.hair, o: "#2b2233" };
  const view = (base, col, side, flip) => {
    const v = side ? "side" : base === P_BACK ? "back" : "front";
    put(Object.assign({}, base), col, pal, flip);
    const hs = HAIR[L.style]; if (hs) { put(hs.all || {}, col, accColors, flip); put(hs[v] || {}, col, accColors, flip); }
    const nk = NECKS[L.neck]; if (nk) { put(nk.all || {}, col, accColors, flip); if (v === "front") put(nk.front || {}, col, accColors, flip); }
    const hat = HATS[L.hat]; if (hat && !(L.hat === "ribbon" && v === "side")) put(hat, col, accColors, flip);
  };
  // 0,1 아래 / 2,3 위 / 4,5 왼쪽 / 6,7 오른쪽
  view(P_FRONT, 0); view(P_FRONT.slice(0, 14).concat(P_FRONT_STEP), 1);
  view(P_BACK, 2); view(P_BACK.slice(0, 14).concat(P_FRONT_STEP), 3);
  P_SIDE_LEGS.forEach((legs, f) => { view(P_SIDE.concat(legs), 4 + f, true); view(P_SIDE.concat(legs), 6 + f, true, true); });
  lookCache.set(key, sheet);
  return sheet;
}

/* ---------- 바닥(땅·길·물·데크·밭) 한 장으로 미리 그리기 ---------- */
function renderGround(map) {
  const W = MW * T, H = MH * T, c = cv(W, H), g = c.getContext("2d");
  const img = g.createImageData(W, H), d = img.data;
  const col = Object.fromEntries(Object.entries(C).map(([k, v]) => [k, hex(v)]));
  const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? G.GRASS : map.ground[y][x]);
  const waterDepth = (tx, ty) => { for (let r = 1; r <= 2; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (at(tx + a, ty + b) !== G.WATER && at(tx + a, ty + b) !== G.DECK) return r - 1; return 2; };
  const depth = map.ground.map((row, y) => [...row].map((t, x) => (t === G.WATER ? waterDepth(x, y) : 0)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const tx = (x / T) | 0, ty = (y / T) | 0, t = map.ground[ty][tx], n = hash(x, y, 1);
    let k;
    if (t === G.GRASS) {
      const patch = hash(x >> 3, y >> 3, 2) < 0.25;
      k = n < 0.05 ? "grassD" : n > 0.94 ? "grassL" : patch ? "grassL" : "grass";
      if (patch && n < 0.5 && (x + y) % 2) k = "grass";
    } else if (t === G.DIRT) k = n < 0.07 ? "dirtD" : n > 0.95 ? "dirtL" : "dirt";
    else if (t === G.WATER) k = depth[ty][tx] === 2 ? (n < 0.03 ? "water" : "waterD") : depth[ty][tx] === 1 && (x + y) % 2 === 0 && n < 0.35 ? "waterD" : "water";
    else if (t === G.DECK) { const r = y % 6; k = r === 5 ? "bark" : r === 0 ? "woodL" : (x + ((y / 6) | 0) * 9) % 22 === 0 ? "woodD" : "wood"; }
    else if (t === G.FIELD) k = y % 4 === 0 ? "soilD" : "soil";
    else k = y % 4 === 0 ? "soilD" : n < 0.5 ? "soil" : "soilD";
    const [r, gg, b] = col[k], i = (y * W + x) * 4;
    d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);

  // 경계 다듬기
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = map.ground[ty][tx], X = tx * T, Y = ty * T;
    const up = at(tx, ty - 1), dn = at(tx, ty + 1), lf = at(tx - 1, ty), rt = at(tx + 1, ty);
    if (t === G.DIRT || t === G.FIELD || t === G.GARDEN) {
      // 풀이 흙 위로 살짝 넘어오게
      const fr = (cond, fn) => { if (cond) for (let i = 0; i < 16; i++) { const h = hash(X + i, Y, 7); if (h < 0.6) fn(i, h < 0.2 ? 2 : 1); } };
      fr(up === G.GRASS, (i, l) => px(g, C.grass, X + i, Y, 1, l));
      fr(dn === G.GRASS, (i, l) => { px(g, C.dirtD, X + i, Y + 15, 1, 1); if (l > 1) px(g, C.grass, X + i, Y + 15, 1, 1); });
      fr(lf === G.GRASS, (i, l) => px(g, C.grass, X, Y + i, l, 1));
      fr(rt === G.GRASS, (i, l) => px(g, C.grass, X + 16 - l, Y + i, l, 1));
    }
    if (t === G.WATER) {
      if (up !== G.WATER && up !== G.DECK) { px(g, C.soilD, X, Y, 16, 3); px(g, C.soil, X, Y, 16, 1); px(g, C.waterD, X, Y + 3, 16, 2); }
      if (dn !== G.WATER && dn !== G.DECK) px(g, C.waterL, X, Y + 15, 16, 1);
      if (lf !== G.WATER && lf !== G.DECK) px(g, C.waterL, X, Y, 1, 16);
      if (rt !== G.WATER && rt !== G.DECK) px(g, C.waterL, X + 15, Y, 1, 16);
    }
    if (t === G.DECK) {
      if (dn === G.WATER) { px(g, C.bark, X, Y + 14, 16, 2); px(g, C.waterD, X, Y + 16, 16, 3); px(g, C.bark, X + 2, Y + 16, 2, 3); px(g, C.bark, X + 12, Y + 16, 2, 3); }
      if (lf === G.WATER) px(g, C.bark, X, Y, 1, 16);
      if (rt === G.WATER) px(g, C.bark, X + 15, Y, 1, 16);
      if (up === G.WATER) px(g, C.woodD, X, Y, 16, 1);
    }
  }
  // 밭 작물·꽃밭
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = map.ground[ty][tx], X = tx * T, Y = ty * T;
    if (t === G.FIELD) for (let y = 2; y < 16; y += 4) for (let x = 1; x < 16; x += 4) { px(g, C.leaf, X + x, Y + y, 2, 2); px(g, C.leafL, X + x, Y + y, 1, 1); }
    if (t === G.GARDEN) for (let y = 1; y < 16; y += 4) for (let x = (y % 8 === 1 ? 1 : 3); x < 16; x += 4) {
      const fc = [C.pink, C.yellow, C.purple, C.white][(ty * 4 + ((y / 4) | 0)) % 4];
      px(g, C.leaf, X + x, Y + y + 2, 2, 1); px(g, fc, X + x, Y + y, 2, 2); px(g, C.orange, X + x, Y + y, 1, 1);
    }
  }
  // 바닥 장식
  for (const o of map.decor) {
    const X = o.x * T + o.ox, Y = o.y * T + o.oy;
    if (o.type === "flower") {
      const fc = [C.pink, C.white, C.yellow, C.purple][o.c];
      px(g, C.grassDD, X, Y + 2, 1, 2); px(g, fc, X - 1, Y, 3, 1); px(g, fc, X, Y - 1, 1, 3); px(g, o.c === 2 ? C.orange : C.yellow, X, Y, 1, 1);
    } else if (o.type === "tuft") { px(g, C.grassDD, X, Y, 1, 2); px(g, C.grassDD, X + 2, Y, 1, 2); px(g, C.grassD, X + 1, Y + 1, 1, 2); }
    else if (o.type === "lily") {
      px(g, C.leafD, X, Y + 1, 7, 3); px(g, C.leafL, X + 1, Y, 5, 3); px(g, C.leaf, X + 1, Y + 2, 5, 1); px(g, C.water, X + 3, Y, 1, 2);
      if (o.bloom) { px(g, C.pink, X + 4, Y - 1, 2, 2); px(g, C.white, X + 4, Y - 1, 1, 1); }
    }
  }
  return c;
}

/* ---------- 미니맵 ---------- */
function renderMinimap(map, canvas) {
  canvas.width = MW; canvas.height = MH;
  const g = canvas.getContext("2d");
  const tc = { [G.GRASS]: C.grass, [G.DIRT]: C.dirt, [G.WATER]: C.water, [G.DECK]: C.wood, [G.FIELD]: C.soil, [G.GARDEN]: C.pink };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) px(g, tc[map.ground[y][x]], x, y);
  for (const o of map.objects) {
    const c = o.type === "tree" || o.type === "bush" ? C.leafD : o.type === "house" ? C.red : o.type === "fence" ? C.cream : o.type === "sunflower" ? C.yellow : C.stoneD;
    px(g, c, o.x, o.y, o.w, o.h);
  }
  for (const s of map.spots) px(g, C.yellow, s.x, s.y);
}

/* ======================================================================
   마을 만들기 — index.html 에서 import() 로 필요할 때만 불러옵니다.
   ====================================================================== */
/* 퀴즈 창·상점에 쓰는 사람 그림 (정면 그림을 정수 배율로 확대) */
export function drawPortrait(canvas, look, scale = 4) {
  canvas.width = 16 * scale; canvas.height = 16 * scale;
  const g = canvas.getContext("2d"); g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(makePersonSheet(look), 0, 0, 16, 16, 0, 0, 16 * scale, 16 * scale);
}

export function createVillage(root, { people, look, onOpen, onExit, onNear }) {
  const canvas = root.querySelector("#vcanvas"), ctx = canvas.getContext("2d");
  const talk = root.querySelector("#talk");
  const mmCanvas = root.querySelector("#mm"), mmDot = root.querySelector(".mm-dot"), mmBox = root.querySelector(".mm-box");
  const map = buildVillage(Math.min(people.length, 8));
  const S = makeSprites(), groundImg = renderGround(map);
  renderMinimap(map, mmCanvas);

  const neighbors = map.spots.map((s, i) => ({
    info: people[i], x: s.x * T + 8, y: s.y * T + 14, dir: s.face, sheet: makePersonSheet(people[i].look),
  }));
  const me = { x: map.start.x * T + 8, y: map.start.y * T + 12, dir: "down", moving: false, anim: 0, path: null, sheet: makePersonSheet(look) };
  let scale = 3, vw = 0, vh = 0, camX = 0, camY = 0, controls = false, near = null, running = false, raf = 0, last = 0;
  let low = false, fpsFrames = 0, fpsTime = 0, slowCount = 0, t = 0;
  const keys = new Set();

  /* 화면 크기: 원본 해상도 캔버스를 CSS로 정수 배율 확대 */
  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    scale = w < 700 ? 2 : w < 1500 ? 3 : 4;
    vw = Math.ceil(w / scale); vh = Math.ceil(h / scale);
    canvas.width = vw; canvas.height = vh;
    canvas.style.width = vw * scale + "px"; canvas.style.height = vh * scale + "px";
    ctx.imageSmoothingEnabled = false;
    draw();
  }

  /* 충돌: 발 아래 8×6 상자 네 모서리가 모두 빈칸이어야 이동 */
  const solid = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return tx < 0 || ty < 0 || tx >= MW || ty >= MH || map.block[ty][tx]; };
  const free = (x, y) => !solid(x - 4, y - 5) && !solid(x + 3, y - 5) && !solid(x - 4, y) && !solid(x + 3, y);

  function walkTo(tx, ty) {
    const p = findPath(map.block, Math.floor(me.x / T), Math.floor((me.y - 2) / T), tx, ty);
    me.path = p && p.length ? p : null;
  }

  function update(dt) {
    t += dt;
    let dx = 0, dy = 0;
    if (controls) {
      if (keys.has("left")) dx -= 1; if (keys.has("right")) dx += 1;
      if (keys.has("up")) dy -= 1; if (keys.has("down")) dy += 1;
      if (dx || dy) me.path = null;
      else if (me.path) {
        const [nx, ny] = me.path[0], gx = nx * T + 8, gy = ny * T + 12;
        const ex = gx - me.x, ey = gy - me.y;
        if (Math.abs(ex) < 1.5 && Math.abs(ey) < 1.5) { me.x = gx; me.y = gy; me.path.shift(); if (!me.path.length) me.path = null; }
        else { dx = Math.sign(ex) * Math.min(1, Math.abs(ex) / 2); dy = Math.sign(ey) * Math.min(1, Math.abs(ey) / 2); }
      }
    }
    me.moving = !!(dx || dy);
    if (me.moving) {
      const len = Math.hypot(dx, dy) || 1, sp = 78 * dt;
      const mx = (dx / len) * sp, my = (dy / len) * sp;
      if (free(me.x + mx, me.y)) me.x += mx; else if (me.path) me.path = null;
      if (free(me.x, me.y + my)) me.y += my; else if (me.path) me.path = null;
      me.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
      me.anim += dt;
    } else me.anim = 0;

    // 가장 가까운 이웃(약 1.7칸 이내)
    let best = null, bd = 28;
    for (const n of neighbors) { const d = Math.hypot(n.x - me.x, n.y - me.y); if (d < bd) { bd = d; best = n; } }
    if (best !== near) { near = best; onNear(near ? near.info : null); }
  }

  function camera() {
    camX = Math.round(Math.max(0, Math.min(MW * T - vw, me.x - vw / 2)));
    camY = Math.round(Math.max(0, Math.min(MH * T - vh, me.y - vh / 2)));
  }

  const DIR_COL = { down: 0, up: 2, left: 4, right: 6 };
  function drawCat(c, isMe) {
    const frame = c.moving ? (Math.floor(c.anim / 0.14) % 2) : 0;
    const sx = (DIR_COL[c.dir] + frame) * 16;
    const x = Math.round(c.x - 8 - camX), y = Math.round(c.y - 15 - camY) - (c.moving && frame ? 1 : 0);
    ctx.drawImage(S.catShadow, Math.round(c.x - 7 - camX), Math.round(c.y - 2 - camY));
    ctx.drawImage(c.sheet, sx, 0, 16, 16, x, y, 16, 16);
    if (!isMe && c !== near) {
      const bob = low ? 0 : Math.round(Math.sin(t * 4 + c.x) * 1.5);
      ctx.drawImage(S.bang, x + 3, y - 15 + bob);
    }
  }

  function spriteFor(o) {
    switch (o.type) {
      case "tree": return o.v ? S.tree1 : S.tree0;
      case "bush": return S["bush" + o.v]; case "rock": return S["rock" + (o.v || 0)];
      case "fence": return S["fence_" + o.dir]; case "house": return S["house" + o.roof];
      case "campfire": return S["fire" + (low ? 0 : Math.floor(t * 6) % 2)];
      default: return S[o.type];
    }
  }

  function draw() {
    if (!vw) return;
    camera();
    ctx.drawImage(groundImg, camX, camY, vw, vh, 0, 0, vw, vh);
    // 물결 반짝임
    if (!low) {
      const tick = Math.floor(t * 2);
      for (let ty = Math.floor(camY / T); ty <= Math.min(MH - 1, Math.floor((camY + vh) / T)); ty++)
        for (let tx = Math.floor(camX / T); tx <= Math.min(MW - 1, Math.floor((camX + vw) / T)); tx++) {
          if (map.ground[ty][tx] !== G.WATER) continue;
          const h = hash(tx, ty, tick);
          if (h < 0.22) { const ox = 3 + Math.floor(h * 40) % 9, oy = 5 + Math.floor(h * 90) % 7; px(ctx, C.waterL, tx * T + ox - camX, ty * T + oy - camY, 3, 1); px(ctx, C.white, tx * T + ox + 1 - camX, ty * T + oy - camY, 1, 1); }
        }
    }
    // 높이 있는 것들은 아래쪽 기준으로 정렬해 앞뒤가 자연스럽게
    const list = [];
    for (const o of map.objects) {
      const bx = (o.x + o.w / 2) * T, by = (o.y + o.h) * T;
      if (bx < camX - 48 || bx > camX + vw + 48 || by < camY - 8 || by > camY + vh + 64) continue;
      list.push({ y: by, o });
    }
    for (const n of neighbors) list.push({ y: n.y + 1, cat: n });
    list.push({ y: me.y + 1, cat: me, me: true });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) {
      if (it.cat) { drawCat(it.cat, it.me); continue; }
      const o = it.o, img = spriteFor(o);
      const bx = Math.round((o.x + o.w / 2) * T - img.width / 2 - camX);
      const by = Math.round((o.y + o.h) * T - img.height - camY + (o.type === "tree" ? 4 : o.type === "house" ? 4 : 2));
      ctx.drawImage(img, bx, by);
    }
    // 미니맵 점·말풍선 위치 (transform 만 바꿈)
    const k = mmCanvas.clientWidth / MW;
    mmDot.style.transform = `translate(${(me.x / T) * k}px, ${(me.y / T) * k}px)`;
    if (near) {
      const half = talk.offsetWidth / 2 + 8;
      const sx = Math.max(half, Math.min(root.clientWidth - half, (near.x - camX) * scale));
      const sy = Math.max(talk.offsetHeight + 64, (near.y - 22 - camY) * scale);
      talk.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -100%)`;
    }
  }

  /* 하나의 rAF 루프 — 숨겨지면 멈춤, 1초 평균 30fps 미만이 2번이면 단순 모드 */
  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    fpsFrames++; fpsTime += dt;
    if (fpsTime >= 1) {
      if (fpsFrames / fpsTime < 30 && !document.hidden) { if (++slowCount >= 2 && !low) { low = true; root.classList.add("low"); } } else slowCount = 0;
      fpsFrames = 0; fpsTime = 0;
    }
    raf = requestAnimationFrame(tick);
  }
  function resume() { if (running || document.hidden) return; running = true; last = performance.now(); raf = requestAnimationFrame(tick); }
  function pause() { running = false; cancelAnimationFrame(raf); keys.clear(); }

  /* 입력 */
  const KEYMAP = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down" };
  function onKey(e) {
    if (!running || e.target.closest?.("input,textarea,select,dialog")) return;
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") { if (e.type === "keydown") { e.preventDefault(); onExit(); } return; }
    if (!controls) return;
    const k = KEYMAP[e.key];
    if (k) { e.preventDefault(); if (e.type === "keydown") keys.add(k); else keys.delete(k); return; }
    if (e.type === "keydown" && (e.key === "Enter" || e.key === " ") && near && !e.target.closest?.("button,a")) { e.preventDefault(); keys.clear(); onOpen(near.info); }
  }
  // 캡처 단계에서 들어야 Esc가 카드 창을 닫기 '전'에 창이 열려 있는지 알 수 있음
  addEventListener("keydown", onKey, true); addEventListener("keyup", onKey, true);
  addEventListener("blur", () => keys.clear());

  canvas.addEventListener("pointerdown", e => {
    if (!controls) return;
    const r = canvas.getBoundingClientRect();
    const wx = camX + (e.clientX - r.left) / scale, wy = camY + (e.clientY - r.top) / scale;
    const hit = neighbors.find(n => Math.abs(n.x - wx) < 11 && wy > n.y - 20 && wy < n.y + 3);
    if (hit && hit === near) { onOpen(hit.info); return; }
    walkTo(Math.floor(wx / T), Math.floor(wy / T));
  });
  mmBox.addEventListener("pointerdown", e => {
    if (!controls) return;
    const r = mmCanvas.getBoundingClientRect();
    walkTo(Math.floor(((e.clientX - r.left) / r.width) * MW), Math.floor(((e.clientY - r.top) / r.height) * MH));
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { pause(); root.dataset.paused = "1"; } else if (root.dataset.paused) { delete root.dataset.paused; resume(); } });
  new ResizeObserver(resize).observe(root);
  resize();

  return {
    begin() { controls = true; canvas.focus({ preventScroll: true }); },
    pause() { pause(); delete root.dataset.paused; },
    setLook(l) { me.sheet = makePersonSheet(l); draw(); },
    resume, walkToGame(i) { const s = map.spots[i]; if (s) walkTo(s.x, s.y); },
    get state() { return { me: { ...me, path: me.path?.length || 0 }, near: near?.info.name || null, low, scale, running, controls }; },
    _test: { map, teleport(x, y) { me.x = x * T + 8; me.y = y * T + 12; } },
  };
}
