import { useEffect, useState } from "react";
import type { ToolMode, WeaponId } from "@/types";

interface Props {
  mode: ToolMode;
  /** Fires whenever the user attacks; key on a counter to retrigger. */
  trigger: number;
  /** Exact weapon so guns look different (glock / shotgun / uzi). */
  weaponId?: WeaponId;
  /** Impact point in the post-stage, so the bullet can fly to it. */
  target?: { x: number; y: number } | null;
  /** Stage size so the projectile can fly across the whole post. */
  stage?: { width: number; height: number };
}

/**
 * The actual weapon, held at the bottom of the screen, firing at the post.
 * Guns point straight forward (toward the post) and eject a visible bullet
 * that races from the muzzle to the exact point the user tapped. Each
 * trigger draws the weapon with muzzle flash / recoil, then the bullet
 * streak, then impact.
 */
export function WeaponSprite({ mode, trigger, weaponId, target, stage }: Props) {
  const [shot, setShot] = useState<{
    id: number;
    phase: "fire" | "fade";
    target: { x: number; y: number } | null;
  } | null>(null);

  useEffect(() => {
    if (trigger === 0) return;
    setShot({ id: trigger, phase: "fire", target: target ?? null });
    const t1 = setTimeout(() => setShot((s) => (s ? { ...s, phase: "fade" } : null)), 320);
    const t2 = setTimeout(() => setShot(null), 700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [trigger]);

  const w = stage?.width ?? 440;
  const h = stage?.height ?? 560;
  // Muzzle sits at the bottom-center of the stage
  const muzzle = { x: w / 2, y: h - 8 };

  // Guns (glock / shotgun / uzi) stay mounted and fired by a gloved hand.
  const isHeldGun = mode === "shoot";

  if (!isHeldGun && !shot) return null;

  const firing = shot?.phase === "fire";
  const aim = shot?.target ?? { x: w / 2, y: h * 0.28 };
  const angleTo = (pt: { x: number; y: number }) =>
    (Math.atan2(pt.y - muzzle.y, pt.x - muzzle.x) * 180) / Math.PI;
  // The gun stays dead-straight at the post; only the bullet tracks the tap.
  const gunAngle = isHeldGun ? angleTo({ x: w / 2, y: h * 0.28 }) : angleTo(aim);
  const bulletAngle = angleTo(aim);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible">
      <div
        className={`absolute bottom-0 left-1/2 ${
          !isHeldGun ? "transition-transform duration-200" : ""
        } ${!isHeldGun && firing ? "weapon-recoil" : ""}`}
        style={{ transform: `translateX(-50%) rotate(${gunAngle}deg)`, transformOrigin: "50% 100%" }}
      >
        <div className={isHeldGun && firing ? "gun-kickback" : ""}>
          <WeaponBody mode={mode} weaponId={weaponId} firing={firing} />
        </div>
      </div>
      {firing && (
        <FlyingBullet
          mode={mode}
          from={muzzle}
          to={shot!.target ?? aim}
          stage={{ width: w, height: h }}
          angle={bulletAngle}
        />
      )}
    </div>
  );
}

function WeaponBody({
  mode,
  weaponId,
  firing,
}: {
  mode: ToolMode;
  weaponId?: WeaponId;
  firing: boolean;
}) {
  switch (mode) {
    case "shoot":
      if (weaponId === "shotgun") return <BigShotgun firing={firing} />;
      if (weaponId === "uzi") return <Uzi firing={firing} />;
      return <Glock19 firing={firing} />;
    case "rail":
      return <Railgun firing={firing} />;
    case "rocket":
      return <RocketLauncher firing={firing} />;
    case "gasoline-can":
      return <GasolineCan firing={firing} />;
    case "burn":
      return <Molotov firing={firing} />;
    case "emp":
      return <EmpGrenade firing={firing} />;
    case "stab":
      return <SwordSwing firing={firing} />;
    case "throw":
      return <PinnedGrenade firing={firing} />;
    default:
      return null;
  }
}

/* ---------- Weapon bodies (SVG, all pointing UP toward the post) ---------- */

function MuzzleFlash({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} className="weapon-flash">
      <path d="M0,0 L14,-7 L8,0 L14,7 Z" fill="#fff7ae" />
      <path d="M0,0 L20,-11 L11,0 L20,11 Z" fill="#ffb340" opacity="0.85" />
      <circle cx="3" cy="0" r="5" fill="#fff" opacity="0.9" />
    </g>
  );
}

