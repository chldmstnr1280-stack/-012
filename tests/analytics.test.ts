// 진통제 기록: record, keep with the day, backup, server merge, summary, 진료 신호등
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
import { logEvent, readEvents, REMOTE_EVENTS, setAnalyticsAdapter, type EventName } from "../src/lib/analytics/events";
import { getData, setData, type SymptomDay } from "../src/lib/data-store";
import { recordItemCount } from "../src/lib/today/quickRecord";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("FAIL", m);
  }
};

const sent: { name: EventName; params: Record<string, unknown> }[] = [];
setAnalyticsAdapter((name, params) => {
  sent.push({ name, params: { ...params } });
});
const flush = () => new Promise((r) => setTimeout(r, 10));

const FUNNEL: EventName[] = ["onboarding_view", "today_record_start", "today_record_complete", "zero_symptom_tap", "breathing_complete", "summary_preview_view", "summary_export_click", "return_after_gap"];
for (const n of FUNNEL) ok(n in REMOTE_EVENTS, `${n} is a known event`);
ok(!REMOTE_EVENTS.today_record_complete && !REMOTE_EVENTS.zero_symptom_tap, "health-revealing events stay on the device");

(async () => {
  for (const n of FUNNEL) logEvent(n, n === "today_record_complete" ? { count: 4 } : {});
  await flush();
  const names = sent.map((s) => s.name);
  ok(!names.includes("today_record_complete") && !names.includes("zero_symptom_tap"), "device-only events never reach the adapter");
  ok(names.includes("onboarding_view") && names.includes("summary_export_click") && names.includes("return_after_gap"), "allowed events reach the adapter");
  ok(sent.every((s) => Object.keys(s.params).every((k) => k === "date" || k === "count")), "adapter gets only date (+count)");
  ok(sent.every((s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s.params.date))), "date is a plain day key");
  const local = readEvents();
  ok(local.some((e) => e.name === "today_record_complete" && e.count === 4), "device copy keeps the count");

  // oncePerDay, count clamped, adapter off
  const before = sent.length;
  logEvent("summary_preview_view", { oncePerDay: true });
  logEvent("summary_preview_view", { oncePerDay: true });
  await flush();
  ok(sent.length - before <= 1, "oncePerDay");
  logEvent("today_record_complete", { count: 1e9 });
  ok(readEvents().at(-1)?.count === 99, "count clamped");
  setAnalyticsAdapter(null);
  const n0 = sent.length;
  logEvent("onboarding_view");
  await flush();
  ok(sent.length === n0, "null adapter: nothing leaves the device");

  // count of filled items (a number only)
  const D = "2026-12-29";
  setData((d) => ({ ...d, entries: { [D]: { mood: 3, condition: { sleep: 2, energy: 4 }, updatedAt: 1 } }, symptoms: { [D]: { scores: { headache: 2, fatigue: 0 }, impact: {}, meds: { doses: 1 } } as SymptomDay }, periodDays: [D] }));
  ok(recordItemCount(getData(), D) === 6, `count = mood + 2 conditions + 1 symptom + meds + period (got ${recordItemCount(getData(), D)})`);
  ok(recordItemCount(getData(), "2026-01-01") === 0, "empty day → 0");

  if (fail) {
    console.log(`${fail} failed`);
    process.exit(1);
  }
  console.log("analytics ok");
})();
