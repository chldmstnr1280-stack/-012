// 오늘 몸속에서는: phase boundaries as specified, copy kept verbatim, events
const store: Record<string, string> = {};
(globalThis as unknown as { window: unknown }).window = globalThis;
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => {
    store[k] = v;
  },
  removeItem: (k: string) => {
    delete store[k];
  },
};
import { bodyToday, nextPhase, nextPhaseLine, phaseOfDay, phaseSpans, PHASE_COPY, BODY_NOTICE } from "../src/lib/body/phase";
import { logEvent, readEvents, REMOTE_EVENTS } from "../src/lib/analytics/events";
import { addDays } from "../src/lib/date";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("FAIL", m);
  }
};

// 1. 28-day cycle: ovulation day 14
const want28: [number, string][] = [[1, "period"], [5, "period"], [6, "follicular"], [12, "follicular"], [13, "ovulation"], [14, "ovulation"], [15, "ovulation"], [16, "luteal"], [23, "luteal"], [24, "pms"], [28, "pms"], [31, "pms"]];
for (const [d, p] of want28) ok(phaseOfDay(d, 28) === p, `28-day cycle day ${d} → ${p} (got ${phaseOfDay(d, 28)})`);
// 32-day cycle: ovulation day 18; PMS from day 28 (5 days before day 33)
ok(phaseOfDay(16, 32) === "follicular" && phaseOfDay(17, 32) === "ovulation" && phaseOfDay(20, 32) === "luteal" && phaseOfDay(27, 32) === "luteal" && phaseOfDay(28, 32) === "pms", "32-day cycle");
// short 22-day cycle: ovulation day 8, no follicular days left after day 6
ok(phaseOfDay(6, 22) === "follicular" && phaseOfDay(7, 22) === "ovulation" && phaseOfDay(10, 22) === "luteal" && phaseOfDay(18, 22) === "pms", "22-day cycle");

// 2. from records
ok(bodyToday([], "2026-11-27") === null, "no periods → null (hint shown)");
const starts = ["2026-08-04", "2026-09-01", "2026-09-29", "2026-10-27"];
const days = starts.flatMap((s) => [0, 1, 2, 3, 4].map((i) => addDays(s, i)));
const b = bodyToday(days, "2026-11-09");
ok(!!b && b.day === 14 && b.cycleLength === 28 && b.phase === "ovulation" && !b.defaultLength, "day 14 of a 28-day cycle " + JSON.stringify(b));
const one = bodyToday(["2026-11-20", "2026-11-21"], "2026-11-27");
ok(!!one && one.day === 8 && one.cycleLength === 28 && one.defaultLength && one.phase === "follicular", "one period → 28-day default " + JSON.stringify(one));
const late = bodyToday(days, "2026-11-26");
ok(!!late && late.late && late.phase === "pms", "past the expected start → late, PMS scene");

// 3. copy kept as given
ok(PHASE_COPY.period.headline === "지난 주기의 내막을 내보내며 새로 시작하고 있어요" && PHASE_COPY.pms.name === "PMS 구간" && PHASE_COPY.luteal.temp === "0.3℃ 안팎 높은 구간이에요", "copy verbatim");
ok(BODY_NOTICE.startsWith("기록한 생리일로 추정한 일반적인 흐름이에요.") && BODY_NOTICE.includes("피임이나 임신 계획에 사용할 수 없어요"), "notice verbatim");
ok(Object.values(PHASE_COPY).every((c, i) => c.img === `/body/phase-${i + 1}.png`), "pictures 1–5 in order");

// 4. events: on the device with the date; health-revealing ones never leave it
logEvent("body_card_view", { oncePerDay: true });
logEvent("body_card_view", { oncePerDay: true });
logEvent("body_card_tap");
logEvent("body_card_tap");
const ev = readEvents();
ok(ev.filter((e) => e.name === "body_card_view").length === 1 && ev.filter((e) => e.name === "body_card_tap").length === 2, "view once a day, taps each time");
ok(ev.every((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date)), "events carry the date");
ok(!REMOTE_EVENTS.body_sheet_after_period_log && !REMOTE_EVENTS.body_link_from_mood && REMOTE_EVENTS.body_card_view, "period/mood events stay on the device");

console.log(fail ? `${fail} FAILED` : "body phase: all passed");// recorded period end: a 3-day period is over on day 4 → 난포기; still logged on day 7 → 생리기; start-only keeps 1–5
{
  const T0 = "2026-12-01";
  const three = [T0, addDays(T0, 1), addDays(T0, 2)];
  ok(bodyToday(three, addDays(T0, 3))?.phase === "follicular", "ended after 3 days → follicular on day 4");
  ok(bodyToday(three, addDays(T0, 2))?.phase === "period", "day 3 logged → period");
  const seven = Array.from({ length: 7 }, (_, i) => addDays(T0, i));
  ok(bodyToday(seven, addDays(T0, 6))?.phase === "period" && bodyToday(seven, addDays(T0, 6))?.day === 7, "still logged on day 7 → period");
  ok(bodyToday([T0], addDays(T0, 3))?.phase === "period", "only the start logged → 1–5 estimate stays");
  ok(bodyToday(three, addDays(T0, 13))?.phase === "ovulation", "later days unchanged");
}

// how long until the next phase, from the same rule
{
  const T0 = "2026-12-01";
  const three = [T0, addDays(T0, 1), addDays(T0, 2)];
  const b28 = bodyToday(three, addDays(T0, 9))!; // day 10, 28-day default
  const n = nextPhase(b28);
  ok(n?.phase === "ovulation" && n.inDays === 3, "day 10 of 28 → 배란기 in 3 days");
  ok(nextPhaseLine(b28).includes("28일 주기 기준"), "default basis shown");
  // longer average cycle → follicular lasts longer (day 15 of 32 is still 난포기)
  const long = [...three, addDays(T0, 32), addDays(T0, 33), addDays(T0, 34)];
  const b32 = bodyToday(long, addDays(T0, 32 + 14))!;
  ok(b32.cycleLength === 32 && b32.phase === "follicular" && nextPhase(b32)?.inDays === 2, "32-day cycle: day 15 follicular, 배란기 in 2");
  ok(nextPhaseLine(b32).includes("평균 주기 32일"), "own average shown");
  const pms = bodyToday(three, addDays(T0, 26))!; // day 27
  ok(nextPhase(pms)?.phase === "period" && nextPhase(pms)?.inDays === 2, "PMS → next start in 2");
  ok(nextPhase(bodyToday(three, addDays(T0, 40))!) === null, "late → none");
}

// 주기 바: spans cover every day once, in order
{
  const sp = phaseSpans(28);
  ok(sp.map((x) => x.phase).join() === "period,follicular,ovulation,luteal,pms", "28-day spans in order");
  ok(sp[0].from === 1 && sp[sp.length - 1].to === 28 && sp.every((x, i) => i === 0 || x.from === sp[i - 1].to + 1), "spans are contiguous");
  ok(sp[2].from === 13 && sp[2].to === 15, "ovulation 13–15");
  ok(phaseSpans(35).find((x) => x.phase === "follicular")!.to === 19, "35-day: longer follicular");
}


