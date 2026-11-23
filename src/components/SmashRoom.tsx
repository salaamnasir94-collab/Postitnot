import { useCallback, useEffect, useRef, useState } from "react";
import * as Icons from "lucide-react";
import { playSound } from "@/sound";
import { MeleeSwing } from "@/components/WeaponSprite";
import type { MeleeToolId } from "@/components/WeaponSprite";

export type Material = "glass" | "ceramic" | "electronic";
export type ObjectKind =
  | "phone" | "plate" | "glass" | "mug" | "vase" | "bottle" | "laptop" | "frame";

export interface ObjectDef {
  kind: ObjectKind;
  name: string;
  material: Material;
  icon: string;
  premium: boolean;
  weight: number;
  emoji: string;
}

export const OBJECTS: ObjectDef[] = [
  { kind: "phone", name: "Phone", material: "electronic", icon: "Smartphone", premium: false, weight: 1, emoji: "📱" },
  { kind: "plate", name: "Plate", material: "ceramic", icon: "Circle", premium: false, weight: 1.4, emoji: "🍽️" },
  { kind: "glass", name: "Glass", material: "glass", icon: "GlassWater", premium: false, weight: 1, emoji: "🥃" },
  { kind: "mug", name: "Mug", material: "ceramic", icon: "Coffee", premium: false, weight: 1.5, emoji: "☕" },
  { kind: "vase", name: "Vase", material: "ceramic", icon: "Flower2", premium: true, weight: 2.2, emoji: "🏺" },
  { kind: "bottle", name: "Bottle", material: "glass", icon: "Wine", premium: true, weight: 1.2, emoji: "🍾" },
  { kind: "laptop", name: "Laptop", material: "electronic", icon: "Laptop", premium: true, weight: 3, emoji: "💻" },
  { kind: "frame", name: "Picture Frame", material: "glass", icon: "Image", premium: true, weight: 1.6, emoji: "🖼️" },
];

export const smashSoundFor = (m: Material) =>
  m === "glass" ? "smash-glass" : m === "ceramic" ? "smash-ceramic" : "smash-electronic";

export interface SmashBackdrop {
  id: string;
  name: string;
  icon: string;
  /** Base gradient behind everything */
  base: string;
  /** Wall pattern layered on top */
  wall: string;
  /** Floor line color */
  floor: string;
  /** Accent used for glow details */
  accent: string;
}

export const SMASH_BACKDROPS: SmashBackdrop[] = [
  {
    id: "brick",
    name: "Brick Wall",
    icon: "BrickWall",
    base: "linear-gradient(to bottom,#1a0e12,#0d0a14,#06070c)",
    wall:
      "repeating-linear-gradient(0deg,#3a2028 0 34px,#2c161e 34px 36px), repeating-linear-gradient(90deg,transparent 0 68px,#1a0d12 68px 70px)",
    floor: "rgba(0,0,0,0.8)",
    accent: "#ff8a5c",
  },
  {
    id: "garage",
    name: "Concrete Garage",
    icon: "Warehouse",
    base: "linear-gradient(to bottom,#14161a,#0b0d10,#050608)",
    wall:
      "repeating-linear-gradient(0deg,#23262c 0 90px,#1c1f24 90px 92px), repeating-linear-gradient(90deg,#23262c 0 120px,#1c1f24 120px 122px), radial-gradient(circle at 30% 20%,#3a4048 0%,transparent 40%)",
    floor: "rgba(0,0,0,0.85)",
    accent: "#8ab4d8",
  },
  {
    id: "neon",
    name: "Neon Arcade",
    icon: "Gamepad2",
    base: "linear-gradient(to bottom,#0d0a1e,#12082a,#050310)",
    wall:
      "repeating-linear-gradient(0deg,#1c1240 0 46px,#150d32 46px 48px), repeating-linear-gradient(90deg,transparent 0 46px,#0d0820 46px 48px)",
    floor: "rgba(20,4,40,0.9)",
    accent: "#00e5ff",
  },
  {
    id: "warehouse",
    name: "Old Warehouse",
    icon: "Factory",
    base: "linear-gradient(to bottom,#16130d,#0e0c08,#060504)",
    wall:
      "repeating-linear-gradient(90deg,#2a2418 0 8px,#211c12 8px 150px), repeating-linear-gradient(0deg,transparent 0 110px,#151108 110px 112px)",
    floor: "rgba(0,0,0,0.82)",
    accent: "#d8a44a",
  },
  {
    id: "dungeon",
    name: "Stone Dungeon",
    icon: "Castle",
    base: "linear-gradient(to bottom,#101014,#0a0a0e,#040406)",
    wall:
      "repeating-linear-gradient(0deg,#2a2a32 0 56px,#202028 56px 58px), repeating-linear-gradient(90deg,transparent 0 84px,#14141a 84px 86px)",
    floor: "rgba(0,0,0,0.88)",
    accent: "#9aa0b8",
  },
  {
    id: "sunset",
    name: "Rooftop Sunset",
    icon: "Sunset",
    base: "linear-gradient(to bottom,#2a1020,#3a1428,#12060e)",
    wall:
      "repeating-linear-gradient(0deg,#402030 0 40px,#331826 40px 42px), repeating-linear-gradient(90deg,transparent 0 80px,#200e18 80px 82px), radial-gradient(circle at 70% 15%,#6a2840 0%,transparent 45%)",
    floor: "rgba(20,4,12,0.85)",
    accent: "#ff7a5c",
  },
];

interface Shard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  color: string;
  shape: number;
}

/** Full-screen jitter keyframes for window-shatter impact. */
function ScreenShake() {
  return (
    <style>{`
      .smash-arena-shake { animation: screen-shake 0.42s cubic-bezier(0.36, 0.07, 0.19, 0.97); }
      @keyframes screen-shake {
        10%, 90% { transform: translate(-2px, 1px); }
        20%, 80% { transform: translate(4px, -2px); }
        30%, 50%, 70% { transform: translate(-7px, 3px); }
        40%, 60% { transform: translate(7px, -3px); }
      }
    `}</style>
  );
}

interface FlyingObj {
  id: number;
  kind: ObjectKind;
  emoji: string;
  material: Material;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  /** Window ids this object already struck, so it chains through all panes */
  hitWindows: number[];
}

interface Props {
  isMember: boolean;
  onSessionDrop: () => void;
  onBestUpdate: (smashed: number) => void;
  onExit: () => void;
}

type Mode = "free" | "challenge" | "challenge-over";

/* ---------------- Melee swing tools (bats + sledgehammer) ---------------- */

