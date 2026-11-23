import { useState } from "react";
import * as Icons from "lucide-react";
import { playSound } from "@/sound";

interface Props {
  onBurn: (intensity: number) => void;
  onExit: () => void;
}

/**
 * Rage Journal: write your frustration, rate the intensity, then burn the
 * entry. Gone forever — nothing is ever saved or read.
 */
export function RageJournal({ onBurn, onExit }: Props) {
  const [text, setText] = useState("");
  const [intensity, setIntensity] = useState(5);
  const [burning, setBurning] = useState(false);
  const [burned, setBurned] = useState(false);

  const handleBurn = () => {
    if (!text.trim() || burning) return;
    playSound("molotov");
    setBurning(true);
    setTimeout(() => {
      setBurned(true);
      onBurn(intensity);
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-[50] bg-gradient-to-b from-[#141019] to-[#0a080d] text-white flex flex-col overflow-hidden">
      <header className="px-4 py-3 flex items-center gap-3 border-b border-white/10 bg-black/40">
        <button
          onClick={() => { playSound("click"); onExit(); }}
          className="flex items-center gap-1 text-sm text-white/70 hover:text-white transition"
        >
          <Icons.ChevronLeft className="w-5 h-5" /> Exit
        </button>
        <div className="flex items-center gap-2">
          <Icons.BookOpen className="w-5 h-5 text-purple-300" />
          <span className="font-bold text-sm">Rage Journal</span>
        </div>
        <span className="ml-auto text-white/40 text-xs">
          Nothing is ever saved
        </span>
      </header>

      <div className="flex-1 overflow-y-auto p-5 max-w-2xl mx-auto w-full">
        {burned ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-20">
            <div className="relative mb-6">
              <Icons.Flame className="w-16 h-16 text-orange-500 rage-pulse" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Gone. Forever.</h2>
            <p className="text-white/60 text-sm max-w-xs">
              Your entry burned with a {intensity}/10 intensity. No one ever
              read it — not even us. You just let it go.
            </p>
            <button
              onClick={() => { playSound("click"); onExit(); }}
              className="mt-8 px-8 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold transition"
            >
              Done
            </button>
          </div>
        ) : (
          <div className={burning ? "journal-burning" : ""}>
            <div className="relative rounded-2xl border border-white/10 bg-[#1a1520] overflow-hidden">
              {/* Lined paper feel */}
              <div
                className="absolute inset-0 opacity-[0.06] pointer-events-none"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(0deg,transparent 0 27px,#fff 27px 28px)",
                }}
              />
              {burning && <BurnEffect />}
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={burning}
                autoFocus
                placeholder="What's eating you? Write it all down — the ugly, the unfair, the unsaid. This page exists only for you, and it burns when you're done."
                className="relative w-full h-72 bg-transparent px-5 py-4 text-white/90 text-base leading-7 outline-none resize-none placeholder:text-white/25"
                maxLength={4000}
              />
            </div>

            {/* Intensity rating */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-white/80">
                  How intense is it?
                </span>
                <span className="text-orange-400 font-black text-xl">
                  {intensity}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
              <div className="flex justify-between text-[10px] text-white/40 mt-1">
                <span>a mild annoyance</span>
                <span>see red</span>
                <span>furnace</span>
              </div>
            </div>

            <button
              onClick={handleBurn}
              disabled={!text.trim() || burning}
              className="mt-5 w-full py-4 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-bold text-lg transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <Icons.Flame className="w-5 h-5" />
              {burning ? "Burning..." : "Burn This Entry"}
            </button>
            <p className="text-white/30 text-xs text-center mt-3">
              Burning releases the pressure and lowers your Rage Meter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function BurnEffect() {
  return (
    <>
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-orange-600/40 via-red-600/15 to-transparent journal-burn-glow" />
      <div className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none journal-burn-edge" />
    </>
  );
}
