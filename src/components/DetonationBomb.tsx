import { useEffect, useState, useRef } from "react";
import * as Icons from "lucide-react";
import { playSound } from "@/sound";

interface Props {
  onDefused: () => void;
  onDetonated: () => void;
  onCancel: () => void;
}

type Wire = "yellow" | "red" | "green";

export function DetonationBomb({ onDefused, onDetonated, onCancel }: Props) {
  const [count, setCount] = useState(10);
  const [cutWire, setCutWire] = useState<Wire | null>(null);
  const [phase, setPhase] = useState<"counting" | "defused" | "detonated">(
    "counting",
  );
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (phase !== "counting") return;
    playSound("detonate");
    startedAt.current = Date.now();
    intervalRef.current = setInterval(() => {
      const elapsed = (Date.now() - startedAt.current) / 1000;
      const remaining = Math.max(0, 10 - elapsed);
      setCount(remaining);
      if (remaining <= 0) {
        setPhase("detonated");
        if (intervalRef.current) clearInterval(intervalRef.current);
        playSound("grenade");
        setTimeout(() => onDetonated(), 1500);
      }
    }, 100);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [phase, onDetonated]);

  const handleCut = (wire: Wire) => {
    if (phase !== "counting") return;
    setCutWire(wire);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (wire === "green") {
      playSound("wire-cut");
      setPhase("defused");
      setTimeout(() => onDefused(), 1400);
    } else {
      // wrong wire = instant detonation
      setPhase("detonated");
      playSound("grenade");
      setTimeout(() => onDetonated(), 1500);
    }
  };

  const display = Math.ceil(count);
  const isDanger = count <= 3;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl border-2 border-red-600/50 bg-[#120a08] p-6 shadow-2xl shadow-red-900/40">
        <div className="flex items-center gap-3 mb-4">
          <Icons.Bomb className="w-8 h-8 text-red-500" />
          <h2 className="text-xl font-bold text-white">
            {phase === "defused"
              ? "DEFUSED — Activity Preserved"
              : phase === "detonated"
                ? "DETONATED — Everything Scrubbed"
                : "DETONATION SEQUENCE ACTIVE"}
          </h2>
        </div>

        {phase === "counting" && (
          <p className="text-sm text-white/60 mb-4">
            Cutting the <span className="text-green-400 font-semibold">green wire</span> stops
            the countdown and saves your rage room activity. Cutting any other
            wire triggers immediate detonation.
          </p>
        )}

        {/* Timer display */}
        <div className="flex flex-col items-center mb-6">
          <div
            className={`text-7xl font-black tabular-nums tracking-tight transition-colors ${
              phase === "defused"
                ? "text-green-400"
                : phase === "detonated"
                  ? "text-red-500"
                  : isDanger
                    ? "text-red-500 rage-pulse"
                    : "text-amber-400"
            }`}
          >
            {phase === "defused" ? "SAFE" : phase === "detonated" ? "BOOM" : `${display}s`}
          </div>
          <div className="w-full h-3 bg-white/10 rounded-full mt-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-100 ${
                phase === "defused"
                  ? "bg-green-500"
                  : isDanger
                    ? "bg-red-500"
                    : "bg-amber-500"
              }`}
              style={{ width: `${(count / 10) * 100}%` }}
            />
          </div>
        </div>

        {/* The bomb with wires */}
        {phase === "counting" && (
          <div className="relative rounded-2xl bg-[#1a0e08] border border-white/10 p-6 mb-4">
            <svg viewBox="0 0 280 120" className="w-full">
              {/* bomb body */}
              <ellipse cx="140" cy="70" rx="60" ry="40" fill="#2a1810" stroke="#4a2818" strokeWidth="3" />
              <circle cx="140" cy="70" r="20" fill="#1a0a04" />
              <text x="140" y="75" textAnchor="middle" fill="#ff5a30" fontSize="14" fontWeight="bold">
                TNT
              </text>
              {/* fuse */}
              <line x1="140" y1="30" x2="140" y2="10" stroke="#8a6a3a" strokeWidth="3" />
              {phase === "counting" && (
                <circle cx="140" cy="8" r="4" fill="#ff5a00" className="rage-pulse" />
              )}

              {/* wires */}
              <Wire
                color="#facc15"
                label="YELLOW"
                y={40}
                onCut={() => handleCut("yellow")}
                cut={cutWire === "yellow"}
              />
              <Wire
                color="#ef4444"
                label="RED"
                y={70}
                onCut={() => handleCut("red")}
                cut={cutWire === "red"}
              />
              <Wire
                color="#22c55e"
                label="GREEN"
                y={100}
                onCut={() => handleCut("green")}
                cut={cutWire === "green"}
              />
            </svg>
          </div>
        )}

        {phase === "defused" && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-green-500/15 border border-green-500/30">
            <Icons.ShieldCheck className="w-6 h-6 text-green-400" />
            <p className="text-sm text-green-200">
              Green wire cut. Countdown stopped. Your rage room activity is safe.
            </p>
          </div>
        )}

        {phase === "detonated" && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/15 border border-red-500/30">
            <Icons.XCircle className="w-6 h-6 text-red-400" />
            <p className="text-sm text-red-200">
              {cutWire && cutWire !== "green"
                ? "Wrong wire! All rage room activity has been scrubbed."
                : "Time's up. All rage room activity has been scrubbed."}
            </p>
          </div>
        )}

        {phase === "counting" && (
          <button
            onClick={() => {
              playSound("click");
              if (intervalRef.current) clearInterval(intervalRef.current);
              onCancel();
            }}
            className="w-full mt-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 text-sm font-medium transition"
          >
            Cancel detonation
          </button>
        )}
      </div>
    </div>
  );
}

function Wire({
  color,
  label,
  y,
  onCut,
  cut,
}: {
  color: string;
  label: string;
  y: number;
  onCut: () => void;
  cut: boolean;
}) {
  return (
    <g className="cursor-pointer" onClick={onCut}>
      <line
        x1="60"
        y1={y}
        x2="220"
        y2={y}
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        opacity={cut ? 0.3 : 1}
        strokeDasharray={cut ? "4 8" : undefined}
      />
      {cut && (
        <>
          <line x1="60" y1={y} x2="90" y2={y} stroke={color} strokeWidth="5" strokeLinecap="round" />
          <line x1="190" y1={y} x2="220" y2={y} stroke={color} strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      <text x="245" y={y + 4} fill={color} fontSize="10" fontWeight="bold">
        {label}
      </text>
      {!cut && (
        <rect x="58" y={y - 12} width="164" height="24" fill="transparent" />
      )}
    </g>
  );
}
