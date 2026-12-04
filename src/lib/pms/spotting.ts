import type { AppData } from "@/lib/data-store";
import { addDays, type DateKey } from "@/lib/date";

/** how far back 생리 아닌 출혈 counts for the 진료 신호등 (days) */
export const SPOTTING_WINDOW = 90;

/**
 * 생리 아닌 출혈 recorded in the last `window` days (today included), leaving out
 * days that are also logged as period days. ⚠️ 전문가 검토 전.
 */
export function recentSpotting(data: AppData, today: DateKey, window = SPOTTING_WINDOW): { days: DateKey[]; afterSex: DateKey[] } {
  const from = addDays(today, -(window - 1));
  const period = new Set(data.periodDays ?? []);
  const days = Object.entries(data.symptoms ?? {})
    .filter(([d, s]) => d >= from && d <= today && !!s.spotting && !period.has(d))
    .map(([d]) => d)
    .sort();
  return { days, afterSex: days.filter((d) => data.symptoms[d]?.spotting?.afterSex) };
}
