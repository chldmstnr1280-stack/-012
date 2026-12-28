/**
 * Export features, kept apart so some can later become paid add-ons without
 * touching the summary itself. Today every listed free feature is on and the
 * add-ons are off (not built yet). No payment code lives here.
 */
export type ExportFeature = "onePage" | "png" | "print" | "cycleCompare" | "themes" | "detailPdf";

export const EXPORT_FEATURES: Record<ExportFeature, { tier: "free" | "addon"; enabled: boolean }> = {
  onePage: { tier: "free", enabled: true },
  png: { tier: "free", enabled: true },
  print: { tier: "free", enabled: true },
  cycleCompare: { tier: "addon", enabled: false }, // 2주기 비교
  themes: { tier: "addon", enabled: false },
  detailPdf: { tier: "addon", enabled: false }, // 상세 PDF
};

export const hasFeature = (f: ExportFeature) => EXPORT_FEATURES[f].enabled;
