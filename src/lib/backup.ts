import { cleanBreathLog } from "@/lib/jitai/breathLog";
import { cleanKindLog } from "@/lib/kindness/journey";
import { cleanPlan } from "@/lib/rhythm";
import { LETTER_BY_ID, SCIENCE_BY_ID, type ScienceId } from "@/data/letters";
import type { LetterRec } from "@/lib/letters/engine";
import { cleanCare, mergeById, type CareEntry } from "@/lib/pms/careMode";
import type { LateCheck, PredictionEntry } from "@/lib/pms/late";
import { cleanWish, mergeWishes, type Wish } from "@/lib/wish/wishes";
import { cleanCheckIn, mergeCheckIns, type CheckIn } from "@/lib/checkin/checkin";
import { EMOTIONS, type Emotion } from "@/data/moodFlowers";
import { MED_DOSES, MED_KINDS, MED_RELIEF, type MedDoses, type MedKind, type MedRelief } from "@/data/pmsSymptoms";
import { FLOW_AMOUNTS, FLOW_SIGNS, IMPACT_IDS, ONSET_IDS, SYMPTOM_IDS, type FlowAmount, type FlowSign, type OnsetId, type Score } from "@/data/pmsSymptoms";
import type { DayTags, Flow, MealDay, Meds, PmsProfile, Spotting, Supplement, SymptomDay } from "./data-store";
import { FOOD_IDS, MEAL_SLOT_IDS, type FoodId } from "@/data/foods";
import { CONSULT_QUESTIONS } from "@/lib/nutrition/overlap";
import { NUTRIENT_IDS, SUPP_TIME_IDS, type NutrientId, type SuppTime } from "@/data/nutrition";
import { CONTEXT_TAG_IDS, type ContextTagId } from "@/data/contextTags";
import {
  CONDITION_KEYS,
  DAILY_TASKS,
  type AppData,
  type DailyEntry,
  type DailyLog,
  type Level5,
} from "./data-store";

/**
 * Import of a file made by "기록 파일로 내보내기".
 * The file is untrusted input: every field is validated and anything unexpected is dropped.
 */

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isDate = (v: unknown): v is string =>
  typeof v === "string" && DATE_RE.test(v) && !Number.isNaN(Date.parse(v));
const level5 = (v: unknown): Level5 | undefined =>
  Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 5
    ? (v as Level5)
    : undefined;

function cleanEntry(v: unknown): DailyEntry | null {
  if (!isObj(v)) return null;
  const condition: DailyEntry["condition"] = {};
  if (isObj(v.condition)) {
    for (const k of CONDITION_KEYS) {
      const lv = level5(v.condition[k]);
      if (lv) condition[k] = lv;
    }
  }
  const steps =
    Number.isInteger(v.steps) &&
    (v.steps as number) >= 0 &&
    (v.steps as number) <= 200_000
      ? (v.steps as number)
      : undefined;
  const memo =
    typeof v.memo === "string" && v.memo.trim()
      ? v.memo.slice(0, 300)
      : undefined;
  const mood = level5(v.mood);
  const emotion =
    typeof v.emotion === "string" &&
    (EMOTIONS as readonly string[]).includes(v.emotion)
      ? (v.emotion as Emotion)
      : undefined;
  const updatedAt =
    typeof v.updatedAt === "number" && Number.isFinite(v.updatedAt)
      ? v.updatedAt
      : 0;
  if (
    mood == null &&
    emotion == null &&
    !Object.keys(condition).length &&
    steps == null &&
    !memo
  )
    return null;
  return { mood, emotion, condition, steps, memo, updatedAt };
}

function cleanDaily(v: unknown): DailyLog | null {
  if (!isObj(v) || !isObj(v.done)) return null;
  const done: DailyLog["done"] = {};
  for (const t of DAILY_TASKS) if (v.done[t] === true) done[t] = true;
  const touchExp =
    Number.isInteger(v.touchExp) &&
    (v.touchExp as number) >= 0 &&
    (v.touchExp as number) <= 100
      ? (v.touchExp as number)
      : undefined;
  return { done, touchExp, bonus: v.bonus === true ? true : undefined };
}