/* ---------- Kickback animation wrapper ---------- */

/** Pushes the gun straight back along the barrel on fire (no sideways tilt). */
function Kickback({
  firing,
  amount,
  children,
}: {
  firing: boolean;
  amount: number;
  children: React.ReactNode;
}) {
  return (
    <g
      style={{
        transform: firing ? `translate(${-amount * 0.5}px, 0px)` : "translate(0, 0)",
        transition: firing ? "transform 60ms ease-out" : "transform 260ms ease-out",
      }}
    >
      {children}
    </g>
  );
}

/** Swing animation for melee weapons. */
function Swing({
  firing,
  children,
}: {
  firing: boolean;
  children: React.ReactNode;
}) {
  return (
    <g
      style={{
        transformOrigin: "20% 90%",
        transform: firing ? "rotate(-52deg)" : "rotate(18deg)",
        transition: firing ? "transform 70ms ease-in" : "transform 300ms ease-out",
      }}
    >
      {children}
    </g>
  );
}

/* ---------- Realistic firearms, muzzle pointed UP ---------- */

/** Black leather gloved fist gripping the gun, thumb wrapped over.
 *  Native coords face +x (toward the muzzle); the whole gun is rotated 90°. */
function GlovedFist({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      {/* Forearm / cuff extending back away from the muzzle */}
      <rect x="-30" y="-8" width="26" height="16" rx="7" fill="#181a1f" />
      <path d="M-4 -8 L-20 -8 L-18 8 L-4 8 Z" fill="#1c1f25" />
      {/* Back of hand + knuckle mass */}
      <rect x="-6" y="-11" width="18" height="22" rx="8" fill="#1f2126" />
      {/* Index + middle fingers wrapping over the front of the grip */}
      <g fill="#131519">
        <rect x="8" y="-10" width="8" height="9" rx="3.5" />
        <rect x="8" y="2" width="8" height="9" rx="3.5" />
      </g>
      {/* Thumb crossing the back of the grip */}
      <path d="M-2 -11 Q6 -17 13 -12 Q12 -8 6 -6 Q2 -5 -2 -6 Z" fill="#15171c" />
      {/* Leather shine + finger seams */}
      <rect x="-3" y="-7" width="11" height="4" rx="2" fill="#41454e" opacity="0.55" />
      <path d="M10 -1 V4 M12 -1 V4" stroke="#0b0c0f" strokeWidth="1" />
      <path d="M-26 -2 L-6 -2 M-24 2 L-6 2" stroke="#0e1013" strokeWidth="1.2" opacity="0.8" />
    </g>
  );
}

