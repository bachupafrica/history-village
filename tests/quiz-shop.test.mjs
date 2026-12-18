// 실행: node --test edu-games/tests
import test from "node:test";
import assert from "node:assert/strict";
import { PEOPLE, topicOf, pickQuestion, checkAnswer, answerText } from "../quiz.js";
import { QUIZ } from "../quiz-data.js";
import * as SH from "../shop.js";

test("퀴즈 데이터: 형식이 올바르고 모든 시대 묶음에 문제가 있다", () => {
  assert.ok(QUIZ.length >= 150);
  for (const it of QUIZ) {
    assert.ok(it.ox || it.choice || it.short);
    if (it.ox) assert.equal(typeof it.ox.answer, "boolean");
    if (it.choice) { assert.equal(it.choice.options.length, 4); assert.ok(it.choice.answer >= 0 && it.choice.answer < 4); }
    if (it.short) assert.ok(it.short.answer.length >= 1);
  }
  for (const p of PEOPLE) if (p.topic !== "all") assert.ok(QUIZ.some(it => it.topic === p.topic), `${p.name} 묶음 비어 있음`);
});

test("topicOf: 단원·차시로 묶음을 정한다", () => {
  assert.equal(topicOf("1단원", "(1차시)"), "A");
  assert.equal(topicOf("1단원", "(10차시)"), "B");
  assert.equal(topicOf("1단원", "(16-17차시)"), "C");
  assert.equal(topicOf("2단원", "(5차시)"), "D");
  assert.equal(topicOf("2단원", "(12-13차시)"), "E");
  assert.equal(topicOf("3단원", "(4차시)"), "F");
  assert.equal(topicOf("3단원", "(10-11차시)"), "G");
});

test("pickQuestion: 세 형식이 모두 나오고, 객관식 보기를 섞어도 정답이 맞다", () => {
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const q = pickQuestion(QUIZ, "all");
    seen.add(q.type);
    if (q.type === "choice") assert.equal(q.options[q.answer], QUIZ[q.index].choice.options[QUIZ[q.index].choice.answer]);
  }
  assert.deepEqual([...seen].sort(), ["choice", "ox", "short"]);
});

test("pickQuestion: 묶음 안에서, 최근 문제는 피해서 뽑는다", () => {
  const pool = QUIZ.map((it, i) => i).filter(i => QUIZ[i].topic === "G");
  const recent = pool.slice(0, pool.length - 1);
  for (let i = 0; i < 30; i++) {
    const q = pickQuestion(QUIZ, "G", recent);
    assert.equal(QUIZ[q.index].topic, "G");
    assert.equal(q.index, pool[pool.length - 1]);
  }
});

test("checkAnswer: 띄어쓰기·가운뎃점·'년'을 무시하고 채점한다", () => {
  const q = { type: "short", answer: "대한 제국", accept: ["대한제국"] };
  assert.ok(checkAnswer(q, "대한제국")); assert.ok(checkAnswer(q, " 대한 제국 ")); assert.ok(!checkAnswer(q, "")); assert.ok(!checkAnswer(q, "조선"));
  assert.ok(checkAnswer({ type: "short", answer: "1945", accept: [] }, "1945년"));
  assert.ok(checkAnswer({ type: "short", answer: "3·1 운동", accept: [] }, "31운동"));
  assert.ok(checkAnswer({ type: "ox", answer: false }, false));
  assert.ok(checkAnswer({ type: "choice", answer: 2 }, "2"));
  assert.equal(answerText({ type: "choice", answer: 1, options: ["가", "나", "다", "라"] }), "2번 나");
});

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test("상점: 보상을 받고, 엽전이 모자라면 못 사고, 사면 바로 입는다", () => {
  const st = SH.freshState();
  assert.equal(SH.buy(st, "hat-gat"), "poor");
  for (let i = 0; i < 12; i++) SH.addReward(st, true);
  SH.addReward(st, false);
  assert.equal(st.coins, 122); assert.equal(st.solved, 12); assert.equal(st.tried, 13);
  assert.equal(SH.buy(st, "hat-gat"), "bought");
  assert.equal(st.coins, 2); assert.equal(st.wear.hat, "hat-gat");
  assert.equal(SH.buy(st, "hat-gat"), "owned");
  assert.equal(SH.lookOf(st).hat, "gat");
  SH.toggleWear(st, "hat-gat"); assert.equal(st.wear.hat, null);
  SH.toggleWear(st, "fit-basic"); assert.equal(st.wear.fit, "fit-basic", "옷은 벗을 수 없음");
  assert.equal(SH.lookOf(st, "hat-crown").hat, "crown", "미리 입어 보기");
  assert.equal(st.wear.hat, null);
});

test("상점: 저장하고 다시 불러오며, 망가진 저장값은 고쳐서 읽는다", () => {
  const s = mem(), st = SH.freshState();
  st.coins = 500; SH.buy(st, "fit-king");
  SH.save(s, st);
  const back = SH.load(s);
  assert.equal(back.coins, 200); assert.equal(back.wear.fit, "fit-king");
  s.setItem(SH.KEY, JSON.stringify({ coins: -5, owned: ["nope"], wear: { fit: "fit-king", hat: "hat-crown" } }));
  const fixed = SH.load(s);
  assert.equal(fixed.coins, 0); assert.equal(fixed.wear.fit, "fit-basic"); assert.equal(fixed.wear.hat, null);
  s.setItem(SH.KEY, "{망가짐"); assert.deepEqual(SH.load(s), SH.freshState());
  for (const i of SH.ITEMS) assert.ok(SH.SLOTS.some(s => s.id === i.slot));
});