export type ParsedBackup = Pick<
  AppData,
  "entries" | "periodDays" | "progress" | "daily" | "symptoms" | "cycleContext" | "dayTags" | "pmsProfile" | "cycleRecaps" | "water" | "supplements" | "suppLog" | "meals" | "consult" | "visitQuestions" | "wishes" | "checkins" | "careLog" | "lateChecks" | "predictionLog" | "letterBox" | "plan" | "kindLog" | "breathLog"
>;

/** Validates an untrusted meal day: known slots and food ids only. */
export function cleanMealDay(v: unknown): MealDay | null {
  if (!isObj(v)) return null;
  const out: MealDay = { updatedAt: typeof v.updatedAt === "number" && Number.isFinite(v.updatedAt) ? v.updatedAt : 0 };
  let any = false;
  for (const slot of MEAL_SLOT_IDS) {
    const m = v[slot];
    if (!isObj(m)) continue;
    const foods = Array.isArray(m.foods) ? [...new Set(m.foods.filter((f): f is FoodId => FOOD_IDS.includes(f as FoodId)))] : [];
    if (m.skipped === true) out[slot] = { foods: [], skipped: true };
    else if (foods.length) out[slot] = { foods };
    else continue;
    any = true;
  }
  return any ? out : null;
}

/** Validates an untrusted supplement: short name, known nutrients and times. */
export function cleanSupplement(v: unknown): Supplement | null {
  if (!isObj(v) || typeof v.id !== "string" || !/^[a-z0-9]{2,24}$/.test(v.id) || typeof v.name !== "string") return null;
  const name = v.name.trim().slice(0, 40);
  if (!name) return null;
  const nutrients = Array.isArray(v.nutrients) ? [...new Set(v.nutrients.filter((n): n is NutrientId => NUTRIENT_IDS.includes(n as NutrientId)))] : [];
  const times = Array.isArray(v.times) ? [...new Set(v.times.filter((t): t is SuppTime => SUPP_TIME_IDS.includes(t as SuppTime)))] : [];
  return { id: v.id, name, nutrients, times, active: v.active !== false, createdAt: typeof v.createdAt === "number" ? v.createdAt : 0 };
}

/** Validates an untrusted profile / recap: known symptoms 0–4, known onset. */
export function cleanPattern(v: unknown): PmsProfile | null {
  if (!isObj(v)) return null;
  const symptoms: PmsProfile["symptoms"] = {};
  if (isObj(v.symptoms))
    for (const id of SYMPTOM_IDS) {
      const sc = score(v.symptoms[id]);
      if (sc != null) symptoms[id] = sc;
    }
  const onset = ONSET_IDS.includes(v.onset as OnsetId) ? (v.onset as OnsetId) : undefined;
  if (!Object.keys(symptoms).length && !onset) return null;
  const at = typeof v.updatedAt === "number" && Number.isFinite(v.updatedAt) ? v.updatedAt : 0;
  return { symptoms, ...(onset ? { onset } : {}), updatedAt: at };
}

/** Validates an untrusted day-tags record: known tags only, no duplicates. */
export function cleanDayTags(v: unknown): DayTags | null {
  if (!isObj(v) || !Array.isArray(v.tags)) return null;
  const tags = [...new Set(v.tags.filter((t): t is ContextTagId => CONTEXT_TAG_IDS.includes(t as ContextTagId)))];
  if (!tags.length) return null;
  const at = typeof v.updatedAt === "number" && Number.isFinite(v.updatedAt) ? v.updatedAt : 0;
  return { tags, updatedAt: at };
}

const score = (v: unknown): Score | undefined =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 4
    ? (v as Score)
    : undefined;

/** Validates an untrusted symptom record; scores 0–4 for known items only. */
export function cleanSymptomDay(v: unknown): SymptomDay | null {
  if (!isObj(v)) return null;
  const scores: SymptomDay["scores"] = {};
  const impact: SymptomDay["impact"] = {};
  if (isObj(v.scores))
    for (const id of SYMPTOM_IDS) {
      const sc = score(v.scores[id]);
      if (sc != null) scores[id] = sc;
    }
  if (isObj(v.impact))
    for (const id of IMPACT_IDS) {
      const sc = score(v.impact[id]);
      if (sc != null) impact[id] = sc;
    }
  const none = v.none === true ? (true as const) : undefined;
  const sleepHours =
    typeof v.sleepHours === "number" && Number.isFinite(v.sleepHours) && v.sleepHours >= 0 && v.sleepHours <= 16
      ? Math.round(v.sleepHours * 2) / 2
      : undefined;
  const note = typeof v.note === "string" && v.note.trim() ? v.note.trim().slice(0, 300) : undefined;
  const flow = cleanFlow(v.flow);
  const spotting = cleanSpotting(v.spotting);
  const meds = cleanMeds(v.meds);
  if (!none && !Object.keys(scores).length && !Object.keys(impact).length && sleepHours == null && !note && !flow && !spotting && !meds)
    return null;
  const updatedAt =
    typeof v.updatedAt === "number" && Number.isFinite(v.updatedAt)
      ? v.updatedAt
      : 0;
  return { scores, impact, none, ...(sleepHours != null ? { sleepHours } : {}), ...(note ? { note } : {}), ...(flow ? { flow } : {}), ...(spotting ? { spotting } : {}), ...(meds ? { meds } : {}), updatedAt };
}

