"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { Selly } from "@/components/selly/Selly";
import type { SellyBrain } from "@/components/selly/useSellyBrain";
import type { SellyExpression } from "@/components/selly/SellyFace";
import { CUSHION_BACK_Z, CUSHION_FRONT_Z, OBJECTS, flowerStage, type GreenhouseObject, type ObjectId } from "@/data/greenhouseObjects";
import { sellyPoses } from "@/lib/assets";
import { STAGE_SIZE, type StageId } from "@/lib/growth";
import { useSelly } from "@/lib/selly-store";
import { toScreen, toWorld, type WorldLayout } from "@/lib/game/world";
import { DOOR_RECT } from "@/data/greenhouseWorld";
import { TimeLighting } from "./TimeLighting";
import { NewYearPage, SunriseWindow } from "./NewYear";
import { ChristmasTree } from "./ChristmasTree";
import { PhotoFrame } from "./PhotoFrame";
import { Luna } from "./Luna";
import { WeatherGlass, WeatherGrade, WeatherNight, WeatherOutside } from "./weather/WeatherScene";
import type { Season, Weather } from "@/lib/garden/weather";
import { EMOTION_INFO, FLOWER_ASPECT, FLOWER_STAGE_NAMES, flowerArt, type Emotion } from "@/data/moodFlowers";
import type { PlantedFlower } from "@/lib/garden";
import { DECO_SLOTS, itemById } from "@/data/gardenItems";
import { Plus } from "lucide-react";
import type { TimeOfDay } from "@/lib/game/behaviorEngine";
import type { FindKind } from "@/lib/game/gameStore";
import type { SellyState } from "@/lib/game/behaviorEngine";

/** Expression and posture for each behaviour state. */
const LOOK: Partial<Record<SellyState, { pose?: SellyExpression; still?: boolean }>> = {
  walking: { still: true },
  sitting: { still: true },
  sleeping: { pose: "relaxed", still: true },
  sunbathing: { pose: "relaxed" },
  looking_at_flower: { pose: "happy" },
  watering: { pose: "happy" },
  watching: { pose: "relaxed", still: true },
  cozy: { still: true },
  cheering: { pose: "happy" },
  playing: { pose: "happy" },
};

/** States drawn with a painted pose sprite (box-relative width; feet at 90%). */
type PoseId = "walk" | "sit" | "sleep" | "blanket" | "back" | "rainbow" | "nap";
const POSE_FOR: Partial<Record<SellyState, PoseId>> = { walking: "walk", sitting: "sit", sleeping: "nap", cozy: "blanket", watching: "back", cheering: "rainbow" };
// sized so Selly's body matches the sitting pose (the rainbow pose also holds the rainbow)
const POSE_WIDTH: Record<PoseId, number> = { walk: 0.66, sit: 0.68, sleep: 0.8, blanket: 0.78, back: 0.89, rainbow: 1.05, nap: 0.86 };
/** the weather poses have leaves; the leafless seed Selly uses these instead */
const SEED_POSE: Partial<Record<PoseId, PoseId | undefined>> = { walk: undefined, blanket: "sit", back: undefined, rainbow: undefined, nap: "sleep" };

interface Props {
  layout: WorldLayout;
  brain: SellyBrain;
  /** Selly's box size before depth scaling (px) */
  size: number;
  breathing: boolean;
  haloScale: MotionValue<number>;
  haloOpacity: MotionValue<number>;
  onTouchSelly: () => void;
  onObject: (id: ObjectId) => void;
  /** days with a mood record — grows the mood flower */
  moodDays: number;
  onDoor: () => void;
  /** warm light at the door (heading out for a walk) */
  doorGlow: boolean;
  /** things found on walks, placed around the floor */
  finds: FindKind[];
  /** petals drifting down (welcome back from a walk) */
  petals: boolean;
  /** time-of-day light */
  tod: TimeOfDay;
  /** the mood garden (flowers planted by recorded feelings) */
  flowers: PlantedFlower[];
  /** decorations: slot id → item id */
  deco: Record<string, string>;
  /** decorate mode: show the slots */
  decorating: boolean;
  activeSlot: string | null;
  onSlot: (id: string) => void;
  /** the living greenhouse: weather and season */
  weather: Weather;
  season: Season;
  /** today's 몸의 날씨 check-ins (0–3): one soft light each */
  lights?: number;
  /** 크리스마스 온실: show the tree */
  christmas?: boolean;
  /** 새해 온실: the year on the calendar page (null = off) */
  newYear?: number | null;
  onSunrise?: () => void;
  onTree?: () => void;
  /** the latest walk photo hung on the wall (→ 산책 기록실) */
  framePhoto?: { src: string; count: number } | null;
  onFrame?: () => void;
  /** 루나: "셀리랑 놀기", and whether she steps aside (a conversation uses her spot) */
  onLunaPlay?: () => void;
  lunaHidden?: boolean;
}

