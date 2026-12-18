// 역사 산책 퀴즈 — 마을 사람들 설정, 문제 뽑기, 채점 (그림 없는 순수 함수: 테스트에서도 사용)

/* 마을에 사는 시대별 사람 8명. 지도 자리(SPOTS) 순서대로 섭니다.
   topic: 이 사람이 내는 문제 묶음 (quiz-data.js 의 topic 값). "all" 은 전체에서 뽑아요.
   look: 픽셀 그림 모습 (피부·머리·옷 색, 모자·목 장식) */
const SKIN = "#f6cfa8", SKIN2 = "#e8b98f", BLACK = "#2b2233", BROWN = "#5a3620";
export const PEOPLE = [
  { name: "뗀돌이", label: "선사시대·고조선", hello: "주먹도끼 다듬다 왔어! 옛날이야기 퀴즈 하나 낼까?",
    look: { skin: SKIN2, hair: "#4a2e1c", style: "long", top: "#a9774a", topD: "#7f5530", bottom: "#8a5a33", shoe: "#7f5530", hat: "band", neck: "beads" } , topic: "A" },
  { name: "화랑 도령", label: "삼국·남북국", hello: "삼국과 가야, 통일 신라와 발해 이야기 알아?",
    look: { skin: SKIN, hair: BLACK, style: "knot", top: "#e8833a", topD: "#c4652a", bottom: "#f4e4c4", shoe: BLACK }, topic: "B" },
  { name: "벽란도 상인", label: "고려", hello: "멀리 아라비아 상인도 왔던 고려 이야기, 맞혀 볼래?",
    look: { skin: SKIN2, hair: BLACK, style: "knot", top: "#5aa8a0", topD: "#3e8a82", bottom: "#f4e4c4", shoe: BROWN, hat: "straw" }, topic: "C" },
  { name: "집현전 학자", label: "조선 전기", hello: "유교 나라 조선과 세종 대왕 이야기를 들려줄게!",
    look: { skin: SKIN, hair: BLACK, style: "knot", top: "#f4efe6", topD: "#d6ccbb", bottom: "#f4efe6", shoe: BLACK, hat: "gat" }, topic: "D" },
  { name: "보부상", label: "조선 후기·개항기", hello: "장터가 북적이던 조선 후기, 기억나?",
    look: { skin: SKIN2, hair: BLACK, style: "short", top: "#c9a56b", topD: "#a8844e", bottom: "#e9dcbc", shoe: BROWN, hat: "straw" }, topic: "E" },
  { name: "만세 소녀", label: "일제강점기", hello: "나라를 되찾으려던 사람들 이야기야.",
    look: { skin: SKIN, hair: BLACK, style: "braid", top: "#fffaf0", topD: "#e5dccb", bottom: "#1f2a44", shoe: BLACK, neck: "flag" }, topic: "F" },
  { name: "광복둥이", label: "광복·6·25 전쟁", hello: "광복 이후 우리 이야기를 해 볼까?",
    look: { skin: SKIN, hair: BLACK, style: "short", top: "#1f2a44", topD: "#141c30", bottom: "#1f2a44", shoe: BLACK, hat: "student" }, topic: "G" },
  { name: "역사 선생님", label: "아무 시대나", hello: "어느 시대 문제가 나올지 나도 몰라!",
    look: { skin: SKIN, hair: BROWN, style: "long", top: "#a98be0", topD: "#8a6cc0", bottom: "#4a5168", shoe: BLACK, neck: "scarf" }, topic: "all" },
];

export const TYPE_LABEL = { ox: "OX 퀴즈", choice: "4지선다", short: "주관식" };

// 수업 차시 번호로 문제 묶음 정하기 (quiz-data.js 를 만들 때 사용)
export function topicOf(unit, lesson) {
  const n = Number((String(lesson).match(/\((\d+)/) || [])[1] ?? 0);
  if (unit === "1단원") return n <= 5 ? "A" : n <= 11 ? "B" : "C";
  if (unit === "2단원") return n <= 7 ? "D" : "E";
  if (unit === "3단원") return n <= 7 ? "F" : "G";
  return "all";
}

/* 문제 뽑기: 고양이의 묶음에서, 최근에 낸 문제는 피해서, 형식(OX/객관식/주관식)도 무작위 */
export function pickQuestion(items, topic, recent = [], rnd = Math.random) {
  let pool = items.map((it, i) => ({ it, i })).filter(({ it }) => topic === "all" || it.topic === topic);
  if (!pool.length) pool = items.map((it, i) => ({ it, i }));
  const fresh = pool.filter(({ i }) => !recent.includes(i));
  const from = fresh.length ? fresh : pool;
  const { it, i } = from[Math.floor(rnd() * from.length)];
  const types = ["ox", "choice", "short"].filter(t => it[t]);
  const type = types[Math.floor(rnd() * types.length)];
  const src = it[type];
  const q = { index: i, type, text: src.q, explain: src.explain || "", lesson: `${it.unit} ${it.lesson}`, era: it.era };
  if (type === "ox") q.answer = !!src.answer;
  if (type === "short") { q.answer = src.answer; q.accept = src.accept || []; }
  if (type === "choice") {
    // 보기 순서도 섞기
    const order = src.options.map((_, k) => k);
    for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
    q.options = order.map(k => src.options[k]);
    q.answer = order.indexOf(src.answer);
  }
  return q;
}

const norm = s => String(s ?? "").normalize("NFC").toLowerCase()
  .replace(/[\s·・.,'"‘’“”()\[\]\-~!?。、]/g, "")
  .replace(/^(\d+)년$/, "$1");

/* 채점: OX → true/false, 객관식 → 보기 번호, 주관식 → 글자 (띄어쓰기·가운뎃점·'년' 무시) */
export function checkAnswer(q, given) {
  if (q.type === "ox") return given === q.answer;
  if (q.type === "choice") return Number(given) === q.answer;
  const g = norm(given);
  if (!g) return false;
  return [q.answer, ...(q.accept || [])].some(a => norm(a) === g);
}

/* 정답을 사람이 읽을 수 있게 */
export function answerText(q) {
  if (q.type === "ox") return q.answer ? "O" : "X";
  if (q.type === "choice") return `${q.answer + 1}번 ${q.options[q.answer]}`;
  return q.answer;
}