/** 진통제: known values only; without a dose count it is dropped */
export function cleanMeds(v: unknown): Meds | undefined {
  if (!isObj(v)) return undefined;
  const doses = MED_DOSES.find((d) => d.id === v.doses)?.id as MedDoses | undefined;
  if (!doses) return undefined;
  const kinds = Array.isArray(v.kinds) ? [...new Set(v.kinds.filter((x): x is MedKind => MED_KINDS.some((k) => k.id === x)))] : [];
  const relief = MED_RELIEF.find((r) => r.id === v.relief)?.id as MedRelief | undefined;
  return { doses, ...(kinds.length ? { kinds } : {}), ...(relief ? { relief } : {}) };
}

/** 생리 아닌 출혈: an object (= it happened) with only the known mark */
export function cleanSpotting(v: unknown): Spotting | undefined {
  if (!isObj(v)) return undefined;
  return v.afterSex === true ? { afterSex: true } : {};
}

/** 생리 양: a known amount and known signs only */
export function cleanFlow(v: unknown): Flow | undefined {
  if (!isObj(v)) return undefined;
  const amount = FLOW_AMOUNTS.some((a) => a.id === v.amount) ? (v.amount as FlowAmount) : undefined;
  const signs = Array.isArray(v.signs) ? [...new Set(v.signs.filter((x): x is FlowSign => FLOW_SIGNS.some((f) => f.id === x)))] : [];
  if (!amount && !signs.length) return undefined;
  return { ...(amount ? { amount } : {}), ...(signs.length ? { signs } : {}) };
}

