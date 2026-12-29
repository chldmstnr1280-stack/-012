"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { logEvent } from "@/lib/analytics/events";
import { createPortal } from "react-dom";
import { ChevronLeft, FileDown, ImageDown, Printer } from "lucide-react";
import { formatMonthDay, useToday } from "@/lib/date";
import { setVisitQuestions, useAppData, VISIT_QUESTION_MAX } from "@/lib/data-store";
import { MOODS } from "@/components/ui/MoodFace";
import { buildOnePage, SUMMARY_FOOTER, SUMMARY_RANGES, type SummaryRange } from "@/lib/export/summary";
import { hasFeature } from "@/lib/export/features";
import { saveElement } from "@/lib/export/save";
import { IS_TOSS } from "@/lib/platform";
import { useSelly } from "@/lib/selly-store";

const noop = () => () => {};
const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};
const PAPER = 400;

const COND_ROWS = [
  { key: "sleep", label: "잠", scale: "1 거의 못 잤어 · 5 푹 잤어" },
  { key: "stress", label: "스트레스", scale: "1 거의 없어 · 5 아주 많아" },
  { key: "energy", label: "기운", scale: "1 지쳤어 · 5 활기차" },
] as const;

/**
 * 진료실·상담용 한 장 요약 — one card of the last 14 (or 30) days, to save as an
 * image, a PDF or to print. Facts only; made and kept on this device.
 */
