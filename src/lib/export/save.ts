"use client";

import { IS_TOSS } from "@/lib/platform";
import { pdfBase64, pngBase64, rasterize } from "@/lib/share/paperExport";

/**
 * Saves an on-screen element as a file on this device: Toss uses the app's file
 * save, the web a download. The element is drawn by paperExport (no upload).
 */
export async function saveElement(el: HTMLElement, kind: "png" | "pdf", fileName: string): Promise<void> {
  const canvas = rasterize(el, 2);
  const b64 = kind === "pdf" ? pdfBase64(canvas) : pngBase64(canvas);
  const mimeType = kind === "pdf" ? "application/pdf" : "image/png";
  if (IS_TOSS) {
    const { File: TossFile } = await import("@apps-in-toss/web-framework");
    await TossFile.saveBase64({ data: b64, fileName, mimeType });
    return;
  }
  const a = document.createElement("a");
  a.href = `data:${mimeType};base64,${b64}`;
  a.download = fileName;
  a.click();
}