export function parseBackup(
  text: string,
): { ok: true; data: ParsedBackup } | { ok: false; reason: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: "디어셀리 기록 파일이 아니에요" };
  }
  if (!isObj(raw) || raw.version !== 1)
    return {
      ok: false,
      reason: "디어셀리 기록 파일이 아니거나, 지원하지 않는 버전이에요",
    };

  const entries: ParsedBackup["entries"] = {};
  if (isObj(raw.entries)) {
    for (const [k, v] of Object.entries(raw.entries)) {
      if (!isDate(k)) continue;
      const e = cleanEntry(v);
      if (e) entries[k] = e;
    }
  }
  const periodDays = Array.isArray(raw.periodDays)
    ? [...new Set(raw.periodDays.filter(isDate))].sort()
    : [];
  const daily: ParsedBackup["daily"] = {};
  if (isObj(raw.daily)) {
    for (const [k, v] of Object.entries(raw.daily)) {
      if (!isDate(k)) continue;
      const d = cleanDaily(v);
      if (d) daily[k] = d;
    }
  }
  let progress = { level: 1, exp: 0 };
  if (
    isObj(raw.progress) &&
    Number.isInteger(raw.progress.level) &&
    Number.isInteger(raw.progress.exp)
  ) {
    const level = raw.progress.level as number;
    const exp = raw.progress.exp as number;
    if (level >= 1 && level <= 999 && exp >= 0 && exp < 500)
      progress = { level, exp };
  }
  if (
    !Object.keys(entries).length &&
    !periodDays.length &&
    !(isObj(raw.symptoms) && Object.keys(raw.symptoms).length) &&
    !(isObj(raw.dayTags) && Object.keys(raw.dayTags).length) &&
    !isObj(raw.pmsProfile) &&
    !(Array.isArray(raw.supplements) && raw.supplements.length) &&
    !(isObj(raw.water) && Object.keys(raw.water).length) &&
    !(isObj(raw.meals) && Object.keys(raw.meals).length) &&
    !(Array.isArray(raw.wishes) && raw.wishes.length) &&
    !(Array.isArray(raw.checkins) && raw.checkins.length) &&
    !(Array.isArray(raw.careLog) && raw.careLog.length) &&
    !(isObj(raw.plan) && Object.keys(raw.plan).length) &&
    !(Array.isArray(raw.kindLog) && raw.kindLog.length) &&
    !(Array.isArray(raw.breathLog) && raw.breathLog.length) &&
    !(isObj(raw.letterBox) && Array.isArray(raw.letterBox.items) && raw.letterBox.items.length) &&
    progress.level === 1 &&
    progress.exp === 0
  ) {
    return { ok: false, reason: "파일에 불러올 기록이 없어요" };
  }
  const symptoms: ParsedBackup["symptoms"] = {};
  if (isObj(raw.symptoms)) {
    for (const [k, v] of Object.entries(raw.symptoms)) {
      if (!isDate(k)) continue;
      const d = cleanSymptomDay(v);
      if (d) symptoms[k] = d;
    }
  }
  const dayTags: ParsedBackup["dayTags"] = {};
  if (isObj(raw.dayTags)) {
    for (const [k, v] of Object.entries(raw.dayTags)) {
      if (!isDate(k)) continue;
      const d = cleanDayTags(v);
      if (d) dayTags[k] = d;
    }
  }
  const water: ParsedBackup["water"] = {};
  if (isObj(raw.water))
    for (const [k, v] of Object.entries(raw.water)) if (isDate(k) && Number.isInteger(v) && (v as number) > 0 && (v as number) <= 30) water[k] = v as number;
  const supplements = (Array.isArray(raw.supplements) ? raw.supplements : []).map(cleanSupplement).filter((x): x is Supplement => !!x).slice(0, 50);
  const suppIds = new Set(supplements.map((x) => x.id));
  const suppLog: ParsedBackup["suppLog"] = {};
  if (isObj(raw.suppLog))
    for (const [k, v] of Object.entries(raw.suppLog)) {
      if (!isDate(k) || !Array.isArray(v)) continue;
      const keys = v.filter((x): x is string => typeof x === "string" && suppIds.has(x.split("@")[0]) && SUPP_TIME_IDS.includes(x.split("@")[1] as SuppTime));
      if (keys.length) suppLog[k] = [...new Set(keys)];
    }
  const meals: ParsedBackup["meals"] = {};
  if (isObj(raw.meals))
    for (const [k, v] of Object.entries(raw.meals)) {
      if (!isDate(k)) continue;
      const m = cleanMealDay(v);
      if (m) meals[k] = m;
    }
  const visitQuestions = Array.isArray(raw.visitQuestions)
    ? raw.visitQuestions.slice(0, 3).map((q) => (typeof q === "string" ? q.slice(0, 80) : ""))
    : [];
  let consult: ParsedBackup["consult"];
  if (isObj(raw.consult) && Array.isArray(raw.consult.questions)) {
    const questions = raw.consult.questions.filter((q): q is string => (CONSULT_QUESTIONS as readonly string[]).includes(q as string));
    const custom = typeof raw.consult.custom === "string" ? raw.consult.custom.trim().slice(0, 120) : "";
    if (questions.length || custom) consult = { questions, ...(custom ? { custom } : {}) };
  }
  const wishes = (Array.isArray(raw.wishes) ? raw.wishes : []).map(cleanWish).filter((w): w is Wish => !!w).slice(-30);
  const checkins = (Array.isArray(raw.checkins) ? raw.checkins : []).map(cleanCheckIn).filter((c): c is CheckIn => !!c).slice(-400);
  const careLog = (Array.isArray(raw.careLog) ? raw.careLog : []).map(cleanCare).filter((c): c is CareEntry => !!c).slice(-500);
  const lateChecks = (Array.isArray(raw.lateChecks) ? raw.lateChecks : []).filter(
    (c): c is LateCheck => isObj(c) && isDate(c.expected) && ["started", "not_yet", "later"].includes(c.answer as string) && typeof c.at === "number",
  ).map((c) => ({ expected: c.expected, answer: c.answer, at: c.at })).slice(-60);
  const predictionLog = (Array.isArray(raw.predictionLog) ? raw.predictionLog : []).filter(
    (e): e is PredictionEntry => isObj(e) && isDate(e.start) && (e.expected === null || isDate(e.expected)) && (e.diff === null || Number.isInteger(e.diff)) && Number.isInteger(e.basis) && typeof e.at === "number",
  ).map((e) => ({ start: e.start, expected: e.expected, diff: e.diff, basis: e.basis, irregular: e.irregular === true, at: e.at })).slice(-36);
  const letterItems = (isObj(raw.letterBox) && Array.isArray(raw.letterBox.items) ? raw.letterBox.items : [])
    .filter((l): l is LetterRec => isObj(l) && typeof l.id === "string" && l.id.length <= 40 && typeof l.tpl === "string" && !!LETTER_BY_ID[l.tpl] && isDate(l.date) && typeof l.at === "number")
    .map((l) => ({
      id: l.id, tpl: l.tpl, date: l.date, at: l.at,
      ...(typeof l.card === "string" && SCIENCE_BY_ID[l.card as ScienceId] ? { card: l.card as ScienceId } : {}),
      ...(typeof l.pattern === "string" && l.pattern ? { pattern: l.pattern.slice(0, 300) } : {}),
      ...(l.read === true ? { read: true } : {}), ...(l.fav === true ? { fav: true } : {}),
      updatedAt: typeof l.updatedAt === "number" ? l.updatedAt : 0,
    }))
    .slice(-200);
  const pmsProfile = cleanPattern(raw.pmsProfile) ?? undefined;
  const cycleRecaps: ParsedBackup["cycleRecaps"] = {};
  if (isObj(raw.cycleRecaps)) {
    for (const [k, v] of Object.entries(raw.cycleRecaps)) {
      if (!isDate(k)) continue;
      const r = cleanPattern(v);
      if (r) cycleRecaps[k] = r;
    }
  }
  const cycleContext: ParsedBackup["cycleContext"] = {};
  if (
    isObj(raw.cycleContext) &&
    ["yes", "no", "unsure"].includes(
      raw.cycleContext.hormonalContraception as string,
    )
  ) {
    cycleContext.hormonalContraception = raw.cycleContext
      .hormonalContraception as "yes" | "no" | "unsure";
  }
  if (isObj(raw.cycleContext) && ["cycling", "peri", "post", "unsure"].includes(raw.cycleContext.lifeStage as string)) {
    cycleContext.lifeStage = raw.cycleContext.lifeStage as NonNullable<ParsedBackup["cycleContext"]["lifeStage"]>;
    if (typeof raw.cycleContext.lifeStageAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.cycleContext.lifeStageAt)) cycleContext.lifeStageAt = raw.cycleContext.lifeStageAt;
  }
  return {
    ok: true,
    data: { entries, periodDays, progress, daily, symptoms, cycleContext, dayTags, pmsProfile, cycleRecaps, water, supplements, suppLog, meals, consult, ...(visitQuestions.some((q) => q.trim()) ? { visitQuestions } : {}), ...(wishes.length ? { wishes } : {}), ...(checkins.length ? { checkins } : {}), ...(careLog.length ? { careLog } : {}), ...(lateChecks.length ? { lateChecks } : {}), ...(predictionLog.length ? { predictionLog } : {}), ...(letterItems.length ? { letterBox: { items: letterItems } } : {}), ...(Object.keys(cleanPlan(raw.plan)).length ? { plan: cleanPlan(raw.plan) } : {}), ...(cleanKindLog(raw.kindLog).length ? { kindLog: cleanKindLog(raw.kindLog) } : {}), ...(cleanBreathLog(raw.breathLog).length ? { breathLog: cleanBreathLog(raw.breathLog) } : {}) },
  };
}