/** Black Glock 19: polymer frame, blocky slide, compact 9mm. */
function Glock19({ firing }: { firing: boolean }) {
  return (
    <svg width="70" height="100" viewBox="0 0 70 100" style={{ transform: "rotate(90deg) translateY(-8px)" }}>
      <defs>
        <linearGradient id="g19-slide" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#363b42" />
          <stop offset="45%" stopColor="#1b1e23" />
          <stop offset="100%" stopColor="#0c0e11" />
        </linearGradient>
        <linearGradient id="g19-frame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#292d33" />
          <stop offset="100%" stopColor="#101216" />
        </linearGradient>
      </defs>
      <Kickback firing={firing} amount={6}>
        {/* Slide — blocky top, matte polymer */}
        <rect x="14" y="20" width="58" height="13" rx="2.5" fill="url(#g19-slide)" />
        <rect x="14" y="20" width="58" height="3.2" rx="1.5" fill="#4c525b" opacity="0.6" />
        {/* Rear cocking serrations */}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <line key={i} x1={24 + i * 3} y1={22.5} x2={24 + i * 3} y2={31.5} stroke="#07080a" strokeWidth="1.2" />
        ))}
        {/* Ejection port */}
        <rect x="44" y="23" width="14" height="7.5" rx="1.5" fill="#08090b" />
        {/* Front + rear sights */}
        <rect x="66" y="16" width="5" height="3" rx="1" fill="#0a0b0d" />
        <rect x="66" y="15.4" width="2" height="1" rx="0.5" fill="#9fa6ad" />
        <rect x="19" y="16" width="6" height="3.5" rx="1" fill="#0a0b0d" />
        {/* Recoil spring guide + muzzle crown */}
        <rect x="70" y="22.5" width="4" height="7" rx="1.5" fill="#07080a" />
        <circle cx="71.5" cy="26" r="2.1" fill="#08090b" />
        {/* Frame — dust cover + accessory rail */}
        <path d="M14 33 L70 33 L70 38 Q62 40 56 40 L50 40 Q46 46 40 46 Q34 46 32 40 L14 40 Z" fill="url(#g19-frame)" />
        {/* Rail notches */}
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={56 + i * 3} y1={34.5} x2={56 + i * 3} y2={36.5} stroke="#050607" strokeWidth="1" />
        ))}
        {/* Grip, raked back */}
        <path d="M14 36 L30 36 L26 62 Q25 66 20 66 L12 66 Q9 66 10 61 Z" fill="#111316" />
        {/* Grip stippling */}
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1={12} y1={44 + i * 5} x2={27} y2={43 + i * 5} stroke="#07080a" strokeWidth="1.6" />
        ))}
        {/* Trigger guard + trigger */}
        <path d="M40 40 L54 40 Q54 45 50 45 Q46 45 42 40 Z" fill="#0a0b0d" />
        <path d="M47 41 Q49 43.5 46.5 44.5" stroke="#6a7078" strokeWidth="1.4" fill="none" />
        {/* Slide stop + takedown pin */}
        <circle cx="34" cy="38.5" r="1.4" fill="#5a5f66" />
        <circle cx="46" cy="38.5" r="1.4" fill="#5a5f66" />
        {/* Magazine base plate */}
        <rect x="11" y="65" width="15" height="3" rx="1" fill="#08090b" />
        <GlovedFist x={21} y={51} scale={1.6} />
        {firing && <MuzzleFlash x={76} y={26} scale={0.9} />}
      </Kickback>
    </svg>
  );
}

/** Black Uzi: boxy stamped receiver, folding stock, fat magazine. */
function Uzi({ firing }: { firing: boolean }) {
  return (
    <svg width="76" height="150" viewBox="0 0 76 150" style={{ transform: "rotate(90deg) translateY(-8px)" }}>
      <defs>
        <linearGradient id="uzi-rec" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2c3138" />
          <stop offset="100%" stopColor="#111317" />
        </linearGradient>
        <linearGradient id="uzi-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#43484f" />
          <stop offset="100%" stopColor="#1a1d22" />
        </linearGradient>
      </defs>
      <Kickback firing={firing} amount={5}>
        {/* Stamped steel receiver */}
        <rect x="48" y="22" width="52" height="16" rx="2.5" fill="url(#uzi-rec)" />
        <rect x="48" y="22" width="52" height="4" rx="2.5" fill="#373c43" opacity="0.7" />
        <line x1="50" y1="30" x2="98" y2="30" stroke="#0b0d0f" strokeWidth="1.2" />
        {/* Charging slot */}
        <rect x="52" y="24.5" width="14" height="3" rx="1.5" fill="#08090b" />
        {/* Barrel + cooling shroud holes */}
        <rect x="100" y="26" width="20" height="6.5" rx="2" fill="url(#uzi-bar)" stroke="#060708" strokeWidth="0.8" />
        {[108, 113, 118].map((bx) => (
          <circle key={bx} cx={bx} cy="29.2" r="1.7" fill="#07080a" />
        ))}
        <circle cx="116" cy="29" r="3.6" fill="#090a0c" />
        <circle cx="116" cy="29" r="2" fill="#050606" />
        {/* Front & rear sights */}
        <path d="M100 19 L104 19 L103.4 23 L100.6 23 Z" fill="#0b0d0f" />
        <circle cx="102" cy="19.4" r="0.9" fill="#c9ced4" />
        <rect x="58" y="18.5" width="7" height="3.5" rx="1" fill="#0b0d0f" />
        {/* Grip — fat box magazine */}
        <path d="M56 38 L74 38 L71 66 Q70.5 70 65 70 L60 70 Q55 70 55.5 64 Z" fill="#131519" />
        <rect x="60" y="64" width="11" height="11" rx="1.5" fill="#0e1013" />
        <line x1="62" y1="67" x2="69" y2="67" stroke="#26292e" strokeWidth="1" />
        <path d="M78 38 Q80 44 85 44" stroke="#060708" strokeWidth="2.3" fill="none" />
        <rect x="79" y="42" width="7" height="4" rx="1.5" fill="#090a0c" />
        {/* Folding stock (collapsed, along the side) */}
        <path d="M48 26 L34 26 L34 42 M34 26 L26 24" stroke="#2c3036" strokeWidth="3" fill="none" />
        <rect x="23" y="21" width="8" height="7" rx="2" fill="#1c1f23" />
        <circle cx="27" cy="24.5" r="0.8" fill="#4c525b" />
        <path d="M34 34 L48 34" stroke="#1c1f23" strokeWidth="1.4" />
        <GlovedFist x={64} y={54} scale={1.7} />
        {firing && <MuzzleFlash x={120} y={29} scale={1.1} />}
      </Kickback>
    </svg>
  );
}

