import { toKey } from "@/lib/date";
import { IS_TOSS } from "@/lib/platform";

/**
 * Feature-use events for return-visit analysis: { name, date }.
 * Always kept on this device (last 500). Sent to the platform's analytics
 * (Toss eventLog / Vercel) only when `remote` is true — events whose mere
 * existence says something about health (a period logged, a low mood) stay
 * on the device unless the user agrees otherwise. Never any record content.
 */
export type EventName =
  | "body_card_view"
  | "body_card_tap"
  | "body_sheet_after_period_log"
  | "body_link_from_mood"
  // product funnel (anonymous: the name, the date, and at most a count)
  | "onboarding_view"
  | "today_record_start"
  | "today_record_complete"
  | "zero_symptom_tap"
  | "breathing_complete"
  | "summary_preview_view"
  | "summary_export_click"
  | "return_after_gap";

/** which events may leave the device (name + date only) */
export const REMOTE_EVENTS: Record<EventName, boolean> = {
  body_card_view: true,
  body_card_tap: true,
  body_sheet_after_period_log: false, // tells that a period was logged that day
  body_link_from_mood: false, // tells that a low mood was recorded in the PMS window
  onboarding_view: true,
  today_record_start: true, // opened the record screen — says nothing about what was recorded
  today_record_complete: false, // tells that the user recorded health data that day (and how much)
  zero_symptom_tap: false, // tells that the user had no symptoms that day
  breathing_complete: true,
  summary_preview_view: true,
  summary_export_click: true,
  return_after_gap: true,
};

/**
 * The only extra a log may carry: a small count (e.g. how many items were filled
 * in). Never which items, never any text, never a date of a period.
 */
export interface EventParams {
  count?: number;
}

/**
 * Where events that may leave the device go. Swappable (a future SDK, or none);
 * it only ever receives the event name, the date and — when allowed — the count.
 */
export type AnalyticsAdapter = (name: EventName, params: { date: string; count?: number }) => void | Promise<void>;

const platformAdapter: AnalyticsAdapter = async (name, params) => {
  if (IS_TOSS) {
    const { eventLog } = await import("@apps-in-toss/web-framework");
    await eventLog({ log_name: name, log_type: name.endsWith("_view") ? "impression" : "click", params });
  } else {
    const { track } = await import("@vercel/analytics");
    track(name, params);
  }
};
let adapter: AnalyticsAdapter | null = platformAdapter;
/** swap where remote events go (null = keep everything on the device) */
export function setAnalyticsAdapter(a: AnalyticsAdapter | null) {
  adapter = a;
}

/** debug: `localStorage["dear-selly:debug-events"] = "1"` prints each event (name/date/count) to the console */
const debugOn = () => {
  try {
    return localStorage.getItem("dear-selly:debug-events") === "1";
  } catch {
    return false;
  }
};

const KEY = "dear-selly:events";

export interface LoggedEvent {
  name: EventName;
  date: string;
  at: number;
  count?: number;
}

export function readEvents(): LoggedEvent[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** once per day per name when `oncePerDay` (views), every time otherwise */
export function logEvent(name: EventName, opts: { oncePerDay?: boolean } & EventParams = {}) {
  const now = Date.now();
  const date = toKey(new Date(now));
  const all = readEvents();
  if (opts.oncePerDay && all.some((e) => e.name === name && e.date === date)) return;
  const count = typeof opts.count === "number" && Number.isFinite(opts.count) ? Math.max(0, Math.min(99, Math.round(opts.count))) : undefined;
  const ev: LoggedEvent = { name, date, at: now, ...(count != null ? { count } : {}) };
  try {
    localStorage.setItem(KEY, JSON.stringify([...all, ev].slice(-500)));
  } catch {
    // storage full: skip
  }
  if (debugOn()) console.info("[dear-selly event]", name, date, count ?? "");
  if (!REMOTE_EVENTS[name] || !adapter) return;
  const send = adapter;
  void (async () => {
    try {
      await send(name, { date, ...(count != null ? { count } : {}) });
    } catch {
      // analytics unavailable: the device copy is enough
    }
  })();
}
