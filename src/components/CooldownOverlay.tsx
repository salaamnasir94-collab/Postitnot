import { useState } from "react";
import * as Icons from "lucide-react";

interface Props {
  onContinueRaging: () => void;
  onDone: () => void;
}

/**
 * Post-rage cooldown: calming music plays, the user is walked through a
 * breathing cycle, then asked if they're calm. If not, they can keep
 * raging — which summons the masked crowd to cheer them on.
 */
export function CooldownOverlay({ onContinueRaging, onDone }: Props) {
  const [breaths, setBreaths] = useState(0);
  const [breathing, setBreathing] = useState(false);
  const [asked, setAsked] = useState(false);

  const doBreath = () => {
    if (breathing) return;
    setBreathing(true);
    setTimeout(() => {
      setBreathing(false);
      setBreaths((b) => b + 1);
    }, 4000);
  };

  const breathIn = breathing && breaths % 1 === 0;

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-gradient-to-b from-slate-900/95 to-indigo-950/95 backdrop-blur-sm p-4">
      <div className="w-full max-w-md text-center">
        <div className="mb-6">
          <div
            className={`w-32 h-32 mx-auto rounded-full bg-cyan-400/20 border-2 border-cyan-300/40 flex items-center justify-center transition-transform ${
              breathing ? "cooldown-breathe" : ""
            }`}
          >
            <Icons.Wind className="w-12 h-12 text-cyan-300" />
          </div>
          <h2 className="text-white text-2xl font-bold mt-6">
            Take a few deep breaths
          </h2>
          <p className="text-white/60 text-sm mt-2">
            {breathing
              ? breathIn
                ? "Breathe in slowly..."
                : "Breathe out..."
              : `${breaths} deep breath${breaths === 1 ? "" : "s"} taken. Calming music is playing.`}
          </p>
        </div>

        {!asked ? (
          <div className="space-y-3">
            <button
              onClick={doBreath}
              disabled={breathing}
              className="w-full py-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold text-lg transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60"
            >
              {breathing ? "Breathing..." : "Take a deep breath"}
            </button>
            <button
              onClick={() => setAsked(true)}
              className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
            >
              I've breathed enough — ask me
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-white/5 border border-white/10 p-4">
              <p className="text-white font-semibold mb-1">Are you calm now?</p>
              <p className="text-white/60 text-sm">
                If the rage is still burning, that's okay. The crowd is ready
                to cheer you on for another round.
              </p>
            </div>
            <button
              onClick={onDone}
              className="w-full py-4 rounded-xl bg-green-500 hover:bg-green-400 text-slate-900 font-bold text-lg transition-all hover:scale-[1.02] active:scale-95"
            >
              I'm calm — finish my round
            </button>
            <button
              onClick={onContinueRaging}
              className="w-full py-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-lg transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2"
            >
              <Icons.Flame className="w-5 h-5" />
              Not calm yet — keep raging!
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
