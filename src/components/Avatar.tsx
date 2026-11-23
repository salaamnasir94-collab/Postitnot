import type { ToolMode } from "@/types";

export const KICK_STYLES = [
  { name: "Roundhouse", legs: 1, rot: -34, hip: 6, follow: -8 },
  { name: "Straight Kick", legs: 1, rot: 0, hip: 0, follow: 6 },
  { name: "Double Kick", legs: 2, rot: -14, hip: 3, follow: -4 },
  { name: "Spinning Back Kick", legs: 1, rot: -22, hip: 14, follow: 10 },
  { name: "Axe Kick", legs: 1, rot: 30, hip: -8, follow: 16 },
  { name: "Front Snap Kick", legs: 1, rot: -10, hip: 2, follow: 4 },
  { name: "Side Thrust Kick", legs: 1, rot: -26, hip: 10, follow: 8 },
  { name: "Hook Kick", legs: 1, rot: -40, hip: 8, follow: -14 },
] as const;

export const KICK_SHOES = ["sneakers", "boots"] as const;

interface Props {
  mode: ToolMode | null;
  color: string;
  size?: number;
  kickShoe?: number;
  kickStyle?: number;
}

/**
 * Realistic stylized human avatar performing body actions on the post.
 * Spit renders as a free-floating prop (no avatar): a flying loogie.
 */
export function Avatar({
  mode,
  color,
  size = 120,
  kickShoe = 0,
  kickStyle = 0,
}: Props) {
  if (mode === "mosh") return <MoshPit color={color} />;
  if (mode === "spit") return null;
  if (mode === "kick")
    return (
      <KickLegs
        shoeIndex={kickShoe}
        styleIndex={kickStyle}
        color={color}
        size={size}
      />
    );

  const isFlipping = mode === "middle-finger";

  const shirt = "#3b5b7d";
  const shirtShade = "#2d4763";
  const shirtRib = "#24344a";
  const pants = "#2a2e35";
  const pantsShade = "#1f232a";
  const skin = color;
  const hair = "#23180f";

  return (
    <svg viewBox="0 0 120 160" width={size} height={size * 1.33} className="rage-avatar">
      {/* ---------- Legs ---------- */}
      <g>
        <path d="M52 92 Q50 115 47 132 L45 140 L57 140 L59 118 L60 100 Z" fill={pants} />
        <path d="M68 92 Q70 115 73 132 L75 140 L63 140 L61 118 L60 100 Z" fill={pantsShade} />
        <path d="M47 118 Q60 122 73 118" stroke="#00000055" strokeWidth="1.6" fill="none" />
        <path d="M40 138 L58 138 L58 145 L38 145 Q37 141 40 138 Z" fill="#111418" />
        <path d="M80 138 L62 138 L62 145 L82 145 Q83 141 80 138 Z" fill="#111418" />
        <path d="M39 142.5 L58 142.5 L58 145 L38 145 Z" fill="#2c3138" />
        <path d="M82 142.5 L63 142.5 L63 145 L82 145 Z" fill="#2c3138" />
      </g>

      {/* ---------- Torso: hoodie v2 ---------- */}
      <g>
        <path
          d="M45 48 Q42 52 42 62 L44 94 Q60 99 76 94 L78 62 Q78 52 75 48 Q60 44 45 48 Z"
          fill={shirt}
        />
        <path d="M66 48 Q75 50 76 62 L75 92 Q70 95 66 95 Z" fill={shirtShade} opacity="0.7" />
        {/* Ribbed hem */}
        <path d="M44 90 Q60 96 76 90 L76 94 Q60 99 44 94 Z" fill={shirtRib} />
        {/* Kangaroo pocket */}
        <path d="M50 76 L70 76 L72 90 Q60 93 48 90 Z" fill={shirtShade} opacity="0.9" />
        <path d="M50 76 L70 76" stroke={shirtRib} strokeWidth="1.6" />
        {/* Hood bunched at the neck */}
        <path d="M48 46 Q60 55 72 46 Q76 50 72 54 Q60 60 48 54 Q44 50 48 46 Z" fill={shirtShade} />
        {/* Drawstrings */}
        <path d="M55 53 L54 66" stroke="#e8e8e8" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M65 53 L66 64" stroke="#e8e8e8" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="54" cy="67" r="1.3" fill="#cfcfcf" />
        <circle cx="66" cy="65" r="1.3" fill="#cfcfcf" />
        <rect x="55" y="40" width="10" height="12" rx="4" fill={skin} />
      </g>

      {/* ---------- Arms ---------- */}
      {isFlipping ? (
        <g>
          <path d="M46 54 Q36 62 34 74 L37 82 Q44 78 47 68 Q47 60 48 58 Z" fill={shirt} />
          <path d="M74 54 Q82 48 84 40 L82 32 Q74 36 72 46 Z" fill={shirt} />
          <ellipse cx="35" cy="85" rx="6" ry="7" fill={skin} />
          <ellipse cx="83" cy="30" rx="6.5" ry="7" fill={skin} />
          <rect x="80.5" y="12" width="5" height="16" rx="2.5" fill={skin} />
          <rect x="74" y="20" width="9" height="4.5" rx="2.2" fill={skin} />
          <rect x="84" y="20" width="9" height="4.5" rx="2.2" fill={skin} />
        </g>
      ) : (
        <g>
          <path d="M45 52 Q36 60 34 76 L36 88 Q42 88 45 78 Q46 64 48 56 Z" fill={shirt} />
          <path d="M75 52 Q84 60 86 76 L84 88 Q78 88 75 78 Q74 64 72 56 Z" fill={shirt} />
          <ellipse cx="35" cy="92" rx="6" ry="7.5" fill={skin} />
          <ellipse cx="85" cy="92" rx="6" ry="7.5" fill={skin} />
        </g>
      )}

      {/* ---------- Head ---------- */}
      <g>
        {/* Hood up behind the head */}
        <path d="M44 24 Q40 43 50 50 Q60 56 70 50 Q80 43 76 24 Q78 12 60 10 Q42 12 44 24 Z" fill={shirtShade} />
        <ellipse cx="41" cy="28" rx="3.5" ry="5" fill={skin} />
        <ellipse cx="79" cy="28" rx="3.5" ry="5" fill={skin} />
        <path
          d="M60 8 Q46 8 44 22 Q43 30 46 37 Q50 46 60 47 Q70 46 74 37 Q77 30 76 22 Q74 8 60 8 Z"
          fill={skin}
        />
        <path
          d="M60 6 Q45 6 43 20 Q46 15 50 14 Q55 12 60 12 Q65 12 70 14 Q74 15 77 20 Q75 6 60 6 Z"
          fill={hair}
        />
        <path d="M49 19.5 L57 23" stroke={hair} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M71 19.5 L63 23" stroke={hair} strokeWidth="2.6" strokeLinecap="round" />

        {(
          <>
            <ellipse cx="53" cy="26.5" rx="3.2" ry="2.2" fill="#fff" />
            <ellipse cx="67" cy="26.5" rx="3.2" ry="2.2" fill="#fff" />
            <circle cx="53.5" cy="27" r="1.4" fill="#3a2a1a" />
            <circle cx="66.5" cy="27" r="1.4" fill="#3a2a1a" />
            <rect x="52" y="37" width="16" height="4.5" rx="2.2" fill="#5a1010" />
            <path d="M53 39.2 L67 39.2" stroke="#fff" strokeWidth="1.2" />
          </>
        )}

        <path d="M60 27 L58.5 33 Q60 34.5 61.5 33 Z" fill={skin} stroke="#00000022" strokeWidth="1" />
      </g>
    </svg>
  );
}