export function GreenhouseWorld({ layout, brain, size, breathing, haloScale, haloOpacity, onTouchSelly, onObject, moodDays, onDoor, doorGlow, finds, petals, tod, flowers, deco, decorating, activeSlot, onSlot, weather, season, lights = 0, christmas = false, newYear = null, onSunrise, onTree, framePhoto, onFrame, onLunaPlay, lunaHidden }: Props) {
  const { body, state, facing, spot } = brain;
  const reduceMotion = useReducedMotion();
  // watching the rain/snow: her eyes follow the drops, slowly left and right
  const [glance, setGlance] = useState(0);
  useEffect(() => {
    if (state !== "watching" || reduceMotion) return;
    const t = setInterval(() => setGlance((g) => (g <= 0 ? 0.7 : -0.7)), 1900);
    return () => clearInterval(t);
  }, [state, reduceMotion]);
  const L = layout;

  // world → screen for Selly's feet; her box is anchored at 50% / 90%
  const left = useTransform(() => toScreen(L, { x: body.x.get(), y: body.y.get() }).x - size / 2);
  const top = useTransform(() => toScreen(L, { x: body.x.get(), y: body.y.get() }).y - size * 0.9 + body.hop.get());
  // depth sorting with the objects (floating while breathing puts her in front of everything)
  const zIndex = useTransform(() => (breathing ? 3000 : Math.round(body.y.get())));
  const scale = body.scale;

  const { stage } = useSelly();
  const look = LOOK[state] ?? {};
  // seed Selly has no leaves: her side-walk pose can't be shown leafless, so she hops in her base art
  const wanted = !breathing && sellyPoses ? POSE_FOR[state] : undefined;
  const pose = wanted && stage.id === "seed" && wanted in SEED_POSE ? SEED_POSE[wanted] : wanted;

  // floor band where a tap calls Selly over
  const floorTop = toScreen(L, { x: 0, y: 890 }).y;
  const floorBottom = toScreen(L, { x: 0, y: 1000 }).y;

  return (
    <div className="pointer-events-none absolute inset-0 isolate" aria-label="유리온실">
      {/* tap the floor to call Selly */}
      {!breathing && (
        <button
          type="button"
          aria-label="셀리 부르기"
          tabIndex={-1}
          className="pointer-events-auto absolute inset-x-0 z-0 cursor-pointer"
          style={{ top: floorTop, height: Math.max(0, floorBottom - floorTop) }}
          onClick={(e) => {
            const r = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
            brain.walkTo(toWorld(L, e.clientX - r.left, e.clientY - r.top));
          }}
        />
      )}

      <WeatherOutside weather={weather} season={season} tod={tod} layout={L} />
      {newYear != null && <SunriseWindow layout={L} tod={tod} disabled={breathing || decorating} onTap={onSunrise} />}
      <WeatherGlass weather={weather} season={season} tod={tod} layout={L} />
      <Door layout={L} glow={doorGlow} disabled={breathing} onTap={onDoor} />
      <GardenFinds layout={L} finds={finds} />
      <MoodGarden layout={L} flowers={flowers} />
      <Decorations layout={L} deco={deco} decorating={decorating} activeSlot={activeSlot} onSlot={onSlot} />
      {newYear != null && <NewYearPage layout={L} year={newYear} />}
      {christmas && <ChristmasTree layout={L} disabled={breathing || decorating} onTap={() => onTree?.()} />}
      {framePhoto && <PhotoFrame layout={L} src={framePhoto.src} count={framePhoto.count} disabled={breathing || decorating} onTap={() => onFrame?.()} />}
      <Luna layout={L} disabled={breathing || decorating} hidden={lunaHidden} onPlay={onLunaPlay} />
      {petals && <FallingPetals />}
      <CheckinLights layout={L} n={lights} />

      {OBJECTS.map((o) => (
        <WorldObject
          key={o.id}
          obj={o}
          layout={L}
          moodDays={moodDays}
          latest={flowers[flowers.length - 1]?.emotion}
          disabled={breathing}
          onTap={() => onObject(o.id)}
          breathing={breathing}
        />
      ))}

      {state === "watering" && spot?.focus && <Droplets at={toScreen(L, spot.focus)} />}

      <motion.div className="absolute left-0 top-0" style={{ x: left, y: top, width: size, height: size, scale, zIndex, originX: 0.5, originY: 0.9 }}>
        <motion.div
          className="h-full w-full"
          style={{ rotate: body.tilt, originX: 0.5, originY: 0.9 }}
          animate={state === "cheering" && !reduceMotion ? { y: [0, -16, 0, -10, 0] } : { y: 0 }}
          transition={state === "cheering" ? { duration: 1.1, repeat: Infinity, repeatDelay: 0.8 } : { duration: 0.2 }}
        >
          <AnimatePresence>
            {breathing && (
              <motion.div
                className="absolute left-1/2 top-[52%] aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8 }}
              >
                <motion.div
                  className="h-full w-full rounded-full border border-white/60 bg-[radial-gradient(closest-side,rgba(255,250,232,0.55),rgba(255,244,214,0.18)_70%,rgba(255,255,255,0))] shadow-[0_0_60px_10px_rgba(255,244,210,0.35)]"
                  style={{ scale: haloScale, opacity: haloOpacity }}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* the live Selly (expressions, reactions) — stays mounted, hidden while a pose sprite shows */}
          <motion.div className="pointer-events-auto absolute inset-0" animate={{ opacity: pose ? 0 : 1 }} transition={{ duration: 0.22 }}>
            <Selly
              mode={breathing ? "breathing" : "idle"}
              pose={look.pose}
              still={look.still}
              look={state === "walking" ? facing : state === "watching" ? glance : facing * 0.6}
              onTouch={onTouchSelly}
              className="h-full w-full"
            />
          </motion.div>

          <AnimatePresence>
            {pose && sellyPoses && (
              <motion.button
                key={pose}
                type="button"
                aria-label="셀리 쓰다듬기"
                onClick={onTouchSelly}
                className="pointer-events-auto absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <PoseSprite pose={pose} stage={stage.id} facing={facing} />
              </motion.button>
            )}
          </AnimatePresence>
          {/* the nap art has its own z's */}
          {state === "sleeping" && pose !== "nap" && <Zzz />}
          {/* the seed stage has no blanket art yet: a drawn one */}
          {state === "cozy" && pose !== "blanket" && <Blanket />}
        </motion.div>
      </motion.div>

      <WeatherGrade weather={weather} season={season} tod={tod} layout={L} />
      <TimeLighting tod={tod} layout={L} selly={[body.x, body.y]} />
      <WeatherNight weather={weather} season={season} tod={tod} layout={L} />
      {!breathing && <WorldBubble brain={brain} layout={L} size={size} />}
    </div>
  );
}

/** A painted pose; walking flips with direction, sitting & sleeping breathe softly. */
function PoseSprite({ pose, stage, facing }: { pose: PoseId; stage: StageId; facing: -1 | 0 | 1 }) {
  if (!sellyPoses) return null;
  const w = POSE_WIDTH[pose] * STAGE_SIZE[stage];
  const bare = stage === "seed" && (pose === "sit" || pose === "sleep");
  const src = bare ? sellyPoses.bare[pose as "sit" | "sleep"] : sellyPoses[pose];
  const head = bare ? sellyPoses.head[pose as "sit" | "sleep"] : null;
  return (
    <motion.div
      className="absolute bottom-[10%] left-1/2"
      style={{ width: `${w * 100}%`, x: "-50%", originY: 1 }}
      animate={pose === "walk" ? { scaleX: facing < 0 ? -1 : 1 } : { scaleY: [1, pose === "sleep" || pose === "nap" ? 1.035 : 1.02, 1] }}
      transition={pose === "walk" ? { duration: 0.2 } : { duration: pose === "sleep" || pose === "nap" ? 4.6 : 3.6, repeat: Infinity, ease: "easeInOut" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} className="block w-full select-none" />
      {head && <Seedling x={head[0]} y={head[1]} tilt={pose === "sleep" ? 18 : 0} />}
      <div className="absolute -bottom-[4%] left-1/2 -z-10 h-[10%] w-[80%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(84,92,48,0.45),rgba(84,92,48,0))]" />
    </motion.div>
  );
}

/** Two tiny seed leaves on top of a leafless pose. */
function Seedling({ x, y, tilt }: { x: number; y: number; tilt: number }) {
  return (
    <svg
      viewBox="-20 -26 40 30"
      className="absolute w-[22%] -translate-x-1/2 -translate-y-[88%]"
      style={{ left: `${x * 100}%`, top: `${y * 100}%`, rotate: `${tilt}deg` }}
      aria-hidden
    >
      <defs>
        <linearGradient id="seedLeaf" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#8db86a" />
          <stop offset="1" stopColor="#c6e19a" />
        </linearGradient>
      </defs>
      <path d="M0 3 Q -1 -4 0.5 -9" stroke="#86b06a" strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <path d="M0 -8 C -6 -9 -14 -14 -15 -22 C -7 -22 -1 -17 0 -8Z" fill="url(#seedLeaf)" />
      <path d="M1 -8 C 7 -10 14 -16 14 -23 C 6 -22 1 -17 1 -8Z" fill="url(#seedLeaf)" />
    </svg>
  );
}

/** A tappable object in the greenhouse, depth-sorted by its floor position. */
function WorldObject({
  obj,
  layout,
  moodDays,
  latest,
  disabled,
  breathing,
  onTap,
}: {
  obj: GreenhouseObject;
  layout: WorldLayout;
  moodDays: number;
  latest?: Emotion;
  disabled: boolean;
  breathing: boolean;
  onTap: () => void;
}) {
  const [bump, setBump] = useState(0);
  const stage = obj.id === "moodFlower" ? flowerStage(moodDays) : null;
  const stageIdx = stage ? FLOWER_STAGE_NAMES.indexOf(stage.name as (typeof FLOWER_STAGE_NAMES)[number]) : -1;
  const src = stage ? flowerArt(latest ?? "tired", stageIdx) : obj.src;
  const width = stage?.width ?? obj.width;
  const aspect = stage?.aspect ?? obj.aspect;
  const p = toScreen(layout, obj.anchor);
  const w = width * layout.s;
  const h = w * aspect;
  const z = obj.id === "cushion" ? CUSHION_BACK_Z : Math.round(obj.anchor.y);
  const label = stage ? `${obj.label} (${latest && stageIdx >= 2 ? EMOTION_INFO[latest].flower + " " : ""}${stage.name}) — ${obj.hint}` : `${obj.label} — ${obj.hint}`;

  return (
    <>
      <motion.button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={() => {
          setBump((b) => b + 1);
          onTap();
        }}
        className="pointer-events-auto absolute rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:pointer-events-none"
        style={{ left: p.x - w / 2, top: p.y - h, width: w, height: h, zIndex: z, originY: 1 }}
        animate={bump ? { scale: [1, 1.08, 0.97, 1] } : undefined}
        transition={{ duration: 0.45 }}
        key={`${obj.id}-${bump}`}
      >
        {obj.glow && (
          <motion.span
            aria-hidden
            className="absolute inset-[-12%] rounded-full bg-[radial-gradient(closest-side,rgba(255,236,250,0.65),rgba(255,236,250,0))]"
            animate={{ opacity: breathing ? [0.7, 1, 0.7] : [0.35, 0.7, 0.35], scale: [0.95, 1.05, 0.95] }}
            transition={{ duration: breathing ? 4 : 5, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
        <motion.img
          src={src}
          alt=""
          draggable={false}
          className="relative block h-full w-full select-none object-contain"
          animate={obj.glow ? { y: [0, -4, 0] } : undefined}
          transition={obj.glow ? { duration: 5, repeat: Infinity, ease: "easeInOut" } : undefined}
        />
      </motion.button>
      {obj.frontSrc && (
        // front rim drawn above Selly when she sits inside
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={obj.frontSrc}
          alt=""
          aria-hidden
          draggable={false}
          className="pointer-events-none absolute select-none"
          style={{ left: p.x - w / 2, top: p.y - h, width: w, height: h, zIndex: CUSHION_FRONT_Z }}
        />
      )}
    </>
  );
}

/** Speech bubble that follows Selly's head and stays on screen. */
function WorldBubble({ brain, layout, size }: { brain: SellyBrain; layout: WorldLayout; size: number }) {
  const { body, bubble } = brain;
  const ref = useRef<HTMLDivElement>(null);
  const tail = useRef<HTMLDivElement>(null);

  const place = () => {
    const el = ref.current;
    if (!el) return;
    const p = toScreen(layout, { x: body.x.get(), y: body.y.get() });
    const s = body.scale.get();
    const headTop = p.y - size * 0.9 * s + size * 0.12 * s + body.hop.get();
    const w = el.offsetWidth;
    const x = Math.max(12, Math.min(layout.w - 12 - w, p.x - w / 2 + size * 0.18 * s));
    el.style.transform = `translate(${x}px, ${headTop - el.offsetHeight - 10}px)`;
    if (tail.current) tail.current.style.left = `${Math.max(18, Math.min(w - 30, p.x - x - 8))}px`;
  };
  useMotionValueEvent(body.x, "change", place);
  useMotionValueEvent(body.y, "change", place);
  useMotionValueEvent(body.hop, "change", place);
  useEffect(place);

  return (
    <div ref={ref} className="pointer-events-none absolute left-0 top-0 z-[5000]" aria-live="polite">
      <AnimatePresence mode="wait">
        {bubble && (
          <motion.div
            key={bubble.id}
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="relative"
          >
            <div className="rounded-[24px] border border-white/90 bg-[rgba(255,253,249,0.92)] px-4 py-3 text-center text-[14.5px] leading-[1.5] text-ink-700 shadow-[0_10px_30px_-10px_rgba(110,88,60,0.35)] backdrop-blur-md">
              {bubble.text.split("\n").map((line, i) => (
                <span key={i} className="block whitespace-nowrap">
                  {line}
                </span>
              ))}
            </div>
            <div ref={tail} className="absolute -bottom-[11px]" style={{ left: 30 }}>
              <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden>
                <path d="M0 0 C 5 4 7 8 9 12 C 11 8 13 4 18 0 Z" fill="rgba(255,253,249,0.92)" />
              </svg>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * One small floating light per 몸의 날씨 check-in today — the same light for any
 * feeling (recording is what's celebrated, never a particular emotion).
 */
const LIGHT_SPOTS = [
  { x: 470, y: 840 },
  { x: 690, y: 820 },
  { x: 560, y: 790 },
];
function CheckinLights({ layout: L, n }: { layout: WorldLayout; n: number }) {
  return (
    <>
      {LIGHT_SPOTS.slice(0, n).map((p, i) => {
        const s = toScreen(L, p);
        return (
          <motion.span
            key={i}
            aria-hidden
            className="pointer-events-none absolute h-2.5 w-2.5 rounded-full bg-[#fff6d6] shadow-[0_0_14px_6px_rgba(255,236,170,0.75)]"
            style={{ left: s.x, top: s.y, zIndex: 1200 }}
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: [0.55, 1, 0.55], scale: 1, y: [0, -10, 0] }}
            transition={{ opacity: { duration: 3.2, repeat: Infinity, delay: i * 0.6 }, y: { duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: i * 0.8 }, scale: { duration: 0.8 } }}
          />
        );
      })}
    </>
  );
}

/** a soft knitted blanket over Selly's lap (cosy weather) */
function Blanket() {
  return (
    <motion.svg
      viewBox="0 0 100 50"
      className="pointer-events-none absolute bottom-[8%] left-1/2 w-[64%] -translate-x-1/2"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      aria-hidden
    >
      <path d="M6 14 Q50 2 94 14 L97 44 Q50 52 3 44 Z" fill="#f6c9d3" stroke="#e7a9b8" strokeWidth="1.5" />
      <path d="M8 24 Q50 14 92 24 M7 34 Q50 25 93 34" stroke="#fbe3e9" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M30 8 L32 47 M52 5 L53 49 M74 8 L72 47" stroke="#fbe3e9" strokeWidth="2" strokeDasharray="3 3" fill="none" />
    </motion.svg>
  );
}

function Zzz() {
  return (
    <div className="pointer-events-none absolute right-[14%] top-[18%]" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="absolute font-bold text-[#8f7fd6]"
          style={{ fontSize: 13 + i * 4 }}
          initial={{ opacity: 0, x: 0, y: 0 }}
          animate={{ opacity: [0, 0.9, 0], x: [0, 10 + i * 6], y: [0, -26 - i * 8] }}
          transition={{ duration: 3, delay: i * 1, repeat: Infinity, ease: "easeOut" }}
        >
          z
        </motion.span>
      ))}
    </div>
  );
}

function Droplets({ at }: { at: { x: number; y: number } }) {
  return (
    <div className="pointer-events-none absolute" style={{ left: at.x, top: at.y }} aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className="absolute h-[9px] w-[6px] rounded-full rounded-t-[50%] bg-[#cfe7f4] shadow-[inset_0_0_0_1px_#9cc8de]"
          style={{ left: -12 + i * 7 }}
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: [-30, 4], opacity: [0, 1, 0] }}
          transition={{ duration: 0.9, delay: i * 0.25, repeat: Infinity, repeatDelay: 0.6, ease: "easeIn" }}
        />
      ))}
    </div>
  );
}

/** The glass door in the painted window: a soft hit area that glows on hover/touch. */
function Door({ layout, glow, disabled, onTap }: { layout: WorldLayout; glow: boolean; disabled: boolean; onTap: () => void }) {
  const a = toScreen(layout, { x: DOOR_RECT.x0, y: DOOR_RECT.y0 });
  const b = toScreen(layout, { x: DOOR_RECT.x1, y: DOOR_RECT.y1 });
  return (
    <button
      type="button"
      aria-label="온실 문 — 셀리와 산책하기"
      disabled={disabled}
      onClick={onTap}
      className="group pointer-events-auto absolute rounded-t-[40%] focus-visible:outline-2 focus-visible:outline-white disabled:pointer-events-none"
      style={{ left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y, zIndex: 1 }}
    >
      <span
        aria-hidden
        className="absolute inset-[-14%] rounded-[45%] bg-[radial-gradient(closest-side,rgba(255,240,200,0.55),rgba(255,236,190,0))] opacity-0 transition-opacity duration-500 group-hover:opacity-70 group-active:opacity-90 group-focus-visible:opacity-70"
      />
      <motion.span
        aria-hidden
        className="absolute inset-[-30%] rounded-[45%] bg-[radial-gradient(closest-side,rgba(255,236,180,0.95),rgba(255,226,160,0.35)_55%,rgba(255,226,160,0))]"
        initial={false}
        animate={{ opacity: glow ? 1 : 0, scale: glow ? 1.08 : 0.9 }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
    </button>
  );
}

/** Where walk finds rest on the floor (world points outside Selly's main paths). */
const FIND_SLOTS = [
  { x: 352, y: 962 }, { x: 742, y: 958 }, { x: 410, y: 996 }, { x: 724, y: 1000 }, { x: 372, y: 900 },
  { x: 688, y: 898 }, { x: 456, y: 1004 }, { x: 330, y: 930 }, { x: 760, y: 925 }, { x: 492, y: 893 },
];

function GardenFinds({ layout, finds }: { layout: WorldLayout; finds: FindKind[] }) {
  const shown = finds.slice(-FIND_SLOTS.length);
  return (
    <>
      {shown.map((f, i) => {
        const slot = FIND_SLOTS[i];
        const p = toScreen(layout, slot);
        const k = layout.s;
        return (
          <div key={i} className="pointer-events-none absolute" style={{ left: p.x, top: p.y, zIndex: Math.round(slot.y) - 1 }} aria-hidden>
            <FindSprite kind={f} k={k} i={i} />
          </div>
        );
      })}
    </>
  );
}

function FindSprite({ kind, k, i }: { kind: FindKind; k: number; i: number }) {
  if (kind === "seed")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/assets/flowers/white-sprout.png" alt="" className="absolute max-w-none -translate-x-1/2 -translate-y-full" style={{ width: 46 * k }} />;
  if (kind === "stone") return <span className="absolute -translate-x-1/2 -translate-y-full rounded-[50%] bg-gradient-to-b from-[#e8e1d6] to-[#bfb3a2]" style={{ width: 22 * k, height: 13 * k }} />;
  if (kind === "petal")
    return (
      <svg viewBox="-8 -8 16 16" className="absolute -translate-x-1/2 -translate-y-full" style={{ width: 20 * k, rotate: `${i * 47}deg` }}>
        <path d="M0 -7 C 6 -4 6 4 0 7 C -6 4 -6 -4 0 -7Z" fill="#f6c3cf" />
      </svg>
    );
  if (kind === "leaf")
    return (
      <svg viewBox="-8 -12 16 14" className="absolute -translate-x-1/2 -translate-y-full" style={{ width: 22 * k, rotate: `${i * 61 - 40}deg` }}>
        <path d="M0 0 C -6 -3 -6 -9 0 -12 C 6 -9 6 -3 0 0Z" fill="#9fc483" />
      </svg>
    );
  if (kind === "firefly")
    return (
      <motion.span
        className="absolute h-2 w-2 rounded-full bg-[#fff4b8] shadow-[0_0_12px_4px_rgba(255,236,150,0.75)]"
        animate={{ x: [0, 14, -8, 0], y: [-60 * k, -80 * k, -66 * k, -60 * k], opacity: [0.5, 1, 0.6, 0.5] }}
        transition={{ duration: 7 + (i % 3), repeat: Infinity, ease: "easeInOut" }}
      />
    );
  return (
    <motion.svg
      viewBox="-6 -6 12 12"
      className="absolute -translate-x-1/2 -translate-y-full"
      style={{ width: 14 * k }}
      animate={{ opacity: [0.4, 1, 0.4], scale: [0.85, 1.1, 0.85] }}
      transition={{ duration: 2.6 + (i % 3) * 0.4, repeat: Infinity }}
    >
      <path d="M0 -6 C 0.6 -1 1 -0.6 6 0 C 1 0.6 0.6 1 0 6 C -0.6 1 -1 0.6 -6 0 C -1 -0.6 -0.6 -1 0 -6Z" fill="#fff1c2" />
    </motion.svg>
  );
}

/** A soft shower of petals across the greenhouse. */
function FallingPetals() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[4000] motion-reduce:hidden" aria-hidden>
      {Array.from({ length: 16 }, (_, i) => (
        <motion.svg
          key={i}
          viewBox="-8 -8 16 16"
          className="absolute top-0 h-4 w-4"
          style={{ left: `${(i * 37) % 100}%` }}
          initial={{ y: -20, opacity: 0, rotate: 0 }}
          animate={{ y: 620, opacity: [0, 1, 1, 0], rotate: 260, x: [0, (i % 2 ? 1 : -1) * 30] }}
          transition={{ duration: 4 + (i % 4) * 0.6, delay: (i % 8) * 0.25, ease: "easeIn" }}
        >
          <path d="M0 -7 C 6 -4 6 4 0 7 C -6 4 -6 -4 0 -7Z" fill={i % 3 ? "#f7c6d2" : "#fde3ea"} />
        </motion.svg>
      ))}
    </div>
  );
}

