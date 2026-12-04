import type { BodyPhase } from "./phase";

/**
 * 셀리와 루나가 노는 장면 — Selly walks over to Luna and they share a line each.
 * The game follows today's estimated phase: lively days hop together,
 * tired days sit close. Company and play only — no health claims. ⚠️ 전문가 검토 전.
 */

/** where Luna sits (world px, bottom-centre): left of Selly's cushion */
export const LUNA_AT = { x: 418, y: 992 };
/** where Selly stands to play: just right of Luna, facing her */
export const PLAY_SPOT = { x: 500, y: 984 };

export type PlayStyle = "hop" | "rest";
export interface LunaScene {
  style: PlayStyle;
  /** [Selly's line, Luna's answer] */
  chat: [string, string];
}

export const PLAY_STYLE: Record<BodyPhase | "none" | "post", PlayStyle> = {
  period: "rest",
  follicular: "hop",
  ovulation: "hop",
  luteal: "rest",
  pms: "rest",
  none: "hop",
  post: "rest",
};

export const LUNA_CHATS: Record<BodyPhase | "none" | "post", [string, string][]> = {
  period: [
    ["담요 더 가져올까?", "응… 옆에 있어 줘."],
    ["오늘은 같이 가만히 있자.", "좋아. 따뜻하다…"],
    ["따뜻한 거 마실래?", "응, 셀리랑 같이."],
  ],
  follicular: [
    ["루나, 오늘 기운 좀 나?", "응! 같이 뛰어 볼래?"],
    ["꽃 보러 갈까?", "좋아, 나 먼저 간다~"],
    ["새싹이 쑥쑥 자라는 날이야!", "우리도 쑥쑥! 폴짝!"],
  ],
  ovulation: [
    ["오늘 루나 반짝반짝해!", "같이 춤출래? ✨"],
    ["햇빛 같이 쬘까?", "응, 오늘 기분 좋아!"],
    ["꽃관 예쁘다!", "셀리 것도 만들어 줄게!"],
  ],
  luteal: [
    ["간식 나눠 먹을래?", "응, 천천히 먹자."],
    ["조금 졸리지?", "응… 셀리 어깨 빌려줘."],
    ["오늘은 느긋하게 놀자.", "좋아, 포근하게."],
  ],
  pms: [
    ["오늘은 내가 꼭 안아 줄게.", "고마워, 셀리."],
    ["괜히 서러운 날이지?", "응. 그래도 네가 있어서 괜찮아."],
    ["예민해도 괜찮아, 루나.", "응… 조금만 같이 있자."],
  ],
  post: [
    ["루나, 같이 차 마실래?", "좋아, 따뜻하게."],
    ["오늘 하늘 예쁘다.", "응, 같이 보자."],
  ],
  none: [
    ["루나야, 안녕!", "안녕 셀리! 같이 놀자!"],
    ["오늘 뭐 하고 놀까?", "폴짝폴짝 놀이!"],
  ],
};

/** a scene for today's phase (null phase = no period logged yet); `r` in [0,1) picks the chat */
export function lunaScene(phase: BodyPhase | "post" | null, r = Math.random()): LunaScene {
  const key = phase ?? "none";
  const chats = LUNA_CHATS[key];
  return { style: PLAY_STYLE[key], chat: chats[Math.floor(r * chats.length) % chats.length] };
}

/** growth for playing together: once a day */
export const PLAY_EXP = 2;

/* ---- a tiny cue line from Selly's brain to Luna (she lives in her own component) ---- */
export interface LunaCue {
  say: string;
  anim: PlayStyle;
  ms: number;
}
const subs = new Set<(c: LunaCue) => void>();
export function cueLuna(c: LunaCue) {
  subs.forEach((f) => f(c));
}
export function onLunaCue(f: (c: LunaCue) => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}
