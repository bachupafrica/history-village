// 마을 상점 — 엽전(🪙) 보상, 내 캐릭터 꾸미기 아이템, 저장 (그림 없는 순수 함수: 테스트에서도 사용)

export const REWARD = { right: 10, wrong: 2 }; // 맞히면 엽전 10닢, 틀려도 도전 상으로 2닢

/* 아이템: 칸(slot)마다 하나만 착용. skin·hair·fit 은 늘 하나 착용, hat·neck 은 다시 누르면 벗어요.
   set: 그림 모습(look)에 덮어쓸 값 */
export const ITEMS = [
  { id: "skin-1", slot: "skin", name: "피부색 1", price: 0, set: { skin: "#f6cfa8" } },
  { id: "skin-2", slot: "skin", name: "피부색 2", price: 0, set: { skin: "#e8b98f" } },
  { id: "skin-3", slot: "skin", name: "피부색 3", price: 0, set: { skin: "#c68a5e" } },

  { id: "hair-black", slot: "hair", name: "까만 짧은 머리", price: 0,  set: { hair: "#2b2233", style: "short" } },
  { id: "hair-brown", slot: "hair", name: "갈색 짧은 머리", price: 20, set: { hair: "#6b4a35", style: "short" } },
  { id: "hair-long",  slot: "hair", name: "까만 긴 머리",   price: 30, set: { hair: "#2b2233", style: "long" } },
  { id: "hair-longb", slot: "hair", name: "갈색 긴 머리",   price: 40, set: { hair: "#6b4a35", style: "long" } },
  { id: "hair-braid", slot: "hair", name: "댕기 머리",      price: 50, set: { hair: "#2b2233", style: "braid" } },
  { id: "hair-knot",  slot: "hair", name: "상투",           price: 60, set: { hair: "#2b2233", style: "knot" } },

  { id: "fit-basic",   slot: "fit", name: "노란 티셔츠",   price: 0,   set: { top: "#f2c14e", topD: "#d9a535", bottom: "#3f6fb0", shoe: "#5a3620" } },
  { id: "fit-green",   slot: "fit", name: "초록 저고리",   price: 30,  set: { top: "#5aa85a", topD: "#3f8a46", bottom: "#f4e4c4", shoe: "#2b2233" } },
  { id: "fit-pink",    slot: "fit", name: "분홍 한복",     price: 40,  set: { top: "#f28aa8", topD: "#d0607f", bottom: "#c8553d", shoe: "#2b2233" } },
  { id: "fit-leather", slot: "fit", name: "구석기 가죽옷", price: 50,  set: { top: "#a9774a", topD: "#7f5530", bottom: "#8a5a33", shoe: "#7f5530" } },
  { id: "fit-hwarang", slot: "fit", name: "화랑 옷",       price: 80,  set: { top: "#e8833a", topD: "#c4652a", bottom: "#f4e4c4", shoe: "#2b2233" } },
  { id: "fit-scholar", slot: "fit", name: "선비 도포",     price: 100, set: { top: "#f4efe6", topD: "#d6ccbb", bottom: "#f4efe6", shoe: "#2b2233" } },
  { id: "fit-student", slot: "fit", name: "옛날 교복",     price: 120, set: { top: "#1f2a44", topD: "#141c30", bottom: "#1f2a44", shoe: "#2b2233" } },
  { id: "fit-king",    slot: "fit", name: "임금 곤룡포",   price: 300, set: { top: "#c8553d", topD: "#f2c14e", bottom: "#94392a", shoe: "#2b2233" } },

  { id: "hat-band",    slot: "hat", name: "빨간 머리띠", price: 30,  set: { hat: "band" } },
  { id: "hat-ribbon",  slot: "hat", name: "분홍 리본",   price: 40,  set: { hat: "ribbon" } },
  { id: "hat-flower",  slot: "hat", name: "꽃 화관",     price: 60,  set: { hat: "flower" } },
  { id: "hat-straw",   slot: "hat", name: "밀짚모자",    price: 60,  set: { hat: "straw" } },
  { id: "hat-student", slot: "hat", name: "학생모",      price: 100, set: { hat: "student" } },
  { id: "hat-gat",     slot: "hat", name: "선비 갓",     price: 120, set: { hat: "gat" } },
  { id: "hat-helmet",  slot: "hat", name: "고구려 투구", price: 150, set: { hat: "helmet" } },
  { id: "hat-crown",   slot: "hat", name: "신라 금관",   price: 300, set: { hat: "crown" } },

  { id: "neck-scarf",  slot: "neck", name: "빨간 목도리", price: 40, set: { neck: "scarf" } },
  { id: "neck-beads",  slot: "neck", name: "구슬 목걸이", price: 60, set: { neck: "beads" } },
  { id: "neck-flag",   slot: "neck", name: "태극기 배지", price: 80, set: { neck: "flag" } },
];
export const SLOTS = [
  { id: "fit", name: "옷" }, { id: "hat", name: "모자" }, { id: "hair", name: "머리" },
  { id: "neck", name: "장신구" }, { id: "skin", name: "피부색" },
];
const OPTIONAL = new Set(["hat", "neck"]);
const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const FREE = ITEMS.filter(i => i.price === 0).map(i => i.id);

