/* ================================================================
   ✏️ 게임 목록 — 새 게임을 추가할 때는 여기에 한 묶음만 복사해서 넣으세요.
   - folder : 게임 폴더 이름 (그 폴더 안에 index.html이 있어야 해요)
   - thumb  : 썸네일 그림 (thumbs 폴더 안, 가로 640px WebP 권장)
   - era    : 아래 ERAS 중 하나
   - added  : 올린 날짜 (최신순 정렬과 NEW 표시에 사용)
   ================================================================ */
export const GAMES = [
  { folder: "prehistoric", thumb: "thumbs/prehistoric.webp", title: "선사시대 생존기",
    era: "선사시대", unit: "1단원", added: "2026-12-16",
    desc: "구석기에서 신석기, 청동기까지 차례로 살아 보며 먹을거리를 찾고 도구를 만들어요." },
  { folder: "goryeo-escape", thumb: "thumbs/goryeo-escape.webp", title: "고려의 비밀 성",
    era: "고려", unit: "1단원", added: "2026-12-16",
    desc: "고려 마을을 돌아다니며 사람들과 이야기하고 문제를 풀어 시간의 문을 열어요." },
  { folder: "joseon-royal", thumb: "thumbs/joseon-royal.webp", title: "눈 떠보니 조선 왕?!",
    era: "조선", unit: "2단원", added: "2026-12-16",
    desc: "태조부터 순종까지 27명의 왕 가운데 한 명이 되어 사라진 왕실 기록을 되찾아요." },
  { folder: "late-joseon", thumb: "thumbs/late-joseon.webp", title: "조선에서 살아남기",
    era: "조선 전기", unit: "2단원", added: "2026-12-16",
    desc: "1446년 세종 임금 시절, 평민 농민이 되어 마을을 걸으며 하루하루 살아가요." },
  { folder: "gyeongseong-radio", thumb: "thumbs/gyeongseong-radio.webp", title: "경성 방송국",
    era: "일제강점기", unit: "3단원", added: "2026-12-16",
    desc: "라디오 방송으로 나라를 되찾기 위한 사람들의 외침과 그 시절 소식을 들어요." },
  { folder: "1919", thumb: "thumbs/1919.webp", title: "그해, 우리는 살아 있었다",
    era: "일제강점기", unit: "3단원", added: "2026-12-16",
    desc: "1910~1945년, 그 시대의 마을과 거리를 직접 걸으며 역사를 만나는 3D 모험이에요." },
];

export const ERAS = ["선사시대", "고조선", "삼국시대", "남북국", "고려", "조선", "조선 전기", "조선 후기", "개항기", "일제강점기", "현대"];
export const NEW_DAYS = 14; // 올린 지 며칠까지 NEW 표시할지
