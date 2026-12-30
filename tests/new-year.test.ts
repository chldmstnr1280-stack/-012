// 새해 온실: season dates, the year on the calendar, and the new-year music box songs
import { inNewYearSeason, newYearOf, newYearOn, newYearSeasonEnd } from "../src/lib/garden/newYear";
import { christmasOn, inChristmasSeason } from "../src/lib/garden/christmas";
import { AULD_LANG_SYNE, CAROLS, NEW_YEAR_SONGS, ODE_TO_JOY, carolEvents } from "../src/lib/sound/carols";

let fail = 0;
const ok = (c: boolean, m: string) => {
  if (!c) {
    fail++;
    console.log("FAIL", m);
  }
};
const D = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// the tree leaves after Christmas Day; the new year starts the next day
ok(inChristmasSeason(D("2026-12-25")) && !inChristmasSeason(D("2026-12-26")) && !inChristmasSeason(D("2026-12-31")), "tree: until 25 Dec");
ok(!inNewYearSeason(D("2026-12-25")) && inNewYearSeason(D("2026-12-26")) && inNewYearSeason(D("2026-12-31")), "new year: from 26 Dec");
ok(inNewYearSeason(D("2027-01-01")) && inNewYearSeason(D("2027-02-08")) && !inNewYearSeason(D("2027-02-09")), "2027: until the 설날 substitute holiday (8 Feb)");
ok(newYearSeasonEnd(2028) === "2028-01-27" && !inNewYearSeason(D("2028-01-28")), "2028: until 27 Jan");
ok(newYearSeasonEnd(2031) === "2031-01-31" && inNewYearSeason(D("2031-01-31")) && !inNewYearSeason(D("2031-02-01")), "unknown year: January");
ok(!inNewYearSeason(D("2027-06-01")) && !inNewYearSeason(D("2027-11-30")), "rest of the year: off");

ok(newYearOf(D("2026-12-30")) === 2027 && newYearOf(D("2027-01-02")) === 2027, "calendar shows the coming/current year");
ok(newYearOn({}, "2026-12-30") && !newYearOn({ newYear: "off" }, "2026-12-30") && newYearOn({ newYear: "on" }, "2027-07-01") && !newYearOn({}, null), "prefs: auto / off / on, nothing before mount");
ok(!christmasOn({}, "2026-12-30") && christmasOn({ christmas: "on" }, "2026-12-30"), "tree off by default after Christmas, still switchable");

// songs: whole bars, a chord per bar, playable
for (const s of [...NEW_YEAR_SONGS, ...CAROLS]) {
  ok(s.bars.length === s.chords.length, `${s.id}: one chord per bar`);
  s.bars.forEach((bar, i) => ok(Math.abs(bar.reduce((a, [, b]) => a + b, 0) - s.beatsPerBar) < 1e-9, `${s.id} bar ${i + 1}: ${s.beatsPerBar} beats`));
  const ev = carolEvents(s);
  ok(ev.length > 5 && ev.events.some((e) => e.kind === "melody"), `${s.id}: has a melody`);
}
ok(NEW_YEAR_SONGS[0] === AULD_LANG_SYNE && NEW_YEAR_SONGS[1] === ODE_TO_JOY && AULD_LANG_SYNE.title === "석별의 정" && ODE_TO_JOY.title === "환희의 송가", "석별의 정 · 환희의 송가");
// Ode to Joy opens E E F G
ok(ODE_TO_JOY.bars[0].map(([m]) => m).join() === "64,64,65,67", "환희의 송가 opening");

if (fail) {
  console.log(`${fail} failed`);
  process.exit(1);
}
console.log("new year ok");
