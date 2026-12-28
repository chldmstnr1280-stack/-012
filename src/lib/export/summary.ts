import { addDays, type DateKey } from "@/lib/date";
import type { AppData, Level5 } from "@/lib/data-store";
import { recordedDays } from "@/lib/jitai/snapshot";
import { SYMPTOM_LABEL, type SymptomId } from "@/data/pmsSymptoms";

/**
 * 진료실·상담용 한 장 요약 — the user's own records over a chosen period, as
 * plain counts and averages. Facts only: no interpretation, no advice, nothing
 * about what a number "means". Built on the device; nothing leaves it.
 *
 * Rules (so every number can be checked):
 *  - A day counts as recorded if anything about the user was logged that day.
 *  - Missing ≠ 0: averages use recorded values only; a field never recorded says so.
 *  - Symptom TOP 3: days rated 심함(3) or 매우 심함(4) (at least one); ties by days rated at all.
 *  - 진통제: the doses the user logged, added up (no judgement).
 */
export const SUMMARY_RANGES = [14, 30] as const;
export type SummaryRange = (typeof SUMMARY_RANGES)[number];

export interface OnePageSummary {
  from: DateKey;
  to: DateKey;
  days: number;
  recorded: number;
  /** how many days each mood (1–5) was chosen */
  moods: Record<Level5, number>;
  moodDays: number;
  top: { label: string; severe: number; any: number }[];
  meds: { doses: number; days: number };
  /** averages of 1–5 ratings; null = not recorded in this period */
  condition: { sleep: number | null; stress: number | null; energy: number | null };
  conditionDays: { sleep: number; stress: number; energy: number };
  questions: string[];
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

export function buildOnePage(data: AppData, today: DateKey, days: SummaryRange = 14): OnePageSummary {
  const from = addDays(today, -(days - 1));
  const inRange = (d: DateKey) => d >= from && d <= today;
  const recorded = [...recordedDays(data)].filter(inRange).length;

  const moods: Record<Level5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const cond = { sleep: [] as number[], stress: [] as number[], energy: [] as number[] };
  for (const [d, e] of Object.entries(data.entries ?? {})) {
    if (!inRange(d) || !e) continue;
    if (e.mood) moods[e.mood]++;
    for (const k of ["sleep", "stress", "energy"] as const) {
      const v = e.condition?.[k];
      if (v) cond[k].push(v);
    }
  }

  const sym = new Map<SymptomId, { severe: number; any: number }>();
  let doses = 0;
  let medDays = 0;
  for (const [d, s] of Object.entries(data.symptoms ?? {})) {
    if (!inRange(d) || !s) continue;
    if (s.meds?.doses) {
      doses += s.meds.doses;
      medDays++;
    }
    if (s.none) continue;
    for (const [id, v] of Object.entries(s.scores ?? {}) as [SymptomId, number][]) {
      if (!(v >= 1)) continue;
      const c = sym.get(id) ?? { severe: 0, any: 0 };
      c.any++;
      if (v >= 3) c.severe++;
      sym.set(id, c);
    }
  }
  const top = [...sym.entries()]
    .filter(([, c]) => c.severe > 0)
    .sort((a, b) => b[1].severe - a[1].severe || b[1].any - a[1].any)
    .slice(0, 3)
    .map(([id, c]) => ({ label: SYMPTOM_LABEL[id], ...c }));

  return {
    from,
    to: today,
    days,
    recorded,
    moods,
    moodDays: Object.values(moods).reduce((a, b) => a + b, 0),
    top,
    meds: { doses, days: medDays },
    condition: { sleep: avg(cond.sleep), stress: avg(cond.stress), energy: avg(cond.energy) },
    conditionDays: { sleep: cond.sleep.length, stress: cond.stress.length, energy: cond.energy.length },
    questions: (data.visitQuestions ?? []).map((q) => q.trim()).filter(Boolean).slice(0, 3),
  };
}

export const SUMMARY_FOOTER = "본인이 느낀 정도를 정리한 개인 기록이며, 의학적 진단이 아니에요.";