/** Big silver & black 12-gauge: chrome receiver, black furniture, shell carrier. */
function BigShotgun({ firing }: { firing: boolean }) {
  return (
    <svg width="74" height="210" viewBox="0 0 74 210" style={{ transform: "rotate(90deg) translateY(-10px)" }}>
      <defs>
        <linearGradient id="sg-rec" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e6eaef" />
          <stop offset="50%" stopColor="#aeb5bd" />
          <stop offset="100%" stopColor="#7a818a" />
        </linearGradient>
        <linearGradient id="sg-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3a3f46" />
          <stop offset="100%" stopColor="#17191d" />
        </linearGradient>
      </defs>
      <Kickback firing={firing} amount={9}>
        {/* Chrome receiver */}
        <rect x="62" y="24" width="58" height="15" rx="2.5" fill="url(#sg-rec)" />
        <rect x="62" y="24" width="58" height="3.6" rx="1.5" fill="#f5f8fb" opacity="0.75" />
        <rect x="62" y="35.5" width="58" height="3.5" rx="1.5" fill="#6d747c" />
        {/* Ejection port */}
        <rect x="96" y="27" width="13" height="6.5" rx="1.5" fill="#17191d" />
        {/* Charging handle */}
        <rect x="106" y="25" width="4" height="3" rx="1" fill="#c8ced5" />
        {/* Barrel + ribbed vent */}
        <rect x="120" y="25" width="62" height="6" rx="2" fill="url(#sg-bar)" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={126 + i * 8} y1={27} x2={126 + i * 8} y2={29.5} stroke="#08090b" strokeWidth="1.3" />
        ))}
        <rect x="120" y="33.5" width="56" height="4.6" rx="1.8" fill="#22252a" />
        {/* Front bead sight */}
        <circle cx="180" cy="22.5" r="1.8" fill="#e8c84a" />
        <rect x="178" y="24.2" width="3" height="2.6" rx="1" fill="#0c0d0f" />
        {/* Pump forend with wood-ish texture + shell slots */}
        <rect x="128" y="31" width="28" height="9" rx="3" fill="#26292e" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1={130 + i * 4.4} y1="32.5" x2={130 + i * 4.4} y2="38.5" stroke="#101216" strokeWidth="1.5" />
        ))}
        {/* Stock — dark synthetic with cheek pad shine */}
        <path d="M10 26 L62 26 L62 39 L14 44 Q6 42 10 26 Z" fill="#1c1f23" />
        <path d="M14 30 L58 28" stroke="#3f444c" strokeWidth="1.6" />
        <path d="M18 28 Q26 32 44 33 Q28 36 18 35 Z" fill="#2a2f36" opacity="0.6" />
        {/* Recoil pad */}
        <rect x="8" y="27" width="5" height="15" rx="2" fill="#6b7178" />
        <rect x="8" y="28" width="3" height="13" rx="1.5" fill="#4a4f55" />
        {/* Trigger guard + trigger */}
        <path d="M64 39 L78 39 L74 58 Q73 62 68 61 L62 58 Q60 56 61 50 Z" fill="#1c1f23" />
        <path d="M72 39 Q74 44 78 44" stroke="#d4d9de" strokeWidth="1.6" fill="none" />
        <GlovedFist x={70} y={49} scale={1.25} />
        {/* Butt-shell carrier */}
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x="70" y={44 + i * 5.5} width="16" height="4" rx="1.5" fill="#b03a2e" />
            <rect x={82} y={44 + i * 5.5} width="4" height="4" rx="1" fill="#c8a44a" />
          </g>
        ))}
        {firing && <MuzzleFlash x={184} y={28} scale={1.9} />}
      </Kickback>
    </svg>
  );
}

