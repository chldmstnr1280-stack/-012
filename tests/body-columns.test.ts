// 몸 이야기: every phase has columns, every column is sourced with a quote, no treatment wording
import { BODY_COLUMNS, COLUMN_SOURCES, columnsFor } from "../src/data/bodyColumns";
import { PHASE_ORDER } from "../src/lib/body/phase";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("✗", m);
  }
};

for (const p of PHASE_ORDER) ok(columnsFor(p).length >= 2, `${p}: at least 2 columns`);
ok(new Set(BODY_COLUMNS.map((c) => c.id)).size === BODY_COLUMNS.length, "ids unique");
for (const c of BODY_COLUMNS) {
  ok(c.quotes.length >= 1, `${c.id}: has a quote`);
  for (const q of c.quotes) {
    ok(!!COLUMN_SOURCES[q.source], `${c.id}: source ${q.source} exists`);
    ok(q.text.length > 5 && q.text.length <= 125 && !/[가-힣]/.test(q.text), `${c.id}: quote kept in the original English, short`);
  }
  const text = [c.title, c.summary, ...c.body, c.tryThis].join(" ");
  ok(!/진단합니다|치료하세요|처방|복용하세요|완치/.test(text), `${c.id}: no diagnosis/treatment wording`);
  ok(c.body.length >= 1 && c.tryThis.length > 0, `${c.id}: body and tryThis`);
}
for (const s of Object.values(COLUMN_SOURCES)) ok(s.url.startsWith("https://www.nhs.uk/") && !!s.sourceReviewed, `${s.id}: NHS url + review date`);

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("body columns ok");