const SMASH_TOOLS: { id: MeleeToolId; name: string; icon: string }[] = [
  { id: "bat-wood", name: "Wood Bat", icon: "Club" },
  { id: "bat-aluminum", name: "Alu Bat", icon: "Club" },
  { id: "bat-steel", name: "Steel Bat", icon: "Club" },
  { id: "sledgehammer", name: "Sledgehammer", icon: "Hammer" },
];

const TOOL_DAMAGE: Record<MeleeToolId, number> = {
  "bat-wood": 2,
  "bat-aluminum": 2,
  "bat-steel": 3,
  sledgehammer: 4,
};

const TOOL_SOUND: Record<MeleeToolId, "bat" | "bat-alu" | "bat-steel" | "sledge"> = {
  "bat-wood": "bat",
  "bat-aluminum": "bat-alu",
  "bat-steel": "bat-steel",
  sledgehammer: "sledge",
};

/* ---------------- Breakable windows ---------------- */

const WINDOW_W = 170;
const WINDOW_H = 132;
const WINDOW_MAX_HP = 8;
const WINDOW_RESPAWN_MS = 5000;

interface WindowConfig {
  id: number;
  /** Horizontal position as a fraction of arena width */
  left: number;
  /** Vertical position as a fraction of arena height */
  top: number;
}

const WINDOW_LAYOUT: WindowConfig[] = [
  { id: 0, left: 0.07, top: 0.1 },
  { id: 1, left: 0.4, top: 0.07 },
  { id: 2, left: 0.73, top: 0.12 },
];

interface WindowCrack {
  x: number; // 0..100 relative to the pane
  y: number;
  seed: number;
}

interface WindowState {
  id: number;
  hp: number;
  broken: boolean;
  cracks: WindowCrack[];
}

const GRAVITY = 1800; // px/s²
const WALL_BOUNCE = -0.45;
const FLOOR_BOUNCE = -0.5;
const SHAKE_MS = 420;

