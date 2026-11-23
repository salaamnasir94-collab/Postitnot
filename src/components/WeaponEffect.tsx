import { useEffect, useState } from "react";
import type { ToolMode } from "@/types";

interface EffectProps {
  x: number;
  y: number;
  kind: ToolMode;
  color?: string;
  onDone: () => void;
  id: number;
}

/** One-shot animated visual effects for weapon hits. */
export function WeaponEffect({ x, y, kind, color = "#ff3b30", onDone, id }: EffectProps) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const dur = effectDuration(kind);
    const t = setTimeout(() => onDone(), dur);
    const tick = setInterval(() => setPhase((p) => p + 1), 50);
    return () => {
      clearTimeout(t);
      clearInterval(tick);
    };
  }, [id, kind, onDone]);

  const t = `translate(${x},${y})`;

  switch (kind) {
    case "throw": // grenade/molotov explosion
      return (
        <g transform={t} className="rage-explosion">
          <circle r={phase * 4} fill="url(#explGrad)" opacity={1 - phase * 0.04} />
          <circle r={phase * 2.5} fill="#ffd040" opacity={0.6 - phase * 0.03} />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const len = phase * (8 + (i % 3) * 6);
            return (
              <line
                key={i}
                x1={Math.cos(a) * 10}
                y1={Math.sin(a) * 10}
                x2={Math.cos(a) * len}
                y2={Math.sin(a) * len}
                stroke="#ff6a00"
                strokeWidth="4"
                opacity={1 - phase * 0.05}
              />
            );
          })}
          <defs>
            <radialGradient id="explGrad">
              <stop offset="0%" stopColor="#fff" />
              <stop offset="40%" stopColor="#ffaa00" />
              <stop offset="100%" stopColor="#ff3a00" stopOpacity="0" />
            </radialGradient>
          </defs>
        </g>
      );
    case "burn":
      return (
        <g transform={t} className="rage-fire-burst">
          {Array.from({ length: 6 }).map((_, i) => {
            const h = 40 + phase * 6;
            const w = 20 + i * 3;
            return (
              <path
                key={i}
                d={`M ${-w / 2},0 Q ${-w / 4},${-h * 0.6} 0,${-h} Q ${w / 4},${-h * 0.6} ${w / 2},0 Z`}
                fill={i % 2 === 0 ? "#ff5a00" : "#ffaa00"}
                opacity={0.8 - phase * 0.04}
                transform={`translate(${(i - 3) * 14},0)`}
              />
            );
          })}
        </g>
      );
    case "shoot":
      return (
        <g transform={t} className="rage-muzzle">
          <circle r={phase * 3} fill="#fff" opacity={0.7 - phase * 0.05} />
          <circle r={phase * 5} fill="#ffaa00" opacity={0.4 - phase * 0.03} />
        </g>
      );
    case "stab":
      return (
        <g transform={t} className="rage-slash">
          <path
            d={`M -40,0 Q 0,${-20 - phase * 2} 40,0`}
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            opacity={0.8 - phase * 0.04}
          />
        </g>
      );
    case "rocket":
      return (
        <g transform={t} className="rage-explosion">
          <circle r={phase * 6} fill="url(#explGrad)" opacity={1 - phase * 0.03} />
          <circle r={phase * 4} fill="#ffd040" opacity={0.7 - phase * 0.02} />
          {Array.from({ length: 16 }).map((_, i) => {
            const a = (i / 16) * Math.PI * 2;
            const len = phase * (12 + (i % 4) * 8);
            return (
              <line
                key={i}
                x1={Math.cos(a) * 14}
                y1={Math.sin(a) * 14}
                x2={Math.cos(a) * len}
                y2={Math.sin(a) * len}
                stroke="#ff8a00"
                strokeWidth="5"
                opacity={1 - phase * 0.04}
              />
            );
          })}
          <defs>
            <radialGradient id="explGrad">
              <stop offset="0%" stopColor="#fff" />
              <stop offset="40%" stopColor="#ffaa00" />
              <stop offset="100%" stopColor="#ff3a00" stopOpacity="0" />
            </radialGradient>
          </defs>
        </g>
      );
    case "rail":
      return (
        <g transform={t} className="rage-muzzle">
          <line x1={-60} y1={0} x2={60} y2={0} stroke="#4adfff" strokeWidth="4" opacity={0.9 - phase * 0.05} />
          <circle r={phase * 4} fill="#4adfff" opacity={0.7 - phase * 0.04} />
          <circle r={phase * 6} fill="#fff" opacity={0.3 - phase * 0.02} />
        </g>
      );
    case "emp":
      return (
        <g transform={t} className="rage-muzzle">
          <circle r={phase * 5} fill="none" stroke="#00ff88" strokeWidth="3" opacity={0.8 - phase * 0.04} />
          <circle r={phase * 3} fill="none" stroke="#00ff88" strokeWidth="2" opacity={0.6 - phase * 0.03} />
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <line
                key={i}
                x1={Math.cos(a) * phase * 3}
                y1={Math.sin(a) * phase * 3}
                x2={Math.cos(a) * phase * 5}
                y2={Math.sin(a) * phase * 5}
                stroke="#00ff88"
                strokeWidth="2"
                opacity={0.6 - phase * 0.03}
              />
            );
          })}
        </g>
      );
    default:
      return null;
  }
}

function effectDuration(kind: ToolMode): number {
  switch (kind) {
    case "throw":
      return 1000;
    case "burn":
      return 1200;
    case "shoot":
      return 400;
    case "stab":
      return 500;
    case "rocket":
      return 1400;
    case "rail":
      return 500;
    case "emp":
      return 700;
    default:
      return 600;
  }
}
