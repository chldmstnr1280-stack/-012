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
import { getData, setData, type AppData } from "../src/lib/data-store";
import { cycleSymptom, recordedToday, setMeds, setSpotting } from "../src/lib/today/quickRecord";
import { cleanMeds, cleanSymptomDay, parseBackup } from "../src/lib/backup";
import { mergeRemoteDay } from "../src/lib/health/sync";
import { careSignal } from "../src/lib/pms/careSignal";
import { medsLine, medsSummary, painNotHelpedPeriods } from "../src/lib/pms/meds";
import { MED_KINDS } from "../src/data/pmsSymptoms";
import { addDays } from "../src/lib/date";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("FAIL", m);
  }
};
const T = "2026-12-04";
const m = () => getData().symptoms[T]?.meds;

// 1. recording
setData((d) => ({ ...d, symptoms: {}, periodDays: [] }));
setMeds(T, { doses: 2 });
ok(m()?.doses === 2 && recordedToday(getData(), T), "1 two times");
setMeds(T, { kind: "ibuprofen" });
setMeds(T, { kind: "acetaminophen" });
setMeds(T, { relief: "some" });
ok(m()?.kinds?.join() === "ibuprofen,acetaminophen" && m()?.relief === "some", "1 kinds + relief");
setMeds(T, { doses: 3 });
ok(m()?.doses === 3 && m()?.kinds?.length === 2 && m()?.relief === "some", "1 changing the count keeps the rest");
setMeds(T, { kind: "ibuprofen" });
setMeds(T, { relief: "some" });
ok(m()?.kinds?.join() === "acetaminophen" && m()?.relief == null, "1 toggling off");
setSpotting(T, { on: true });
cycleSymptom(T, "cramps");
ok(m()?.doses === 3 && !!getData().symptoms[T]?.spotting && getData().symptoms[T]?.scores.cramps === 2, "1 other records keep the meds");
setMeds(T, { doses: 3 });
ok(!m() && getData().symptoms[T]?.scores.cramps === 2, "1 same count again clears the meds only");
setData((d) => ({ ...d, symptoms: {} }));
setMeds(T, { relief: "no" });
ok(m()?.doses === 1 && m()?.relief === "no", "1 relief alone means taken once");
setMeds(T, { doses: 1 });
ok(!getData().symptoms[T], "1 nothing left → the day is removed");

// 2. backup + server merge
ok(JSON.stringify(cleanMeds({ doses: 2, kinds: ["naproxen", "x", "naproxen"], relief: "no" })) === '{"doses":2,"kinds":["naproxen"],"relief":"no"}', "2 clean");
ok(cleanMeds({ doses: 5 }) === undefined && cleanMeds({ kinds: ["naproxen"] }) === undefined && cleanMeds("yes") === undefined, "2 junk dropped");
ok(!!cleanSymptomDay({ scores: {}, impact: {}, meds: { doses: 1 }, updatedAt: 1 })?.meds, "2 a day with only meds is kept");
const pb = parseBackup(JSON.stringify({ version: 1, symptoms: { "2026-11-20": { scores: {}, impact: {}, meds: { doses: 3, relief: "yes" }, updatedAt: 1 } } }));
ok(pb.ok && pb.data.symptoms["2026-11-20"].meds?.doses === 3, "2 backup keeps meds");
const mg = mergeRemoteDay({ scores: {}, impact: {}, meds: { doses: 2 }, updatedAt: 1 }, { scores: { cramps: 3 }, impact: {}, updatedAt: 2 });
ok(mg.meds?.doses === 2 && mg.scores.cramps === 3, "2 server merge keeps the device-only meds");

// 3. summary + signal
const base = { version: 1, progress: { level: 1, exp: 0 }, entries: {}, periodDays: [], demo: false, daily: {}, symptoms: {}, cycleContext: {}, dayTags: {}, cycleRecaps: {}, water: {}, supplements: [], suppLog: {}, meals: {}, prefs: {} } as unknown as AppData;
const starts = ["2026-09-10", "2026-10-08", "2026-11-05"];
const periodDays = starts.flatMap((s) => [0, 1, 2, 3, 4].map((i) => addDays(s, i)));
const day = (meds: object, cramps?: number) => ({ scores: cramps != null ? { cramps } : {}, impact: {}, meds, updatedAt: 1 });
const symptoms: Record<string, unknown> = {
  [starts[1]]: day({ doses: 3, kinds: ["ibuprofen"], relief: "no" }, 4),
  [addDays(starts[2], -2)]: day({ doses: 1, kinds: ["ibuprofen"], relief: "yes" }, 2),
  [addDays(starts[2], 1)]: day({ doses: 2, kinds: ["acetaminophen"], relief: "no" }, 3),
  "2026-11-25": day({ doses: 1 }),
  "2026-08-01": day({ doses: 3 }), // older than 3 months
};
const data = { ...base, periodDays, symptoms } as unknown as AppData;
const s = medsSummary(data, T);
ok(s.days.length === 4 && s.aroundPeriod === 3 && s.maxDoses === 3 && s.relief.no === 2 && s.relief.yes === 1, "3 summary " + JSON.stringify(s));
ok(s.kinds[0].id === "ibuprofen" && s.kinds[0].days === 2, "3 most-used kind first");
const line = medsLine(s);
ok(line.includes("최근 3개월 4일") && line.includes("하루 최대 3번 이상") && line.includes("안 나아짐 2") && line.includes("이부프로펜 계열 2일"), "3 line: " + line);
ok(medsLine(medsSummary(base, T)) === "최근 3개월 기록 없음", "3 empty line");
ok(painNotHelpedPeriods(data, T) === 2, "3 two periods with severe cramps not helped");
const sig = careSignal(data, T);
const r = sig.reasons.find((x) => x.id === "painkiller");
ok(sig.level === "consult" && !!r && r.source === "nhs-pain" && r.departments.join() === "gyn", "3 consult: " + r?.text);
// one period only → not yet; relief "no" with mild cramps → not counted
const one = { ...data, symptoms: { ...symptoms, [addDays(starts[2], 1)]: day({ doses: 2, relief: "no" }, 2) } } as unknown as AppData;
ok(painNotHelpedPeriods(one, T) === 1 && !careSignal(one, T).reasons.some((x) => x.id === "painkiller"), "3 one period → no reason");

// 4. the app never names a dose: labels are generic names, no numbers in mg
ok(MED_KINDS.every((k) => !/mg|정|알|타이레놀|애드빌|탁센|이지엔/.test(k.label)), "4 generic names only");

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("meds ok");
