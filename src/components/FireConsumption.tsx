import { useEffect, useRef, useState } from "react";import { playSound } from "@/sound";

interface Props {
  /** 0 → idle. 1 → just ignited. Ticks down to 0 over the burn. */
  burnProgress: number;
  /** Gasoline pour phase: 0 idle, 1 just started, ticks to 0. */
  pourProgress: number;
  /** Lighter ignition moment (0 idle, ticks to 0 as the click fades). */
  lighterProgress: number;
  width: number;
  height: number;
}

export const BURN_DURATION_MS = 8000; // 8-second consumption
const ASH_FADE_MS = 1200;
const FIRE_LOOP_MS = 3200; // crackle bed loops while the fire burns

/**
 * Full-post fire consumption sequence:
 *   (optional) gasoline pours out of a tilted can over the post
 *   (optional) black lighter with gold "Go To H#LL" lettering clicks
 *   8s of layered flames engulfing the whole post, char spreading bottom-up
 *   post collapses into a pile of ash that settles on the ground
 *
 * Fire realism: each flame is a layered tongue (outer glow → body →
 * white-hot core) with independent flicker phases, plus rising sparks
 * and drifting embers. A crackle bed loops for the whole burn.
 */
export function FireConsumption({
  burnProgress,
  pourProgress,
  lighterProgress,
  width,
  height,
}: Props) {
  const [flameSeed, setFlameSeed] = useState(0);
  const loopRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (burnProgress <= 0) return;
    const t = setInterval(() => setFlameSeed((s) => s + 1), 80);
    return () => clearInterval(t);
  }, [burnProgress]);

  // Realistic fire audio: retrigger the crackle bed while flames are alive
  useEffect(() => {
    if (burnProgress > 0) {
      playSound("fire-loop", 0.55);
      loopRef.current = setInterval(() => playSound("fire-loop", 0.55), FIRE_LOOP_MS);
    }
    return () => {
      if (loopRef.current) clearInterval(loopRef.current);
      loopRef.current = null;
    };
  }, [burnProgress > 0]);

  const burning = burnProgress > 0;
  const phase = burning ? 1 - burnProgress : 1; // 0 = just lit, 1 = fully consumed
  const pouring = pourProgress > 0;
  const pourPhase = 1 - pourProgress;
  const lighting = lighterProgress > 0;

  const flameHeight = height * (0.4 + phase * 0.7);
  const flameCount = Math.floor(16 + phase * 10);
  const smokeOpacity = phase < 0.6 ? phase * 0.5 : 0.5;
  const charOpacity = Math.min(0.92, phase * 1.4);
  const sparks = Array.from({ length: 10 });
  const embers = Array.from({ length: 14 });

  const flames = Array.from({ length: flameCount });
  const smokes = Array.from({ length: 10 });

  // Ash pile only appears once the fire has fully consumed the post
  const showAshPile = burning && phase > 0.82;

  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* ---------- Gasoline pour ---------- */}
      {pouring && (
        <svg
          className="absolute inset-0"
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
        >
          <defs>
            <linearGradient id="fcGas" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#c8b06a" />
              <stop offset="100%" stopColor="#8a7530" />
            </linearGradient>
          </defs>
          {/* The can, tilted at the top corner */}
          <g transform={`translate(${width * 0.72},${height * 0.06}) rotate(35)`}>
            <rect x="-26" y="-18" width="52" height="40" rx="6" fill="#c0392b" />
            <rect x="-26" y="-18" width="52" height="40" rx="6" fill="#000" opacity="0.15" />
            <rect x="-20" y="-8" width="40" height="14" rx="3" fill="#e8d8a0" />
            <text
              x="0" y="2" textAnchor="middle" fontSize="9"
              fontWeight="bold" fill="#8a2020"
            >
              GAS
            </text>
            {/* Spout */}
            <rect x="20" y="-14" width="14" height="8" rx="2" fill="#8a2020" />
          </g>
          {/* Stream of gas pouring down the post */}
          <path
            d={`M ${width * 0.76},${height * 0.12}
                C ${width * 0.74},${height * 0.35} ${width * 0.3},${height * 0.3} ${width * 0.22},${height * 0.55}
                C ${width * 0.16},${height * 0.8} ${width * 0.5},${height * 0.9} ${width * 0.55},${height}`}
            stroke="url(#fcGas)"
            strokeWidth={10 + Math.sin(flameSeed * 0.8) * 3}
            fill="none"
            opacity={Math.min(1, pourProgress * 3)}
            strokeLinecap="round"
          />
          {/* Puddle spreading at the bottom */}
          <ellipse
            cx={width * 0.45}
            cy={height - 6}
            rx={(width * 0.4) * pourPhase + 20}
            ry={12}
            fill="#8a7530"
            opacity={0.55}
          />
          {/* Droplets */}
          {Array.from({ length: 6 }).map((_, i) => {
            const t = (flameSeed * 0.14 + i * 0.16) % 1;
            return (
              <circle
                key={`drop-${i}`}
                cx={width * 0.76 - t * width * 0.5}
                cy={height * 0.12 + t * height * 0.7}
                r={3}
                fill="#c8b06a"
                opacity={0.8}
              />
            );
          })}
        </svg>
      )}

      {/* ---------- Lighter click ---------- */}
      {lighting && (
        <svg
          className="absolute inset-0"
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{ opacity: Math.min(1, lighterProgress * 4) }}
        >
          <g transform={`translate(${width * 0.42},${height * 0.72})`}>
            {/* Flame on the lighter */}
            <ellipse
              cx="14" cy="-30"
              rx={6 + Math.sin(flameSeed) * 1.5}
              ry={12 + Math.sin(flameSeed * 1.3) * 2}
              fill="#ffb040"
              opacity="0.9"
            />
            <ellipse cx="14" cy="-27" rx="3" ry="6" fill="#fff0a0" />
            {/* Black lighter body */}
            <rect x="-14" y="-18" width="30" height="46" rx="6" fill="#111" stroke="#333" strokeWidth="1" />
            {/* Gold lettering */}
            <text
              x="1" y="4" textAnchor="middle"
              fontSize="7" fontWeight="bold"
              fill="#d4af37"
              transform="rotate(-90 1 4)"
            >
              Go To H#LL
            </text>
            {/* Metal top */}
            <rect x="-10" y="-22" width="22" height="6" rx="2" fill="#888" />
          </g>
        </svg>
      )}

      {/* ---------- Flames / smoke / char ---------- */}
      {burning && (
        <svg
          className="absolute inset-0"
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
        >
          <defs>
            <linearGradient id="fcFlameOuter" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#c81a00" />
              <stop offset="30%" stopColor="#ff4a00" />
              <stop offset="60%" stopColor="#ff8a00" />
              <stop offset="85%" stopColor="#ffc040" />
              <stop offset="100%" stopColor="#fff0a0" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id="fcFlameCore" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#ff9a20" />
              <stop offset="45%" stopColor="#ffd060" />
              <stop offset="100%" stopColor="#fffbe0" stopOpacity="0.9" />
            </linearGradient>
            <radialGradient id="fcGlow">
              <stop offset="0%" stopColor="#ff7a00" stopOpacity="0.6" />
              <stop offset="55%" stopColor="#ff4a00" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#ff4a00" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="fcSmoke" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#3a3a3a" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#666" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="fcChar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3a2010" />
              <stop offset="100%" stopColor="#0b0503" />
            </linearGradient>
          </defs>

          {/* Heat glow over the whole post, pulsing with the flames */}
          <rect
            width={width} height={height} fill="url(#fcGlow)"
            opacity={(0.5 + phase * 0.3) * (0.85 + Math.sin(flameSeed * 0.9) * 0.15)}
          />

          {/* Char spreading from bottom as the fire consumes */}
          <rect
            y={height * (1 - phase)}
            width={width}
            height={height * phase}
            fill="url(#fcChar)"
            opacity={charOpacity}
          />

          {/* Glowing ember edge where the paper is actively burning */}
          <rect
            y={height * (1 - phase) - 4}
            width={width}
            height={7}
            fill="#ff7a1a"
            opacity={charOpacity * (0.6 + Math.sin(flameSeed * 1.4) * 0.3)}
          />
          <rect
            y={height * (1 - phase) - 2}
            width={width}
            height={3}
            fill="#ffd060"
            opacity={charOpacity * (0.5 + Math.sin(flameSeed * 2.1 + 1) * 0.35)}
          />

          {/* Smoke columns rising during and after the burn */}
          {smokes.map((_, i) => {
            const x = ((i + 0.5) / smokes.length) * width;
            const baseY = height * (1 - phase * 0.3);
            const drift = Math.sin(flameSeed * 0.4 + i) * 18;
            const rise = (flameSeed * 3 + i * 40) % 140;
            const r = 18 + (i % 3) * 8 + rise * 0.25;
            return (
              <circle
                key={`smoke-${i}`}
                cx={x + drift}
                cy={baseY - rise}
                r={r}
                fill="url(#fcSmoke)"
                opacity={smokeOpacity * (1 - rise / 160)}
              />
            );
          })}

          {/* Layered flame tongues: glow shell → body → white-hot core */}
          {flames.map((_, i) => {
            const x = (i / (flameCount - 1)) * width + Math.sin(flameSeed + i) * 6;
            const flick = 0.5 + Math.abs(Math.sin(flameSeed * 0.7 + i * 1.3)) * 0.6;
            const flickCore = 0.55 + Math.abs(Math.sin(flameSeed * 1.1 + i * 2.1)) * 0.5;
            const h = flameHeight * flick;
            const hc = flameHeight * 0.62 * flickCore;
            const w = (width / flameCount) * 1.7;
            const wc = w * 0.5;
            const lean = Math.sin(flameSeed * 0.5 + i * 0.9) * 6;
            return (
              <g key={`flame-${i}`} transform={`translate(${x},${height})`}>
                {/* Soft outer glow */}
                <ellipse
                  cx={lean * 0.4} cy={-h * 0.42} rx={w * 0.9} ry={h * 0.55}
                  fill="#ff5a00" opacity={0.16 + flick * 0.08}
                />
                {/* Main body */}
                <path
                  d={`M ${-w / 2},0
                      C ${-w * 0.55},${-h * 0.3} ${-w * 0.3 + lean},${-h * 0.6} ${lean * 1.2},${-h}
                      C ${w * 0.3 + lean},${-h * 0.6} ${w * 0.55},${-h * 0.3} ${w / 2},0 Z`}
                  fill="url(#fcFlameOuter)"
                  opacity={0.82 + Math.sin(flameSeed + i) * 0.15}
                />
                {/* White-hot inner core */}
                <path
                  d={`M ${-wc / 2},0
                      C ${-wc * 0.55},${-hc * 0.35} ${-wc * 0.3 + lean * 0.7},${-hc * 0.65} ${lean * 0.8},${-hc}
                      C ${wc * 0.3 + lean * 0.7},${-hc * 0.65} ${wc * 0.55},${-hc * 0.35} ${wc / 2},0 Z`}
                  fill="url(#fcFlameCore)"
                  opacity={0.9}
                />
              </g>
            );
          })}

          {/* Sparks shooting up above the flame line */}
          {sparks.map((_, i) => {
            const t = ((flameSeed * 0.9 + i * 37) % 60) / 60;
            const x = ((i * 53) % 100) / 100 * width + Math.sin(t * 9 + i) * 14;
            const y = height - t * (height * (0.5 + phase * 0.7));
            return (
              <circle
                key={`spark-${i}`}
                cx={x} cy={y}
                r={1.2 + (i % 3) * 0.7}
                fill={i % 2 ? "#ffd060" : "#ff8a30"}
                opacity={(1 - t) * 0.9}
              />
            );
          })}

          {/* Glowing embers hovering in the fire */}
          {embers.map((_, i) => {
            const t = ((flameSeed * 0.35 + i * 23) % 50) / 50;
            const x = ((i * 71) % 100) / 100 * width + Math.sin(t * 6 + i * 2) * 20;
            const y = height - t * height * 0.75;
            return (
              <circle
                key={`ember-${i}`}
                cx={x} cy={y}
                r={2 + (i % 2)}
                fill="#ff4a00"
                opacity={(1 - t) * 0.55 * (0.6 + Math.sin(flameSeed * 2 + i) * 0.4)}
              />
            );
          })}
        </svg>
      )}

      {/* ---------- Ash pile on the ground ---------- */}
      {showAshPile && (
        <div
          className="absolute left-1/2 -translate-x-1/2"
          style={{
            bottom: -14,
            width: width * 0.7,
            height: 44,
            opacity: (phase - 0.82) / 0.18,
            transition: `opacity ${ASH_FADE_MS}ms ease-in`,
          }}
        >
          {/* Mound of ash */}
          <div
            className="absolute inset-x-0 bottom-0"
            style={{
              height: 40,
              background:
                "radial-gradient(ellipse at 50% 100%, #d8d4cc 0%, #a8a49c 45%, #6a665e 80%, transparent 100%)",
              borderRadius: "50% 50% 0 0 / 80% 80% 0 0",
            }}
          />
          {/* Charred flecks */}
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full"
              style={{
                width: 3 + (i % 3) * 2,
                height: 2 + (i % 2) * 2,
                background: "#2a2622",
                left: `${8 + ((i * 37) % 84)}%`,
                bottom: `${4 + ((i * 13) % 22)}px`,
              }}
            />
          ))}
          {/* Final wisps of smoke from the pile */}
          <div className="absolute inset-x-0 -top-6 flex justify-around">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={`wisp-${i}`}
                className="rounded-full bg-gray-400/30 blur-sm"
                style={{
                  width: 14 + i * 6,
                  height: 20 + i * 8,
                  animation: `ash-wisp 2.4s ease-out ${i * 0.5}s infinite`,
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
