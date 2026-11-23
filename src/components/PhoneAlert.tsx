import { useEffect, useState } from "react";
import * as Icons from "lucide-react";
import { playSound } from "@/sound";
import type { PlatformId } from "@/types";
import { PlatformLogo } from "@/components/PlatformLogo";

interface Props {
  platform: PlatformId | null;
  alertOn: boolean;
  onEnterRageRoom: () => void;
  onProceedAnyway: () => void;
  onToggleAlert: () => void;
}

/**
 * Simulates the phone-screen alert that pops up when the user taps a
 * social media app or visits its website (while the alert toggle is ON).
 */
export function PhoneAlert({
  platform,
  alertOn,
  onEnterRageRoom,
  onProceedAnyway,
  onToggleAlert,
}: Props) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!alertOn || !platform) return;
    const t = setTimeout(() => {
      setShow(true);
      playSound("alert");
    }, 400);
    return () => clearTimeout(t);
  }, [alertOn, platform]);

  if (!alertOn || !platform || !show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      {/* Phone frame */}
      <div className="w-full max-w-sm rounded-[2.5rem] border-4 border-white/15 bg-[#0a0a0a] overflow-hidden shadow-2xl">
        {/* Notch */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-24 h-5 bg-black rounded-full" />
        </div>

        {/* Red alert banner */}
        <div className="bg-red-600 px-5 py-4 rage-pulse">
          <div className="flex items-center gap-3">
            <Icons.TriangleAlert className="w-10 h-10 text-white shrink-0" />
            <div>
              <h2 className="text-white font-black text-xl leading-tight">
                WARNING!
              </h2>
              <p className="text-white/90 text-xs font-semibold">
                Social media app detected
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 py-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
              <PlatformLogo id={platform} className="w-7 h-7" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">
                You opened a social platform
              </p>
              <p className="text-white/50 text-xs">
                Before your fingers get the typing...
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-red-500/15 border border-red-500/30 p-4 mb-4">
            <p className="text-red-200 text-sm font-semibold leading-relaxed">
              VENT FIRST. Head to the Rage Room and let it out before you post
              something you'll regret. Every embarrassing post, every fired
              employee, every canceled friend — it started with one angry tap.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => {
                playSound("click");
                setShow(false);
                onEnterRageRoom();
              }}
              className="w-full py-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2"
            >
              <Icons.Flame className="w-5 h-5" />
              Enter the Rage Room
            </button>
            <button
              onClick={() => {
                playSound("click");
                setShow(false);
                onProceedAnyway();
              }}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/70 text-sm font-medium transition"
            >
              Proceed anyway (I accept the risk)
            </button>
            <button
              onClick={() => {
                playSound("click");
                onToggleAlert();
                setShow(false);
              }}
              className="w-full py-2 rounded-xl text-white/40 text-xs hover:text-white/60 transition flex items-center justify-center gap-1.5"
            >
              <Icons.BellOff className="w-3.5 h-3.5" />
              Turn off this alert
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
