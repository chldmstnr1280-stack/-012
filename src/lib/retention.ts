import { addDays, diffDays, type DateKey } from "@/lib/date";
import type { AppData } from "@/lib/data-store";
import { recordedDays } from "@/lib/jitai/snapshot";
import { SYMPTOM_LABEL, type SymptomId } from "@/data/pmsSymptoms";

/**
 * 기록이 쌓이면 — what the records add up to, so the user can see what's ahead.
 * Counts only what was recorded (a day with nothing is "not recorded", never 0),
 * and says what happened, never why. No streaks: a gap is just a gap.
 */
export const PATTERN_DAYS = 3; // a first pattern line shows from here
export const SUMMARY_DAYS = 7; // 진료실 한 장 요약 is worth making from here (of the last 14 days)
export const RETURN_GAP = 3; // days away before the welcome-back line

export interface RecordProgress {
  /** recorded days, ever */
  total: number;
  /** recorded days within the last 14 (today included) */
  last14: number;
  /** the most recent recorded day before today */
  lastBefore: DateKey | null;
  /** days since lastBefore (null when there is none) */
  gap: number | null;
  /** most often recorded symptom in the last 14 days (scored ≥ 1) */
  topSymptom: { label: string; days: number } | null;
  stage: "seed" | "growing" | "ready";
}

export function recordProgress(data: AppData, today: DateKey): RecordProgress {
  const days = [...recordedDays(data)].filter((d) => d <= today).sort();
  const from = addDays(today, -13);
  const last14 = days.filter((d) => d >= from).length;
  const before = days.filter((d) => d < today);
  const lastBefore = before.length ? before[before.length - 1] : null;

  const counts = new Map<SymptomId, number>();
  for (const [d, s] of Object.entries(data.symptoms ?? {})) {
    if (d < from || d > today || s.none) continue;
    for (const [id, v] of Object.entries(s.scores) as [SymptomId, number][]) if (v >= 1) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];

  return {
    total: days.length,
    last14,
    lastBefore,
    gap: lastBefore ? diffDays(lastBefore, today) : null,
    topSymptom: top ? { label: SYMPTOM_LABEL[top[0]], days: top[1] } : null,
    stage: days.length < PATTERN_DAYS ? "seed" : last14 < SUMMARY_DAYS ? "growing" : "ready",
  };
}

/** the one pattern line from the user's own records (facts only) */
export function patternLine(p: RecordProgress): string {
  const head = `최근 14일 중 ${p.last14}일 기록했어요.`;
  return p.topSymptom ? `${head} 가장 자주 기록된 건 ‘${p.topSymptom.label}’(${p.topSymptom.days}일)이에요.` : head;
}

/** coming back after a few days away: a kind line, no warning, no reset */
export function returnLine(p: RecordProgress, recordedTodayAlready: boolean): string | null {
  if (recordedTodayAlready || p.gap == null || p.gap < RETURN_GAP) return null;
  return "쉬어간 날도 괜찮아요. 오늘 한 번만 톡 눌러도 이어져요.";
}