/**
 * Flower-bed slots around the mood flower, front-right of the floor (world px).
 * Newest flowers take the front-most slots; the mood flower itself stands in front.
 */
const BED = [
  { x: 724, y: 990 },
  { x: 732, y: 948 },
  { x: 770, y: 952 },
  { x: 806, y: 946 },
  { x: 744, y: 906 },
  { x: 780, y: 902 },
  { x: 814, y: 908 },
];
const BED_WIDTH = [64, 62, 56, 62];

/** The mood garden: one flower per day with a recorded feeling; it never wilts. */
export function MoodGarden({ layout, flowers }: { layout: WorldLayout; flowers: PlantedFlower[] }) {
  const shown = flowers.slice(-BED.length).reverse(); // newest first → front slots
  if (!shown.length) return null;
  return (
    <div className="pointer-events-none absolute inset-0" aria-label={`기분 정원: 꽃 ${flowers.length}송이`} role="img">
      {shown.map((f, i) => {
        const slot = BED[i];
        const p = toScreen(layout, slot);
        const w = BED_WIDTH[f.stage] * layout.s;
        const h = w * FLOWER_ASPECT[f.stage];
        return (
          <motion.img
            key={`${f.date}-${f.stage}`}
            src={flowerArt(f.emotion, f.stage)}
            alt=""
            draggable={false}
            className="absolute max-w-none select-none"
            style={{ left: p.x - w / 2, top: p.y - h, width: w, height: h, zIndex: slot.y, originY: 1 }}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1, rotate: [0, -1.5, 1.5, 0] }}
            transition={{ scale: { type: "spring", stiffness: 180, damping: 14, delay: i * 0.05 }, opacity: { duration: 0.3 }, rotate: { duration: 6 + (i % 3), repeat: Infinity, ease: "easeInOut" } }}
          />
        );
      })}
    </div>
  );
}

