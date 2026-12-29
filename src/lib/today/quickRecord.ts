import { deleteSymptoms, getData, saveEntry, saveSymptoms, setPeriodDays, type AppData, type ConditionKey, type Level5, type Meds, type SymptomDay } from "@/lib/data-store";
import { addDays, diffDays, type DateKey } from "@/lib/date";
import { DRSP_ORDER } from "@/data/drspAreas";
import type { FlowAmount, FlowSign, MedDoses, MedKind, MedRelief, Score, SymptomId } from "@/data/pmsSymptoms";
import { cycleFor } from "@/lib/pms/lifeStage";

/**
 * 오늘 기록 (30초) — one screen that writes into the records the app already
 * keeps (daily entry, symptom day, period days). Every tap saves right away and
 * keeps whatever else that day already holds.
 */

/** the few items shown on ordinary days (DRSP areas: mood, anxiety, irritability, lability, energy, body) */
export const CORE_SYMPTOMS: SymptomId[] = ["low_mood", "anxiety", "irritability", "mood_swings", "fatigue", "cramps", "headache", "bloating"];
/** days before an expected start when the full list is shown */
export const FULL_BEFORE_DAYS = 14;

/**
 * Show every DRSP-area item around a period (the days that matter most for a
 * premenstrual record): on/after a period day, in the 14 days before an
 * expected start, or once an expected start has passed.
 */
export function fullSymptomSet(data: AppData, today: DateKey): boolean {
  const days = (data.periodDays ?? []).filter((d) => d <= today);
  if (!days.length) return false;
  if ([0, 1, 2].some((n) => days.includes(addDays(today, -n)))) return true;
  const info = cycleFor(data, today);
  if (info.overdue > 0) return true;
  return !!info.nextStart && diffDays(today, info.nextStart) <= FULL_BEFORE_DAYS;
}

/** items to show: full or core, always including anything already rated today, in DRSP-area order */
export function symptomsToShow(data: AppData, today: DateKey, all = fullSymptomSet(data, today)): SymptomId[] {
  const rated = Object.keys(data.symptoms?.[today]?.scores ?? {}) as SymptomId[];
  const keep = new Set<SymptomId>([...(all ? DRSP_ORDER : CORE_SYMPTOMS), ...rated]);
  return DRSP_ORDER.filter((id) => keep.has(id));
}

/* ---------- writes (each keeps the rest of the day) ---------- */

export function setMood(date: DateKey, v: Level5 | undefined) {
  const e = getData().entries[date];
  saveEntry(date, { ...(e ?? { condition: {} }), mood: v });
}

export function setCondition(date: DateKey, key: ConditionKey, v: Level5 | undefined) {
  const e = getData().entries[date] ?? { condition: {} };
  const condition = { ...e.condition };
  if (v == null || condition[key] === v) delete condition[key];
  else condition[key] = v;
  saveEntry(date, { ...e, condition });
}

const dayOf = (date: DateKey): Omit<SymptomDay, "updatedAt"> => {
  const d = getData().symptoms[date];
  return { scores: { ...(d?.scores ?? {}) }, impact: { ...(d?.impact ?? {}) }, ...(d?.sleepHours != null ? { sleepHours: d.sleepHours } : {}), ...(d?.note ? { note: d.note } : {}), ...(d?.flow ? { flow: d.flow } : {}), ...(d?.spotting ? { spotting: d.spotting } : {}), ...(d?.meds ? { meds: d.meds } : {}) };
};
const writeDay = (date: DateKey, next: Omit<SymptomDay, "updatedAt">) => {
  const any = next.none || Object.keys(next.scores).length || Object.keys(next.impact).length || next.sleepHours != null || !!next.note || !!next.flow || !!next.spotting || !!next.meds;
  if (any) saveSymptoms(date, next);
  else deleteSymptoms(date);
};

/** tap = 보통(2) · again = 심함(3) · again = 매우 심함(4) · again = not recorded */
export function cycleSymptom(date: DateKey, id: SymptomId): Score | undefined {
  const next = dayOf(date);
  const cur = next.scores[id];
  const v: Score | undefined = cur == null || cur < 2 ? 2 : cur === 4 ? undefined : ((cur + 1) as Score);
  if (v == null) delete next.scores[id];
  else next.scores[id] = v;
  writeDay(date, next); // rating anything drops "증상 없음"
  return v;
}

export function setNoSymptoms(date: DateKey, on: boolean) {
  const d = dayOf(date);
  writeDay(date, on ? { ...d, scores: {}, impact: {}, none: true } : { ...d, scores: {}, impact: {} });
}

