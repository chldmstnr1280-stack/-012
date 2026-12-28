// 첫 화면: never a blank page — skeletons are plain markup, used by the gate and every route
import { readFileSync, existsSync } from "node:fs";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("✗", m);
  }
};
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const sk = read("src/components/ui/Skeleton.tsx");
ok(!sk.includes('"use client"') && !/use(State|Effect|Memo|Sync)/.test(sk), "skeleton is server-safe markup (paints before scripts)");
ok(existsSync(new URL("../src/app/loading.tsx", import.meta.url)) && read("src/app/loading.tsx").includes("AppSkeleton"), "root loading.tsx shows the skeleton");
ok(read("src/components/layout/PlatformGate.tsx").includes("<AppSkeleton />"), "Toss gate shows the skeleton, not a blank div");
ok(read("src/lib/platform/toss.ts").includes("Promise.all"), "Toss storage read in parallel");
for (const p of ["src/components/today/TodayRecord.tsx", "src/components/body/BodyScreen.tsx"]) ok(!read(p).includes("{null}</SubPage>"), `${p}: no empty screen before today is known`);
ok(read("src/components/home/ActionDock.tsx").includes("30초면 충분해요"), "home: the one easy action is labelled");
ok(read("src/app/globals.css").includes("prefers-reduced-motion: reduce) {\n  .ds-skeleton"), "skeleton glow off with reduced motion");

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("first load ok");
