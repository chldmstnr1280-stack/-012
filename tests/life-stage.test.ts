// 나의 시기: predictions off after menopause, bleeding then → 진료 신호등, peri "bleeding more", backup, sources
import type { AppData } from "../src/lib/data-store";
import { bodyTodayFor, cycleFor, isPost, LIFE_STAGES, postBleedDays } from "../src/lib/pms/lifeStage";
import { careSignal } from "../src/lib/pms/careSignal";
import { rhythmOf } from "../src/lib/rhythm";
import { parseBackup } from "../src/lib/backup";
import { STAGE_INFO, POST_BLEED_NOTE } from "../src/data/lifeStageInfo";
import { LATE_SOURCES } from "../src/data/lateCycle";
import { lunaScene } from "../src/lib/body/lunaPlay";
import { addDays } from "../src/lib/date";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("FAIL", m);
  }
};
const T = "2026-12-04";
const base = { version: 1, progress: { level: 1, exp: 0 }, entries: {}, periodDays: [], demo: false, daily: {}, symptoms: {}, cycleContext: {}, dayTags: {}, cycleRecaps: {}, water: {}, supplements: [], suppLog: {}, meals: {}, prefs: {} } as unknown as AppData;
const starts = ["2026-08-20", "2026-09-17", "2026-10-15", "2026-11-12"];
const periodDays = starts.flatMap((s) => [0, 1, 2, 3, 4].map((i) => addDays(s, i)));
const cycling = { ...base, periodDays } as AppData;
const post = (at = "2026-11-01", extra: Partial<AppData> = {}) => ({ ...base, periodDays, cycleContext: { lifeStage: "post", lifeStageAt: at }, ...extra }) as AppData;

// 1. predictions: on while cycling, all off after menopause
const c = cycleFor(cycling, T);
ok(!!c.nextStart && c.predictedPeriodDays.size > 0 && c.fertileDays.size > 0, "1 cycling predicts");
const p = cycleFor(post(), T);
ok(p.nextStart === null && p.expectedStart === null && p.overdue === 0 && p.predictedPeriodDays.size === 0 && p.fertileDays.size === 0 && p.ovulationDays.size === 0 && !p.irregular, "1 post: no predictions");
ok(p.periods.length === 4, "1 post: past periods still listed");
ok(!!bodyTodayFor(cycling, T) && bodyTodayFor(post(), T) === null, "1 body phase hidden after menopause");
ok(rhythmOf(post(), T).windows.length === 0, "1 no PMS windows after menopause");
ok(isPost(post()) && !isPost(cycling), "1 isPost");

// 2. bleeding after the user said "완경 이후예요" → consult (gyn, nhs-pmb); older bleeding doesn't count
ok(postBleedDays(post("2026-12-01"), T).length === 0, "2 periods before the choice don't count");
let s = careSignal(post("2026-12-01"), T);
ok(!s.reasons.length, "2 nothing after choosing → no reasons " + JSON.stringify(s.reasons.map((r) => r.id)));
s = careSignal(post("2026-11-01"), T);
const r = s.reasons.find((x) => x.id === "postBleed");
ok(s.level === "consult" && !!r && r.source === "nhs-pmb" && r.departments.join() === "gyn" && r.text.includes("5일"), "2 period days after the choice → consult: " + r?.text);
ok(!s.reasons.some((x) => ["missed", "irregular", "long", "heavy", "spotting"].includes(x.id)), "2 cycle reasons off after menopause");
const sp = post("2026-12-01", { symptoms: { "2026-12-03": { scores: {}, impact: {}, spotting: {}, updatedAt: 1 } } as AppData["symptoms"] });
s = careSignal(sp, T);
ok(s.reasons.length === 1 && s.reasons[0].id === "postBleed" && s.reasons[0].text.includes("1일"), "2 one spotting → postBleed only (no double reason)");
ok(postBleedDays(post("2026-01-01"), T).every((d) => d >= addDays(T, -89)), "2 counts only the last 90 days");

// 3. peri: heavy signs in 1 of the last 3 periods → "bleeding more" consult (2+ is the usual heavy reason)
const heavy = (n: number) => Object.fromEntries(starts.slice(-n).map((st) => [st, { scores: {}, impact: {}, flow: { amount: "heavy", signs: ["hourly"] }, updatedAt: 1 }])) as AppData["symptoms"];
const peri = (n: number) => ({ ...base, periodDays, symptoms: heavy(n), cycleContext: { lifeStage: "peri" } }) as AppData;
s = careSignal(peri(1), T);
ok(s.reasons.some((x) => x.id === "periMore" && x.source === "nhs-meno"), "3 peri + 1 heavy period → periMore");
ok(!careSignal({ ...peri(1), cycleContext: {} } as AppData, T).reasons.some((x) => x.id === "periMore" || x.id === "heavy"), "3 without the stage, 1 heavy period isn't a reason");
s = careSignal(peri(2), T);
ok(s.reasons.some((x) => x.id === "heavy") && !s.reasons.some((x) => x.id === "periMore"), "3 peri + 2 heavy → the usual heavy reason only");
ok(!!cycleFor(peri(0), T).nextStart, "3 peri keeps predictions");

// 4. backup keeps the stage (and only known values)
const pb = parseBackup(JSON.stringify({ version: 1, periodDays: ["2026-11-01"], cycleContext: { lifeStage: "post", lifeStageAt: "2026-11-01", hormonalContraception: "no" } }));
ok(pb.ok && pb.data.cycleContext.lifeStage === "post" && pb.data.cycleContext.lifeStageAt === "2026-11-01" && pb.data.cycleContext.hormonalContraception === "no", "4 backup keeps the stage");
const junk = parseBackup(JSON.stringify({ version: 1, cycleContext: { lifeStage: "old", lifeStageAt: "x" }, periodDays: ["2026-11-01"] }));
ok(junk.ok && junk.data.cycleContext.lifeStage === undefined && junk.data.cycleContext.lifeStageAt === undefined, "4 junk dropped");

// 5. copy: sources with quotes, never diagnoses, app points marked
ok(LIFE_STAGES.map((x) => x.id).join() === "cycling,peri,post,unsure", "5 four choices");
for (const [k, info] of Object.entries(STAGE_INFO)) {
  ok(!!info && info.sources.every((x) => x.id in LATE_SOURCES && x.quote.length > 20), `5 ${k} sources quoted`);
  ok(!!info && info.points.every((pt) => !/진단합니다|질환입니다|암입니다|치료하세요/.test(pt.text)), `5 ${k} no diagnosis`);
}
ok(STAGE_INFO.post!.sources.some((x) => x.quote.includes("even if it's only a small amount or it's only happened once")) && POST_BLEED_NOTE.includes("한 번뿐이어도"), "5 post quote + note");
ok(STAGE_INFO.peri!.sources.some((x) => x.quote.includes("bleeding more, not less")), "5 peri quote");
ok(lunaScene("post", 0).style === "rest", "5 Luna stays calm after menopause");

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("life stage ok");
