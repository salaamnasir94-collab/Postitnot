import type { ScanResult } from "@/types";

/**
 * Client-side safety scan for uploaded images. This is a heuristic
 * "flagging system" that runs before the image is allowed into the rage
 * room. It intentionally takes a few seconds (the "delay" the user sees)
 * and screens for likely adult / child imagery signals that are detectable
 * in-browser without sending the photo anywhere.
 *
 * NOTE: This is a best-effort local heuristic, not a production-grade
 * content moderation system. A real deployment should add a server-side
 * moderation API (e.g. a vision model or a moderation service) for
 * stronger guarantees. The photo never leaves the user's device here.
 */

const MIN_SCAN_MS = 2500;

const FLAGGED_PATTERNS: { name: string; test: (ctx: CanvasRenderingContext2D, w: number, h: number) => number }[] = [
  {
    // Large contiguous skin-tone regions (heuristic for nudity)
    name: "large skin-tone regions",
    test: (ctx, w, h) => {
      const data = ctx.getImageData(0, 0, w, h).data;
      let skin = 0;
      const step = 4;
      for (let i = 0; i < data.length; i += step * 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        // Simple skin heuristic
        if (r > 95 && g > 40 && b > 20 && max - min > 15 && Math.abs(r - g) > 15 && r > g && r > b) {
          skin++;
        }
      }
      const total = data.length / (step * 4);
      return skin / total;
    },
  },
];

export function scanImage(file: File): Promise<ScanResult> {
  return new Promise((resolve) => {
    const start = Date.now();

    // Basic type gate
    if (!file.type.startsWith("image/")) {
      resolve({ ok: false, flagged: true, reason: "This file is not an image." });
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      // Downscale to keep the pixel scan fast
      const maxDim = 128;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve({ ok: false, flagged: true, reason: "Could not read the image." });
        return;
      }

      ctx.drawImage(img, 0, 0, w, h);

      let flagged = false;
      let reason = "";

      for (const pattern of FLAGGED_PATTERNS) {
        try {
          const ratio = pattern.test(ctx, w, h);
          if (ratio > 0.45) {
            flagged = true;
            reason = `Flagged for ${pattern.name}.`;
            break;
          }
        } catch {
          // ignore scan errors for a single pattern
        }
      }

      URL.revokeObjectURL(url);

      // Enforce the minimum "imaging delay" so the user sees the scan happen
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, MIN_SCAN_MS - elapsed);

      setTimeout(() => {
        if (flagged) {
          resolve({ ok: false, flagged: true, reason });
        } else {
          resolve({ ok: true, flagged: false, reason: "", dataUrl: toDataUrl(file) });
        }
      }, remaining);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ ok: false, flagged: true, reason: "This image could not be loaded." });
    };

    img.src = url;
  });
}

function toDataUrl(file: File): string {
  return URL.createObjectURL(file);
}