/* ---------- Kick: full anatomy in grey sweatpants, Jordans or Timbs ---------- */

function KickLegs({
  shoeIndex,
  styleIndex,
  color,
  size,
}: {
  shoeIndex: number;
  styleIndex: number;
  color: string;
  size: number;
}) {
  const style = KICK_STYLES[styleIndex % KICK_STYLES.length];
  const sweat = "#9aa0a8";
  const sweatShade = "#7d838c";
  const skin = color;

  // Full body: hips + torso lean into the kick, kicking leg is two
  // segments (thigh + shin) so the knee bend reads naturally.
  const lean = style.hip;
  const kickRot = style.rot;
  const kneeBend = style.follow;

  return (
    <svg viewBox="0 0 200 200" width={size * 1.6} height={size * 1.6} className="rage-avatar">
      <defs>
        <linearGradient id="sweatGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={sweat} />
          <stop offset="100%" stopColor={sweatShade} />
        </linearGradient>
      </defs>

      {/* Torso leaning into the kick */}
      <g transform={`rotate(${lean} 100 60)`}>
        {/* Shirt */}
        <path d="M78 10 L122 10 L128 58 Q100 66 72 58 Z" fill="#3d5a80" />
        <path d="M108 12 L122 12 L127 56 Q114 60 106 58 Z" fill="#2f4666" opacity="0.7" />
        {/* Arms swinging opposite the kick for balance */}
        <g>
          <path d="M80 14 Q64 26 62 44 L66 50 Q76 44 82 32 Z" fill="#3d5a80" />
          <ellipse cx="64" cy="52" rx="6" ry="7" fill={skin} />
        </g>
        <g>
          <path d="M118 14 Q136 22 140 40 L134 48 Q124 42 116 30 Z" fill="#3d5a80" />
          <ellipse cx="138" cy="50" rx="6" ry="7" fill={skin} />
        </g>
      </g>

      {/* Hips / sweatpants waistband */}
      <path d="M74 54 L126 54 L128 74 Q100 80 72 74 Z" fill={sweatShade} />
      <rect x="72" y="52" width="56" height="9" rx="4" fill="#6a7078" />
      {/* Drawstring */}
      <path d="M98 60 L98 70 M104 60 L103 68" stroke="#e8e8e8" strokeWidth="1.6" strokeLinecap="round" />

      {/* Standing leg — weight planted */}
      <g>
        <path d="M80 72 Q76 104 74 128 L73 146 L94 146 L96 120 L98 88 Z" fill="url(#sweatGrad)" />
        {/* Folded fabric at the ankle cuff */}
        <path d="M72 138 L95 138 L95 148 L71 148 Z" fill={sweatShade} />
        <path d="M74 128 Q84 132 94 128" stroke="#6a7078" strokeWidth="1.4" fill="none" opacity="0.6" />
        {shoeIndex === 0 ? (
          <JordanShoe x={62} y={146} flip={false} />
        ) : (
          <TimberlandBoot x={60} y={143} flip={false} />
        )}
      </g>

      {/* Kicking leg: thigh rotates from hip, shin bends at the knee */}
      <g transform={`rotate(${kickRot} 100 66)`}>
        {/* Thigh */}
        <path d="M92 64 L112 62 L146 74 Q150 80 144 84 L110 80 Q96 76 92 70 Z" fill="url(#sweatGrad)" />
        {/* Knee + shin rotating for the snap */}
        <g transform={`rotate(${kneeBend} 146 78)`}>
          <path d="M140 72 L152 74 L172 82 Q176 88 170 92 L144 88 Q138 84 140 76 Z" fill={sweat} />
          {/* Cuff */}
          <path d="M166 78 L176 82 L175 92 L163 90 Z" fill={sweatShade} />
          {shoeIndex === 0 ? (
            <JordanShoe x={170} y={80} flip={true} />
          ) : (
            <TimberlandBoot x={168} y={77} flip={true} />
          )}
        </g>
      </g>

      {/* Double kick: second leg sweeping lower behind */}
      {style.legs === 2 && (
        <g transform={`rotate(${kickRot + 26} 100 70)`} opacity="0.94">
          <path d="M94 68 L110 70 L138 86 Q142 92 136 96 L106 90 Q94 84 94 74 Z" fill={sweatShade} />
          <g transform={`rotate(${kneeBend + 8} 138 90)`}>
            <path d="M132 86 L144 90 L162 100 Q165 106 159 109 L136 104 Q130 100 132 90 Z" fill={sweatShade} />
            {shoeIndex === 0 ? (
              <JordanShoe x={158} y={100} flip={true} />
            ) : (
              <TimberlandBoot x={156} y={96} flip={true} />
            )}
          </g>
        </g>
      )}

      {/* Motion arcs behind the kick for speed */}
      <g opacity="0.3" stroke="#fff" fill="none">
        <path d={`M ${150 + style.rot} 40 A 60 60 0 0 1 ${120 + style.rot} 20`} strokeWidth="2" />
        <path d={`M ${158 + style.rot} 52 A 74 74 0 0 1 ${124 + style.rot} 28`} strokeWidth="1.6" />
      </g>
    </svg>
  );
}