/* ---------- Smash Room melee tools ---------- */

export type MeleeToolId = "bat-wood" | "bat-aluminum" | "bat-steel" | "sledgehammer";

/** One animated swing of a bat or the sledgehammer, used in the Smash Room. */
export function MeleeSwing({ tool }: { tool: MeleeToolId }) {
  const [firing, setFiring] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setFiring(false), 120);
    return () => clearTimeout(t);
  }, []);
  if (tool === "sledgehammer") return <Sledgehammer firing={firing} />;
  return <Bat variant={tool} firing={firing} />;
}

/** Baseball bats — wood grain, aluminum alloy, cold steel. */
function Bat({ variant, firing }: { variant: MeleeToolId; firing: boolean }) {
  const wood = variant === "bat-wood";
  const steel = variant === "bat-steel";
  const body = wood ? "#8a5a2a" : steel ? "#9aa2ad" : "#c8ccd2";
  const shade = wood ? "#6a4018" : steel ? "#6e7680" : "#9aa0a8";
  const highlight = wood ? "#a8743c" : steel ? "#c2c8d0" : "#eef1f4";
  const tape = wood ? "#3a2410" : "#1c1f23";
  return (
    <svg width="190" height="90" viewBox="0 0 190 90">
      <Swing firing={firing}>
        <path
          d="M28 30 L150 24 Q166 23 166 33 Q166 43 150 44 L28 46 Q20 45 20 38 Q20 31 28 30 Z"
          fill={body}
        />
        <path d="M30 33 L148 27.5" stroke={highlight} strokeWidth="2.4" opacity="0.7" />
        <path d="M30 43 L148 40.5" stroke={shade} strokeWidth="2" opacity="0.6" />
        {wood && (
          <g stroke="#6a4018" strokeWidth="1" opacity="0.5">
            <path d="M70 28 q 2,9 0,17" fill="none" />
            <path d="M100 27 q 2,9 0,18" fill="none" />
            <path d="M130 26 q 2,9 0,18" fill="none" />
          </g>
        )}
        {variant === "bat-aluminum" && (
          <g stroke="#9aa0a8" strokeWidth="1.4">
            <line x1="140" y1="25" x2="140" y2="44" />
            <line x1="146" y1="24.5" x2="146" y2="44" />
          </g>
        )}
        <ellipse cx="163" cy="33.5" rx="4" ry="10" fill={shade} />
        <path d="M28 30 L14 32 L14 44 L28 46 Z" fill={body} />
        <rect x="8" y="31" width="10" height="14" rx="3" fill={tape} />
        <line x1="10" y1="34.5" x2="16" y2="34.5" stroke="#000" strokeWidth="1" opacity="0.6" />
        <line x1="10" y1="38" x2="16" y2="38" stroke="#000" strokeWidth="1" opacity="0.6" />
        <line x1="10" y1="41.5" x2="16" y2="41.5" stroke="#000" strokeWidth="1" opacity="0.6" />
        {firing && (
          <g className="weapon-flash" transform="translate(176,20)">
            <path d="M0,0 L14,-9 L7,0 L16,6 Z" fill="#fff7ae" opacity="0.9" />
            <path d="M-6,-8 L2,-14 M-8,2 L-16,4 M-6,10 L-12,16" stroke="#fff7ae" strokeWidth="2" opacity="0.8" />
          </g>
        )}
      </Swing>
    </svg>
  );
}