export const KEY = "edu-games-walk-v1";
export function freshState() {
  return { coins: 0, solved: 0, tried: 0, owned: [...FREE], wear: { skin: "skin-1", hair: "hair-black", fit: "fit-basic", hat: null, neck: null } };
}

export function load(storage) {
  try {
    const s = JSON.parse(storage?.getItem(KEY) || "null");
    if (!s || typeof s.coins !== "number") return freshState();
    const base = freshState();
    const st = { ...base, ...s, wear: { ...base.wear, ...(s.wear || {}) } };
    st.owned = [...new Set([...FREE, ...(Array.isArray(st.owned) ? st.owned : []).filter(id => byId[id])])];
    for (const k of Object.keys(base.wear)) {
      const id = st.wear[k];
      if (id && (!st.owned.includes(id) || byId[id].slot !== k)) st.wear[k] = base.wear[k];
    }
    st.coins = Math.max(0, Math.floor(st.coins) || 0);
    return st;
  } catch { return freshState(); }
}
export function save(storage, st) { try { storage?.setItem(KEY, JSON.stringify(st)); } catch { /* 저장 못 해도 계속 */ } }

export function addReward(st, ok) {
  st.tried++; if (ok) st.solved++;
  const n = ok ? REWARD.right : REWARD.wrong;
  st.coins += n;
  return n;
}

/* 사기: 'bought' | 'owned' | 'poor' | 'none'. 사면 바로 입어요. */
export function buy(st, id) {
  const it = byId[id]; if (!it) return "none";
  if (st.owned.includes(id)) return "owned";
  if (st.coins < it.price) return "poor";
  st.coins -= it.price; st.owned.push(id); st.wear[it.slot] = id;
  return "bought";
}
/* 입기/벗기 (모자·장신구는 다시 누르면 벗어요) */
export function toggleWear(st, id) {
  const it = byId[id]; if (!it || !st.owned.includes(id)) return false;
  if (st.wear[it.slot] === id && OPTIONAL.has(it.slot)) st.wear[it.slot] = null;
  else st.wear[it.slot] = id;
  return true;
}
/* 그림용 모습. preview: 입어 보기할 아이템 id */
export function lookOf(st, preview) {
  const w = { ...st.wear };
  if (preview && byId[preview]) w[byId[preview].slot] = preview;
  const look = { hat: null, neck: null };
  for (const slot of ["skin", "hair", "fit", "hat", "neck"]) if (w[slot] && byId[w[slot]]) Object.assign(look, byId[w[slot]].set);
  return look;
}
export const item = id => byId[id];