export function OnePageSummary() {
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const width = useSyncExternalStore(subscribeResize, () => window.innerWidth, () => PAPER);
  const today = useToday();
  const data = useAppData();
  const { showToast } = useSelly();
  const [range, setRange] = useState<SummaryRange>(14);
  const [saving, setSaving] = useState<"png" | "pdf" | null>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const s = useMemo(() => (today ? buildOnePage(data, today, range) : null), [data, today, range]);
  useEffect(() => logEvent("summary_preview_view", { oncePerDay: true }), []);
  const lines = [0, 1, 2].map((i) => data.visitQuestions?.[i] ?? "");

  if (!mounted || !today || !s) return null;

  const save = async (kind: "png" | "pdf") => {
    const el = paperRef.current;
    if (!el || saving) return;
    logEvent("summary_export_click");
    setSaving(kind);
    await new Promise((r) => setTimeout(r, 30));
    try {
      await saveElement(el, kind, `dear-selly-one-page-${today}.${kind}`);
      showToast(kind === "pdf" ? "PDF로 저장했어요" : "이미지로 저장했어요");
    } catch {
      showToast("파일을 만들지 못했어요. 이 화면을 보여 주세요.");
    } finally {
      setSaving(null);
    }
  };
  const zoom = Math.min(1, (width - 24) / PAPER);
  const maxMood = Math.max(1, ...Object.values(s.moods));

  return createPortal(
    <div className="print-root fixed inset-0 z-[80] overflow-auto bg-[#e9e4da] pb-10">
      <div className="no-print sticky top-0 z-10 flex items-center gap-1.5 bg-[#f7f2ea]/95 px-3 pb-2.5 pt-[calc(env(safe-area-inset-top)+10px)] shadow-[0_4px_14px_-10px_rgba(80,60,40,0.5)] backdrop-blur">
        {!IS_TOSS && (
          <Link href="/report" aria-label="리포트로 돌아가기" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-500 active:bg-white">
            <ChevronLeft size={24} />
          </Link>
        )}
        <label className="flex shrink-0 items-center gap-1 text-[12.5px] text-ink-500">
          최근
          <select value={range} onChange={(e) => setRange(Number(e.target.value) as SummaryRange)} className="rounded-lg bg-white px-1.5 py-1.5 text-[13px] text-ink-700">
            {SUMMARY_RANGES.map((n) => (
              <option key={n} value={n}>
                {n}일
              </option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex items-center gap-1.5">
          {hasFeature("png") && (
            <button type="button" disabled={!!saving} onClick={() => save("png")} className="flex h-10 items-center gap-1 rounded-full bg-white px-3 text-[13px] font-bold text-sage-700 disabled:opacity-50">
              <ImageDown size={16} /> {saving === "png" ? "만드는 중…" : "이미지"}
            </button>
          )}
          <button type="button" disabled={!!saving} onClick={() => save("pdf")} className="flex h-10 items-center gap-1 rounded-full bg-gradient-to-b from-[#9cc095] to-[#7ea47a] px-3 text-[13px] font-bold text-white disabled:opacity-60">
            <FileDown size={16} /> {saving === "pdf" ? "만드는 중…" : "PDF"}
          </button>
          {!IS_TOSS && hasFeature("print") && (
            <button type="button" aria-label="인쇄" onClick={() => {
                logEvent("summary_export_click");
                window.print();
              }} className="grid h-10 w-10 place-items-center rounded-full bg-white text-ink-500">
              <Printer size={18} />
            </button>
          )}
        </div>
      </div>

      {/* the card itself: what gets saved or printed */}
      <div className="mx-auto mt-3" style={{ width: PAPER * zoom }}>
        <div ref={paperRef} className="paper bg-white px-6 py-6 text-[#3b352d] shadow-[0_10px_30px_-14px_rgba(60,40,20,0.5)]" style={{ width: PAPER, zoom }}>
          <p className="text-[11px] font-bold tracking-wide text-[#7ea47a]">DEAR SELLY · 개인 기록 요약</p>
          <h1 className="mt-1 text-[19px] font-bold">진료실·상담용 한 장 요약</h1>
          <div className="mt-2 flex justify-between border-b border-[#e6dfd2] pb-2.5 text-[12.5px]">
            <span>
              기간 {formatMonthDay(s.from)} ~ {formatMonthDay(s.to)} ({s.days}일)
            </span>
            <b>
              기록 {s.days}일 중 {s.recorded}일
            </b>
          </div>

          <Block title="기분">
            {s.moodDays ? (
              <div className="flex flex-col gap-1">
                {[...MOODS].reverse().map((m) => (
                  <div key={m.value} className="flex items-center gap-2 text-[12px]">
                    <span className="w-[66px] shrink-0">{m.label}</span>
                    <span className="h-2.5 flex-1 rounded-full bg-[#f1ece3]">
                      <span className="block h-full rounded-full bg-[#a9c7a3]" style={{ width: `${(s.moods[m.value] / maxMood) * 100}%` }} />
                    </span>
                    <span className="w-7 shrink-0 text-right">{s.moods[m.value]}일</span>
                  </div>
                ))}
              </div>
            ) : (
              <None />
            )}
          </Block>

          <Block title="자주 나타난 몸·마음 증상 TOP 3" note="심함·매우 심함으로 기록한 날 기준">
            {s.top.length ? (
              <ol className="flex flex-col gap-1 text-[12.5px]">
                {s.top.map((t, i) => (
                  <li key={t.label} className="flex justify-between">
                    <span>
                      {i + 1}. {t.label}
                    </span>
                    <span>
                      심함 이상 {t.severe}일 · 기록 {t.any}일
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <None />
            )}
          </Block>

          <Block title="진통제">
            <p className="text-[12.5px]">{s.meds.days ? `${s.meds.days}일, 모두 ${s.meds.doses}번 기록` : "기록 없음"}</p>
          </Block>

          <Block title="잠 · 스트레스 · 기운 평균" note="1~5점, 기록한 날만">
            <div className="flex flex-col gap-1">
              {COND_ROWS.map((r) => (
                <div key={r.key} className="flex items-baseline justify-between gap-2 text-[12.5px]">
                  <span>
                    {r.label} <span className="text-[10px] text-[#8a8174]">({r.scale})</span>
                  </span>
                  <b className="shrink-0">{s.condition[r.key] == null ? "기록 없음" : `${s.condition[r.key]!.toFixed(1)}점 · ${s.conditionDays[r.key]}일`}</b>
                </div>
              ))}
            </div>
          </Block>

          <Block title="다음 진료 때 묻고 싶은 질문">
            <ol className="flex flex-col gap-1.5 text-[12.5px]">
              {[0, 1, 2].map((i) => (
                <li key={i} className="min-h-[22px] border-b border-dashed border-[#d9cfbf] pb-0.5">
                  {i + 1}. {s.questions[i] ?? ""}
                </li>
              ))}
            </ol>
          </Block>

          <p className="mt-4 rounded-xl bg-[#f6f2ea] px-3 py-2 text-center text-[11px] font-bold leading-snug text-[#6c6356]">{SUMMARY_FOOTER}</p>
          <p className="mt-1.5 text-center text-[9.5px] text-[#9a9184]">디어셀리 · 이 기기에 저장된 기록으로 {formatMonthDay(today)}에 만들었어요</p>
        </div>
      </div>

      {/* on screen only: write the questions (saved on this device, printed above) */}
      <section className="no-print mx-auto mt-3 max-w-[400px] rounded-[22px] bg-[#fdfaf3] px-4 py-3.5 shadow-[0_8px_24px_-14px_rgba(60,40,20,0.5)]" style={{ width: "calc(100% - 24px)" }}>
        <p className="text-[14px] font-bold text-ink-700">다음 진료 때 묻고 싶은 질문</p>
        <p className="mt-0.5 text-[11.5px] text-ink-500">적은 내용은 위 요약에 들어가고, 이 기기에만 저장돼요.</p>
        <div className="mt-2 flex flex-col gap-1.5">
          {lines.map((v, i) => (
            <input
              key={i}
              aria-label={`질문 ${i + 1}`}
              value={v}
              maxLength={VISIT_QUESTION_MAX}
              placeholder={i === 0 ? "예: 생리 전 두통이 반복되는데 기록을 봐 주실 수 있나요?" : `질문 ${i + 1}`}
              onChange={(e) => setVisitQuestions(lines.map((l, k) => (k === i ? e.target.value : l)))}
              className="h-11 rounded-xl bg-white px-3 text-[13.5px] text-ink-700 placeholder:text-ink-300"
            />
          ))}
        </div>
      </section>
    </div>,
    document.body,
  );
}

function Block({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="print-block mt-3.5">
      <p className="mb-1.5 flex items-baseline justify-between text-[13px] font-bold">
        {title}
        {note && <span className="text-[10px] font-normal text-[#8a8174]">{note}</span>}
      </p>
      {children}
    </section>
  );
}

const None = () => <p className="text-[12.5px] text-[#8a8174]">기록 없음</p>;
