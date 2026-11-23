import type {
  DamageMark,
  PaintSplat,
  BurnZone,
  ToolMode,
} from "@/types";

interface Props {
  marks: DamageMark[];
  splats: PaintSplat[];
  burns: BurnZone[];
  fireActive: boolean;
  width: number;
  height: number;
}

/** Renders all accumulated damage layers on a canvas overlay. */
export function DamageLayer({
  marks,
  splats,
  burns,
  fireActive,
  width,
  height,
}: Props) {
  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
    >
      {/* Burn / scorch zones */}
      {burns.map((b) => (
        <g key={`burn-${b.id}`}>
          <circle
            cx={b.x}
            cy={b.y}
            r={b.radius}
            fill="url(#burnGrad)"
            opacity={b.intensity}
          />
          <circle
            cx={b.x}
            cy={b.y}
            r={b.radius * 0.5}
            fill="#000"
            opacity={b.intensity * 0.8}
          />
        </g>
      ))}

      {/* Paint splats */}
      {splats.map((s) => (
        <g
          key={`splat-${s.id}`}
          transform={`translate(${s.x},${s.y}) rotate(${s.rotation}) scale(${s.scale})`}
        >
          <path
            d={splatPath(s.size)}
            fill={s.color}
            opacity={0.88}
            style={{ filter: "blur(0.5px)" }}
          />
          <circle cx={0} cy={0} r={s.size * 0.35} fill={s.color} />
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i / 6) * Math.PI * 2;
            const r = s.size * (0.7 + (i % 2) * 0.3);
            return (
              <circle
                key={i}
                cx={Math.cos(a) * r}
                cy={Math.sin(a) * r}
                r={s.size * (0.12 + (i % 3) * 0.06)}
                fill={s.color}
                opacity={0.8}
              />
            );
          })}
        </g>
      ))}

      {/* Weapon damage marks */}
      {marks.map((m) => (
        <DamageGlyph key={`mark-${m.id}`} mark={m} />
      ))}

      {/* Fire overlay */}
      {fireActive && <FireOverlay width={width} height={height} />}

      <defs>
        <radialGradient id="burnGrad">
          <stop offset="0%" stopColor="#1a0a02" />
          <stop offset="60%" stopColor="#3a1204" />
          <stop offset="100%" stopColor="#6a2008" stopOpacity="0.3" />
        </radialGradient>
        <radialGradient id="powderGrad">
          <stop offset="0%" stopColor="#3a2a18" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#3a2a18" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="scorchGrad">
          <stop offset="0%" stopColor="#1a0c04" stopOpacity="0.9" />
          <stop offset="55%" stopColor="#3a1c08" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#5a2c0c" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

function splatPath(size: number): string {
  const r = size;
  let d = "";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = r * (0.6 + Math.sin(i * 1.7) * 0.3);
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    d += i === 0 ? `M${x},${y}` : ` L${x},${y}`;
  }
  return d + " Z";
}

