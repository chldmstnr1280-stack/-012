// 루나: one look per cycle phase, the user's captions kept verbatim, files present, no health claims in her lines
import { existsSync, statSync } from "node:fs";
import { LUNA_COPY, LUNA_NO_DATA } from "../src/lib/body/luna";
import { PHASE_ORDER } from "../src/lib/body/phase";
import { LUNA_CHATS, PLAY_STYLE, lunaScene, cueLuna, onLunaCue } from "../src/lib/body/lunaPlay";
import { chooseActivity } from "../src/lib/game/behaviorEngine";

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

// 놀이: lively phases hop, tired ones sit close; every chat is a short pair with no health claims
ok(PLAY_STYLE.follicular === "hop" && PLAY_STYLE.ovulation === "hop" && PLAY_STYLE.period === "rest" && PLAY_STYLE.luteal === "rest" && PLAY_STYLE.pms === "rest", "play styles");
for (const [k, chats] of Object.entries(LUNA_CHATS)) {
  ok(chats.length >= 2, `${k} has a few chats`);
  for (const [a, b] of chats) ok(a.length <= 24 && b.length <= 24 && !/진단|치료|질환|병|약|처방|호르몬/.test(a + b), `${k} chat short and plain: ${a} / ${b}`);
}
ok(lunaScene("pms", 0).style === "rest" && lunaScene(null, 0.99).style === "hop" && LUNA_CHATS.none.some((c) => c === lunaScene(null, 0.99).chat), "scene for no data");
const heard: string[] = [];
const off = onLunaCue((c) => heard.push(c.say));
cueLuna({ say: "안녕", anim: "hop", ms: 10 });
off();
cueLuna({ say: "또", anim: "hop", ms: 10 });
ok(heard.join() === "안녕", "cue reaches Luna once, unsubscribe works");
// Selly visits Luna by herself sometimes, but not with reduced motion
let visits = 0;
for (let i = 0; i < 3000; i++) if (chooseActivity([], "day", { canMove: true }).kind === "visit_luna") visits++;
ok(visits > 100 && visits < 900, `visits now and then (${visits}/3000)`);
let still = 0;
for (let i = 0; i < 500; i++) if (chooseActivity([], "day", { canMove: false }).kind === "visit_luna") still++;
ok(still === 0, "no wandering with reduced motion");
ok(chooseActivity(["visit_luna"], "day", { canMove: true }).kind !== "visit_luna", "never twice in a row");

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("luna ok");