/** Sledgehammer: long hickory handle, massive forged steel head. */
function Sledgehammer({ firing }: { firing: boolean }) {
  return (
    <svg width="200" height="100" viewBox="0 0 200 100">
      <Swing firing={firing}>
        <path d="M10 44 L120 40 L120 52 L10 56 Q6 50 10 44 Z" fill="#a87838" />
        <path d="M14 47 L116 44" stroke="#8a5a20" strokeWidth="2" opacity="0.7" />
        <rect x="10" y="43" width="16" height="14" rx="3" fill="#1c1f23" />
        <rect x="118" y="30" width="26" height="32" rx="4" fill="#7e848d" />
        <rect x="118" y="30" width="26" height="8" rx="4" fill="#aab0b8" />
        <rect x="118" y="54" width="26" height="8" rx="4" fill="#565b63" />
        <rect x="142" y="27" width="10" height="38" rx="3" fill="#9aa2ad" />
        <rect x="110" y="27" width="10" height="38" rx="3" fill="#9aa2ad" />
        <rect x="144" y="30" width="6" height="32" rx="2" fill="#c2c8d0" opacity="0.8" />
        <line x1="126" y1="34" x2="126" y2="58" stroke="#565b63" strokeWidth="1.6" />
        <line x1="134" y1="34" x2="134" y2="58" stroke="#565b63" strokeWidth="1.6" />
        {firing && (
          <g className="weapon-flash" transform="translate(158,46)">
            <path d="M0,0 L16,-10 L8,0 L18,7 Z" fill="#fff7ae" opacity="0.9" />
            <path d="M-4,-12 L4,-20 M-10,0 L-20,0 M-4,12 L-10,20" stroke="#fff7ae" strokeWidth="2.4" opacity="0.85" />
          </g>
        )}
      </Swing>
    </svg>
  );
}

/* ---------- Other weapons ---------- */

function Railgun({ firing }: { firing: boolean }) {
  return (
    <svg width="60" height="120" viewBox="0 0 60 120" style={{ transform: "rotate(90deg) translateY(-6px)" }}>
      <Kickback firing={firing} amount={5}>
        <rect x="8" y="20" width="80" height="9" rx="2" fill="#3d4a5c" />
        <rect x="8" y="14" width="80" height="6" rx="2" fill="#5a6d84" />
        <rect x="12" y="29" width="22" height="22" rx="3" fill="#2a3340" transform="rotate(-10 23 40)" />
        <circle cx="86" cy="22" r="6" fill="#4adfff" opacity={firing ? 1 : 0.4} className={firing ? "weapon-glow" : ""} />
        {firing && <MuzzleFlash x={92} y={20} scale={1.1} />}
      </Kickback>
    </svg>
  );
}

function RocketLauncher({ firing }: { firing: boolean }) {
  return (
    <svg width="60" height="130" viewBox="0 0 60 130" style={{ transform: "rotate(90deg) translateY(-6px)" }}>
      <Kickback firing={firing} amount={3}>
        <rect x="6" y="20" width="95" height="16" rx="7" fill="#4a5238" />
        <rect x="98" y="17" width="14" height="22" rx="3" fill="#3a4030" />
        <rect x="30" y="14" width="26" height="6" rx="2" fill="#3a4030" />
        <rect x="22" y="34" width="16" height="18" rx="3" fill="#3a4030" transform="rotate(-15 30 43)" />
        {firing && <MuzzleFlash x={112} y={28} scale={1.6} />}
      </Kickback>
    </svg>
  );
}

