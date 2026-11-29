// 루나: one look per cycle phase, the user's captions kept verbatim, files present, no health claims in her lines
import { existsSync, statSync } from "node:fs";
import { LUNA_COPY, LUNA_NO_DATA } from "../src/lib/body/luna";
import { PHASE_ORDER } from "../src/lib/body/phase";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("FAIL", m);
  }
};

PHASE_ORDER.forEach((p, i) => {
  const l = LUNA_COPY[p];
  ok(l.img === `/luna/luna-${i + 1}.png`, `${p} uses luna-${i + 1}`);
  ok(existsSync(`public${l.img}`) && statSync(`public${l.img}`).size > 10_000, `${l.img} exists`);
  ok(l.line.length > 0 && l.line.length <= 40, `${p} line is short`);
  ok(!/진단|치료|질환|병|약을|처방/.test(l.line + l.caption), `${p} has no diagnosis/treatment words`);
});
ok(existsSync(`public${LUNA_NO_DATA.img}`), "no-data look exists");

const captions = {
  period: "몸을 쉬게 하고 에너지를 회복하는 시간",
  follicular: "에너지가 차오르고 활력이 생기는 시간",
  ovulation: "가장 빛나고 생명력이 높은 시간",
  luteal: "몸이 차분해지고 안정을 찾는 시간",
  pms: "감정이 예민해지고 몸이 더 민감해질 수 있는 시간",
} as const;
for (const p of PHASE_ORDER) ok(LUNA_COPY[p].caption === captions[p], `${p} caption verbatim`);

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("luna ok");
