import { useEffect, useRef, useState } from "react";
import * as Icons from "lucide-react";
import { playSound } from "@/sound";
import { playCalmMusic, stopMusic } from "@/music";

interface Props {
  onComplete: () => void;
  onExit: () => void;
}

type Phase = "in" | "hold" | "out";

const PHASES: { phase: Phase; label: string; seconds: number }[] = [
  { phase: "in", label: "Breathe in", seconds: 4 },
  { phase: "hold", label: "Hold", seconds: 4 },
  { phase: "out", label: "Breathe out", seconds: 4 },
];

/**
 * Zen Mode: guided 4-4-4 box breathing. Inhale 4s, hold 4s, exhale 4s.
 * Calm music plays; the ring guides the pace.
 */
export function ZenMode({ onComplete, onExit }: Props) {
  const [cycles, setCycles] = useState(0);
  const [started, setStarted] = useState(false);
  // Countdown and phase live in ONE state object so they always advance together
  const [tick, setTick] = useState({ phaseIdx: 0, remaining: PHASES[0].seconds });
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!started) return;
    playCalmMusic();
    return () => stopMusic();
  }, [started]);

  useEffect(() => {
    if (!started) return;
    timerRef.current = window.setInterval(() => {
      setTick((t) => {
        if (t.remaining > 1) return { ...t, remaining: t.remaining - 1 };
        const nextPhaseIdx = (t.phaseIdx + 1) % PHASES.length;
        if (nextPhaseIdx === 0) setCycles((c) => c + 1);
        return { phaseIdx: nextPhaseIdx, remaining: PHASES[nextPhaseIdx].seconds };
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [started]);

  const current = PHASES[tick.phaseIdx];
  const remaining = tick.remaining;
  const cycleProgress = 1 - remaining / current.seconds;

  const scale =
    current.phase === "in"
      ? 0.6 + cycleProgress * 0.5
      : current.phase === "hold"
        ? 1.1
        : 1.1 - cycleProgress * 0.5;

  return (
    <div className="fixed inset-0 z-[50] bg-gradient-to-b from-[#0b1420] via-[#0a1018] to-[#060a10] text-white flex flex-col items-center justify-center overflow-hidden">
      {/* Soft ambient glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 blur-[120px] rounded-full" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-500/10 blur-[100px] rounded-full" />

      <header className="absolute top-0 left-0 right-0 px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => { playSound("click"); stopMusic(); onExit(); }}
          className="flex items-center gap-1 text-sm text-white/60 hover:text-white transition"
        >
          <Icons.ChevronLeft className="w-5 h-5" /> Exit
        </button>
        <div className="flex items-center gap-2">
          <Icons.Sparkles className="w-5 h-5 text-cyan-300" />
          <span className="font-bold text-sm">Zen Mode</span>
        </div>
        {started && (
          <span className="ml-auto text-white/40 text-xs">
            {cycles} cycle{cycles === 1 ? "" : "s"}
          </span>
        )}
      </header>

      {!started ? (
        <div className="text-center max-w-sm px-6">
          <div className="w-20 h-20 mx-auto rounded-full bg-cyan-400/15 border border-cyan-300/30 flex items-center justify-center mb-6">
            <Icons.Wind className="w-10 h-10 text-cyan-300" />
          </div>
          <h2 className="text-3xl font-bold mb-3">4-4-4 Breathing</h2>
          <p className="text-white/60 text-sm leading-relaxed mb-8">
            Inhale for 4 seconds. Hold for 4. Exhale for 4. A few cycles
            calm the nervous system and bring you back to baseline. Soft
            music will play.
          </p>
          <button
            onClick={() => { playSound("click"); setStarted(true); }}
            className="px-10 py-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold text-lg transition-all hover:scale-105 active:scale-95"
          >
            Begin
          </button>
        </div>
      ) : (
        <div className="relative flex flex-col items-center">
          {/* Guide ring */}
          <div
            className="relative rounded-full flex items-center justify-center transition-transform duration-1000 ease-in-out"
            style={{
              width: 180,
              height: 180,
              transform: `scale(${scale})`,
              background: "radial-gradient(circle,rgba(34,211,238,0.25) 0%,rgba(34,211,238,0.05) 70%)",
              border: "2px solid rgba(103,232,249,0.4)",
            }}
          >
            <span className="text-2xl font-bold text-cyan-100">{remaining}</span>
          </div>
          <p className="mt-8 text-xl font-semibold text-white/90">
            {current.label}
          </p>
          <p className="mt-2 text-white/40 text-sm">
            {cycles < 4
              ? "Let your shoulders drop"
              : "Notice how much lighter you feel"}
          </p>

          {cycles >= 4 && (
            <button
              onClick={() => { playSound("reward"); stopMusic(); onComplete(); }}
              className="mt-10 px-8 py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-900 font-bold transition-all hover:scale-105"
            >
              I feel calmer — Finish
            </button>
          )}
        </div>
      )}
    </div>
  );
}
