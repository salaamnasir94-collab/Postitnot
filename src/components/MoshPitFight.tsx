import { useEffect, useState } from "react";
import * as Icons from "lucide-react";
import { playSound } from "@/sound";

interface Props {
  active: boolean;
  onDone: () => void;
}

const SKIN_TONES = ["#f5d0b5", "#eab88f", "#d19b6a", "#a86f42", "#7a4a28", "#5a3520"];
const SHIRT_COLORS = ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6", "#1abc9c", "#e67e22", "#2c3e50"];
const HAIR_STYLES = ["mohawk", "wild", "bun", "shaved", "spiky", "dreads"] as const;
type HairStyle = (typeof HAIR_STYLES)[number];

const FIGHT_MS = 8000;

/**
 * Mosh pit fight: 20 sweaty, dirt-caked men and women with wild hairstyles
 * pack in on both sides of the post, jumping and fist-pumping. When the
 * MOSH button is pressed the post drops and they punch and stomp it for
 * 8 seconds while dirt and debris fly.
 */
export function MoshPitFight({ active, onDone }: Props) {
  const [phase, setPhase] = useState<"gather" | "fight">("gather");
  const [shake, setShake] = useState(0);

  useEffect(() => {
    if (!active) {
      setPhase("gather");
      return;
    }
    const t = setTimeout(() => setPhase("fight"), 900);
    return () => clearTimeout(t);
  }, [active]);

  useEffect(() => {
    if (phase !== "fight") return;
    playSound("mosh", 0.9);
    const chaos = setInterval(() => {
      setShake((s) => s + 1);
      if (Math.random() < 0.4) playSound("kick", 0.5);
      else playSound("kick", 0.4);
    }, 450);
    const done = setTimeout(onDone, FIGHT_MS);
    return () => {
      clearInterval(chaos);
      clearTimeout(done);
    };
  }, [phase, onDone]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-40 pointer-events-none overflow-hidden">
      {/* 20 fighters — 10 on each side of the post */}
      {Array.from({ length: 20 }).map((_, i) => {
        const leftSide = i < 10;
        const row = i % 2;
        const depth = row === 0 ? 0.75 : 1;
        return (
          <div
            key={i}
            className="absolute"
            style={{
              bottom: row === 0 ? "18%" : "6%",
              [leftSide ? "left" : "right"]: `${2 + (i % 5) * 7}%`,
              transform: `scale(${depth})`,
              transformOrigin: "bottom center",
            } as React.CSSProperties}
          >
            <Fighter
              index={i}
              fighting={phase === "fight"}
              shake={shake}
            />
          </div>
        );
      })}

      {/* Dirt and debris clouds during the fight */}
      {phase === "fight" &&
        Array.from({ length: 14 }).map((_, i) => (
          <div
            key={`debris-${i}`}
            className="absolute rounded-full"
            style={{
              width: 8 + (i % 4) * 6,
              height: 6 + (i % 3) * 5,
              background: i % 3 === 0 ? "#6a5a42" : i % 3 === 1 ? "#8a7a5e" : "#4a4034",
              left: `${12 + ((i * 37) % 76)}%`,
              top: `${30 + ((i * 23) % 40)}%`,
              opacity: 0.7,
              animation: `debris-fly ${0.8 + (i % 4) * 0.25}s ease-out ${(i % 5) * 0.14}s infinite`,
            }}
          />
        ))}

      {/* Timer pill */}
      {phase === "fight" && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-black/80 backdrop-blur border border-red-500/40 flex items-center gap-2">
          <Icons.Users className="w-4 h-4 text-red-400" />
          <span className="text-white text-sm font-black tracking-wide">MOSH PIT!</span>
        </div>
      )}
    </div>
  );
}

