import { analyzeCycle, groupPeriods } from "@/lib/cycle";
import type { AppData } from "@/lib/data-store";
import { addDays, diffDays, type DateKey } from "@/lib/date";
import { IMPACT_NUDGE } from "@/data/safety";
import { analysePms } from "./analysis";
import { heavyImpactCycles, symptomFocus, type SymptomFocus } from "./clinical";
import { recentSpotting } from "./spotting";
import { painNotHelpedPeriods } from "./meds";
import { postBleedDays, stageOf } from "./lifeStage";

/**
 * 진료 신호등 — where the user stands, from her own records, against the
 * "see a doctor if…" lines the app already keeps with their NHS sources
 * (data/lateCycle.ts › doctor card). It never names an illness.
 *
 *  🟢 watch    — nothing in the records meets those lines (keep recording)
 *  🟡 consult  — at least one line is met: consider booking a visit
 *  🔴 is not computed from records: urgent signs are things the user feels now,
 *     so they are listed for her to check herself (see URGENT_SIGNS).
 * ⚠️ 전문가 검토 전.
 */
export type SignalLevel = "watch" | "consult";
export type Department = "gyn" | "psy";

export interface SignalReason {
  id: "impact" | "pain" | "missed" | "irregular" | "long" | "heavy" | "spotting" | "painkiller" | "postBleed" | "periMore";
  text: string;
  /** which source line it rests on (LATE_SOURCES id) */
  source: "nhs-pms" | "nhs-pain" | "nhs-missed" | "nhs-irregular" | "nhs-heavy" | "nhs-ibleed" | "nhs-pmb" | "nhs-meno";
  departments: Department[];
}

export interface CareSignal {
  level: SignalLevel;
  reasons: SignalReason[];
  departments: Department[];
  focus: SymptomFocus | null;
  /** how much the records can say: analysed PMS cycles and logged cycle lengths */
  basis: { pmsCycles: number; cycleLengths: number; periods: number };
}

export const DEPARTMENT_NAME: Record<Department, string> = { gyn: "산부인과", psy: "정신건강의학과" };

export const SIGNAL = {
  /** "3번 연속 건너뜀": days since the last logged start ≥ this many average cycles */
  missedCycles: 3,
  /** a period longer than this (days) in the last 3 */
  longPeriod: 7,
  /** cycle lengths needed before "불규칙" is said */
  irregularMinLengths: 3,
  /** cycles where cramps ≥ 3 and life impact ≥ 3 */
  painCycles: 2,
  /** periods (of the last 3) with any NHS heavy-period sign recorded */
  heavyPeriods: 2,
  /** periods (of the last 3) with severe cramps the painkiller didn't help */
  painkillerPeriods: 2,
};

const SPOTTING_WINDOW_LABEL = "3개월";

