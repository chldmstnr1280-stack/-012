import { MED_KINDS, type MedKind, type MedRelief } from "@/data/pmsSymptoms";
import { groupPeriods } from "@/lib/cycle";
import type { AppData } from "@/lib/data-store";
import { addDays, type DateKey } from "@/lib/date";

/** how far back the 진통제 summary looks (days) */
export const MEDS_WINDOW = 90;
/** days before a period start that count as "around the period" */
export const AROUND_BEFORE = 3;

export interface MedsSummary {
  days: DateKey[];
  /** of those, days within a period or the 3 days before it */
  aroundPeriod: number;
  maxDoses: number;
  relief: Record<MedRelief, number>;
  kinds: { id: MedKind; label: string; days: number }[];
}

/**
 * 진통제 기록 for the doctor's summary: just counts from the user's own records.
 * The app never suggests a medicine or a dose. ⚠️ 전문가 검토 전.
 */
export function medsSummary(data: AppData, today: DateKey, window = MEDS_WINDOW): MedsSummary {
  const from = addDays(today, -(window - 1));
  const days = Object.keys(data.symptoms ?? {})
    .filter((d) => d >= from && d <= today && !!data.symptoms[d]?.meds)
    .sort();
  const around = new Set<DateKey>();
  for (const p of groupPeriods((data.periodDays ?? []).filter((d) => d <= today)))
    for (let d = addDays(p.start, -AROUND_BEFORE); d <= p.end; d = addDays(d, 1)) around.add(d);
  const relief: Record<MedRelief, number> = { yes: 0, some: 0, no: 0 };
  const kindDays = new Map<MedKind, number>();
  let maxDoses = 0;
  for (const d of days) {
    const m = data.symptoms[d]!.meds!;
    maxDoses = Math.max(maxDoses, m.doses);
    if (m.relief) relief[m.relief]++;
    for (const k of m.kinds ?? []) kindDays.set(k, (kindDays.get(k) ?? 0) + 1);
  }
  const kinds = MED_KINDS.filter((k) => kindDays.has(k.id))
    .map((k) => ({ id: k.id as MedKind, label: k.label, days: kindDays.get(k.id)! }))
    .sort((a, b) => b.days - a.days);
  return { days, aroundPeriod: days.filter((d) => around.has(d)).length, maxDoses, relief, kinds };
}

/**
 * Periods (of the last 3) where, around the period, cramps were rated 심함(3)+
 * and the painkiller was recorded as "안 나아졌어요" on the same day.
 */
export function painNotHelpedPeriods(data: AppData, today: DateKey): number {
  const periods = groupPeriods((data.periodDays ?? []).filter((d) => d <= today)).slice(-3);
  return periods.filter((p) => {
    for (let d = addDays(p.start, -AROUND_BEFORE); d <= p.end; d = addDays(d, 1)) {
      const s = data.symptoms?.[d];
      if (s?.meds?.relief === "no" && (s.scores.cramps ?? 0) >= 3) return true;
    }
    return false;
  }).length;
}

/** one line for the printed summary */
export function medsLine(s: MedsSummary): string {
  if (!s.days.length) return "최근 3개월 기록 없음";
  const max = s.maxDoses >= 3 ? "3번 이상" : `${s.maxDoses}번`;
  const rel = [s.relief.yes && `나아짐 ${s.relief.yes}`, s.relief.some && `조금 ${s.relief.some}`, s.relief.no && `안 나아짐 ${s.relief.no}`].filter(Boolean).join(" · ");
  const kinds = s.kinds.length ? ` · 종류: ${s.kinds.map((k) => `${k.label} ${k.days}일`).join(", ")}` : "";
  return `최근 3개월 ${s.days.length}일 (생리 전후 ${s.aroundPeriod}일) · 하루 최대 ${max}${rel ? ` · 효과: ${rel}` : ""}${kinds}`;
}
