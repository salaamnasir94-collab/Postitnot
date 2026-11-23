interface Props {
  active: boolean;
}

const SKIN_TONES = ["#f5d0b5", "#eab88f", "#d19b6a", "#a86f42", "#7a4a28", "#5a3520"];
const SHIRT_COLORS = ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6", "#1abc9c", "#e67e22", "#2c3e50"];

const MASKS = [
  "pumpkin", "ghost", "skull", "clown", "alien", "devil", "cat", "cyclops",
] as const;

type MaskKind = (typeof MASKS)[number];

/** An extremely animated, diverse crowd of masked avatars cheering you on. */
export function Crowd({ active }: Props) {
  if (!active) return null;

  const members = Array.from({ length: 14 });

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-20">
      {/* Back row (smaller, higher) */}
      <div className="absolute bottom-24 left-0 right-0 flex justify-around px-4 opacity-80">
        {members.slice(0, 7).map((_, i) => (
          <CrowdMember
            key={`back-${i}`}
            index={i}
            skin={SKIN_TONES[i % SKIN_TONES.length]}
            shirt={SHIRT_COLORS[i % SHIRT_COLORS.length]}
            mask={MASKS[i % MASKS.length]}
            scale={0.65}
            delay={i * 0.13}
          />
        ))}
      </div>
      {/* Front row (bigger, lower) */}
      <div className="absolute bottom-4 left-0 right-0 flex justify-around px-2">
        {members.slice(7).map((_, i) => (
          <CrowdMember
            key={`front-${i}`}
            index={i + 7}
            skin={SKIN_TONES[(i + 3) % SKIN_TONES.length]}
            shirt={SHIRT_COLORS[(i + 5) % SHIRT_COLORS.length]}
            mask={MASKS[(i + 4) % MASKS.length]}
            scale={0.9}
            delay={i * 0.17}
          />
        ))}
      </div>
    </div>
  );
}