function Fighter({ index, fighting, shake }: { index: number; fighting: boolean; shake: number }) {
  const skin = SKIN_TONES[index % SKIN_TONES.length];
  const shirt = SHIRT_COLORS[index % SHIRT_COLORS.length];
  const hair = HAIR_STYLES[index % HAIR_STYLES.length];
  const female = index % 2 === 1;

  // Dirt patches on skin and clothes
  const dirt = index % 3;
  const jump = fighting ? `mosh-punch-${index % 3}` : "crowd-jump";

  return (
    <div
      className={jump}
      style={{
        animationDelay: `${(index % 5) * 0.12}s`,
        animationDuration: fighting ? "0.5s" : "1.1s",
      }}
    >
      <svg viewBox="0 0 60 110" width="46" height="84">
        {/* Legs — stomping */}
        <line x1="24" y1="72" x2={fighting ? 18 : 21} y2="96" stroke="#3a3f47" strokeWidth="5.5" strokeLinecap="round" />
        <line x1="36" y1="72" x2={fighting ? 42 : 39} y2="96" stroke="#3a3f47" strokeWidth="5.5" strokeLinecap="round" />
        {/* Boots */}
        <ellipse cx={fighting ? 17 : 21} cy="98" rx="6" ry="3.5" fill="#1a1c20" />
        <ellipse cx={fighting ? 43 : 39} cy="98" rx="6" ry="3.5" fill="#1a1c20" />

        {/* Body — tank top for sweaty look */}
        <rect x="18" y="38" width="24" height="36" rx="8" fill={shirt} />
        {female ? (
          <path d="M20 38 Q30 34 40 38 L40 44 Q30 40 20 44 Z" fill={skin} opacity="0.9" />
        ) : (
          <path d="M20 38 L40 38 L40 46 L20 46 Z" fill={skin} opacity="0.85" />
        )}
        {/* Sweat sheen */}
        <path d="M24 42 Q26 58 24 72" stroke="#fff" strokeWidth="2" opacity="0.25" fill="none" />

        {/* Dirt smudges */}
        {dirt === 0 && <ellipse cx="30" cy="58" rx="5" ry="3" fill="#5e4a30" opacity="0.55" />}
        {dirt === 1 && <ellipse cx="24" cy="48" rx="4" ry="4" fill="#6a5a42" opacity="0.5" />}
        {dirt === 2 && <ellipse cx="35" cy="66" rx="4.5" ry="2.5" fill="#4a4034" opacity="0.55" />}

        {/* Arms — punching forward during fight */}
        {fighting ? (
          <>
            <line
              x1="20" y1="46"
              x2={4 + (shake + index) % 3} y2={38 + (shake * 2 + index) % 6}
              stroke={skin} strokeWidth="5.5" strokeLinecap="round"
            />
            <line x1="40" y1="46" x2="56" y2={40 + (shake + index) % 5} stroke={skin} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx={4 + (shake + index) % 3} cy={38 + (shake * 2 + index) % 6} r="4" fill={skin} />
            <circle cx="56" cy={40 + (shake + index) % 5} r="4" fill={skin} />
          </>
        ) : (
          <>
            {/* Fist-pumping arms up */}
            <line x1="20" y1="44" x2="8" y2="20" stroke={skin} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="40" y1="44" x2="52" y2="18" stroke={skin} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="8" cy="18" r="4.2" fill={skin} />
            <circle cx="52" cy="16" r="4.2" fill={skin} />
          </>
        )}

        {/* Head */}
        <circle cx="30" cy="24" r="12" fill={skin} />
        {/* Sweat droplets */}
        <circle cx="21" cy="15" r="1.6" fill="#aee2ff" opacity="0.85" />
        <circle cx="39" cy="16" r="1.4" fill="#aee2ff" opacity="0.75" />

        {/* Wild hairstyles */}
        <Hair kind={hair} female={female} />

        {/* Dirt on face */}
        <ellipse cx="35" cy="29" rx="2.6" ry="1.6" fill="#5e4a30" opacity="0.5" />
        {/* Furious eyes + open shouting mouth */}
        <line x1="25" y1="20" x2="28" y2="21.5" stroke="#1a0f08" strokeWidth="1.6" />
        <line x1="35" y1="20" x2="32" y2="21.5" stroke="#1a0f08" strokeWidth="1.6" />
        <ellipse cx="30" cy="30" rx="3.4" ry="2.6" fill="#4a0a0a" />
      </svg>
    </div>
  );
}

function Hair({ kind, female }: { kind: HairStyle; female: boolean }) {
  switch (kind) {
    case "mohawk":
      return <path d="M27 12 L30 2 L33 12 Z" fill="#c8102e" />;
    case "wild":
      return (
        <g fill="#2a1a10">
          <path d="M19 20 Q14 10 22 8 Q20 14 24 16 Z" />
          <path d="M41 20 Q46 10 38 8 Q40 14 36 16 Z" />
          <path d="M24 14 Q26 6 32 6 Q28 10 30 14 Z" />
        </g>
      );
    case "bun":
      return (
        <g>
          <circle cx="30" cy="10" r="5" fill="#1a0f08" />
          <path d="M19 22 Q18 12 30 11 Q42 12 41 22 Q36 15 30 15 Q24 15 19 22 Z" fill="#1a0f08" />
        </g>
      );
    case "shaved":
      return <path d="M19 20 Q19 12 30 12 Q41 12 41 20 Q36 15 30 15 Q24 15 19 20 Z" fill="#3a2a1a" opacity="0.7" />;
    case "spiky":
      return (
        <g fill="#14100a">
          <path d="M22 14 L24 7 L27 13 Z" />
          <path d="M28 13 L30 5 L32 13 Z" />
          <path d="M34 13 L37 7 L38 14 Z" />
        </g>
      );
    case "dreads":
      return (
        <g stroke="#1a0f08" strokeWidth="2.6" strokeLinecap="round">
          <line x1="20" y1="18" x2="16" y2="30" />
          <line x1="40" y1="18" x2="44" y2="30" />
          <line x1="22" y1="13" x2="19" y2="8" />
          <line x1="38" y1="13" x2="41" y2="8" />
        </g>
      );
  }
}

/** The corner MOSH button shown while the mosh-pit weapon is selected. */
export function MoshCornerButton({
  onMosh,
  disabled,
}: {
  onMosh: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onMosh}
      disabled={disabled}
      className={`fixed top-16 right-4 z-50 px-5 py-3 rounded-2xl font-black tracking-wider text-white shadow-2xl transition-all ${
        disabled
          ? "bg-gray-700 cursor-not-allowed"
          : "bg-red-700 hover:bg-red-600 hover:scale-105 active:scale-95 shadow-red-900/50"
      }`}
    >
      <span className="flex items-center gap-2">
        <Icons.Users className="w-5 h-5" />
        MOSH
      </span>
    </button>
  );
}
