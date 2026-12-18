// 실행: node --test edu-games/tests
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildVillage, findPath, SPOTS, MW, MH, G } from "../village-map.js";
import { GAMES, ERAS } from "../games-data.js";

const root = p => fileURLToPath(new URL("../" + p, import.meta.url));
const map = buildVillage(8);

test("게임 데이터: 폴더·썸네일 파일이 있고 값이 올바르다", () => {
  const seen = new Set();
  for (const g of GAMES) {
    assert.ok(!seen.has(g.folder), `폴더 이름 중복: ${g.folder}`); seen.add(g.folder);
    assert.ok(existsSync(root(g.folder + "/index.html")), `${g.folder}/index.html 없음`);
    assert.ok(existsSync(root(g.thumb)), `썸네일 없음: ${g.thumb}`);
    assert.match(g.thumb, /\.webp$/, "썸네일은 WebP");
    assert.ok(ERAS.includes(g.era), `ERAS에 없는 시대: ${g.era}`);
    assert.ok(!Number.isNaN(new Date(g.added).getTime()), `날짜 형식 오류: ${g.added}`);
    for (const k of ["title", "desc", "unit"]) assert.ok(g[k], `${g.folder}.${k} 비어 있음`);
  }
});

test("지도: 같은 지도가 매번 똑같이 만들어진다", () => {
  const again = buildVillage(8);
  assert.deepEqual(again.objects, map.objects);
});

test("지도: 시작 칸은 걸을 수 있고, 가장자리는 막혀 있다", () => {
  assert.equal(map.block[map.start.y][map.start.x], 0);
  for (let x = 0; x < MW; x++) { assert.equal(map.block[0][x], 1); assert.equal(map.block[MH - 1][x], 1); }
});

test("지도: 모든 이웃에게 시작 지점에서 걸어서 갈 수 있다(1칸 옆까지)", () => {
  for (const s of map.spots) {
    const path = findPath(map.block, map.start.x, map.start.y, s.x, s.y);
    assert.ok(path && path.length, `이웃 (${s.x},${s.y})에 갈 길이 없음`);
    const [ex, ey] = path.at(-1);
    assert.ok(Math.abs(ex - s.x) + Math.abs(ey - s.y) <= 2, `이웃 (${s.x},${s.y}) 옆에 닿지 못함: (${ex},${ey})`);
  }
});

test("지도: 연못·데크·꽃밭·해바라기 등 소품이 빽빽하다", () => {
  const count = t => map.objects.filter(o => o.type === t).length;
  const cells = map.ground.flat().length;
  const ground = t => map.ground.reduce((n, r) => n + r.filter(v => v === t).length, 0);
  assert.ok(ground(G.WATER) > 60, "연못이 너무 작음");
  assert.ok(ground(G.DECK) > 10, "데크가 없음");
  assert.ok(count("tree") > 150, `나무가 너무 적음: ${count("tree")}`);
  assert.ok(count("sunflower") >= 8, "해바라기 줄이 없음");
  assert.ok(count("fence") > 20, "울타리가 없음");
  assert.ok(map.decor.filter(d => d.type === "flower").length > cells * 0.1, "꽃이 너무 적음");
  assert.ok(map.decor.some(d => d.type === "lily"), "수련이 없음");
});

test("길찾기: 갈 수 없는 곳을 누르면 갈 수 있는 가장 가까운 칸으로 간다", () => {
  for (const [tx, ty] of [[0, 0], [MW - 1, MH - 1], [43, 8], [5, 7]]) {
    const p = findPath(map.block, map.start.x, map.start.y, tx, ty);
    assert.ok(p && p.length, `(${tx},${ty}) 쪽으로 한 칸도 못 감`);
    for (const [x, y] of p) assert.equal(map.block[y][x], 0, "막힌 칸을 지나감");
  }
});

test("길찾기: 이미 그 칸에 있으면 빈 경로", () => {
  assert.deepEqual(findPath(map.block, map.start.x, map.start.y, map.start.x, map.start.y), []);
});
