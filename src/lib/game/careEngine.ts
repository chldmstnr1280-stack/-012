import { snapshot } from "@/lib/jitai/snapshot";
import { actionFeedback } from "@/lib/jitai/feedback";
import { answerFor } from "@/lib/pms/late";
import { currentPhase } from "@/lib/cycle";
import { addDays, type DateKey } from "@/lib/date";
import type { AppData } from "@/lib/data-store";
import { pickSuggestion, type CareContext, type PickedSuggestion } from "@/data/careSuggestions";
import { analysePms, hasSymptomRecord } from "@/lib/pms/analysis";
import { forecastPms } from "@/lib/pms/forecast";
import { TAGS } from "@/data/contextTags";
import type { TimeOfDay } from "./behaviorEngine";
import { readGame, updateGame } from "./gameStore";
import { cycleFor } from "@/lib/pms/lifeStage";

/** Build the context from the on-device record and pick today's suggestion (or null). */
export function suggestionFor(data: AppData, today: DateKey, tod: TimeOfDay, now = new Date()): PickedSuggestion | null {
  const game = readGame();
  // 상태 스냅샷: the one place that gathers the record (used here, and by the rules to come)
  const snap = snapshot(data, game, now);
  const info = cycleFor(data, today);
  const pms = analysePms(data.periodDays, data.symptoms, today, info.nextStart);
  const todaySym = data.symptoms[today];
  const fc = forecastPms(data, info, pms);
  const phase = currentPhase(info, today);
  const soon = !!info.nextStart && info.nextStart > today && info.nextStart <= addDays(today, 2);
  const ctx: CareContext = {
    tod,
    today: data.entries[today],
    period: data.periodDays.includes(today) || phase.kind === "period",
    periodSoon: soon,
    breathedToday: snap.recentMissions.breath.includes(today),
    walkedToday: game.lastWalkGrowth === today,
    symptoms: hasSymptomRecord(todaySym) ? todaySym : undefined,
    pmsWindow: fc.window.has(today),
    pastSymptom: fc.symptoms[0]?.id,
    pmsBasis: fc.symptomSource ?? fc.onsetSource ?? undefined,
    needs: (data.dayTags[today]?.tags ?? []).filter((id) => TAGS[id].dimension === "need" && TAGS[id].action),
    lateUnanswered: info.overdue > 0 && !!info.expectedStart && answerFor(data.lateChecks ?? [], info.expectedStart, today) == null,
    pmsSoon: !fc.window.has(today) && [1, 2, 3].some((n) => fc.window.has(addDays(today, n))),
    snapshot: snap,
  };
  // several rules may fit: what helped her before can come first (pinned rules stay first)
  return pickSuggestion(ctx, actionFeedback(data));
}

/**
 * Show at most one suggestion per day, plus one more if the day's record changes
 * what Selly would say. Only an opaque marker is stored (no wellness data).
 */
export function shouldShow(today: DateKey, rule: PickedSuggestion): boolean {
  const g = readGame();
  const key = `${today}:${hash(rule.id)}`;
  if (g.careShown.includes(key)) return false;
  if (g.careShown.filter((k) => k.startsWith(today)).length >= 2) return false;
  return true;
}

export function markShown(today: DateKey, rule: PickedSuggestion) {
  updateGame((g) => ({ careShown: [...g.careShown.filter((k) => k >= addDays(today, -3)), `${today}:${hash(rule.id)}`] }));
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