/** "증상 때문에 일상이 얼마나 힘들었어?" → the 일상 활동 life-impact item (0–4) */
export function setDailyImpact(date: DateKey, v: Score | undefined) {
  const next = { ...dayOf(date), none: getData().symptoms[date]?.none };
  if (v == null || next.impact.daily === v) delete next.impact.daily;
  else next.impact.daily = v;
  writeDay(date, next);
}

export function setOnPeriod(date: DateKey, on: boolean) {
  setPeriodDays([date], on);
}

export function setFlow(date: DateKey, patch: { amount?: FlowAmount; sign?: FlowSign }) {
  const next = { ...dayOf(date), none: getData().symptoms[date]?.none };
  const cur = { ...(next.flow ?? {}) };
  if (patch.amount) cur.amount = cur.amount === patch.amount ? undefined : patch.amount;
  if (patch.sign) {
    const s = new Set(cur.signs ?? []);
    if (s.has(patch.sign)) s.delete(patch.sign);
    else s.add(patch.sign);
    cur.signs = [...s];
  }
  const clean = { ...(cur.amount ? { amount: cur.amount } : {}), ...(cur.signs?.length ? { signs: cur.signs } : {}) };
  if (Object.keys(clean).length) next.flow = clean;
  else delete next.flow;
  writeDay(date, next);
}

/** 생리 아닌 출혈: `on` toggles it; `afterSex` toggles the "after sex" mark (and turns it on) */
export function setSpotting(date: DateKey, patch: { on?: boolean; afterSex?: boolean }) {
  const next = { ...dayOf(date), none: getData().symptoms[date]?.none };
  let cur = next.spotting ? { ...next.spotting } : null;
  if (patch.on === false) cur = null;
  else if (patch.on === true) cur = cur ?? {};
  if (patch.afterSex != null) {
    cur = cur ?? {};
    if (patch.afterSex) cur.afterSex = true;
    else delete cur.afterSex;
  }
  if (cur) next.spotting = cur;
  else delete next.spotting;
  writeDay(date, next);
}

/**
 * 진통제: `doses` picks how many times (tap the same again = not taken, clears all);
 * `kind` toggles a kind; `relief` picks (tap again = clear). Kind/relief need doses (default 1).
 */
export function setMeds(date: DateKey, patch: { doses?: MedDoses; kind?: MedKind; relief?: MedRelief }) {
  const next = { ...dayOf(date), none: getData().symptoms[date]?.none };
  let cur: Meds | null = next.meds ? { ...next.meds } : null;
  if (patch.doses != null) cur = cur?.doses === patch.doses ? null : { ...(cur ?? {}), doses: patch.doses };
  if (patch.kind) {
    cur = cur ?? { doses: 1 };
    const s = new Set(cur.kinds ?? []);
    if (s.has(patch.kind)) s.delete(patch.kind);
    else s.add(patch.kind);
    cur.kinds = [...s];
    if (!cur.kinds.length) delete cur.kinds;
  }
  if (patch.relief) {
    cur = cur ?? { doses: 1 };
    if (cur.relief === patch.relief) delete cur.relief;
    else cur.relief = patch.relief;
  }
  if (cur) next.meds = cur;
  else delete next.meds;
  writeDay(date, next);
}

/**
 * How many things were filled in on a day (for the anonymous "record complete"
 * count): mood, each condition, each symptom rated, impact, period, flow,
 * spotting, painkillers, "no symptoms". Only a number — never which ones.
 */
export function recordItemCount(data: AppData, date: DateKey): number {
  const e = data.entries[date];
  const s = data.symptoms[date];
  let n = 0;
  if (e?.mood != null) n++;
  n += Object.keys(e?.condition ?? {}).length;
  if (s) {
    n += Object.values(s.scores).filter((v) => (v ?? 0) >= 1).length;
    n += Object.keys(s.impact).length;
    if (s.none) n++;
    if (s.flow) n++;
    if (s.spotting) n++;
    if (s.meds) n++;
  }
  if (data.periodDays.includes(date)) n++;
  return n;
}

/** anything recorded today through this screen (for the daily growth) */
export function recordedToday(data: AppData, date: DateKey): boolean {
  const e = data.entries[date];
  const s = data.symptoms[date];
  return !!(e && (e.mood != null || Object.keys(e.condition ?? {}).length)) || !!(s && (s.none || Object.keys(s.scores).length || Object.keys(s.impact).length || s.flow || s.spotting || s.meds)) || data.periodDays.includes(date);
}
