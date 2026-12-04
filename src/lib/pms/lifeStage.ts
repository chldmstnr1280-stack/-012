import { analyzeCycle, type CycleInfo } from "@/lib/cycle";
import type { AppData } from "@/lib/data-store";
import { addDays, type DateKey } from "@/lib/date";
import { bodyToday } from "@/lib/body/phase";

/**
 * 나의 시기 — what the user says about her own stage (optional, never inferred).
 *  · cycling: 규칙적으로 생리해요
 *  · peri:    완경 전환기 같아요 (periods changing)
 *  · post:    완경 이후예요 (no period for 12 months or more)
 *  · unsure:  잘 모르겠어요
 * "post" turns period predictions off everywhere and makes any bleeding a
 * reason to see a doctor (NHS). ⚠️ 전문가 검토 전.
 */
export type LifeStage = "cycling" | "peri" | "post" | "unsure";

export const LIFE_STAGES: { id: LifeStage; label: string; hint: string }[] = [
  { id: "cycling", label: "생리를 하고 있어요", hint: "" },
  { id: "peri", label: "완경 전환기 같아요", hint: "생리 간격이나 양이 달라지고 있어요" },
  { id: "post", label: "완경 이후예요", hint: "생리가 12개월 넘게 없었어요" },
  { id: "unsure", label: "잘 모르겠어요", hint: "" },
];

export const stageOf = (data: Pick<AppData, "cycleContext">): LifeStage | null => data.cycleContext?.lifeStage ?? null;
export const isPost = (data: Pick<AppData, "cycleContext">) => stageOf(data) === "post";

/** the same cycle analysis with every prediction removed */
export function withoutPredictions(info: CycleInfo): CycleInfo {
  return { ...info, irregular: false, predictedPeriodDays: new Set(), fertileDays: new Set(), ovulationDays: new Set(), nextStart: null, expectedStart: null, overdue: 0 };
}

/** analyzeCycle for this user: no predictions after menopause */
export function cycleFor(data: AppData, today: DateKey | null, horizon = 3): CycleInfo {
  const info = analyzeCycle(data.periodDays, today, horizon);
  return isPost(data) ? withoutPredictions(info) : info;
}

/** 오늘 몸속에서는 for this user: not shown after menopause */
export function bodyTodayFor(data: AppData, today: DateKey) {
  return isPost(data) ? null : bodyToday(data.periodDays, today);
}

/** how far back bleeding after menopause counts for the 진료 신호등 (days) */
export const POST_BLEED_WINDOW = 90;

/**
 * Bleeding recorded after the user said "완경 이후예요": period days or 생리 아닌
 * 출혈, on/after the day she chose it and within the last 90 days.
 */
export function postBleedDays(data: AppData, today: DateKey): DateKey[] {
  if (!isPost(data)) return [];
  const since = [data.cycleContext?.lifeStageAt ?? "0000-00-00", addDays(today, -(POST_BLEED_WINDOW - 1))].sort().pop()!;
  const days = new Set<DateKey>();
  for (const d of data.periodDays ?? []) if (d >= since && d <= today) days.add(d);
  for (const [d, s] of Object.entries(data.symptoms ?? {})) if (s.spotting && d >= since && d <= today) days.add(d);
  return [...days].sort();
}