/** Perspective floor tiles that recede toward the back wall. */
function PerspectiveFloor({ accent }: { accent: string }) {
  return (
    <div className="absolute bottom-0 left-0 right-0 h-[26%] pointer-events-none" style={{ perspective: "300px" }}>
      <div
        className="absolute inset-0 origin-top"
        style={{
          transform: "rotateX(55deg) scale(1.6)",
          backgroundImage:
            "repeating-linear-gradient(90deg,transparent 0 88px,rgba(255,255,255,0.07) 88px 90px), repeating-linear-gradient(0deg,transparent 0 62px,rgba(255,255,255,0.07) 62px 64px)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{ background: `linear-gradient(to top, rgba(0,0,0,0.85), ${accent}08 60%, transparent)` }}
      />
    </div>
  );
}

/** Per-room 3D scenery: shaded objects and shadows so the wall reads as depth. */
function Scene3D({ backdrop }: { backdrop: SmashBackdrop }) {
  const common = "absolute inset-0 pointer-events-none";
  switch (backdrop.id) {
    case "brick":
      return (
        <svg className={common} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <rect width="400" height="300" fill="url(#wallShade)" />
          <rect x="344" y="0" width="9" height="210" fill="url(#pipeGrad)" />
          <rect x="340" y="34" width="17" height="7" rx="2" fill="#4a3020" />
          <rect x="340" y="128" width="17" height="7" rx="2" fill="#4a3020" />
          <g transform="rotate(-3 120 90)">
            <rect x="86" y="46" width="68" height="88" fill="#c8b89a" opacity="0.8" />
            <rect x="86" y="46" width="68" height="88" fill="url(#posterShade)" />
            <path d="M86 46 L96 34 L164 34 L154 46 Z" fill="#b0a084" opacity="0.6" />
            <rect x="96" y="60" width="48" height="6" fill="#7a2020" opacity="0.7" />
            <rect x="96" y="74" width="34" height="4" fill="#3a3020" opacity="0.5" />
            <rect x="96" y="84" width="42" height="4" fill="#3a3020" opacity="0.4" />
          </g>
          <g transform="translate(300,214)">
            <ellipse cx="0" cy="30" rx="26" ry="6" fill="#000" opacity="0.5" />
            <path d="M-20 0 L20 0 L16 28 L-16 28 Z" fill="#3a2a24" />
            <path d="M-20 0 L20 0 L18 8 L-18 8 Z" fill="#221a16" />
            {[6, 14, 22].map((y) => (
              <line key={y} x1="-17" y1={y} x2="17" y2={y} stroke="#1c1410" strokeWidth="2.4" />
            ))}
            <path d="M-8 0 Q-10 -14 0 -20 Q-2 -8 6 -12 Q10 -4 4 0 Z" fill="#ff8a3a" opacity="0.9">
              <animate attributeName="opacity" values="0.7;1;0.8;0.95;0.7" dur="1.3s" repeatCount="indefinite" />
            </path>
            <circle cx="0" cy="-4" r="18" fill="#ff7a20" opacity="0.12">
              <animate attributeName="r" values="16;20;16" dur="1.3s" repeatCount="indefinite" />
            </circle>
          </g>
          <defs>
            <linearGradient id="pipeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#5a4030" /><stop offset="45%" stopColor="#8a6a4a" /><stop offset="100%" stopColor="#3a2818" />
            </linearGradient>
            <linearGradient id="posterShade" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#000" stopOpacity="0.25" /><stop offset="100%" stopColor="#000" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="wallShade">
              <stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.55" />
            </radialGradient>
          </defs>
        </svg>
      );
    case "garage":
      return (
        <svg className={common} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <rect width="400" height="300" fill="url(#wallShade)" />
          <g transform="translate(128,60)">
            <rect x="0" y="0" width="150" height="128" fill="#2a2e34" />
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <rect x="3" y={4 + i * 31} width="144" height="28" fill="url(#panelGrad)" />
                <rect x="3" y={4 + i * 31} width="144" height="3" fill="#3c424a" />
              </g>
            ))}
            <rect x="62" y="116" width="10" height="6" rx="1.5" fill="#565c66" />
            <rect x="80" y="116" width="10" height="6" rx="1.5" fill="#565c66" />
            <rect x="-6" y="0" width="6" height="128" fill="#1e2228" />
            <rect x="150" y="0" width="6" height="128" fill="#1e2228" />
          </g>
          <g transform="translate(28,58)">
            <rect x="0" y="0" width="70" height="54" rx="3" fill="#33302a" opacity="0.9" />
            {[
              [10, "#8a8f96"], [26, "#a8adb4"], [44, "#8a8f96"],
            ].map(([x, c], i) => (
              <g key={i} transform={`translate(${x},8)`}>
                <rect x="0" y="0" width="3" height="26" rx="1.5" fill={c as string} />
                <circle cx="1.5" cy="30" r="5" fill="none" stroke={c as string} strokeWidth="2.4" />
              </g>
            ))}
            <circle cx="14" cy="5" r="1.6" fill="#55524a" />
            <circle cx="30" cy="5" r="1.6" fill="#55524a" />
            <circle cx="48" cy="5" r="1.6" fill="#55524a" />
          </g>
          <g transform="translate(332,196)">
            <ellipse cx="0" cy="42" rx="26" ry="6" fill="#000" opacity="0.5" />
            <rect x="-20" y="-22" width="40" height="64" rx="4" fill="url(#drumGrad)" />
            {[0, 1].map((i) => (
              <rect key={i} x="-20" y={-12 + i * 34} width="40" height="4" fill="#4a3424" opacity="0.8" />
            ))}
            <circle cx="0" cy="10" r="9" fill="#3a2c1e" opacity="0.6" />
          </g>
          <g>
            <line x1="204" y1="0" x2="204" y2="26" stroke="#3c424a" strokeWidth="2" />
            <path d="M192 26 L216 26 L212 38 L196 38 Z" fill="#3c424a" />
            <circle cx="204" cy="40" r="4" fill="#ffe8a0" />
            <path d="M196 40 L160 160 L248 160 L212 40 Z" fill="#ffe8a0" opacity="0.05" />
          </g>
          <defs>
            <linearGradient id="panelGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3c424a" /><stop offset="55%" stopColor="#2c3138" /><stop offset="100%" stopColor="#22262c" />
            </linearGradient>
            <linearGradient id="drumGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#6a4a30" /><stop offset="50%" stopColor="#8a6242" /><stop offset="100%" stopColor="#4a3420" />
            </linearGradient>
            <radialGradient id="wallShade">
              <stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.55" />
            </radialGradient>
          </defs>
        </svg>
      );
    case "neon":
      return (
        <svg className={common} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <rect width="400" height="300" fill="url(#wallShade)" />
          {[26, 96, 268].map((x, i) => (
            <g key={x} transform={`translate(${x},96)`}>
              <rect x="0" y="0" width="58" height="104" rx="5" fill="#1c1236" />
              <rect x="-3" y="-14" width="64" height="18" rx="5" fill="#241646" />
              <rect x="6" y="8" width="46" height="34" rx="2" fill="#060312">
                <animate attributeName="opacity" values="1;0.82;1" dur={`${1.4 + i * 0.4}s`} repeatCount="indefinite" />
              </rect>
              <path d="M10 30 L18 18 L26 26 L34 14 L42 24" stroke="#00e5ff" strokeWidth="1.6" fill="none" opacity="0.8" />
              <rect x="8" y="50" width="42" height="6" rx="2" fill="#3a2470" />
              <circle cx="16" cy="66" r="3" fill="#e33" />
              <circle cx="28" cy="66" r="3" fill="#ee5" />
              <circle cx="40" cy="66" r="3" fill="#3e8" />
              <ellipse cx="29" cy="108" rx="30" ry="5" fill="#000" opacity="0.45" />
            </g>
          ))}
          <g transform="translate(150,30)">
            <text x="0" y="0" fontFamily="monospace" fontWeight="bold" fontSize="26" fill="#00e5ff" style={{ filter: "drop-shadow(0 0 8px #00e5ff)" }}>
              SMASH
              <animate attributeName="opacity" values="1;0.5;1;1;0.7;1" dur="2.6s" repeatCount="indefinite" />
            </text>
            <text x="4" y="26" fontFamily="monospace" fontWeight="bold" fontSize="14" fill="#ff2ea6" style={{ filter: "drop-shadow(0 0 6px #ff2ea6)" }}>
              ARCADE
            </text>
          </g>
          <g opacity="0.14">
            {Array.from({ length: 8 }).map((_, i) => (
              <rect key={i} x={(i % 4) * 100} y={232 + Math.floor(i / 4) * 34} width="50" height="34" fill="#00e5ff" transform="skewX(-18)" />
            ))}
          </g>
          <defs>
            <radialGradient id="wallShade">
              <stop offset="50%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.6" />
            </radialGradient>
          </defs>
        </svg>
      );
    case "warehouse":
      return (
        <svg className={common} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <rect width="400" height="300" fill="url(#wallShade)" />
          {[20, 300].map((x) => (
            <g key={x} transform={`translate(${x},70)`}>
              <rect x="0" y="0" width="80" height="5" fill="#4a3e28" />
              <rect x="0" y="62" width="80" height="5" fill="#4a3e28" />
              <rect x="0" y="128" width="80" height="5" fill="#4a3e28" />
              <rect x="0" y="0" width="5" height="180" fill="#3c3220" />
              <rect x="75" y="0" width="5" height="180" fill="#3c3220" />
              <line x1="5" y1="5" x2="75" y2="62" stroke="#3c3220" strokeWidth="3" opacity="0.6" />
              <line x1="75" y1="67" x2="5" y2="128" stroke="#3c3220" strokeWidth="3" opacity="0.6" />
              <rect x="8" y="-30" width="30" height="30" fill="#6a5532" />
              <line x1="8" y1="-30" x2="38" y2="0" stroke="#54421f" strokeWidth="2" />
              <rect x="44" y="-24" width="24" height="24" fill="#5c4a2c" />
              <rect x="8" y="32" width="26" height="30" fill="#6a5532" />
              <ellipse cx="58" cy="120" rx="11" ry="8" fill="#7a5a34" />
            </g>
          ))}
          <g transform="translate(168,20)">
            <rect x="0" y="0" width="70" height="46" fill="#2a2416" />
            <rect x="4" y="4" width="62" height="38" fill="#c8b070" opacity="0.25" />
            <line x1="35" y1="0" x2="35" y2="46" stroke="#2a2416" strokeWidth="3" />
            <path d="M4 42 L-40 190 L118 190 L66 42 Z" fill="#c8b070" opacity="0.05" />
          </g>
          <g transform="translate(186,222)">
            <rect x="-34" y="0" width="68" height="8" fill="#5c4a2c" />
            <rect x="-30" y="8" width="4" height="10" fill="#4a3c22" />
            <rect x="30" y="8" width="4" height="10" fill="#4a3c22" />
            <rect x="-34" y="18" width="68" height="8" fill="#54421f" />
            <ellipse cx="0" cy="30" rx="38" ry="5" fill="#000" opacity="0.4" />
          </g>
          <defs>
            <radialGradient id="wallShade">
              <stop offset="52%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.58" />
            </radialGradient>
          </defs>
        </svg>
      );
    case "dungeon":
      return (
        <svg className={common} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <rect width="400" height="300" fill="url(#wallShade)" />
          <g transform="translate(150,50)">
            <path d="M0 130 L0 40 Q0 0 50 0 Q100 0 100 40 L100 130 Z" fill="#101018" />
            <path d="M0 130 L0 40 Q0 0 50 0 Q100 0 100 40 L100 130" fill="none" stroke="#2e2e3a" strokeWidth="6" />
            {[18, 38, 58, 78].map((x) => (
              <line key={x} x1={x} y1="12" x2={x} y2="130" stroke="#3a3a48" strokeWidth="4" />
            ))}
            <line x1="0" y1="70" x2="100" y2="70" stroke="#3a3a48" strokeWidth="4" />
          </g>
          {[62, 338].map((x) => (
            <g key={x} transform={`translate(${x},110)`}>
              <rect x="-3" y="0" width="6" height="22" fill="#4a3826" />
              <path d="M-6 0 Q-8 -16 0 -24 Q-2 -10 8 -14 Q10 -4 2 0 Z" fill="#ff9a30">
                <animate attributeName="opacity" values="0.75;1;0.8;0.95;0.75" dur="1.1s" repeatCount="indefinite" />
              </path>
              <circle cx="0" cy="-8" r="16" fill="#ff8a20" opacity="0.1">
                <animate attributeName="r" values="14;18;14" dur="1.1s" repeatCount="indefinite" />
              </circle>
              <ellipse cx="0" cy="26" rx="14" ry="4" fill="#000" opacity="0.35" />
            </g>
          ))}
          {[110, 292].map((x) => (
            <g key={x} transform={`translate(${x},0)`} stroke="#3e3e4c" strokeWidth="3" strokeLinecap="round">
              <line x1="0" y1="0" x2="0" y2="34" />
              <circle cx="0" cy="40" r="4" fill="none" />
              <circle cx="0" cy="48" r="4" fill="none" />
            </g>
          ))}
          <g transform="translate(368,18)" stroke="#8888a0" strokeWidth="1" opacity="0.3" fill="none">
            <path d="M0 0 L-44 6 M0 0 L-34 26 M0 0 L-14 40 M0 0 L8 44" />
            <path d="M-10 4 Q-16 16 -8 26 M-24 4 Q-30 14 -24 22" />
          </g>
          <defs>
            <radialGradient id="wallShade">
              <stop offset="50%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.6" />
            </radialGradient>
          </defs>
        </svg>
      );
    case "sunset":
      return (
        <svg className={common} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <g transform="translate(0,150)">
            <circle cx="310" cy="10" r="34" fill="#ff9a50" opacity="0.8">
              <animate attributeName="opacity" values="0.7;0.9;0.7" dur="4s" repeatCount="indefinite" />
            </circle>
            {[
              [0, 30, 42, 120], [50, 12, 30, 138], [88, 44, 36, 106], [132, 20, 46, 130],
              [186, 38, 34, 112], [228, 10, 40, 140], [276, 30, 44, 120], [328, 16, 72, 134],
            ].map(([x, y, w, h], i) => (
              <g key={i}>
                <rect x={x} y={y} width={w} height={h} fill="#1c0e18" />
                {[0, 1, 2].map((r) => (
                  <g key={r}>
                    {Array.from({ length: Math.floor(w / 12) }).map((_, c) => (
                      <rect
                        key={c}
                        x={x + 4 + c * 12}
                        y={y + 8 + r * 22}
                        width="5" height="7"
                        fill={(i + r + c) % 3 === 0 ? "#ffd88a" : "#3a1e2c"}
                        opacity={(i + r + c) % 3 === 0 ? 0.85 : 0.4}
                      />
                    ))}
                  </g>
                ))}
              </g>
            ))}
          </g>
          <g transform="translate(0,196)">
            <rect x="0" y="0" width="400" height="6" fill="#2c1a22" />
            {[14, 78, 142, 206, 270, 334, 386].map((x) => (
              <rect key={x} x={x} y="6" width="7" height="58" fill="#241418" />
            ))}
            <rect x="0" y="60" width="400" height="6" fill="#2c1a22" />
            <ellipse cx="200" cy="70" rx="210" ry="8" fill="#000" opacity="0.35" />
          </g>
          <g transform="translate(48,158)">
            <path d="M-10 26 L10 26 L7 42 L-7 42 Z" fill="#5a3a28" />
            <path d="M0 24 Q-12 8 -6 -6 M0 24 Q12 10 8 -4 M0 24 Q0 2 0 -10" stroke="#3e6a34" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="0" cy="44" rx="14" ry="3" fill="#000" opacity="0.4" />
          </g>
        </svg>
      );
    default:
      return null;
  }
}