/** Combine current data with an import: newer entry wins, period days are unioned, higher growth is kept. */
export function mergeBackup(cur: AppData, inc: ParsedBackup): AppData {
  const entries = { ...cur.entries };
  for (const [k, e] of Object.entries(inc.entries)) {
    if (!entries[k] || e.updatedAt > entries[k].updatedAt) entries[k] = e;
  }
  const higher =
    inc.progress.level > cur.progress.level ||
    (inc.progress.level === cur.progress.level &&
      inc.progress.exp > cur.progress.exp)
      ? inc.progress
      : cur.progress;
  const daily = { ...cur.daily };
  for (const [k, d] of Object.entries(inc.daily)) {
    const c = daily[k];
    daily[k] = c
      ? {
          done: { ...c.done, ...d.done },
          touchExp: Math.max(c.touchExp ?? 0, d.touchExp ?? 0),
          bonus: c.bonus || d.bonus,
        }
      : d;
  }
  const symptoms = { ...cur.symptoms };
  for (const [k, d] of Object.entries(inc.symptoms))
    if (!symptoms[k] || d.updatedAt > symptoms[k].updatedAt) symptoms[k] = d;
  const dayTags = { ...cur.dayTags };
  for (const [k, d] of Object.entries(inc.dayTags))
    if (!dayTags[k] || d.updatedAt > dayTags[k].updatedAt) dayTags[k] = d;
  const cycleRecaps = { ...cur.cycleRecaps };
  for (const [k, r] of Object.entries(inc.cycleRecaps))
    if (!cycleRecaps[k] || r.updatedAt > cycleRecaps[k].updatedAt) cycleRecaps[k] = r;
  const water = { ...inc.water, ...cur.water };
  for (const [k, v] of Object.entries(inc.water)) water[k] = Math.max(v, cur.water[k] ?? 0);
  const supplements = [...cur.supplements, ...inc.supplements.filter((x) => !cur.supplements.some((c) => c.id === x.id))];
  const suppLog = { ...cur.suppLog };
  for (const [k, v] of Object.entries(inc.suppLog)) suppLog[k] = [...new Set([...(cur.suppLog[k] ?? []), ...v])];
  const meals = { ...cur.meals };
  for (const [k, m] of Object.entries(inc.meals)) if (!meals[k] || m.updatedAt > meals[k].updatedAt) meals[k] = m;
  const pmsProfile =
    inc.pmsProfile && (!cur.pmsProfile || inc.pmsProfile.updatedAt > cur.pmsProfile.updatedAt) ? inc.pmsProfile : cur.pmsProfile;
  return {
    ...cur,
    entries,
    periodDays: [...new Set([...cur.periodDays, ...inc.periodDays])].sort(),
    progress: higher,
    daily,
    symptoms,
    dayTags,
    cycleRecaps,
    pmsProfile,
    water,
    supplements,
    suppLog,
    meals,
    consult: cur.consult ?? inc.consult,
    visitQuestions: cur.visitQuestions ?? inc.visitQuestions,
    wishes: inc.wishes ? mergeWishes(cur.wishes ?? [], inc.wishes) : cur.wishes,
    checkins: inc.checkins ? mergeCheckIns(cur.checkins ?? [], inc.checkins) : cur.checkins,
    plan: inc.plan ? Object.fromEntries([...new Set([...Object.keys(cur.plan ?? {}), ...Object.keys(inc.plan)])].map((k) => { const a = cur.plan?.[k]; const b = inc.plan![k]; return [k, !a || (b && b.updatedAt > a.updatedAt) ? b : a]; })) : cur.plan,
    letterBox: inc.letterBox ? { ...(cur.letterBox ?? {}), items: mergeById(cur.letterBox?.items ?? [], inc.letterBox.items, 200, (l) => l.at) } : cur.letterBox,
    breathLog: inc.breathLog ? mergeById(cur.breathLog ?? [], inc.breathLog, 300, (b) => b.at) : cur.breathLog,
    kindLog: inc.kindLog ? mergeById(cur.kindLog ?? [], inc.kindLog, 200, (k) => k.at) : cur.kindLog,
    careLog: inc.careLog ? mergeById(cur.careLog ?? [], inc.careLog, 500, (c) => c.at) : cur.careLog,
    lateChecks: inc.lateChecks ? [...(cur.lateChecks ?? []), ...inc.lateChecks.filter((c) => !(cur.lateChecks ?? []).some((x) => x.at === c.at))].sort((a, b) => a.at - b.at).slice(-60) : cur.lateChecks,
    predictionLog: inc.predictionLog ? [...new Map([...(inc.predictionLog ?? []), ...(cur.predictionLog ?? [])].map((e) => [e.start, e])).values()].sort((a, b) => (a.start < b.start ? -1 : 1)).slice(-36) : cur.predictionLog,
    cycleContext: { ...inc.cycleContext, ...cur.cycleContext },
    demo: false,
  };
}

export function replaceWithBackup(cur: AppData, inc: ParsedBackup): AppData {
  return { ...cur, ...inc, demo: false };
}