function DamageGlyph({ mark }: { mark: DamageMark }) {
  const { x, y, kind, scale, rotation } = mark;
  const t = `translate(${x},${y}) rotate(${rotation}) scale(${scale})`;

  switch (kind) {
    case "shoot": {
      // Realistic bullet hole: punched-through dark core, torn metal lips,
      // radial cracks, and a powder burn halo
      const seed = mark.id;
      const crackCount = 5 + (seed % 3);
      return (
        <g transform={t}>
          {/* Powder burn halo */}
          <circle r={20} fill="url(#powderGrad)" opacity={0.75} />
          {/* Radial cracks spreading from the hole */}
          {Array.from({ length: crackCount }).map((_, i) => {
            const a = (i / crackCount) * Math.PI * 2 + (seed * 0.9) % (Math.PI / 3);
            const len = 12 + ((seed * 7 + i * 13) % 14);
            const midA = a + 0.18;
            const midR = len * 0.55;
            return (
              <path
                key={i}
                d={`M ${Math.cos(a) * 4} ${Math.sin(a) * 4} L ${Math.cos(midA) * midR} ${Math.sin(midA) * midR} L ${Math.cos(a) * len} ${Math.sin(a) * len}`}
                stroke="#1a1008"
                strokeWidth={1.6}
                fill="none"
                opacity={0.85}
              />
            );
          })}
          {/* Torn bright metal lips around the punched hole */}
          <circle r={7.5} fill="#c8b8a0" opacity={0.35} />
          <circle r={6.5} fill="#e8d8c0" opacity={0.5} />
          {/* The hole itself — layered darkness */}
          <circle r={5.5} fill="#0a0604" />
          <circle r={4} fill="#000" />
          {/* Paper curl detail inside */}
          <circle r={2} cx={1} cy={-1} fill="#3a2010" opacity={0.6} />
        </g>
      );
    }
    case "throw": {
      // Grenade blast: gaping torn crater with charred, peeling edges
      const seed = mark.id;
      const teeth = 16;
      const rBase = 30 + (seed % 7);
      return (
        <g transform={t}>
          {/* Wide charred blast ring */}
          <circle r={rBase + 18} fill="url(#scorchGrad)" opacity={0.85} />
          {/* Crater silhouette — jagged torn paper */}
          <path
            d={
              Array.from({ length: teeth })
                .map((_, i) => {
                  const a = (i / teeth) * Math.PI * 2 + (seed % 5);
                  const r = rBase * (0.55 + ((seed * 11 + i * 17) % 40) / 100);
                  return `${i === 0 ? "M" : "L"} ${Math.cos(a) * r},${Math.sin(a) * r}`;
                })
                .join(" ") + " Z"
            }
            fill="#0d0805"
            opacity={0.95}
          />
          {/* Inner scorch layers */}
          <path
            d={
              Array.from({ length: teeth })
                .map((_, i) => {
                  const a = (i / teeth) * Math.PI * 2 + 0.3;
                  const r = rBase * 0.62 * (0.6 + ((seed * 7 + i * 23) % 35) / 100);
                  return `${i === 0 ? "M" : "L"} ${Math.cos(a) * r},${Math.sin(a) * r}`;
                })
                .join(" ") + " Z"
            }
            fill="#2a1408"
            opacity={0.8}
          />
          {/* Hot embers still glowing in the crater */}
          {Array.from({ length: 5 }).map((_, i) => (
            <circle
              key={i}
              cx={Math.cos(i * 2.3 + seed) * 8}
              cy={Math.sin(i * 1.7 + seed) * 8}
              r={1.5}
              fill="#ff6a20"
              opacity={0.5}
            />
          ))}
        </g>
      );
    }
    case "stab":
      return (
        <g transform={t}>
          <line
            x1={-30}
            y1={-4}
            x2={30}
            y2={4}
            stroke="#8a0000"
            strokeWidth={5}
            opacity={0.8}
          />
          <line
            x1={-20}
            y1={8}
            x2={24}
            y2={-6}
            stroke="#5a0000"
            strokeWidth={3}
            opacity={0.7}
          />
          <circle r={4} fill="#8a0000" opacity={0.7} />
        </g>
      );
    case "kick": {
      // Real kick: shoe sole bruise, torn paper gashes, and puncture holes
      const seed = mark.id;
      return (
        <g transform={t}>
          {/* Shoe sole impression */}
          <ellipse rx={30} ry={17} fill="#6a4a30" opacity={0.28} />
          <ellipse rx={26} ry={13} fill="#3a2010" opacity={0.3} />
          {/* Sole tread lines */}
          {[-16, -8, 0, 8, 16].map((dx) => (
            <line
              key={dx}
              x1={dx}
              y1={-10}
              x2={dx}
              y2={10}
              stroke="#1a0e06"
              strokeWidth={3}
              opacity={0.3}
            />
          ))}
          {/* Torn gashes where the paper split */}
          {Array.from({ length: 3 }).map((_, i) => {
            const a = -0.6 + i * 0.5 + (seed % 4) * 0.2;
            const len = 18 + ((seed * 5 + i * 11) % 14);
            return (
              <path
                key={`gash-${i}`}
                d={`M ${Math.cos(a) * 8} ${Math.sin(a) * 5} Q ${Math.cos(a) * len * 0.6} ${Math.sin(a) * len * 0.4 + 4} ${Math.cos(a) * len} ${Math.sin(a) * len}`}
                stroke="#0a0604"
                strokeWidth={3.5 - i * 0.6}
                fill="none"
                opacity={0.9}
                strokeLinecap="round"
              />
            );
          })}
          {/* Puncture holes where the heel dug in */}
          <circle cx={-14} cy={-3} r={3.2} fill="#000" opacity={0.85} />
          <circle cx={-14} cy={-3} r={5} fill="#0a0604" opacity={0.5} />
          <circle cx={13} cy={5} r={2.6} fill="#000" opacity={0.8} />
          <circle cx={13} cy={5} r={4} fill="#0a0604" opacity={0.45} />
        </g>
      );
    }
    case "spit":
      return (
        <g transform={t}>
          <ellipse rx={14} ry={10} fill="#c8e8a0" opacity={0.5} />
          <ellipse rx={8} ry={6} fill="#a8d080" opacity={0.6} />
          <circle r={3} cx={6} cy={-4} fill="#a8d080" opacity={0.7} />
        </g>
      );
    case "mosh":
      return (
        <g transform={t}>
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <ellipse
                key={i}
                cx={Math.cos(a) * 24}
                cy={Math.sin(a) * 24}
                rx={12}
                ry={8}
                fill="#8a0000"
                opacity={0.3}
              />
            );
          })}
          <circle r={18} fill="#5a0000" opacity={0.4} />
        </g>
      );
    case "rocket":
      return (
        <g transform={t}>
          <circle r={46} fill="#1a0a02" opacity={0.9} />
          <circle r={34} fill="#3a1204" opacity={0.8} />
          <circle r={20} fill="#000" opacity={0.9} />
          {Array.from({ length: 20 }).map((_, i) => {
            const a = (i / 20) * Math.PI * 2;
            const len = 30 + (i % 4) * 14;
            return (
              <line
                key={i}
                x1={Math.cos(a) * 20}
                y1={Math.sin(a) * 20}
                x2={Math.cos(a) * len}
                y2={Math.sin(a) * len}
                stroke="#000"
                strokeWidth={4}
                opacity={0.7}
              />
            );
          })}
        </g>
      );
    case "rail":
      return (
        <g transform={t}>
          <line x1={-50} y1={0} x2={50} y2={0} stroke="#000" strokeWidth={7} opacity={0.85} />
          <line x1={-50} y1={0} x2={50} y2={0} stroke="#4adfff" strokeWidth={2} opacity={0.5} />
          <circle r={10} fill="#000" opacity={0.8} />
        </g>
      );
    case "emp":
      return (
        <g transform={t}>
          <circle r={26} fill="#001a12" opacity={0.85} />
          <circle r={16} fill="#003a2a" opacity={0.7} />
          <circle r={8} fill="#00ff88" opacity={0.4} />
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <line
                key={i}
                x1={Math.cos(a) * 26}
                y1={Math.sin(a) * 26}
                x2={Math.cos(a) * 38}
                y2={Math.sin(a) * 38}
                stroke="#00ff88"
                strokeWidth={2}
                opacity={0.5}
              />
            );
          })}
        </g>
      );
    default:
      return null;
  }
}

function FireOverlay({ width, height }: { width: number; height: number }) {
  const flames = Array.from({ length: 18 });
  return (
    <g className="rage-fire-flicker">
      {flames.map((_, i) => {
        const x = (i / 18) * width + (Math.random() * 30 - 15);
        const h = 60 + Math.random() * 80;
        const w = 30 + Math.random() * 20;
        return (
          <g key={i} transform={`translate(${x},${height})`}>
            <path
              d={`M ${-w / 2},0 Q ${-w / 4},${-h * 0.6} 0,${-h} Q ${w / 4},${-h * 0.6} ${w / 2},0 Z`}
              fill="url(#flameGrad)"
              opacity={0.7}
            />
          </g>
        );
      })}
      <defs>
        <linearGradient id="flameGrad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ff3a00" />
          <stop offset="50%" stopColor="#ff8a00" />
          <stop offset="100%" stopColor="#ffd040" stopOpacity="0.6" />
        </linearGradient>
      </defs>
    </g>
  );
}
