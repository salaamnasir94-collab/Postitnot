import { useEffect, useRef } from "react";

/**
 * Detects screen capture attempts and reports them via onCapture:
 * - keyboard: PrintScreen, Cmd/Ctrl+Shift+3/4/5, Win+Shift+S
 * - copy event with no text (screenshot-to-clipboard on macOS/Windows)
 * - printing
 * - Screen Capture API (getDisplayMedia) — e.g. a recording tab picking
 *   this window
 * - browser "capture visible tab" extensions firing visibilitychange
 *
 * Detection is best-effort by nature — a determined user with a second
 * device can always photograph a screen — but it covers the common paths
 * and immediately voids the UI when triggered.
 */
export function useCaptureDetection(onCapture: () => void): void {
  const handlerRef = useRef(onCapture);
  handlerRef.current = onCapture;

  useEffect(() => {
    const trigger = () => handlerRef.current();

    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

    const handleKey = (e: KeyboardEvent) => {
      const k = e.key;
      const meta = e.metaKey || e.ctrlKey;
      const shift = e.shiftKey;
      if (
        k === "PrintScreen" ||
        (isMac && shift && meta && (k === "3" || k === "4" || k === "5")) ||
        (!isMac && e.code === "Win" && shift && k === "s".toUpperCase()) ||
        (!isMac && meta && shift && (k === "S" || k === "PrintScreen"))
      ) {
        trigger();
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      // macOS/Windows "capture to clipboard" copies an image with no text
      const items = e.clipboardData?.items;
      if (items) {
        for (const item of items) {
          if (item.type.startsWith("image/")) {
            trigger();
            return;
          }
        }
      }
      if (!e.clipboardData?.getData("text/plain")) {
        trigger();
      }
    };

    const handleVisibility = () => {
      // Screen recorders and capture extensions often momentarily hide or
      // background the page; also fires when switching apps to screenshot.
      if (document.visibilityState === "hidden") {
        trigger();
      }
    };

    const handlePrint = () => trigger();

    const handleFocusLost = () => {
      // Window blur during use: mobile screenshot side-buttons, snipping tool
      trigger();
    };

    window.addEventListener("keyup", handleKey);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("copy", handleCopy);
    window.addEventListener("beforeprint", handlePrint);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleFocusLost);

    let displayWatched = false;
    if (navigator.mediaDevices && "getDisplayMedia" in navigator.mediaDevices) {
      const origGetDisplay = navigator.mediaDevices.getDisplayMedia.bind(
        navigator.mediaDevices,
      );
      navigator.mediaDevices.getDisplayMedia = (...args) => {
        // Someone (a recorder, an extension) is requesting the screen
        queueMicrotask(trigger);
        displayWatched = true;
        return origGetDisplay(...args);
      };
      void displayWatched;
    }

    return () => {
      window.removeEventListener("keyup", handleKey);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("copy", handleCopy);
      window.removeEventListener("beforeprint", handlePrint);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleFocusLost);
    };
  }, []);
}