export function SmashRoom({ isMember, onSessionDrop, onBestUpdate, onExit }: Props) {
  const arenaRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("free");
  const [selected, setSelected] = useState<ObjectKind>("phone");
  const [backdrop, setBackdrop] = useState<string>("brick");
  const [flying, setFlying] = useState<FlyingObj[]>([]);
  const [shards, setShards] = useState<Shard[]>([]);
  const [smashedCount, setSmashedCount] = useState(0);
  const [tool, setTool] = useState<MeleeToolId | null>(null);
  const [swing, setSwing] = useState<{ id: number; x: number; y: number } | null>(null);
  const [windows, setWindows] = useState<WindowState[]>(
    WINDOW_LAYOUT.map((w) => ({ id: w.id, hp: WINDOW_MAX_HP, broken: false, cracks: [] })),
  );
  const [drag, setDrag] = useState<{
    id: number;
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);
  const idRef = useRef(0);
  const shatterTimersRef = useRef<number[]>([]);
  const windowRespawnRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const rafRef = useRef<number>(0);
  const lastTsRef = useRef<number>(0);
  const posRef = useRef<Map<number, { x: number; y: number; vx: number; vy: number }>>(new Map());
  const [timeLeft, setTimeLeft] = useState(60);
  const [shakeUntil, setShakeUntil] = useState(0);
  const [shakeTick, setShakeTick] = useState(0);

  /* ---------------- physics loop ---------------- */
  const step = useCallback((ts: number) => {
    const dt = Math.min(0.032, (ts - (lastTsRef.current || ts)) / 1000);
    lastTsRef.current = ts;
    const arena = arenaRef.current;
    if (arena) {
      const rect = arena.getBoundingClientRect();
      let changed = false;
      posRef.current.forEach((p, id) => {
        p.vy += GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < 30) {
          p.x = 30;
          p.vx = Math.abs(p.vx) * WALL_BOUNCE;
        }
        if (p.x > rect.width - 30) {
          p.x = rect.width - 30;
          p.vx = -Math.abs(p.vx) * WALL_BOUNCE;
        }
        if (p.y > rect.height - 34) {
          p.y = rect.height - 34;
          p.vy = Math.abs(p.vy) * FLOOR_BOUNCE;
          p.vx *= 0.86;
          if (Math.abs(p.vy) < 60) p.vy = 0;
        }
        posRef.current.set(id, p);
        changed = true;
      });
      if (changed) {
        setFlying((prev) =>
          prev.map((f) => {
            const p = posRef.current.get(f.id);
            return p ? { ...f, x: p.x, y: p.y, vx: p.vx, vy: p.vy } : f;
          }),
        );
      }
    }
    rafRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [step]);

  /* ---------------- challenge timer ---------------- */
  useEffect(() => {
    if (mode !== "challenge") return;
    const iv = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setMode("challenge-over");
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [mode]);

  useEffect(() => {
    if (mode === "challenge-over") onBestUpdate(smashedCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  /* ---------------- shatter ---------------- */
  const shatter = useCallback((obj: FlyingObj, impactVx: number, impactVy: number) => {
    playSound(smashSoundFor(obj.material));
    const palette =
      obj.material === "glass"
        ? ["#bfe8ff", "#9fd4f0", "#e0f4ff", "#7db8d8"]
        : obj.material === "ceramic"
          ? ["#f5f0e8", "#e8ddd0", "#d8c8b0", "#fff"]
          : ["#5a6572", "#3d4750", "#8894a0", "#2a3138"];
    const base = {
      vx: impactVx * 0.3,
      vy: Math.min(impactVy * 0.25, -80),
    };
    const count = 10 + Math.floor(Math.random() * 8);
    const newShards: Shard[] = Array.from({ length: count }, (_, i) => ({
      id: idRef.current++,
      x: obj.x,
      y: obj.y,
      vx: base.vx + (Math.random() - 0.5) * 460,
      vy: base.vy + (Math.random() - 0.9) * 420,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 900,
      size: 4 + Math.random() * 11,
      color: palette[i % palette.length],
      shape: Math.floor(Math.random() * 3),
    }));
    setShards((s) => [...s.slice(-140), ...newShards]);
    const timers = newShards.map((s) =>
      window.setTimeout(() => {
        setShards((prev) => prev.filter((x) => x.id !== s.id));
      }, 2600),
    );
    shatterTimersRef.current.push(...timers);
  }, []);

  useEffect(() => {
    return () => {
      shatterTimersRef.current.forEach(clearTimeout);
      windowRespawnRef.current.forEach(clearTimeout);
    };
  }, []);

  /* ---------------- interactions ---------------- */
  const spawnAndFling = (dirX: number, dirY: number, power: number) => {
    const def = OBJECTS.find((o) => o.kind === selected)!;
    if (!isMember && def.premium) return;
    const id = idRef.current++;
    posRef.current.set(id, {
      x: Math.random() * 200 + 60,
      y: 80 + Math.random() * 60,
      vx: dirX * power,
      vy: dirY * power,
    });
    setFlying((f) => [
      ...f,
      {
        id,
        kind: def.kind,
        emoji: def.emoji,
        material: def.material,
        x: posRef.current.get(id)!.x,
        y: posRef.current.get(id)!.y,
        vx: dirX * power,
        vy: dirY * power,
        rot: 0,
        vrot: (Math.random() - 0.5) * 720,
        hitWindows: [],
      },
    ]);
  };

  const handlePointerDown = (e: React.PointerEvent, obj: FlyingObj) => {
    if (drag) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setDrag({ id: obj.id, startX: obj.x, startY: obj.y, curX: obj.x, curY: obj.y });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const rect = arenaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setDrag((d) => (d ? { ...d, curX: x, curY: y } : d));
    const p = posRef.current.get(drag.id);
    if (p) {
      p.x = x;
      p.y = y;
      p.vx = 0;
      p.vy = 0;
    }
  };

  const handlePointerUp = () => {
    if (!drag) return;
    const p = posRef.current.get(drag.id);
    if (p) {
      const flingX = (drag.curX - drag.startX) * 5.2;
      const flingY = (drag.curY - drag.startY) * 5.2;
      p.vx = Math.max(-1600, Math.min(1600, flingX));
      p.vy = Math.max(-1600, Math.min(1600, flingY));
    }
    setDrag(null);
  };

  /** Glass burst from a window pane shattering */
  const spawnGlassBurst = useCallback((x0: number, y0: number, w: number, h: number, count: number) => {
    const palette = ["#bfe8ff", "#9fd4f0", "#e0f4ff", "#7db8d8"];
    const newShards: Shard[] = Array.from({ length: count }, (_, i) => ({
      id: idRef.current++,
      x: x0 + Math.random() * w,
      y: y0 + Math.random() * h,
      vx: (Math.random() - 0.5) * 320,
      vy: -80 + Math.random() * 220,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 820,
      size: 3.5 + Math.random() * 10,
      color: palette[i % palette.length],
      shape: Math.floor(Math.random() * 3),
    }));
    setShards((s) => [...s.slice(-140), ...newShards]);
    const timers = newShards.map((s) =>
      window.setTimeout(() => {
        setShards((prev) => prev.filter((x) => x.id !== s.id));
      }, 2600),
    );
    shatterTimersRef.current.push(...timers);
  }, []);

  /** Check wall/floor collisions → smash on hard impact; window panes take hits */
  useEffect(() => {
    const iv = setInterval(() => {
      const rect = arenaRef.current?.getBoundingClientRect();
      if (!rect) return;
      const winRects = WINDOW_LAYOUT.map((w) => ({
        id: w.id,
        left: rect.width * w.left,
        top: rect.height * w.top,
        w: WINDOW_W,
        h: WINDOW_H,
      }));
      setFlying((objs) => {
        const survivors: FlyingObj[] = [];
        const windowHits: { id: number; nx: number; ny: number }[] = [];
        objs.forEach((o) => {
          const speed = Math.hypot(o.vx, o.vy);
          const hitWall = o.x <= 32 || o.x >= rect.width - 32;
          const hitFloor = o.y >= rect.height - 36;
          if (speed > 420 && (hitWall || hitFloor)) {
            shatter(o, o.vx, o.vy);
            posRef.current.delete(o.id);
            setSmashedCount((c) => c + 1);
            return;
          }
          // Fast objects crack each window once, ricocheting at a new angle
          if (speed > 380) {
            const wr = winRects.find(
              (r) =>
                !o.hitWindows.includes(r.id) &&
                o.x >= r.left && o.x <= r.left + r.w && o.y >= r.top && o.y <= r.top + r.h,
            );
            if (wr) {
              windowHits.push({
                id: wr.id,
                nx: ((o.x - wr.left) / wr.w) * 100,
                ny: ((o.y - wr.top) / wr.h) * 100,
              });
              // Steer toward the next window it has not struck yet, at a fresh angle
              const next = winRects.find(
                (r) => r.id !== wr.id && !o.hitWindows.includes(r.id),
              );
              const jitter = (Math.random() - 0.5) * (Math.PI / 2.2); // up to ~40° off-approach
              let ang: number;
              if (next) {
                ang =
                  Math.atan2(
                    next.top + next.h / 2 - (o.y - 40),
                    next.left + next.w / 2 - o.x,
                  ) + jitter;
              } else {
                // All windows visited: deflect off the pane at a random angle
                ang = Math.atan2(o.vy, o.vx) + Math.PI + jitter;
              }
              const newSpeed = Math.max(520, Math.min(1400, speed * 0.92));
              o.vx = Math.cos(ang) * newSpeed;
              o.vy = Math.sin(ang) * newSpeed;
              const p = posRef.current.get(o.id);
              if (p) {
                p.vx = o.vx;
                p.vy = o.vy;
              }
              survivors.push({ ...o, vx: o.vx, vy: o.vy, hitWindows: [...o.hitWindows, wr.id] });
              return;
            }
          }
          survivors.push(o);
        });
        if (windowHits.length > 0) {
          damageWindows(windowHits, winRects);
        }
        return survivors;
      });
    }, 90);
    return () => clearInterval(iv);
  }, [shatter, spawnGlassBurst]);

  /** Apply crack/break damage to window panes from hits */
  const damageWindows = (
    hits: { id: number; nx: number; ny: number }[],
    winRects: { id: number; left: number; top: number; w: number; h: number }[],
  ) => {
    setWindows((prev) =>
      prev.map((w) => {
        const whs = hits.filter((h) => h.id === w.id);
        if (whs.length === 0 || w.broken) return w;
        const hp = Math.max(0, w.hp - whs.length);
        const cracks = [
          ...w.cracks,
          ...whs.map((h) => ({ x: h.nx, y: h.ny, seed: idRef.current++ })),
        ].slice(-9);
        if (hp <= 0) {
          playSound("window-shatter", 0.95);
          setSmashedCount((c) => c + 1);
          const wr = winRects.find((r) => r.id === w.id)!;
          spawnGlassBurst(wr.left, wr.top, wr.w, wr.h, 34);
          setShakeUntil(Date.now() + SHAKE_MS);
          const existing = windowRespawnRef.current.get(w.id);
          if (existing) clearTimeout(existing);
          windowRespawnRef.current.set(
            w.id,
            setTimeout(() => {
              setWindows((ws) =>
                ws.map((x) =>
                  x.id === w.id ? { ...x, hp: WINDOW_MAX_HP, broken: false, cracks: [] } : x,
                ),
              );
              windowRespawnRef.current.delete(w.id);
            }, WINDOW_RESPAWN_MS),
          );
          return { ...w, hp: 0, broken: true, cracks };
        }
        playSound("smash-glass", 0.3);
        return { ...w, hp, cracks };
      }),
    );
  };

  /** Tap-to-swing with a bat or the sledgehammer */
  const handleWeaponSwing = (e: React.PointerEvent) => {
    if (!tool) return;
    const rect = arenaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    playSound(TOOL_SOUND[tool], 0.8);
    const swingId = idRef.current++;
    setSwing({ id: swingId, x, y });
    setTimeout(() => setSwing((s) => (s && s.id === swingId ? null : s)), 400);

    // Direct hits smash flying objects outright
    const hits = flying.filter((o) => Math.hypot(o.x - x, o.y - y) <= 90);
    if (hits.length > 0) {
      hits.forEach((o) => {
        shatter(o, (x - o.x) * 5, 560);
        posRef.current.delete(o.id);
      });
      setFlying((objs) => objs.filter((o) => !hits.some((h) => h.id === o.id)));
      setSmashedCount((c) => c + hits.length);
    }

    // Window panes crack and shatter under the tool
    const winRects = WINDOW_LAYOUT.map((w) => ({
      id: w.id,
      left: rect.width * w.left,
      top: rect.height * w.top,
      w: WINDOW_W,
      h: WINDOW_H,
    }));
    const wr = winRects.find(
      (r) => x >= r.left && x <= r.left + r.w && y >= r.top && y <= r.top + r.h,
    );
    if (wr) {
      const dmg = TOOL_DAMAGE[tool];
      damageWindows(
        Array.from({ length: dmg }, () => ({
          id: wr.id,
          nx: ((x - wr.left) / wr.w) * 100,
          ny: ((y - wr.top) / wr.h) * 100,
        })),
        winRects,
      );
    }
  };

  const startChallenge = () => {
    playSound("click");
    setSmashedCount(0);
    setTimeLeft(60);
    setMode("challenge");
  };

  const exitSmash = () => {
    if (smashedCount > 0) onSessionDrop();
    onExit();
  };

  const def = OBJECTS.find((o) => o.kind === selected)!;
  const bg = SMASH_BACKDROPS.find((b) => b.id === backdrop) ?? SMASH_BACKDROPS[0];
  const intactWindows = windows.filter((w) => !w.broken).length;

  return (
    <div
      className="fixed inset-0 z-[50] text-white flex flex-col overflow-hidden transition-colors duration-500"
      style={{ background: bg.base }}
    >
      <ScreenShake />
      {/* Header */}
      <header className="relative z-20 px-4 py-3 flex items-center gap-3 border-b border-white/10 bg-black/40 backdrop-blur">
        <button
          onClick={() => { playSound("click"); exitSmash(); }}
          className="flex items-center gap-1 text-sm text-white/70 hover:text-white transition"
        >
          <Icons.ChevronLeft className="w-5 h-5" /> Exit
        </button>
        <div className="flex items-center gap-2">
          <Icons.Hammer className="w-5 h-5 text-orange-400" />
          <span className="font-bold text-sm">Smash Room</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {mode === "challenge" && (
            <span className="px-3 py-1 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 font-mono font-bold text-sm">
              {timeLeft}s
            </span>
          )}
          <span className="px-3 py-1 rounded-lg bg-white/10 text-sm font-bold">
            {smashedCount} smashed
          </span>
          {mode !== "challenge" && (
            <button
              onClick={startChallenge}
              className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold transition"
            >
              60s Challenge
            </button>
          )}
        </div>
      </header>

      {/* Arena */}
      <div
        ref={arenaRef}
        className={`relative flex-1 select-none touch-none overflow-hidden ${
          Date.now() < shakeUntil ? "smash-arena-shake" : ""
        }`}
        key={shakeUntil}
        onPointerDown={tool ? handleWeaponSwing : undefined}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {/* Backdrop wall */}
        <div
          className="absolute inset-0 opacity-25 transition-all duration-500"
          style={{ backgroundImage: bg.wall }}
        />
        {/* 3D scenery for the selected room */}
        <Scene3D backdrop={bg} />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,transparent_20%,#000_130%)]" />
        {/* Perspective floor */}
        <PerspectiveFloor accent={bg.accent} />

        {/* Breakable windows */}
        {WINDOW_LAYOUT.map((cfg) => {
          const st = windows.find((w) => w.id === cfg.id)!;
          return (
            <div
              key={cfg.id}
              className="absolute"
              style={{
                left: cfg.left * 100 + "%",
                top: cfg.top * 100 + "%",
                width: WINDOW_W,
                height: WINDOW_H,
                filter: "drop-shadow(0 14px 22px rgba(0,0,0,0.55))",
              }}
            >
              {!st.broken ? (
                <BreakablePane state={st} backdrop={bg} />
              ) : (
                <ShatteredPane />
              )}
            </div>
          );
        })}

        {/* Accent glow low on the wall */}
        <div
          className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at 50% 100%, ${bg.accent}14 0%, transparent 65%)`,
          }}
        />

        {/* Floor line */}
        <div
          className="absolute bottom-0 left-0 right-0 h-8"
          style={{ background: `linear-gradient(to top, ${bg.floor}, transparent)` }}
        />

        {/* Objects */}
        {flying.map((o) => (
          <div
            key={o.id}
            className="absolute cursor-grab active:cursor-grabbing text-4xl leading-none"
            style={{
              left: o.x,
              top: o.y,
              transform: `translate(-50%,-50%) rotate(${o.rot}deg)`,
              touchAction: "none",
            }}
            onPointerDown={(e) => handlePointerDown(e, o)}
          >
            {o.emoji}
          </div>
        ))}

        {/* Melee tool swing overlay */}
        {swing && tool && (
          <div
            className="absolute pointer-events-none z-20"
            style={{ left: swing.x, top: swing.y, transform: "translate(-30%,-90%)" }}
          >
            <MeleeSwing tool={tool} />
          </div>
        )}

        {/* Drag ghost trail */}
        {drag && (
          <svg className="absolute inset-0 pointer-events-none">
            <line
              x1={drag.startX}
              y1={drag.startY}
              x2={drag.curX}
              y2={drag.curY}
              stroke="#ff8a5c"
              strokeWidth="2"
              strokeDasharray="4 6"
              opacity="0.5"
            />
          </svg>
        )}

        {/* Shards */}
        {shards.map((s) => (
          <ShardSprite key={s.id} shard={s} />
        ))}

        {mode === "challenge-over" && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur">
            <div className="text-center p-6 rounded-2xl border border-orange-500/40 bg-[#160d10] max-w-xs">
              <Icons.Trophy className="w-12 h-12 text-orange-400 mx-auto mb-3" />
              <p className="text-3xl font-black">{smashedCount}</p>
              <p className="text-white/60 text-sm mb-1">objects destroyed</p>
              <p className="text-orange-300/80 text-xs mb-4">
                {smashedCount >= 10
                  ? "Fury level: volcanic"
                  : smashedCount >= 5
                    ? "Fury level: simmering"
                    : "Fury level: gentle release"}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={startChallenge}
                  className="flex-1 py-2.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-black font-bold text-sm transition"
                >
                  Again
                </button>
                <button
                  onClick={() => { playSound("click"); setMode("free"); }}
                  className="flex-1 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition"
                >
                  Free Play
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom: object picker + fling controls */}
      <div className="relative z-20 border-t border-white/10 bg-black/50 backdrop-blur p-3">
        {/* Melee tool picker */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <span className="shrink-0 text-[10px] uppercase tracking-wider text-white/40 font-bold pr-1">
            Hands
          </span>
          <button
            onClick={() => { playSound("click"); setTool(null); }}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm transition ${
              tool === null
                ? "bg-white text-black border-white"
                : "bg-black/30 text-white/80 border-white/10 hover:bg-black/50"
            }`}
          >
            <Icons.Hand className="w-4 h-4" />
            Fling
          </button>
          {SMASH_TOOLS.map((t) => {
            const TIcon =
              (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[t.icon] ??
              Icons.Circle;
            return (
              <button
                key={t.id}
                onClick={() => { playSound("click"); setTool(t.id); }}
                className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition ${
                  tool === t.id
                    ? "bg-amber-500 text-black border-amber-500"
                    : "bg-black/30 text-white/80 border-white/10 hover:bg-black/50"
                }`}
              >
                <TIcon className="w-4 h-4" />
                <span className="font-medium">{t.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {OBJECTS.map((o) => {
            const Icon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[o.icon] ?? Icons.Circle;
            const locked = o.premium && !isMember;
            return (
              <button
                key={o.kind}
                onClick={() => { playSound("click"); if (!locked) setSelected(o.kind); }}
                className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition ${
                  selected === o.kind
                    ? "bg-white text-black border-white"
                    : locked
                      ? "bg-black/30 text-white/40 border-white/10"
                      : "bg-black/30 text-white/80 border-white/10 hover:bg-black/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="font-medium">{o.name}</span>
                {locked && <Icons.Lock className="w-3 h-3 text-amber-400" />}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 mt-1">
      {tool ? (
        <div className="flex-1 py-1.5 rounded-xl bg-black/40 border border-amber-500/30 text-amber-200 text-xs font-bold text-center select-none">
          Tap anywhere in the room to swing — smash objects and shatter the windows
        </div>
      ) : (
            <>
              <button
                onClick={() => spawnAndFling(-0.7, -0.7, 560)}
                className="flex-1 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold transition flex items-center justify-center gap-2"
              >
                <Icons.Zap className="w-5 h-5" />
                Fling {def.name}!
              </button>
              <button
                onClick={() => spawnAndFling(0, 0, 0)}
                className="px-4 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
              >
                Drop
              </button>
            </>
          )}
        </div>

        {!isMember && (
          <p className="text-white/40 text-[11px] text-center mt-2 flex items-center justify-center gap-1.5">
            <Icons.Crown className="w-3 h-3 text-amber-400" />
            Vase, Bottle, Laptop & Frame unlock with Pro membership
          </p>
        )}
        <p className="text-white/30 text-[10px] text-center mt-1">
          Fling objects through the windows — {intactWindows} of {windows.length} still intact
        </p>

        {/* Backdrop picker */}
        <div className="flex items-center gap-2 overflow-x-auto mt-2 pt-2 border-t border-white/5">
          <span className="shrink-0 text-[10px] uppercase tracking-wider text-white/40 font-bold pr-1">
            Room
          </span>
          {SMASH_BACKDROPS.map((b) => {
            const BIcon =
              (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[
                b.icon
              ] ?? Icons.Circle;
            return (
              <button
                key={b.id}
                onClick={() => { playSound("click"); setBackdrop(b.id); }}
                className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition ${
                  backdrop === b.id
                    ? "bg-white text-black border-white"
                    : "bg-black/30 text-white/70 border-white/10 hover:bg-black/50"
                }`}
              >
                <BIcon className="w-3.5 h-3.5" />
                {b.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- Window panes ---------- */

function BreakablePane({
  state,
  backdrop,
}: {
  state: WindowState;
  backdrop: SmashBackdrop;
}) {
  const nightSky =
    backdrop.id === "sunset"
      ? "linear-gradient(to bottom,#2a1428 0%,#4a2038 55%,#7a3848 100%)"
      : "linear-gradient(to bottom,#0e1a2e 0%,#12233c 55%,#1a3352 100%)";
  return (
    <div className="relative w-full h-full">
      {/* Frame */}
      <div
        className="absolute inset-0 rounded-sm"
        style={{
          background: "linear-gradient(135deg,#4a3626,#2c2016 60%,#1c140c)",
          boxShadow: "0 6px 18px rgba(0,0,0,0.6), inset 0 0 0 3px #5e4430",
        }}
      />
      {/* Glass pane */}
      <div
        className="absolute overflow-hidden"
        style={{
          inset: 9,
          background: nightSky,
          boxShadow:
            "inset 0 0 22px rgba(0,0,0,0.55), inset 0 0 0 1.5px rgba(190,225,255,0.35)",
        }}
      >
        {/* Moon + distant city lights through the glass */}
        <div
          className="absolute rounded-full"
          style={{
            width: 24, height: 24, right: 16, top: 12,
            background: "radial-gradient(circle at 35% 35%,#fffbe8,#d8d0b0 70%,transparent 71%)",
            opacity: 0.85,
          }}
        />
        {[10, 30, 48, 66, 84].map((lx, i) => (
          <div
            key={lx}
            className="absolute"
            style={{
              left: lx + "%", bottom: 6 + (i % 2) * 6,
              width: 2.5, height: 2.5,
              background: i % 2 ? "#ffd88a" : "#9fd0ff",
              opacity: 0.7,
              boxShadow: "0 0 5px currentColor",
            }}
          />
        ))}
        {/* Reflection sheen */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(115deg,rgba(255,255,255,0.14) 0%,transparent 32%,transparent 62%,rgba(255,255,255,0.05) 100%)",
          }}
        />
        {/* Crossbars */}
        <div className="absolute left-1/2 top-0 bottom-0 w-1.5 -translate-x-1/2" style={{ background: "linear-gradient(90deg,#3a2a1c,#5e4430,#2c2016)" }} />
        <div className="absolute top-1/2 left-0 right-0 h-1.5 -translate-y-1/2" style={{ background: "linear-gradient(0deg,#3a2a1c,#5e4430,#2c2016)" }} />
        {/* Accumulating cracks */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {state.cracks.map((c, i) => (
            <g key={i} transform={`translate(${c.x}%,${c.y}%)`} opacity={0.75}>
              {Array.from({ length: 6 }).map((_, j) => {
                const a = (j / 6) * Math.PI * 2 + c.seed * 0.7;
                const len = 14 + ((j * 7 + c.seed * 3) % 22);
                return (
                  <line
                    key={j}
                    x1="0" y1="0"
                    x2={Math.cos(a) * len}
                    y2={Math.sin(a) * len}
                    stroke="#dff2ff"
                    strokeWidth="1.1"
                    opacity={0.9 - j * 0.08}
                  />
                );
              })}
              <circle r="2" fill="#eaf6ff" opacity="0.9" />
            </g>
          ))}
        </svg>
        {/* Damage tint as the pane weakens */}
        {state.hp < WINDOW_MAX_HP && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "rgba(180,220,255,0.05)",
              opacity: 1 - state.hp / WINDOW_MAX_HP,
            }}
          />
        )}
      </div>
    </div>
  );
}

function ShatteredPane() {
  return (
    <div className="relative w-full h-full">
      <div
        className="absolute inset-0 rounded-sm"
        style={{
          background: "linear-gradient(135deg,#4a3626,#2c2016 60%,#1c140c)",
          boxShadow: "0 6px 18px rgba(0,0,0,0.6), inset 0 0 0 3px #5e4430",
        }}
      />
      <div
        className="absolute overflow-hidden"
        style={{ inset: 9, background: "linear-gradient(to bottom,#060d18,#04080f)" }}
      >
        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
          {Array.from({ length: 9 }).map((_, i) => {
            const bx = i * 12.5;
            const tooth = 10 + ((i * 13) % 16);
            return (
              <polygon
                key={i}
                points={`${bx},100 ${bx + 6},${100 - tooth} ${bx + 12},100`}
                fill="#9fd4f0"
                opacity={0.5 + (i % 3) * 0.12}
              />
            );
          })}
        </svg>
        {/* Cool night air drifting through the broken pane */}
        <div
          className="absolute inset-x-0 bottom-0 h-10"
          style={{ background: "linear-gradient(to top,rgba(120,180,230,0.12),transparent)" }}
        />
      </div>
    </div>
  );
}

function ShardSprite({ shard }: { shard: Shard }) {
  const ref = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: shard.x, y: shard.y, vx: shard.vx, vy: shard.vy, rot: shard.rot });
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.032, (ts - last) / 1000);
      last = ts;
      const p = pos.current;
      p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += shard.vrot * dt;
      if (ref.current) {
        ref.current.style.left = `${p.x}px`;
        ref.current.style.top = `${p.y}px`;
        ref.current.style.transform = `translate(-50%,-50%) rotate(${p.rot}deg)`;
        ref.current.style.opacity = String(Math.max(0, 1 - (p.y - shard.y) / 700));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shard]);
  return (
    <div
      ref={ref}
      className="absolute pointer-events-none"
      style={{ left: shard.x, top: shard.y }}
    >
      <ShardShape shard={shard} />
    </div>
  );
}

function ShardShape({ shard }: { shard: Shard }) {
  const s = shard.size;
  if (shard.shape === 0)
    return (
      <div
        style={{
          width: s, height: s * 0.7, background: shard.color,
          clipPath: "polygon(0 0,100% 30%,70% 100%,10% 70%)",
        }}
      />
    );
  if (shard.shape === 1)
    return (
      <div
        style={{
          width: s * 1.3, height: s * 0.6, background: shard.color,
          clipPath: "polygon(0 50%,30% 0,100% 20%,80% 100%,20% 90%)",
        }}
      />
    );
  return <div style={{ width: s, height: s, background: shard.color, transform: "rotate(30deg) skewX(20deg)" }} />;
}