export function careSignal(data: AppData, today: DateKey): CareSignal {
  const days = (data.periodDays ?? []).filter((d) => d <= today);
  const info = analyzeCycle(days, today);
  const pattern = analysePms(days, data.symptoms ?? {}, today, info.nextStart);
  const periods = groupPeriods(days);
  const reasons: SignalReason[] = [];
  const stage = stageOf(data);
  const post = stage === "post";
  const f = symptomFocus(pattern.cycles);
  const pmsDepts: Department[] = f.focus === "mood" ? ["psy", "gyn"] : f.focus === "both" ? ["gyn", "psy"] : ["gyn"];

  const heavy = heavyImpactCycles(pattern);
  if (heavy >= IMPACT_NUDGE.cycles)
    reasons.push({ id: "impact", text: `생리 전후 증상이 일상생활에 ‘심하게’ 영향을 줬다고 기록한 주기가 ${heavy}번 있어요.`, source: "nhs-pms", departments: pmsDepts });

  const painful = pattern.cycles.filter((c) => c.impactMax >= IMPACT_NUDGE.score && c.symptoms.some((s) => s.id === "cramps" && s.max >= 3)).length;
  if (painful >= SIGNAL.painCycles) reasons.push({ id: "pain", text: `생리통을 ‘심함’ 이상으로, 일상에 영향이 있었다고 기록한 주기가 ${painful}번 있어요.`, source: "nhs-pain", departments: ["gyn"] });

  const last = periods[periods.length - 1];
  if (last && info.hasHistory && !post) {
    const since = diffDays(last.start, today);
    if (since >= info.avgCycle * SIGNAL.missedCycles + 7)
      reasons.push({ id: "missed", text: `마지막 생리 기록 뒤로 ${since}일 동안 새 생리가 기록되지 않았어요(평소 주기의 3배가 넘어요). 기록을 놓친 게 아니라면 상담을 고려해 볼 만해요.`, source: "nhs-missed", departments: ["gyn"] });
  }
  if (!post && info.irregular && info.cycleLengths.length >= SIGNAL.irregularMinLengths)
    reasons.push({ id: "irregular", text: "최근 주기 길이가 들쭉날쭉하게 기록됐어요(차이가 크거나 21~35일을 벗어나요).", source: "nhs-irregular", departments: ["gyn"] });

  const long = periods.slice(-3).filter((p) => p.end < today && p.length > SIGNAL.longPeriod);
  if (long.length && !post) reasons.push({ id: "long", text: `최근 생리 중 ${long.length}번이 ${SIGNAL.longPeriod}일보다 길게 기록됐어요.`, source: "nhs-irregular", departments: ["gyn"] });

  // NHS heavy-period signs (pad every 1–2 h, clots > 2.5 cm, bleeding through) in 2 of the last 3 periods
  const heavyIn = periods.slice(-3).filter((p) => {
    for (let d = p.start; d <= p.end; d = addDays(d, 1)) if (data.symptoms?.[d]?.flow?.signs?.length) return true;
    return false;
  }).length;
  if (heavyIn >= SIGNAL.heavyPeriods && !post)
    reasons.push({ id: "heavy", text: `최근 생리 ${Math.min(3, periods.length)}번 중 ${heavyIn}번, 생리량이 많을 때의 신호(1~2시간마다 교체, 큰 핏덩어리, 옷에 샘)를 기록했어요.`, source: "nhs-heavy", departments: ["gyn"] });

  // NHS period pain: "severe or worse than usual, and painkillers have not helped" — recorded around 2 of the last 3 periods
  const notHelped = painNotHelpedPeriods(data, today);
  if (notHelped >= SIGNAL.painkillerPeriods)
    reasons.push({ id: "painkiller", text: `생리통을 ‘심함’ 이상으로 기록한 날, 진통제로 나아지지 않았다고 기록한 생리가 최근 ${notHelped}번 있어요.`, source: "nhs-pain", departments: ["gyn"] });

  // NHS: "See a GP or go to a sexual health clinic if: you're bleeding between periods or after sex" — any time
  // NHS menopause: "you still have periods but your bleeding pattern has changed and you're bleeding more, not less, than before"
  if (stage === "peri" && heavyIn >= 1 && heavyIn < SIGNAL.heavyPeriods)
    reasons.push({ id: "periMore", text: "완경 전환기로 알려 주셨고, 최근 생리 중 생리량이 많을 때의 신호를 기록했어요. 출혈이 전보다 많아졌다면 상담을 권해요.", source: "nhs-meno", departments: ["gyn"] });

  // NHS: "you've noticed bleeding from your vagina after your menopause, even if it's only a small amount or it's only happened once"
  const pb = postBleedDays(data, today);
  if (pb.length)
    reasons.push({ id: "postBleed", text: `완경 이후로 알려 주셨는데, 출혈을 ${pb.length}일 기록했어요. 양이 적거나 한 번뿐이어도 진료를 받아 보라고 안내해요.`, source: "nhs-pmb", departments: ["gyn"] });

  const sp = recentSpotting(data, today);
  if (sp.days.length && !post)
    reasons.push({
      id: "spotting",
      text: `최근 ${SPOTTING_WINDOW_LABEL} 안에 생리가 아닌 날 출혈을 ${sp.days.length}일 기록했어요${sp.afterSex.length ? `(관계 후 ${sp.afterSex.length}일)` : ""}. 대개 심각하지 않지만 확인을 받아 보라고 안내해요.`,
      source: "nhs-ibleed",
      departments: ["gyn"],
    });

  const departments = [...new Set(reasons.flatMap((r) => r.departments))];
  return {
    level: reasons.length ? "consult" : "watch",
    reasons,
    departments,
    focus: f.focus,
    basis: { pmsCycles: pattern.cycles.length, cycleLengths: info.cycleLengths.length, periods: periods.length },
  };
}

/** Signs to check herself — "바로 진료" — each from a source the app keeps (LATE_SOURCES). */
export const URGENT_SIGNS: { text: string; source: "nhs-pain" | "nhs-ectopic" | "nhs-ibleed" }[] = [
  { text: "생리통이나 아랫배 통증이 아주 심하거나 평소보다 심한데, 진통제로도 나아지지 않을 때 → 빨리 진료를 받아 보세요.", source: "nhs-pain" },
  { text: "최근 생리를 건너뛰었는데 평소와 다른 출혈이 있고, 배(아랫배 포함) 어디든 아플 때 → 되도록 빨리(당일) 진료를 받아 보세요.", source: "nhs-ibleed" },
  { text: "임신 가능성이 있는데 갑자기 찌르듯 심한 배 통증과 심한 어지럼·실신이 함께 올 때 → 바로 119 또는 응급실로 가 주세요.", source: "nhs-ectopic" },
];
