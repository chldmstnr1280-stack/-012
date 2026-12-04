import type { BodyPhase } from "./phase";

/**
 * 루나 (Luna) — 셀리의 새로운 친구. 몸의 변화를 함께하는 주기 친구.
 * Her look follows today's estimated cycle phase (see phase.ts).
 * `caption` is the user's own copy from the Luna sheet, as given.
 * `line` is what Luna says when tapped — feelings and company only, no health claims.
 * ⚠️ 전문가 검토 전.
 */
export const LUNA_COPY: Record<BodyPhase, { img: string; caption: string; line: string }> = {
  period: { img: "/luna/luna-1.png", caption: "몸을 쉬게 하고 에너지를 회복하는 시간", line: "오늘은 나랑 같이 푹 쉬자. 따뜻하게 덮고 있어." },
  follicular: { img: "/luna/luna-2.png", caption: "에너지가 차오르고 활력이 생기는 시간", line: "조금씩 기운이 돌아오는 느낌이야!" },
  ovulation: { img: "/luna/luna-3.png", caption: "가장 빛나고 생명력이 높은 시간", line: "오늘은 반짝반짝한 날이야 ✨" },
  luteal: { img: "/luna/luna-4.png", caption: "몸이 차분해지고 안정을 찾는 시간", line: "천천히 해도 괜찮아. 포근하게 있자." },
  pms: { img: "/luna/luna-5.png", caption: "감정이 예민해지고 몸이 더 민감해질 수 있는 시간", line: "예민해도 괜찮아. 오늘은 내가 옆에 있을게." },
};

/** no period logged yet: Luna in her cheerful look, asking for a start date */
export const LUNA_NO_DATA = { img: "/luna/luna-2.png", line: "생리 시작일을 기록해 주면 내 모습이 바뀌어!" };

/** after menopause (the user said so): Luna just keeps her company */
export const LUNA_POST = { img: "/luna/luna-4.png", line: "오늘도 내가 옆에 있을게. 천천히 지내자." };

export const LUNA_INTRO = "몸의 변화를 함께하는 주기 친구";