function CrowdMember({
  index,
  skin,
  shirt,
  mask,
  scale,
  delay,
}: {
  index: number;
  skin: string;
  shirt: string;
  mask: MaskKind;
  scale: number;
  delay: number;
}) {
  // Vary the cheer animation per member
  const animClass =
    index % 3 === 0
      ? "crowd-jump"
      : index % 3 === 1
        ? "crowd-wave"
        : "crowd-bounce";

  return (
    <div
      className={animClass}
      style={{
        animationDelay: `${delay}s`,
        transform: `scale(${scale})`,
        transformOrigin: "bottom center",
      }}
    >
      <svg viewBox="0 0 60 100" width="52" height="87">
        {/* Body/shirt */}
        <rect x="18" y="42" width="24" height="34" rx="8" fill={shirt} />
        {/* Raised cheering arms */}
        <line x1="20" y1="48" x2="6" y2="26" stroke={shirt} strokeWidth="6" strokeLinecap="round" className="crowd-arm-left" style={{ animationDelay: `${delay}s` }} />
        <line x1="40" y1="48" x2="54" y2="26" stroke={shirt} strokeWidth="6" strokeLinecap="round" className="crowd-arm-right" style={{ animationDelay: `${delay + 0.1}s` }} />
        {/* Head */}
        <circle cx="30" cy="28" r="13" fill={skin} />
        {/* Mask over face */}
        <Mask kind={mask} />
        {/* Legs */}
        <line x1="24" y1="76" x2="22" y2="96" stroke="#2c3e50" strokeWidth="5" strokeLinecap="round" />
        <line x1="36" y1="76" x2="38" y2="96" stroke="#2c3e50" strokeWidth="5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function Mask({ kind }: { kind: MaskKind }) {
  switch (kind) {
    case "pumpkin":
      return (
        <g>
          <circle cx="30" cy="28" r="12" fill="#ff8c00" />
          <path d="M 26 20 L 30 14 L 34 20 Z" fill="#2d7a2d" />
          <path d="M 24 26 L 28 30 L 24 30 Z" fill="#000" />
          <path d="M 36 26 L 32 30 L 36 30 Z" fill="#000" />
          <path d="M 24 34 Q 30 40 36 34 L 34 37 L 26 37 Z" fill="#000" />
        </g>
      );
    case "ghost":
      return (
        <g>
          <circle cx="30" cy="27" r="12" fill="#f8f8ff" />
          <ellipse cx="26" cy="26" rx="2.5" ry="3.5" fill="#000" />
          <ellipse cx="34" cy="26" rx="2.5" ry="3.5" fill="#000" />
          <ellipse cx="30" cy="33" rx="3.5" ry="2.5" fill="#000" />
        </g>
      );
    case "skull":
      return (
        <g>
          <circle cx="30" cy="27" r="12" fill="#f0f0e8" />
          <circle cx="25.5" cy="25" r="3.2" fill="#000" />
          <circle cx="34.5" cy="25" r="3.2" fill="#000" />
          <path d="M 27 33 L 33 33" stroke="#000" strokeWidth="1.4" />
          <path d="M 28 33 L 28 36 M 30 33 L 30 36.5 M 32 33 L 32 36" stroke="#000" strokeWidth="1.2" />
        </g>
      );
    case "clown":
      return (
        <g>
          <circle cx="30" cy="27" r="12" fill="#fdf5e6" />
          <circle cx="23" cy="24" r="4" fill="#e74c3c" />
          <circle cx="37" cy="24" r="4" fill="#e74c3c" />
          <circle cx="27" cy="25" r="1.8" fill="#000" />
          <circle cx="33" cy="25" r="1.8" fill="#000" />
          <circle cx="30" cy="32" r="4" fill="#e74c3c" />
          <path d="M 24 34 Q 30 40 36 34" stroke="#000" strokeWidth="1.5" fill="none" />
        </g>
      );
    case "alien":
      return (
        <g>
          <ellipse cx="30" cy="28" rx="10" ry="13" fill="#7ed957" />
          <ellipse cx="25" cy="25" rx="4" ry="6" transform="rotate(-20 25 25)" fill="#000" />
          <ellipse cx="35" cy="25" rx="4" ry="6" transform="rotate(20 35 25)" fill="#000" />
        </g>
      );
    case "devil":
      return (
        <g>
          <circle cx="30" cy="27" r="12" fill="#c0392b" />
          <path d="M 21 18 L 18 10 L 25 14 Z" fill="#c0392b" />
          <path d="M 39 18 L 42 10 L 35 14 Z" fill="#c0392b" />
          <ellipse cx="26" cy="26" rx="2" ry="3" fill="#000" />
          <ellipse cx="34" cy="26" rx="2" ry="3" fill="#000" />
          <path d="M 25 33 Q 30 38 35 33" stroke="#000" strokeWidth="1.5" fill="none" />
        </g>
      );
    case "cat":
      return (
        <g>
          <circle cx="30" cy="27" r="12" fill="#f5c542" />
          <path d="M 20 18 L 18 6 L 27 13 Z" fill="#f5c542" />
          <path d="M 40 18 L 42 6 L 33 13 Z" fill="#f5c542" />
          <path d="M 25 25 L 29 27 L 25 29 Z" fill="#000" />
          <path d="M 35 25 L 31 27 L 35 29 Z" fill="#000" />
          <path d="M 28 33 Q 30 35 32 33" stroke="#000" strokeWidth="1.5" fill="none" />
          <line x1="18" y1="28" x2="24" y2="28" stroke="#000" strokeWidth="1" />
          <line x1="42" y1="28" x2="36" y2="28" stroke="#000" strokeWidth="1" />
        </g>
      );
    case "cyclops":
      return (
        <g>
          <circle cx="30" cy="27" r="12" fill="#8e44ad" />
          <circle cx="30" cy="26" r="5" fill="#fff" />
          <circle cx="30" cy="26" r="2.2" fill="#000" />
          <path d="M 25 34 Q 30 37 35 34" stroke="#000" strokeWidth="1.5" fill="none" />
        </g>
      );
  }
}
