/**
 * Skeletons — what shows while a screen gets ready, so there is never a blank
 * white page. Plain markup (no client hooks), so it is in the prerendered HTML
 * and paints before any script runs.
 */

function Bar({ w, h = 12, className = "" }: { w: string; h?: number; className?: string }) {
  return <span className={`block rounded-full bg-[#ece3d3] ${className}`} style={{ width: w, height: h }} />;
}

/** cards in the greenhouse tone, for inside a screen */
export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="ds-skeleton flex flex-col gap-3" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-[24px] bg-white/75 px-4 py-4 shadow-[0_8px_24px_-18px_rgba(110,88,60,0.5)]">
          <Bar w="38%" h={13} />
          <Bar w="86%" className="mt-3" />
          <Bar w={i % 2 ? "64%" : "72%"} className="mt-2" />
          {i === 0 && (
            <div className="mt-4 flex gap-2">
              {[0, 1, 2, 3].map((k) => (
                <span key={k} className="h-10 flex-1 rounded-2xl bg-[#f3ece0]" />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** a whole screen: soft greenhouse sky, a title, cards, and the bottom bar's place */
export function AppSkeleton({ label = "불러오는 중" }: { label?: string }) {
  return (
    <div className="relative h-full overflow-hidden bg-cream-50" role="status" aria-busy="true" aria-label={label}>
      <div className="absolute inset-x-0 top-0 h-[300px] bg-[linear-gradient(180deg,#dfe8d6_0%,#ece9dc_45%,#fdfbf6_100%)]" />
      <div className="relative flex h-full flex-col px-4 pt-[calc(env(safe-area-inset-top)+10px)]">
        <div className="flex h-[88px] items-end justify-center pb-3">
          <Bar w="38%" h={20} className="ds-skeleton bg-white/80" />
        </div>
        <div className="pt-3">
          <SkeletonCards />
        </div>
      </div>
      <div className="absolute inset-x-2 bottom-2 h-[68px] rounded-[26px] border border-white/80 bg-[rgba(253,250,244,0.93)] pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_30px_-12px_rgba(110,88,60,0.35)]" />
    </div>
  );
}