function GasolineCan({ firing }: { firing: boolean }) {
  return (
    <svg width="80" height="80" viewBox="0 0 80 80">
      <g transform={firing ? "rotate(-28 40 44)" : "rotate(0 40 44)"} className={firing ? "weapon-recoil" : ""}>
        <rect x="18" y="30" width="44" height="36" rx="6" fill="#c0392b" />
        <rect x="18" y="30" width="44" height="36" rx="6" fill="#000" opacity="0.12" />
        <rect x="24" y="40" width="32" height="14" rx="3" fill="#e8d8a0" />
        <text x="40" y="51" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#8a2020">GAS</text>
        <rect x="58" y="34" width="12" height="7" rx="2" fill="#8a2020" />
      </g>
      {firing && (
        <g className="weapon-flash">
          <path d="M66,38 Q78,42 84,52" stroke="#c8b06a" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** Molotov: glass bottle, rag stopper, and a living flame burning on top. */
function Molotov({ firing }: { firing: boolean }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setT((v) => v + 1), 80);
    return () => clearInterval(iv);
  }, []);
  const flick = Math.sin(t * 1.1);
  return (
    <svg width="70" height="90" viewBox="0 0 70 90">
      <g className={firing ? "weapon-recoil" : ""}>
        {/* Bottle body */}
        <rect x="26" y="30" width="18" height="42" rx="8" fill="#5a3a12" opacity="0.5" />
        <rect x="26" y="30" width="18" height="42" rx="8" fill="#7a5a30" opacity="0.85" />
        <rect x="28" y="34" width="3.5" height="34" rx="1.75" fill="#ffd8a8" opacity="0.35" />
        {/* Rag stopper stuffed in the neck */}
        <path d="M29 30 Q35 22 41 30 L41 36 L29 36 Z" fill="#c8b89a" />
        <path d="M30 30 L33 24 M35 29 L36 23 M39 30 L40 25" stroke="#a89070" strokeWidth="1.2" />
        {/* Rag wick sticking out */}
        <rect x="32.5" y="16" width="5" height="10" rx="2" fill="#b8a888" />
        {/* Living flame burning on top */}
        <g className="weapon-flash">
          <ellipse cx="35" cy={11 + flick * 1.2} rx={5.5 + flick * 1.2} ry={9 + flick * 1.8} fill="#ff5a00" opacity="0.85" />
          <ellipse cx="35" cy={12 + flick} rx={3.2 + flick * 0.6} ry={5.5 + flick * 1} fill="#ffaa20" opacity="0.9" />
          <ellipse cx="35" cy={13.5} rx={1.8} ry={3} fill="#ffe890" />
        </g>
        {/* Heat shimmer above the flame */}
        <circle cx="35" cy="4" r={3 + flick} fill="#ff8a20" opacity={0.15 + flick * 0.08} />
      </g>
    </svg>
  );
}

function EmpGrenade({ firing }: { firing: boolean }) {
  return (
    <svg width="70" height="80" viewBox="0 0 70 80">
      <g className={firing ? "weapon-recoil" : ""}>
        <ellipse cx="35" cy="46" rx="16" ry="20" fill="#3d4a5c" />
        <rect x="30" y="22" width="10" height="10" rx="2" fill="#5a6d84" />
        {firing && (
          <g className="weapon-flash">
            <circle cx="35" cy="30" r="9" fill="#4adfff" opacity="0.8" />
            <path d="M26,30 L20,26 M26,34 L20,38 M44,30 L50,26 M44,34 L50,38" stroke="#4adfff" strokeWidth="2" />
          </g>
        )}
      </g>
    </svg>
  );
}

function SwordSwing({ firing }: { firing: boolean }) {
  return (
    <svg width="150" height="80" viewBox="0 0 150 80">
      <Swing firing={firing}>
        <path d="M44 36 L128 30 L140 38 L128 46 L44 44 Z" fill="#c8ccd4" />
        <path d="M46 38 L126 33.5 L138 38 L126 42.5 L46 41 Z" fill="#f0f2f6" />
        <line x1="50" y1="40" x2="120" y2="38" stroke="#9aa0a8" strokeWidth="1.4" />
        <rect x="36" y="30" width="8" height="20" rx="2" fill="#8a6d1e" />
        <rect x="16" y="36" width="20" height="8" rx="3" fill="#3a2a14" />
        <circle cx="13" cy="40" r="5" fill="#d4af37" />
        {firing && (
          <g className="weapon-flash" transform="translate(148,38)">
            <path d="M0,0 L12,-8 L6,0 L14,5 Z" fill="#fff7ae" opacity="0.9" />
          </g>
        )}
      </Swing>
    </svg>
  );
}

/** Grenade with a real pin — the pin yanks free with the lever flying on throw. */
function PinnedGrenade({ firing }: { firing: boolean }) {
  return (
    <svg width="80" height="90" viewBox="0 0 80 90">
      <g className={firing ? "weapon-recoil" : ""}>
        {/* Body — segmented cast-iron pineapple */}
        <ellipse cx="38" cy="52" rx="16" ry="20" fill="#3a4a35" />
        <ellipse cx="34" cy="46" rx="6" ry="9" fill="#4a5a42" opacity="0.7" />
        {/* Horizontal segments */}
        <path d="M23 48 Q38 54 53 48" stroke="#2a3a26" strokeWidth="1.4" fill="none" />
        <path d="M24 58 Q38 64 52 58" stroke="#2a3a26" strokeWidth="1.4" fill="none" />
        <path d="M28 38 Q38 42 48 38" stroke="#2a3a26" strokeWidth="1.2" fill="none" />
        {/* Fuse well + striker lever */}
        <rect x="33" y="28" width="10" height="9" rx="2" fill="#54654d" />
        <path
          d="M43 32 Q56 28 58 38 Q58 44 52 44"
          stroke="#8a9a7a"
          strokeWidth="2.5"
          fill="none"
          style={
            firing
              ? { transform: "rotate(50deg)", transformOrigin: "43px 32px", transition: "transform 100ms ease-out" }
              : { transition: "transform 200ms ease-in" }
          }
        />
        {/* Pull ring + pin — yanks free on fire */}
        <g
          style={
            firing
              ? { transform: "translate(16px,-14px) rotate(30deg)", opacity: 0, transition: "all 120ms ease-out" }
              : { transition: "all 200ms" }
          }
        >
          <circle cx="52" cy="26" r="5" fill="none" stroke="#c8a44a" strokeWidth="2" />
          <line x1="43" y1="32" x2="48" y2="28" stroke="#c8a44a" strokeWidth="2" />
        </g>
        {/* Flash when thrown */}
        {firing && <circle cx="35" cy="28" r="4" fill="#ffcc44" className="weapon-flash" />}
      </g>
    </svg>
  );
}

/* ---------- Projectile racing from the muzzle to the tapped point ---------- */

function FlyingBullet({
  mode,
  from,
  to,
  stage,
  angle,
}: {
  mode: ToolMode;
  from: { x: number; y: number };
  to: { x: number; y: number };
  stage: { width: number; height: number };
  angle: number;
}) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);

  // Bullets: near-instant streak from muzzle to impact
  if (mode === "shoot" || mode === "rail" || mode === "stab") {
    return (
      <svg
        className="absolute inset-0 pointer-events-none"
        width={stage.width}
        height={stage.height}
        viewBox={`0 0 ${stage.width} ${stage.height}`}
      >
        <g transform={`translate(${from.x},${from.y}) rotate(${angle})`}>
          <rect
            x="0"
            y={mode === "rail" ? -2.5 : -1.5}
            width={len}
            height={mode === "rail" ? 5 : 3}
            rx={2}
            fill={mode === "rail" ? "#4adfff" : "#ffe890"}
            opacity="0.95"
            className="bullet-streak"
          />
          <rect
            x={len * 0.3}
            y={-0.8}
            width={len * 0.7}
            height={1.6}
            rx={0.8}
            fill="#fff"
            opacity="0.7"
            className="bullet-streak"
          />
        </g>
        {/* The bullet itself, a tiny glowing slug at the leading edge */}
        <circle
          cx={to.x}
          cy={to.y}
          r="2.6"
          fill="#ffdd66"
          className="bullet-streak"
          style={{ filter: "drop-shadow(0 0 4px #ffaa20)" }
          }
        />
      </svg>
    );
  }

  // Lobs: grenade, molotov, emp — an arcing flight to the tap point
  const lob = (
    <div
      className="absolute lob-arc"
      style={
        {
          left: from.x,
          top: from.y,
          "--arc-dx": `${dx}px`,
          "--arc-dy": `${dy}px`,
        } as React.CSSProperties
      }
    >
      {mode === "burn" ? (
        <MolotovLob />
      ) : mode === "emp" ? (
        <div className="w-4 h-5 rounded-[40%] bg-slate-500 shadow-[0_0_10px_#4adfff]" />
      ) : (
        <div className="relative">
          <div className="w-4.5 h-5 rounded-[45%] bg-[#3a4a35] border border-[#54654d]" />
          <div className="absolute -top-1.5 left-1.5 w-2 h-2 rounded-full border-2 border-[#c8a44a]" />
        </div>
      )}
    </div>
  );
  return lob;
}

function MolotovLob() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setT((v) => v + 1), 70);
    return () => clearInterval(iv);
  }, []);
  const flick = Math.sin(t * 1.4);
  return (
    <div className="relative w-5 h-6">
      {/* Bottle */}
      <div className="absolute inset-x-0 bottom-0 h-4.5 rounded-[40%] bg-[#7a5a30]/90 border border-[#5a3a12]" />
      {/* Rag */}
      <div className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 bg-[#c8b89a] rounded-[2px]" />
      {/* Burning flame on top */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-[50%]"
        style={{
          top: -8 + flick,
          width: 7 + flick,
          height: 10 + flick * 2,
          background: "radial-gradient(ellipse at 50% 70%, #ffe890 0%, #ffaa20 45%, #ff4a00 100%)",
          boxShadow: "0 0 8px 2px rgba(255,120,20,0.6)",
        }}
      />
    </div>
  );
}
