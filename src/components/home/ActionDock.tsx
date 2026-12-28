"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { JournalIcon, LotusIcon, WateringCanIcon } from "@/components/ui/icons";

const sideCls =
  "glass flex h-[60px] w-[72px] flex-col items-center justify-center gap-0.5 rounded-[20px] text-[11.5px] font-bold text-ink-700 transition active:scale-95";

/**
 * The three things to do on the home screen. Until something is recorded today,
 * 기록하기 gets a small "30초면 충분해요" tag and a soft ring, so a first-time
 * visitor sees the one easy thing to do (no badge count, no warning).
 */
export function ActionDock({ onBreathe, onCare, nudge }: { onBreathe: () => void; onCare: () => void; nudge?: boolean }) {
  return (
    <div className="relative flex items-center justify-between px-6">
      <Link href="/today" aria-label={nudge ? "기록하기, 30초면 충분해요" : "기록하기"} className={`${sideCls} relative ${nudge ? "ring-2 ring-[#f2c4c8]/90 ring-offset-2 ring-offset-transparent" : ""}`}>
        {nudge && (
          <motion.span
            aria-hidden
            className="absolute -top-[26px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#b9727b] shadow-[0_6px_14px_-8px_rgba(150,90,100,0.6)]"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.4 }}
          >
            30초면 충분해요
          </motion.span>
        )}
        <JournalIcon size={24} />
        기록하기
      </Link>

      <motion.button
        type="button"
        onClick={onBreathe}
        whileTap={{ scale: 0.95 }}
        className="relative grid h-[78px] w-[78px] place-items-center rounded-full"
      >
        {/* soft breathing halo */}
        <motion.span
          aria-hidden
          className="absolute inset-[-6px] rounded-full bg-[radial-gradient(closest-side,rgba(255,240,240,0.9),rgba(255,230,232,0))]"
          animate={{ scale: [1, 1.1, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        />
        <span
          aria-hidden
          className="absolute inset-0 rounded-full border-[2.5px] border-white/85 bg-[radial-gradient(circle_at_50%_35%,#fbe3e4_0%,#f2c4c8_55%,#e9adb3_100%)] shadow-[0_14px_30px_-10px_rgba(196,120,128,0.6),inset_0_2px_10px_rgba(255,255,255,0.75),inset_0_-8px_18px_rgba(214,140,150,0.35)]"
        />
        <span className="relative flex flex-col items-center gap-0.5">
          <LotusIcon size={26} />
          <span className="text-[12px] font-bold text-white [text-shadow:0_1px_3px_rgba(180,100,110,0.55)]">호흡하기</span>
        </span>
      </motion.button>

      <button type="button" onClick={onCare} className={sideCls}>
        <WateringCanIcon size={26} />
        셀리 돌보기
      </button>
    </div>
  );
}