/** Placed decorations, and in decorate mode the slots they can go into. */
export function Decorations({
  layout,
  deco,
  decorating,
  activeSlot,
  onSlot,
}: {
  layout: WorldLayout;
  deco: Record<string, string>;
  decorating: boolean;
  activeSlot: string | null;
  onSlot: (id: string) => void;
}) {
  return (
    <>
      {DECO_SLOTS.map((slot) => {
        const item = deco[slot.id] ? itemById(deco[slot.id]) : undefined;
        const p = toScreen(layout, slot);
        const w = (item?.width ?? 56) * layout.s;
        const h = item ? w * item.aspect : w;
        const active = activeSlot === slot.id;
        return (
          <div key={slot.id}>
            {item?.src && (
              <motion.img
                key={item.id}
                src={item.src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute max-w-none select-none"
                style={{ left: p.x - w / 2, top: p.y - h, width: w, height: h, zIndex: slot.y, originY: 1 }}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 220, damping: 15 }}
              />
            )}
            {decorating && (
              <motion.button
                type="button"
                aria-label={item ? `${item.name} — 바꾸거나 치우기` : "빈 자리 — 꾸미기"}
                aria-pressed={active}
                onClick={() => onSlot(slot.id)}
                className="pointer-events-auto absolute grid place-items-center rounded-full"
                style={{ left: p.x - 24, top: (item ? p.y - h / 2 : p.y - 30) - 24, width: 48, height: 48, zIndex: 4800 }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: active ? 1.12 : 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                <span
                  className={`grid h-10 w-10 place-items-center rounded-full border-2 border-dashed shadow-[0_4px_14px_-6px_rgba(60,45,25,0.6)] ${
                    active ? "border-white bg-sage-500 text-white" : item ? "border-white/90 bg-white/25 text-white" : "border-white bg-white/70 text-sage-700"
                  }`}
                >
                  {!item && <Plus size={18} strokeWidth={2.6} />}
                </span>
              </motion.button>
            )}
          </div>
        );
      })}
    </>
  );
}