/** Red & black high-top basketball sneaker (Jordan likeness). */
function JordanShoe({ x, y, flip }: { x: number; y: number; flip: boolean }) {
  return (
    <g transform={`translate(${x},${y}) ${flip ? "scale(-1,1) translate(-52,0)" : ""}`}>
      {/* Outsole with tread grooves */}
      <path d="M0 16 Q0 22 8 23 L44 23 Q52 22 52 16 L52 13 L0 13 Z" fill="#d8d2c6" />
      <path d="M2 19 L50 19" stroke="#b3a685" strokeWidth="1.4" />
      {[4, 12, 20, 28, 36, 44].map((lx) => (
        <line key={lx} x1={lx} y1={20} x2={lx + 4} y2={22.5} stroke="#b3a685" strokeWidth="1" />
      ))}
      {/* Midsole air bubble heel */}
      <ellipse cx="8" cy="17" rx="6" ry="3.4" fill="#f4f0e8" stroke="#c9b89a" strokeWidth="1" />
      {/* Upper — black leather base */}
      <path d="M2 13 Q0 1 11 1 L36 1 Q47 3 51 13 Z" fill="#17181c" />
      {/* Toe cap overlay */}
      <path d="M40 13 Q46 6 50 12 L51 13 Q46 4 36 2 L38 8 Z" fill="#2a2c33" />
      {/* Red mudguard wrapping low */}
      <path d="M3 13 Q14 7 27 8 Q40 9 50 13 L50 9 Q38 4 24 4 Q11 4 3 9 Z" fill="#c8102e" />
      {/* Red collar + tongue tag */}
      <path d="M33 1 L40 1 Q46 4 48 9 L40 8 Q36 4 33 3 Z" fill="#c8102e" />
      <rect x="20" y="0" width="9" height="4" rx="1.4" fill="#c8102e" />
      {/* Laces crossed */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} stroke="#e8e2d8" strokeWidth="1.9" strokeLinecap="round">
          <line x1={11 + i * 7} y1={4} x2={16 + i * 7} y2={11} />
          <line x1={16 + i * 7} y1={4} x2={11 + i * 7} y2={11} />
        </g>
      ))}
      {/* Eyestay strip */}
      <path d="M10 3 L44 6" stroke="#3a3d45" strokeWidth="1.6" />
    </g>
  );
}

