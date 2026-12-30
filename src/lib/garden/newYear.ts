import type { Prefs } from "@/lib/data-store";
import { fromKey, toKey, type DateKey } from "@/lib/date";
import type { ChristmasPref } from "./christmas";

/**
 * 새해 온실 — a 2027 calendar page, a sunrise in the window and music-box
 * new-year songs. "auto" (default): from 26 December (the day after Christmas)
 * until the end of the 설날 holidays. "on" / "off": always / never.
 */
export type NewYearPref = ChristmasPref;

/**
 * Last day of the 설날 holidays (incl. a substitute holiday), by year. 2027: 설날
 * is Sat 6 Feb, holidays 5–7 Feb, Sunday overlap → substitute Mon 8 Feb.
 * 2028: 설날 Wed 26 Jan, holidays 25–27 Jan. Other years: 31 January.
 */
export const SEOLLAL_END: Record<number, string> = { 2027: "02-08", 2028: "01-27" };

export function newYearSeasonEnd(year: number): DateKey {
  return `${year}-${SEOLLAL_END[year] ?? "01-31"}`;
}

export function inNewYearSeason(d: Date): boolean {
  const k = toKey(d);
  const m = d.getMonth() + 1;
  if (m === 12) return d.getDate() >= 26;
  return k <= newYearSeasonEnd(d.getFullYear());
}

/** the year the season greets: December looks ahead to next year */
export function newYearOf(d: Date): number {
  return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
}

export function newYearOn(prefs: Pick<Prefs, "newYear">, today: DateKey | Date | null): boolean {
  if (!today) return false;
  const p = prefs.newYear ?? "auto";
  return p === "on" || (p === "auto" && inNewYearSeason(typeof today === "string" ? fromKey(today) : today));
}

/** what Selly says when the sunrise window is tapped */
export const SUNRISE_LINES = [
  "새해 첫 햇살이야 🌅\n올해도 천천히 같이 가자.",
  "해가 뜨는 걸 보면\n마음도 조금 따뜻해져.",
  "올해는 무리하지 말고,\n쉬어 가도 괜찮아 ♡",
  "새해 복 많이 받아!\n내가 옆에 있을게.",
  "새로운 해에도\n너의 하루를 응원해 ☀️",
];
