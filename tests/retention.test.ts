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
import { getData, setData, type SymptomDay } from "../src/lib/data-store";
import { patternLine, recordProgress, returnLine, SUMMARY_DAYS } from "../src/lib/retention";
import { setNoSymptoms } from "../src/lib/today/quickRecord";
import { addDays } from "../src/lib/date";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("FAIL", m);
  }
};
const T = "2026-12-28";
const reset = () => setData((d) => ({ ...d, entries: {}, symptoms: {}, periodDays: [], checkins: [] }));

// 0 days → seed, no welcome-back line (never been away)
reset();
let p = recordProgress(getData(), T);
ok(p.stage === "seed" && p.total === 0 && p.gap === null && returnLine(p, false) === null, "empty → seed, no return line");

// 2 days → still seed; 3 → growing with a real line
setNoSymptoms(addDays(T, -2), true);
setData((d) => ({ ...d, symptoms: { ...d.symptoms, [addDays(T, -1)]: { scores: { headache: 2 }, impact: {} } as SymptomDay } }));
p = recordProgress(getData(), T);
ok(p.stage === "seed" && p.total === 2, "2 days → seed");
setData((d) => ({ ...d, symptoms: { ...d.symptoms, [T]: { scores: { headache: 1, fatigue: 2 }, impact: {} } as SymptomDay } }));
p = recordProgress(getData(), T);
ok(p.stage === "growing" && p.last14 === 3, "3 days → growing");
ok(p.topSymptom?.label === "두통" && p.topSymptom.days === 2, "top symptom counted by recorded days");
ok(patternLine(p) === "최근 14일 중 3일 기록했어요. 가장 자주 기록된 건 ‘두통’(2일)이에요.", "pattern line is facts only");

// enough days in the last 14 → ready; days older than 14 don't count
reset();
for (let i = 0; i < SUMMARY_DAYS; i++) setNoSymptoms(addDays(T, -i), true);
setNoSymptoms(addDays(T, -20), true);
p = recordProgress(getData(), T);
ok(p.stage === "ready" && p.last14 === SUMMARY_DAYS && p.total === SUMMARY_DAYS + 1, "7 of 14 → ready, old day outside the window");
ok(p.topSymptom === null && patternLine(p) === `최근 14일 중 ${SUMMARY_DAYS}일 기록했어요.`, "no-symptom days: no top symptom");

// coming back after 4 days: kind line, gone once today is recorded; no line after 1–2 days
reset();
setNoSymptoms(addDays(T, -4), true);
p = recordProgress(getData(), T);
ok(p.gap === 4 && returnLine(p, false)?.startsWith("쉬어간 날도 괜찮아요") === true, "gap 4 → welcome back");
ok(returnLine(p, true) === null, "recorded today → no line");
reset();
setNoSymptoms(addDays(T, -2), true);
ok(returnLine(recordProgress(getData(), T), false) === null, "gap 2 → no line");
// old backups without checkins/entries still work
setData((d) => ({ ...d, checkins: undefined as never }));
ok(recordProgress(getData(), T).total === 1, "missing optional fields are fine");

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("retention ok");