/** Tan wheat work boot (Timberland likeness). */
function TimberlandBoot({ x, y, flip }: { x: number; y: number; flip: boolean }) {
  return (
    <g transform={`translate(${x},${y}) ${flip ? "scale(-1,1) translate(-56,0)" : ""}`}>
      {/* Chunky lug sole with deep treads */}
      <path d="M0 17 Q0 24 9 25 L46 25 Q56 24 56 17 L56 13 L0 13 Z" fill="#5e4a30" />
      {[2, 11, 20, 29, 38, 47].map((lx) => (
        <rect key={lx} x={lx} y={21} width={7} height={3.4} rx="1.2" fill="#3e3020" />
      ))}
      {/* Sole sidewall stitch line */}
      <path d="M1 15 Q28 18 55 15" stroke="#c89a5e" strokeWidth="1.2" fill="none" strokeDasharray="3 2" />
      {/* Wheat nubuck upper with toe box crease */}
      <path d="M2 13 Q0 -1 12 -1 L30 -1 Q40 1 47 9 L55 13 Z" fill="#c89a5e" />
      <path d="M38 -1 Q44 4 47 10" stroke="#a87c46" strokeWidth="1.4" fill="none" />
      {/* Triple-stitched toe seam */}
      {[0, 1].map((i) => (
        <path key={i} d={`M${40 + i * 3} 1 Q${46 + i * 2} 6 ${50 + i * 2} 12`} stroke="#9c7440" strokeWidth="1.1" fill="none" />
      ))}
      {/* Padded collar with tongue */}
      <path d="M8 1 Q19 -5 30 0 Q26 6 17 6 Q11 6 8 1 Z" fill="#a87c46" />
      <rect x="18" y="-3" width="10" height="6" rx="2" fill="#b8925a" />
      {/* Speed-hook laces (metal hooks at top) */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <line x1={11 + i * 8} y1={2} x2={13 + i * 8} y2={12} stroke="#7a5c34" strokeWidth="2.2" />
          <circle cx={13 + i * 8} cy={2} r="1.4" fill="#d8c49a" />
        </g>
      ))}
      {/* Bootlace knot */}
      <circle cx="36" cy="3" r="1.8" fill="#7a5c34" />
    </g>
  );
}

/* ---------- Mosh pit (avatar mode, kept for compat) ---------- */

function MoshPit({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 300 200" className="rage-mosh">
      {Array.from({ length: 8 }).map((_, i) => {
        const x = 40 + (i % 4) * 70 + (Math.random() * 20 - 10);
        const y = 40 + Math.floor(i / 4) * 90 + (Math.random() * 15 - 7);
        return (
          <g key={i} transform={`translate(${x},${y})`}>
            <circle cx="0" cy="-12" r="10" fill={color} />
            <line x1="0" y1="-2" x2="0" y2="20" stroke={color} strokeWidth="5" strokeLinecap="round" />
            <line x1="0" y1="4" x2="-12" y2="-6" stroke={color} strokeWidth="4" strokeLinecap="round" />
            <line x1="0" y1="4" x2="12" y2="-6" stroke={color} strokeWidth="4" strokeLinecap="round" />
            <line x1="0" y1="20" x2="-8" y2="34" stroke={color} strokeWidth="4" strokeLinecap="round" />
            <line x1="0" y1="20" x2="8" y2="34" stroke={color} strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}
