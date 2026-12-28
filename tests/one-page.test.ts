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
import { getData, setData, setVisitQuestions, type SymptomDay } from "../src/lib/data-store";
import { buildOnePage, SUMMARY_FOOTER } from "../src/lib/export/summary";
import { EXPORT_FEATURES, hasFeature } from "../src/lib/export/features";
import { mergeBackup, parseBackup } from "../src/lib/backup";
import { addDays } from "../src/lib/date";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("FAIL", m);
  }
};
const T = "2026-12-28";
const sd = (v: Partial<SymptomDay>) => ({ scores: {}, impact: {}, ...v }) as SymptomDay;

setData((d) => ({
  ...d,
  entries: {
    [T]: { mood: 2, condition: { sleep: 2, stress: 4 }, updatedAt: 1 },
    [addDays(T, -1)]: { mood: 2, condition: { sleep: 4 }, updatedAt: 1 },
    [addDays(T, -3)]: { mood: 5, condition: {}, updatedAt: 1 },
    [addDays(T, -20)]: { mood: 1, condition: { energy: 1 }, updatedAt: 1 }, // outside 14 days
  },
  symptoms: {
    [T]: sd({ scores: { headache: 4, fatigue: 1 }, meds: { doses: 2 } }),
    [addDays(T, -1)]: sd({ scores: { headache: 3, bloating: 3 }, meds: { doses: 1 } }),
    [addDays(T, -2)]: sd({ scores: { fatigue: 2, bloating: 1 } }),
    [addDays(T, -5)]: sd({ none: true }),
  },
  periodDays: [],
  checkins: [],
}));

const s = buildOnePage(getData(), T);
ok(s.from === addDays(T, -13) && s.days === 14, "14-day window");
ok(s.recorded === 5, `recorded days counted once each (got ${s.recorded})`);
ok(s.moods[2] === 2 && s.moods[5] === 1 && s.moods[1] === 0 && s.moodDays === 3, "mood counts, old day excluded");
ok(s.top.map((t) => t.label).join() === "두통,복부 팽만", `top3 by severe days (got ${s.top.map((t) => `${t.label}:${t.severe}/${t.any}`).join(" ")})`);
ok(s.top[0].severe === 2 && s.top[0].any === 2, "headache: 2 severe days");
ok(s.meds.doses === 3 && s.meds.days === 2, "painkiller doses added up");
ok(s.condition.sleep === 3 && s.conditionDays.sleep === 2, "sleep average over recorded days only");
ok(s.condition.stress === 4 && s.condition.energy === null, "never-recorded field → null (not 0)");
ok(buildOnePage(getData(), T, 30).condition.energy === 1, "30-day range reaches older days");

// questions: 3 lines max, saved on the device, kept by backup
setVisitQuestions(["두통이 반복돼요", "", "진통제는 하루 몇 번까지 괜찮을까요?", "넷째 줄"]);
ok(getData().visitQuestions?.length === 3, "3 lines max");
ok(buildOnePage(getData(), T).questions.join("|") === "두통이 반복돼요|진통제는 하루 몇 번까지 괜찮을까요?", "blank lines skipped on the card");
const backup = parseBackup(JSON.stringify({ ...getData() }));
if (!backup.ok) throw new Error("backup rejected");
ok(backup.data.visitQuestions?.[0] === "두통이 반복돼요", "backup keeps the questions");
const merged = mergeBackup({ ...getData(), visitQuestions: undefined }, backup.data);
ok(merged.visitQuestions?.[2]?.startsWith("진통제") === true, "merge fills from the backup");
const dirty = parseBackup(JSON.stringify({ ...getData(), visitQuestions: [1, "a".repeat(200)] }));
ok(dirty.ok && dirty.data.visitQuestions?.[0] === "" && dirty.data.visitQuestions?.[1].length === 80, "untrusted questions cleaned");
setVisitQuestions(["", " "]);
ok(getData().visitQuestions === undefined, "all empty → removed");
// old backups (no visitQuestions) still load
const { visitQuestions: _vq, ...old } = getData();
void _vq;
const oldB = parseBackup(JSON.stringify(old));
ok(oldB.ok && oldB.data.visitQuestions === undefined, "old backup without the field");

ok(/진단이 아니에요/.test(SUMMARY_FOOTER), "footer says it is not a diagnosis");
ok(hasFeature("onePage") && hasFeature("png") && !hasFeature("cycleCompare") && EXPORT_FEATURES.detailPdf.tier === "addon", "free vs add-on features");

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("one page ok");
