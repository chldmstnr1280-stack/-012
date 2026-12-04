// 생리 아닌 출혈(점 출혈): record, keep with the rest of the day, backup, server merge, 진료 신호등, sources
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
import { getData, setData, type AppData } from "../src/lib/data-store";
import { cycleSymptom, recordedToday, setSpotting } from "../src/lib/today/quickRecord";
import { cleanSpotting, cleanSymptomDay, parseBackup } from "../src/lib/backup";
import { mergeRemoteDay } from "../src/lib/health/sync";
import { careSignal, URGENT_SIGNS } from "../src/lib/pms/careSignal";
import { recentSpotting } from "../src/lib/pms/spotting";
import { LATE_CARDS, LATE_SOURCES } from "../src/data/lateCycle";
import { addDays } from "../src/lib/date";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("FAIL", m);
  }
};
const T = "2026-12-04";

// 1. recording: on, after sex, off — and it travels with the rest of the day
setData((d) => ({ ...d, symptoms: {}, periodDays: [] }));
setSpotting(T, { on: true });
ok(JSON.stringify(getData().symptoms[T]?.spotting) === "{}", "1 on");
ok(recordedToday(getData(), T), "1 counts as a record today");
setSpotting(T, { afterSex: true });
ok(getData().symptoms[T]?.spotting?.afterSex === true, "1 after sex");
cycleSymptom(T, "cramps");
ok(getData().symptoms[T]?.spotting?.afterSex === true && getData().symptoms[T]?.scores.cramps === 2, "1 rating a symptom keeps the spotting");
setSpotting(T, { afterSex: false });
ok(JSON.stringify(getData().symptoms[T]?.spotting) === "{}", "1 after sex off, spotting stays");
setSpotting(T, { on: false });
ok(!getData().symptoms[T]?.spotting && getData().symptoms[T]?.scores.cramps === 2, "1 off, the symptom stays");
cycleSymptom(T, "cramps"); cycleSymptom(T, "cramps"); cycleSymptom(T, "cramps");
setSpotting(T, { afterSex: true });
ok(getData().symptoms[T]?.spotting?.afterSex === true, "1 'after sex' alone turns it on");
setSpotting(T, { on: false });
ok(!getData().symptoms[T], "1 nothing left → the day is removed");

// 2. backup + server merge (spotting never goes to the server)
ok(JSON.stringify(cleanSpotting({ afterSex: true, x: 1 })) === '{"afterSex":true}' && JSON.stringify(cleanSpotting({ afterSex: "yes" })) === "{}" && cleanSpotting(true) === undefined, "2 clean");
const only = cleanSymptomDay({ scores: {}, impact: {}, spotting: {}, updatedAt: 1 });
ok(!!only && !!only.spotting, "2 a day with only spotting is kept");
const pb = parseBackup(JSON.stringify({ version: 1, symptoms: { "2026-11-20": { scores: {}, impact: {}, spotting: { afterSex: true }, updatedAt: 1 } } }));
ok(pb.ok && pb.data.symptoms["2026-11-20"].spotting?.afterSex === true, "2 backup keeps spotting");
const m = mergeRemoteDay({ scores: {}, impact: {}, spotting: {}, updatedAt: 1 }, { scores: { cramps: 2 }, impact: {}, updatedAt: 2 });
ok(!!m.spotting && m.scores.cramps === 2, "2 server merge keeps the device-only spotting");

// 3. 진료 신호등: any spotting in the last 3 months on a non-period day → consult (gyn); period days and older ones don't count
const base = { version: 1, progress: { level: 1, exp: 0 }, entries: {}, periodDays: [], demo: false, daily: {}, symptoms: {}, cycleContext: {}, dayTags: {}, cycleRecaps: {}, water: {}, supplements: [], suppLog: {}, meals: {}, prefs: {} } as unknown as AppData;
const sp = (d: string, afterSex = false) => [d, { scores: {}, impact: {}, spotting: afterSex ? { afterSex: true as const } : {}, updatedAt: 1 }] as const;
let s = careSignal(base, T);
ok(!s.reasons.some((r) => r.id === "spotting"), "3 nothing → no reason");
s = careSignal({ ...base, symptoms: Object.fromEntries([sp("2026-11-20", true), sp("2026-11-28")]) } as AppData, T);
const r = s.reasons.find((x) => x.id === "spotting");
ok(s.level === "consult" && !!r && r.source === "nhs-ibleed" && r.departments.join() === "gyn" && r.text.includes("2일") && r.text.includes("관계 후 1일"), "3 two days, one after sex → consult " + r?.text);
ok(!/진단|질환|암|자궁경부|폴립|근종|감염/.test(r?.text ?? ""), "3 no diagnosis words");
s = careSignal({ ...base, periodDays: ["2026-11-28"], symptoms: Object.fromEntries([sp("2026-11-28")]) } as AppData, T);
ok(!s.reasons.some((x) => x.id === "spotting"), "3 a period day is not spotting");
s = careSignal({ ...base, symptoms: Object.fromEntries([sp(addDays(T, -90))]) } as AppData, T);
ok(!s.reasons.some((x) => x.id === "spotting"), "3 older than 3 months → not counted");
ok(recentSpotting({ ...base, symptoms: Object.fromEntries([sp(addDays(T, -89)), sp(addDays(T, 1))]) } as AppData, T).days.length === 1, "3 window is the last 90 days, no future days");

// 4. sources: NHS pages with quotes in the doctor card, urgent sign sourced
ok(LATE_SOURCES["nhs-ibleed"].url.includes("vaginal-bleeding-between-periods-or-after-sex") && LATE_SOURCES["nhs-pmb"].url.includes("post-menopausal-bleeding"), "4 sources");
const doctor = LATE_CARDS.find((c) => c.id === "doctor")!;
ok(doctor.sources.some((x) => x.id === "nhs-ibleed" && x.quote.includes("you're bleeding between periods or after sex")) && doctor.sources.some((x) => x.id === "nhs-pmb" && x.quote.includes("even if it's only a small amount")), "4 quotes kept");
ok(URGENT_SIGNS.some((u) => u.source === "nhs-ibleed"), "4 urgent sign from the bleeding page");

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("spotting ok");
