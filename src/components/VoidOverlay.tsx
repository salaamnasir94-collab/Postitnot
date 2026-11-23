import { memo } from "react";

/**
 * Full-screen "VOID" shield. Shown when capture (screenshot, screen
 * recording, print, or devtools snapshot) is detected: the whole app is
 * blurred behind the Post It... Not logo with a bold red VOID stamp.
 */
export const VoidOverlay = memo(function VoidOverlay() {
  return (
    <div className="void-overlay fixed inset-0 z-[9999] bg-black/70 backdrop-blur-2xl flex items-center justify-center">
      <div className="text-center select-none pointer-events-none">
        <img
          src="/postitnot-logo.webp"
          alt="Post It... Not"
          className="w-28 h-28 mx-auto mb-6 opacity-90"
        />
        <p className="text-white/90 font-black text-2xl tracking-tight mb-2">
          Post It... Not
        </p>
        <div className="inline-block border-4 border-red-600 px-8 py-2 -rotate-12">
          <span className="text-red-600 font-black text-5xl tracking-[0.3em]">
            VOID
          </span>
        </div>
        <p className="text-white/60 text-sm mt-6 max-w-xs mx-auto">
          Capturing or sharing rage room content outside the app is not
          permitted. Screens are voided to protect our members.
        </p>
      </div>
    </div>
  );
});
