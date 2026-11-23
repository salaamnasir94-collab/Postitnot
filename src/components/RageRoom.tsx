import { useState, useRef, useCallback, useEffect } from "react";
import * as Icons from "lucide-react";
import { PLATFORMS, ROOMS, WEAPONS, PAINT_COLORS } from "@/data";
import type {
  PlatformId,
  RoomId,
  WeaponId,
  ToolMode,
  PaintSplat,
  DamageMark,
  BurnZone,
} from "@/types";
import { playSound } from "@/sound";
import { playRageMusic, playCalmMusic, stopMusic, playCrowdCheer } from "@/music";
import { logRound, logWeaponUse } from "@/analytics";
import { PlatformLogo } from "@/components/PlatformLogo";
import { DamageLayer } from "@/components/DamageLayer";
import { Avatar, KICK_STYLES, KICK_SHOES } from "@/components/Avatar";
import { WeaponEffect } from "@/components/WeaponEffect";
import { DetonationBomb } from "@/components/DetonationBomb";
import { FireConsumption, BURN_DURATION_MS } from "@/components/FireConsumption";
import { WeaponSprite } from "@/components/WeaponSprite";
import { Crowd } from "@/components/Crowd";
import { CooldownOverlay } from "@/components/CooldownOverlay";
import { MoshPitFight, MoshCornerButton } from "@/components/MoshPitFight";
import { HypeVoicePanel } from "@/components/HypeVoicePanel";
import { HypeVoicePlayer } from "@/components/HypeVoicePlayer";

interface Props {
  platform: PlatformId;
  room: RoomId;
  postText: string;
  postImage: string | null;
  ammo: number;
  ownedWeapons: WeaponId[];
  isMember: boolean;
  gasolineUses: number;
  moshUses: number;
  moshFreeUsed: boolean;
  kickShoe: number;
  kickStyle: number;
  round: number;
  crowdUnlocked: boolean;
  onSpendAmmo: (amount: number) => void;
  onUseGasoline: () => void;
  onUseMosh: () => void;
  onSetKickShoe: (n: number) => void;
  onSetKickStyle: (n: number) => void;
  onOpenShop: () => void;
  onOpenMembership: () => void;
  onRoundComplete: (seconds: number) => void;
  onKeepRaging: () => void;
  onExit: () => void;
  onChangeRoom: () => void;
}

interface ActiveEffect {
  id: number;
  x: number;
  y: number;
  kind: ToolMode;
}

interface SpitStain {
  id: number;
  x: number;
  y: number;
  drips: { dx: number; len: number }[];
}

interface GasPour {
  x: number;
  y: number;
  puddle: number;
}

const POST_W = 264;
const POST_H = 330;
const CROWD_ROUND_EVERY = 3; // crowd appears every 3rd continuation
const SPITS_TO_DROP = 10;
const GRENADE_PIN_DELAY_MS = 650; // pin pull → spoon flip → throw → boom
const TARGET_MAX_SCALE = 1.6;
const BULLSEYE_RADIUS = 50; // px from post center counting as bullseye
const SHATTER_LEVEL = 0.78; // accumulated damage that breaks the post apart
const GRENADE_BLASTS_TO_DESTROY = 2;
const SHOTGUN_PELLETS = 7;
const UZI_BURST_HOLES = 6;

interface PostPiece {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rot0: number;
  rot1: number;
  dx: number;
  fall: number;
  delay: number;
  dur: number;
  clip: string;
  charred: boolean;
}

const PIECE_CLIPS = [
  "polygon(0% 0%, 100% 12%, 92% 100%, 6% 88%)",
  "polygon(8% 0%, 100% 6%, 84% 100%, 0% 76%)",
  "polygon(0% 14%, 88% 0%, 100% 82%, 12% 100%)",
  "polygon(12% 0%, 100% 18%, 78% 100%, 0% 92%)",
  "polygon(0% 0%, 100% 0%, 100% 70%, 40% 100%, 0% 84%)",
  "polygon(20% 0%, 100% 24%, 92% 92%, 0% 100%)",
];

const KICKS_TO_RIP = 8;

/** Sticky-note paper tinted with the platform's color; non-hex bgs (gradients) are used as-is. */
function stickyPaperColors(bg: string): { paper: string; flap: string; flapShade: string } {
  const isHex = /^#[0-9a-fA-F]{3,8}$/.test(bg.trim());
  if (!isHex) return { paper: bg, flap: "#f2d96b", flapShade: "#e2c64f" };
  return {
    paper: `linear-gradient(165deg, color-mix(in srgb, ${bg} 62%, #fff8cf) 0%, color-mix(in srgb, ${bg} 72%, #fde57a) 45%, color-mix(in srgb, ${bg} 80%, #f3c93e) 80%, color-mix(in srgb, ${bg} 88%, #e8bd35) 100%)`,
    flap: `color-mix(in srgb, ${bg} 45%, #f2d96b)`,
    flapShade: `color-mix(in srgb, ${bg} 60%, #e2c64f)`,
  };
}

export function RageRoom({
  platform,
  room,
  postText,
  postImage,
  ammo,
  ownedWeapons,
  isMember,
  gasolineUses,
  moshUses,
  moshFreeUsed,
  kickShoe,
  kickStyle,
  round,
  crowdUnlocked,  onSpendAmmo,
  onUseGasoline,
  onUseMosh,
  onSetKickShoe,
  onSetKickStyle,
  onOpenShop,
  onOpenMembership,
  onRoundComplete,
  onKeepRaging,
  onExit,
  onChangeRoom,
}: Props) {
  const p = PLATFORMS.find((x) => x.id === platform)!;
  const r = ROOMS.find((x) => x.id === room)!;

  const [activeWeapon, setActiveWeapon] = useState<WeaponId>("grenade");
  const [paintColor, setPaintColor] = useState(PAINT_COLORS[0]);

  const [marks, setMarks] = useState<DamageMark[]>([]);
  const [splats, setSplats] = useState<PaintSplat[]>([]);
  const [burns, setBurns] = useState<BurnZone[]>([]);
  const [spitStains, setSpitStains] = useState<SpitStain[]>([]);

  const [fireActive, setFireActive] = useState(false);
  const [burnProgress, setBurnProgress] = useState(0); // 1 → 0 over 8s
  const [pourProgress, setPourProgress] = useState(0); // gasoline pour, 1 → 0
  const [lighterProgress, setLighterProgress] = useState(0); // lighter click, 1 → 0
  const [postConsumed, setPostConsumed] = useState(false);
  const [effects, setEffects] = useState<ActiveEffect[]>([]);
  const [spitFly, setSpitFly] = useState<{ id: number; x: number; y: number } | null>(null);
  const [avatarAction, setAvatarAction] = useState<ToolMode | null>(null);
  const [actionCount, setActionCount] = useState(0);
  const [detonating, setDetonating] = useState(false);
  const [weaponTrigger, setWeaponTrigger] = useState(0);
  const [noAmmoFlash, setNoAmmoFlash] = useState(false);
  const [cooldown, setCooldown] = useState(false);
  const [crowdActive, setCrowdActive] = useState(false);
  const [keepRagingCount, setKeepRagingCount] = useState(0);

  // Spit round counter (10 → post drops)
  const [spitCount, setSpitCount] = useState(0);
  const [postDroppedBySpit, setPostDroppedBySpit] = useState(false);

  // Post shatters into falling pieces once the damage is total
  const [postShattered, setPostShattered] = useState(false);
  const [shatterPieces, setShatterPieces] = useState<PostPiece[]>([]);
  const [postAshed, setPostAshed] = useState(false);
  const [postGone, setPostGone] = useState(false);
  const [kickCount, setKickCount] = useState(0);

  // Gasoline: drag-to-pour. Holding the can over the post streams gas out.
  const [draggingCan, setDraggingCan] = useState(false);
  const [canPos, setCanPos] = useState<{ x: number; y: number } | null>(null);
  const [pours, setPours] = useState<GasPour[]>([]);
  const [canDrained, setCanDrained] = useState(false);
  const pourCountRef = useRef(0);

  // Shooting range: the post hangs as a paper target on a motorized trolley
  const isShootingRange = room === "shooting-range";
  const [targetRetrieved, setTargetRetrieved] = useState(false);
  const [rangeShots, setRangeShots] = useState(0);
  const [pendingGrenade, setPendingGrenade] = useState<{ id: number; x: number; y: number } | null>(null);
  const [lastTarget, setLastTarget] = useState<{ x: number; y: number } | null>(null);

  // Mosh pit state
  const [moshActive, setMoshActive] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);
  const roundStartRef = useRef(Date.now());
  const burnTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const weapon = WEAPONS.find((w) => w.id === activeWeapon)!;
  const nextId = () => ++idRef.current;

  const gasCanSelected = weapon.id === "gasoline-can";
  const gasCanOwned = ownedWeapons.includes("gasoline-can");
  const gasCanEmpty = gasCanSelected && gasCanOwned && gasolineUses <= 0;

  const moshSelected = weapon.id === "mosh-pit";
  const moshCanFight = !moshFreeUsed || moshUses > 0 || isMember;

  const effectiveAmmoCost = weapon.ammoCost;
  const isOwned = isMember || !weapon.premium || ownedWeapons.includes(weapon.id);
  const canAfford = gasCanSelected && gasCanOwned
    ? gasolineUses > 0
    : moshSelected
      ? moshCanFight
      : isMember || ammo >= weapon.ammoCost;

  const isPaintMode = weapon.mode === "paint";

  // Rage music plays while raging
  useEffect(() => {
    if (!cooldown) {
      playRageMusic();
    }
    return () => {
      stopMusic();
    };
  }, [cooldown]);

  // Crowd appears when the user keeps raging
  useEffect(() => {
    if (crowdActive) {
      playCrowdCheer(0.5);
      const t = setInterval(() => playCrowdCheer(0.35), 6000);
      return () => clearInterval(t);
    }
  }, [crowdActive]);

  // Progressively obscure the post from accumulated damage
  const damageLevel = Math.min(
    0.95,
    marks.length * 0.06 + burns.length * 0.1 + splats.length * 0.04 + spitStains.length * 0.02,
  );
  const postOpacity =
    postConsumed || postShattered ? 0 : Math.max(0, 1 - damageLevel);

  /** Break the post apart into falling paper fragments. */
  const shatterPost = useCallback((charred: boolean) => {
    const pieces: PostPiece[] = Array.from({ length: 14 }, (_, i) => {
      const x = (i % 4) * (POST_W / 4) + Math.random() * 30;
      const y = Math.floor(i / 4) * (POST_H / 4) + Math.random() * 24;
      return {
        id: i,
        x,
        y,
        w: 42 + Math.random() * 46,
        h: 30 + Math.random() * 40,
        rot0: Math.random() * 30 - 15,
        rot1: Math.random() * 720 - 360,
        dx: Math.random() * 200 - 100,
        fall: POST_H - y + Math.random() * 30,
        delay: Math.random() * 0.3,
        dur: 0.9 + Math.random() * 0.7,
        clip: PIECE_CLIPS[i % PIECE_CLIPS.length],
        charred,
      };
    });
    setShatterPieces(pieces);
    setPostShattered(true);
    playSound("sledge", 0.9);
    setTimeout(() => playSound("smash-glass", 0.6), 260);
    // Once the fragments land, the stage clears away — only the room remains
    setTimeout(() => setPostGone(true), 2300);
  }, []);

  // Total accumulated destruction tears the post apart
  useEffect(() => {
    if (postShattered || postConsumed || postDroppedBySpit || moshActive) return;
    if (damageLevel >= SHATTER_LEVEL) {
      const t = setTimeout(() => shatterPost(false), 350);
      return () => clearTimeout(t);
    }
  }, [damageLevel, postShattered, postConsumed, postDroppedBySpit, moshActive, shatterPost]);

  const getRelPos = (e: React.MouseEvent) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((e.clientX - rect.left) / rect.width) * POST_W,
      y: ((e.clientY - rect.top) / rect.height) * POST_H,
    };
  };

  const triggerAvatarAction = useCallback((mode: ToolMode) => {
    setAvatarAction(mode);
    setActionCount((c) => c + 1);
    setTimeout(() => setAvatarAction(null), 1200);
  }, []);

  const flashNoAmmo = () => {
    setNoAmmoFlash(true);
    playSound("flag");
    setTimeout(() => setNoAmmoFlash(false), 900);
  };

  /** Shotgun / Uzi: a spread of holes around the tapped point. */
  const addPelletHoles = (x: number, y: number, count: number, spread: number, kind: "shoot" | "rail") => {
    setMarks((m) => [
      ...m,
      ...Array.from({ length: count }, () => ({
        id: nextId(),
        x: Math.max(6, Math.min(POST_W - 6, x + (Math.random() * 2 - 1) * spread)),
        y: Math.max(6, Math.min(POST_H - 6, y + (Math.random() * 2 - 1) * spread)),
        kind,
        variant: 0,
        scale: 0.5 + Math.random() * 0.6,
        rotation: Math.random() * 360,
      })),
    ]);
  };

  /** Mosh fighters stomp and rip the post; leaves tears and dirty footprints. */
  const applyMoshDamage = useCallback(() => {
    setMarks((m) => [
      ...m,
      // Rips and holes from stomping
      ...Array.from({ length: 6 }, () => ({
        id: nextId(),
        x: Math.random() * (POST_W - 60) + 30,
        y: Math.random() * (POST_H - 80) + 40,
        kind: "kick" as ToolMode,
        variant: 1,
        scale: 0.9 + Math.random() * 0.7,
        rotation: Math.random() * 360,
      })),
      // Dirty boot footprints
      ...Array.from({ length: 5 }, (_, i) => ({
        id: nextId(),
        x: 50 + (i % 3) * 70 + Math.random() * 30,
        y: 90 + Math.floor(i / 3) * 140 + Math.random() * 40,
        kind: "spit" as ToolMode,
        variant: 1,
        scale: 1.6,
        rotation: Math.random() * 40 - 20,
      })),
    ]);
    setBurns((b) => [...b, { id: nextId(), x: POST_W / 2, y: POST_H / 2, radius: 80, intensity: 0.25 }]);
  }, []);

  /** Ignite the whole post: 8-second consumption with smoke + ash pile. */
  const igniteWholePost = useCallback(() => {
    setFireActive(true);
    setBurnProgress(1);
    setPostConsumed(false);

    if (burnTimerRef.current) clearInterval(burnTimerRef.current);
    const start = Date.now();
    burnTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 1 - elapsed / BURN_DURATION_MS);
      setBurnProgress(remaining);
      if (remaining <= 0) {
        if (burnTimerRef.current) clearInterval(burnTimerRef.current);
        setFireActive(false);
        setPostConsumed(true);
        setPostAshed(true);
        // Let the ash settle before the charred remains collapse
        setTimeout(() => shatterPost(true), 1400);
      }
    }, 100);
  }, []);

  useEffect(() => {
    return () => {
      if (burnTimerRef.current) clearInterval(burnTimerRef.current);
    };
  }, []);

  const handleStageClick = (e: React.MouseEvent) => {
    if (postConsumed || postDroppedBySpit || postShattered || moshActive) return;
    const { x, y } = getRelPos(e);
    const id = nextId();

    if (!canAfford) {
      flashNoAmmo();
      return;
    }
    setLastTarget({ x, y });
    if (gasCanSelected) onUseGasoline();
    if (effectiveAmmoCost > 0) onSpendAmmo(effectiveAmmoCost);
    logWeaponUse(weapon.id, weapon.mode);
    setWeaponTrigger((t) => t + 1);

    switch (weapon.mode) {
      case "throw":
      case "rocket":
        if (weapon.id === "grenade") {
          queueGrenade(id, x, y);
        } else {
          playSound(weapon.sound);
          setEffects((f) => [...f, { id, x, y, kind: weapon.mode }]);
          setMarks((m) => [
            ...m,
            { id, x, y, kind: weapon.mode, variant: 0, scale: weapon.mode === "rocket" ? 1.6 : 1, rotation: Math.random() * 360 },
          ]);
          if (weapon.id === "molotov" || weapon.id === "gasoline") {
            setBurns((b) => [...b, { id, x, y, radius: 50, intensity: 0.7 }]);
            igniteWholePost();
          }
        }
        break;
      case "gasoline-can":
        // Gasoline is drag-to-pour — handled by the pointer handlers on the stage
        break;
      case "shoot":
      case "rail":
        playSound(weapon.sound);
        setEffects((f) => [...f, { id, x, y, kind: weapon.mode }]);
        if (weapon.id === "shotgun") {
          addPelletHoles(x, y, SHOTGUN_PELLETS, 34, weapon.mode);
        } else if (weapon.id === "uzi") {
          addPelletHoles(x, y, UZI_BURST_HOLES, 30, weapon.mode);
        } else {
          setMarks((m) => [
            ...m,
            { id, x, y, kind: weapon.mode, variant: 0, scale: 0.6 + Math.random() * 0.5, rotation: Math.random() * 360 },
          ]);
        }
        if (isShootingRange) setRangeShots((c) => c + 1);
        break;
      case "stab":
        playSound(weapon.sound);
        setEffects((f) => [...f, { id, x, y, kind: weapon.mode }]);
        setMarks((m) => [
          ...m,
          { id, x, y, kind: weapon.mode, variant: 0, scale: 0.8 + Math.random() * 0.4, rotation: Math.random() * 60 - 30 },
        ]);
        break;
      case "burn":
        playSound(weapon.sound);
        setEffects((f) => [...f, { id, x, y, kind: weapon.mode }]);
        setBurns((b) => [...b, { id, x, y, radius: 60, intensity: 0.85 }]);
        igniteWholePost();
        break;
      case "emp":
        playSound(weapon.sound);
        setEffects((f) => [...f, { id, x, y, kind: "emp" }]);
        setMarks((m) => [
          ...m,
          { id, x, y, kind: "emp", variant: 0, scale: 1.2, rotation: 0 },
        ]);
        break;
      case "spit": {
        playSound("spit");
        setActionCount((c) => c + 1);
        const stainId = id;
        setSpitFly({ id: stainId, x, y });
        setTimeout(() => setSpitFly(null), 520);
        setTimeout(() => {
          setSpitStains((s) => [
            ...s,
            {
              id: stainId,
              x,
              y,
              drips: Array.from({ length: 3 + Math.floor(Math.random() * 3) }, () => ({
                dx: Math.random() * 16 - 8,
                len: 30 + Math.random() * 70,
              })),
            },
          ]);
        }, 500);
        const next = spitCount + 1;
        setSpitCount(next);
        if (next >= SPITS_TO_DROP) {
          playSound("smash-glass");
          setTimeout(() => setPostDroppedBySpit(true), 600);
        }
        break;
      }
      case "kick": {
        playSound("kick");
        triggerAvatarAction("kick");
        setMarks((m) => [
          ...m,
          { id, x, y, kind: "kick", variant: kickShoe, scale: 1 + (kickStyle % 3) * 0.15, rotation: kickStyle * 18 - 30 },
        ]);
        setKickCount((c) => {
          const next = c + 1;
          if (next >= KICKS_TO_RIP) setTimeout(() => shatterPost(false), 500);
          return next;
        });
        break;
      }
      case "middle-finger":
        playSound(weapon.sound);
        triggerAvatarAction(weapon.mode);
        break;
      case "paint":
        playSound(weapon.sound);
        setSplats((s) => [
          ...s,
          {
            id,
            x,
            y,
            color: paintColor,
            size: 20 + Math.random() * 20,
            rotation: Math.random() * 360,
            scale: 0.8 + Math.random() * 0.5,
          },
        ]);
        break;
      case "mosh":
        // Mosh launches from the corner button; clicking the post does nothing
        break;
      default:
        break;
    }
  };

  const handleMosh = () => {
    if (postConsumed || postDroppedBySpit || moshActive) return;
    if (!moshCanFight) {
      flashNoAmmo();
      onOpenShop();
      return;
    }
    if (!isMember) onUseMosh();
    logWeaponUse("mosh-pit", "mosh");
    setActionCount((c) => c + 1);
    setMoshActive(true);
  };

  const handleMoshDone = useCallback(() => {
    setMoshActive(false);
    applyMoshDamage();
  }, [applyMoshDamage]);

  const handleDetonate = () => setDetonating(true);

  const handleDetonated = () => {
    setMarks([]);
    setSplats([]);
    setBurns([]);
    setSpitStains([]);
    setFireActive(false);
    setBurnProgress(0);
    setPourProgress(0);
    setLighterProgress(0);
    setPostConsumed(false);
    setPostShattered(false);
    setShatterPieces([]);
    setEffects([]);
    setAvatarAction(null);
    setActionCount(0);
    setSpitCount(0);
    setPostDroppedBySpit(false);
    setPostAshed(false);
    setPostGone(false);
    setKickCount(0);
    setDetonating(false);
    if (burnTimerRef.current) clearInterval(burnTimerRef.current);
  };

  /** Finish round → cooldown with calm music + breathing. */
  const handleFinishRound = () => {
    const seconds = Math.round((Date.now() - roundStartRef.current) / 1000);
    stopMusic();
    playCalmMusic();
    logRound(seconds, actionCount);
    onRoundComplete(seconds);
    setCooldown(true);
    setCrowdActive(false);
  };

  /** Still angry → jump back in, crowd may appear. */
  const handleContinueRaging = () => {
    roundStartRef.current = Date.now();
    setCooldown(false);
    setKeepRagingCount((c) => {
      const next = c + 1;
      if (crowdUnlocked && next % CROWD_ROUND_EVERY === 0) {
        setCrowdActive(true);
      }
      return next;
    });
    onKeepRaging();
  };

  const handleDoneCalm = () => {
    stopMusic();
    setCooldown(false);
  };

  const avatarColor = "#f0e8d8";
  const paper = stickyPaperColors(p.bg);
  const postDown = postConsumed || postDroppedBySpit || postShattered;

  /** Pull the pin, flip the spoon, then the grenade lands and detonates.
   *  Two full grenade blasts tear the post apart completely. */
  const grenadeBlastsRef = useRef(0);
  const queueGrenade = (id: number, x: number, y: number) => {
    playSound("pin-pull");
    setPendingGrenade({ id, x, y });
    setTimeout(() => {
      setPendingGrenade(null);
      playSound("grenade");
      setEffects((f) => [...f, { id, x, y, kind: "throw" }]);
      setMarks((m) => [
        ...m,
        // Ripped shreds radiating from the blast
        ...Array.from({ length: 4 }, (_, i) => ({
          id: nextId(),
          x: Math.max(10, Math.min(POST_W - 10, x + Math.cos(i * 1.6) * 42)),
          y: Math.max(10, Math.min(POST_H - 10, y + Math.sin(i * 1.6) * 46)),
          kind: "stab" as ToolMode,
          variant: 0,
          scale: 1 + Math.random() * 0.5,
          rotation: i * 45 + Math.random() * 30,
        })),
        { id, x, y, kind: "throw", variant: 0, scale: 1, rotation: Math.random() * 360 },
      ]);
      setBurns((b) => [...b, { id, x, y, radius: 55, intensity: 0.8 }]);
      grenadeBlastsRef.current += 1;
      if (grenadeBlastsRef.current >= GRENADE_BLASTS_TO_DESTROY) {
        grenadeBlastsRef.current = 0;
        setTimeout(() => shatterPost(false), 500);
      }
    }, GRENADE_PIN_DELAY_MS);
  };

  /** Retrieve the target: trolley rolls it forward for hit inspection. */
  const handleRetrieveTarget = () => {
    playSound("target-slide");
    setTargetRetrieved(true);
  };

  const handleSendTargetBack = () => {
    playSound("click");
    setTargetRetrieved(false);
  };

  const bullseyes = marks.filter(
    (m) => m.kind === "shoot" && Math.hypot(m.x - POST_W / 2, m.y - POST_H * 0.45) <= BULLSEYE_RADIUS,
  ).length;
  const shotMarks = marks.filter((m) => m.kind === "shoot");
  const groupRadius =
    shotMarks.length >= 2
      ? Math.max(
          ...shotMarks.map((m) => Math.hypot(m.x - POST_W / 2, m.y - POST_H * 0.45)),
        )
      : 0;

  return (
    <div
      className="min-h-screen w-full flex flex-col text-white relative overflow-hidden bg-cover bg-center"
      style={{ backgroundImage: `url(${r.image})` }}
    >
      <div className="absolute inset-0 bg-black/55" />
      <div className="absolute inset-0" style={{ background: r.vignette }} />

      {/* Header */}
      <header className="relative z-10 px-4 py-3 flex items-center gap-3 border-b border-white/10 bg-black/30 backdrop-blur-sm">
        <button
          onClick={() => { playSound("click"); stopMusic(); onExit(); }}
          className="flex items-center gap-1 text-sm text-white/70 hover:text-white transition"
        >
          <Icons.ChevronLeft className="w-5 h-5" /> Exit
        </button>
        <div className="flex items-center gap-2">
          <PlatformLogo id={p.id} className="w-5 h-5" />
          <span className="text-sm font-semibold">{r.name}</span>
          {r.realWorld && (
            <span className="px-2 py-0.5 rounded-full bg-red-600/80 text-white text-[9px] font-bold tracking-wide">
              INFURIATING
            </span>
          )}
          <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[10px] font-bold border border-red-500/30">
            ROUND {round}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {/* Selected weapon badge — stays visible until another weapon is picked */}
          <span
            className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 flex items-center gap-1.5"
            title={weapon.description}
          >
            {(() => {
              const WIcon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[weapon.icon] ?? Icons.Circle;
              return <WIcon className="w-3.5 h-3.5 text-amber-300" />;
            })()}
            <span className="text-[10px] font-bold text-white/90">{weapon.name}</span>
          </span>
          {isMember && (
            <span className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-[10px] font-bold flex items-center gap-1 border border-amber-500/30">
              <Icons.Infinity className="w-3 h-3" /> MEMBER
            </span>
          )}
          <button
            onClick={() => { playSound("click"); onOpenShop(); }}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold transition flex items-center gap-1.5 border border-amber-500/30"
          >
            <Icons.CircleDot className="w-3.5 h-3.5" />
            {ammo}
          </button>
          <button
            onClick={() => { playSound("click"); onChangeRoom(); }}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium transition"
          >
            <Icons.Palette className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Stage */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-4 gap-4">
        <div
          ref={stageRef}
          className={`relative cursor-crosshair rounded-xl shadow-2xl overflow-hidden select-none ${
            isShootingRange ? "target-slide" : ""
          }`}
          style={{
            width: `min(${POST_W}px, 82vw)`,
            aspectRatio: `${POST_W}/${POST_H}`,
            transform: `${isShootingRange && targetRetrieved ? `scale(${TARGET_MAX_SCALE})` : ""} rotate(-1.5deg)`,
            opacity: postGone ? 0 : 1,
            pointerEvents: postGone ? "none" : undefined,
            transition: "opacity 0.9s ease",
            boxShadow: "0 16px 34px rgba(0,0,0,0.5), 0 3px 8px rgba(0,0,0,0.35)",
          }}
          onMouseDown={handleStageClick}
        >
          {/* Sticky-note paper tinted with the platform color, sheen + notched folded corner */}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 25% 15%, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 55%), ${paper.paper}`,
              clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 26px), calc(100% - 26px) 100%, 0 100%)",
            }}
 />
          {/* Glue strip shadow along the top edge */}
          <div
            className="absolute inset-x-0 top-0 h-4 pointer-events-none"
            style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.10), rgba(0,0,0,0))" }}
          />
          {/* Folded-over corner flap */}
          <div
            className="absolute bottom-0 right-0 pointer-events-none"
            style={{
              width: 26,
              height: 26,
              background: `linear-gradient(315deg, transparent 49%, ${paper.flap} 50%, ${paper.flapShade} 100%)`,
              filter: "drop-shadow(-1px -1px 2px rgba(0,0,0,0.18))",
            }}
          />

          <div
            className="absolute inset-0 p-5 flex flex-col transition-all duration-500"
            style={{
              color: p.text,
              opacity: postOpacity,
              transform: postDroppedBySpit
                ? "translateY(70%) rotate(4deg)"
                : "none",
            }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ background: p.id === "snapchat" ? "#000" : "rgba(255,255,255,0.2)" }}
              >
                <PlatformLogo id={p.id} className="w-7 h-7" />
              </div>
              <div>
                <p className="font-bold text-sm">{p.handlePrefix}rage_room_user</p>
                <p className="text-xs opacity-70">{p.name} · just now</p>
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center p-2 overflow-hidden">
              {postImage ? (
                <img src={postImage} alt="Your post" className="max-h-full max-w-full rounded-lg object-contain" />
              ) : (
                <p className="text-center text-lg font-medium leading-relaxed break-words" style={{ wordBreak: "break-word" }}>
                  {postText}
                </p>
              )}
            </div>

            <div className="flex items-center gap-4 text-xs opacity-70 pt-3 border-t border-white/10">
              <span className="flex items-center gap-1"><Icons.Heart className="w-3.5 h-3.5" /> Like</span>
              <span className="flex items-center gap-1"><Icons.MessageCircle className="w-3.5 h-3.5" /> Comment</span>
              <span className="flex items-center gap-1"><Icons.Send className="w-3.5 h-3.5" /> Share</span>
            </div>
          </div>

          {/* Accumulated damage */}
          <DamageLayer
            marks={marks}
            splats={splats}
            burns={burns}
            fireActive={fireActive}
            width={POST_W}
            height={POST_H}
          />

          {/* Spit stains: glistening loogie with drips sliding down */}
          <svg className="absolute inset-0 pointer-events-none" width={POST_W} height={POST_H} viewBox={`0 0 ${POST_W} ${POST_H}`}>
            {spitStains.map((st) => (
              <g key={st.id} transform={`translate(${st.x},${st.y})`}>
                {/* Main glistening blob */}
                <ellipse cx="0" cy="0" rx="11" ry="8" fill="#d8e8c0" opacity="0.85" />
                <ellipse cx="-3" cy="-2" rx="5" ry="3.4" fill="#f0f8e0" opacity="0.9" />
                <ellipse cx="4" cy="2" rx="3" ry="2" fill="#b8d09a" opacity="0.8" />
                {/* Slowly sliding drips leaving residue */}
                {st.drips.map((d, i) => (
                  <g key={i} className="spit-slide" style={{ animationDelay: `${i * 0.6}s` }}>
                    <path
                      d={`M ${d.dx},4 q 2,${d.len * 0.4} 0,${d.len}`}
                      stroke="#cfe4b0"
                      strokeWidth={3.5 - i * 0.5}
                      fill="none"
                      strokeLinecap="round"
                      opacity="0.6"
                    />
                    <circle cx={d.dx} cy={d.len + 4} r={2.6 - i * 0.4} fill="#d8e8c0" opacity="0.7" />
                  </g>
                ))}
                {/* Residue streaks left behind */}
                <path d={`M -4,2 q 1,30 -1,58`} stroke="#a8c48a" strokeWidth="1.6" fill="none" opacity="0.3" />
                <path d={`M 6,3 q -1,26 1,48`} stroke="#a8c48a" strokeWidth="1.2" fill="none" opacity="0.25" />
              </g>
            ))}
          </svg>

          {/* Flying spit loogie */}
          {spitFly && (
            <div
              className="absolute spit-fly pointer-events-none"
              style={{ left: spitFly.x, top: spitFly.y }}
            >
              <svg width="34" height="30" viewBox="0 0 34 30">
                <ellipse cx="17" cy="15" rx="13" ry="9" fill="#d8e8c0" opacity="0.9" />
                <ellipse cx="12" cy="11" rx="6" ry="4" fill="#f0f8e0" />
                <ellipse cx="23" cy="18" rx="7" ry="5" fill="#b8d09a" opacity="0.8" />
                <circle cx="30" cy="24" r="3" fill="#cfe4b0" opacity="0.8" />
              </svg>
            </div>
          )}

          {/* Full-post fire consumption with smoke + ash pile */}
          <FireConsumption
            burnProgress={burnProgress}
            pourProgress={pourProgress}
            lighterProgress={lighterProgress}
            width={POST_W}
            height={POST_H}
          />

          {/* Whole post reduced to ash once the fire burns out */}
          {postAshed && !postShattered && (
            <div className="absolute inset-0 pointer-events-none">
              <div
                className="absolute inset-0"
                style={{ background: "linear-gradient(to bottom,#5f5a51 0%,#3d3934 55%,#262420 100%)" }}
              />
              <div
                className="absolute bottom-0 left-0 right-0 h-1/3"
                style={{ background: "radial-gradient(ellipse at 50% 100%,#3a352e 0%,transparent 70%)" }}
              />
              {Array.from({ length: 26 }).map((_, i) => (
                <div
                  key={i}
                  className="absolute rounded-full"
                  style={{
                    left: `${(i * 37) % 100}%`,
                    top: `${(i * 53) % 100}%`,
                    width: 2 + (i % 3),
                    height: 2 + (i % 3),
                    background: i % 3 === 0 ? "#57504a" : "#2e2a26",
                    opacity: 0.7,
                  }}
                />
              ))}
            </div>
          )}

          {/* Weapon effects */}
          <svg
            className="absolute inset-0 pointer-events-none"
            width={POST_W}
            height={POST_H}
            viewBox={`0 0 ${POST_W} ${POST_H}`}
          >
            {effects.map((ef) => (
              <WeaponEffect
                key={ef.id}
                id={ef.id}
                x={ef.x}
                y={ef.y}
                kind={ef.kind}
                onDone={() => setEffects((f) => f.filter((x) => x.id !== ef.id))}
              />
            ))}
          </svg>

          {/* Avatar overlay */}
          {avatarAction && (
            <div className="absolute inset-0 flex items-end justify-center pointer-events-none">
              <div className="rage-avatar-appear">
                <Avatar
                  mode={avatarAction}
                  color={avatarColor}
                  size={100}
                  kickShoe={kickShoe}
                  kickStyle={kickStyle}
                />
              </div>
            </div>
          )}

          {/* The actual weapon firing */}
          <WeaponSprite
            mode={weapon.mode}
            weaponId={weapon.id}
            trigger={weaponTrigger}
            target={lastTarget}
            stage={{ width: POST_W, height: POST_H }}
          />

          {/* Gasoline drag-to-pour: the can follows your finger and streams gas */}
          {gasCanSelected && (
            <div
              className="absolute z-20 touch-none"
              style={{ left: (canPos?.x ?? POST_W - 40) - 32, top: (canPos?.y ?? 40) - 32 }}
              onPointerDown={(e) => {
                e.stopPropagation();
                setDraggingCan(true);
                const rect = stageRef.current?.getBoundingClientRect();
                if (rect) setCanPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
              }}
              onPointerMove={(e) => {
                if (!draggingCan) return;
                e.stopPropagation();
                const rect = stageRef.current?.getBoundingClientRect();
                if (!rect) return;
                const nx = e.clientX - rect.left;
                const ny = e.clientY - rect.top;
                setCanPos({ x: nx, y: ny });
                pourCountRef.current += 1;
                if (pourCountRef.current % 3 === 0) {
                  setPours((ps) => [
                    ...ps,
                    { x: nx + (Math.random() * 30 - 15), y: ny + 44 + Math.random() * 20, puddle: 1 },
                  ]);
                }
              }}
              onPointerUp={() => {
                setDraggingCan(false);
                if (pours.length > 0 && !canDrained) {
                  setCanDrained(true);
                  setLighterProgress(1);
                  playSound("click");
                }
              }}
            >
              <svg width="64" height="64" viewBox="0 0 80 80" className={draggingCan ? "rotate-12" : ""}>
                <rect x="18" y="30" width="44" height="36" rx="6" fill="#c0392b" />
                <rect x="18" y="30" width="44" height="36" rx="6" fill="#000" opacity="0.12" />
                <rect x="24" y="40" width="32" height="14" rx="3" fill="#e8d8a0" />
                <text x="40" y="51" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#8a2020">GAS</text>
                <rect x="58" y="34" width="12" height="7" rx="2" fill="#8a2020" />
              </svg>
            </div>
          )}
          {/* Gas stream while dragging the can over the post */}
          {gasCanSelected && draggingCan && canPos && (
            <svg className="absolute inset-0 pointer-events-none z-10" width={POST_W} height={POST_H} viewBox={`0 0 ${POST_W} ${POST_H}`}>
              <path
                d={`M ${canPos.x + 22},${canPos.y + 40} q 6,30 ${Math.random() * 6 - 3},58`}
                stroke="#c8b06a"
                strokeWidth="5"
                fill="none"
                opacity="0.85"
                strokeLinecap="round"
              />
            </svg>
          )}
          {/* Gas puddles that accumulated while pouring */}
          {gasCanSelected && pours.length > 0 && (
            <svg className="absolute inset-0 pointer-events-none z-[5]" width={POST_W} height={POST_H} viewBox={`0 0 ${POST_W} ${POST_H}`}>
              {pours.map((pu, i) => (
                <ellipse key={i} cx={pu.x} cy={pu.y} rx={14 + (i % 3) * 5} ry={7 + (i % 2) * 3} fill="#8a7530" opacity={0.5} />
              ))}
            </svg>
          )}
          {/* Lighter prompt after pouring — tap anywhere to ignite */}
          {gasCanSelected && canDrained && lighterProgress > 0 && !fireActive && (
            <button
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/40"
              onClick={() => {
                setLighterProgress(0);
                playSound("fire");
                igniteWholePost();
              }}
            >
              <div className="flex flex-col items-center">
                <svg width="60" height="80" viewBox="0 0 60 80">
                  <rect x="16" y="26" width="28" height="46" rx="7" fill="#111" stroke="#333" strokeWidth="1.5" />
                  <rect x="20" y="20" width="20" height="8" rx="3" fill="#888" />
                  <text x="30" y="55" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#d4af37">Go To H#LL</text>
                  <ellipse cx="30" cy="12" rx={7} ry={13} fill="#ffb040" opacity="0.9" className="rage-fire-flicker" />
                  <ellipse cx="30" cy="16" rx={3.5} ry={6.5} fill="#fff0a0" />
                </svg>
                <p className="mt-2 px-3 py-1 rounded-full bg-amber-500 text-black text-xs font-black tracking-wider">
                  TAP TO LIGHT IT UP
                </p>
              </div>
            </button>
          )}

          {/* Grenade pin pull — “PIN PULLED!” flash while the fuse burns */}
          {pendingGrenade && (
            <div className="absolute inset-0 flex items-start justify-center pointer-events-none">
              <p
                className="mt-3 px-3 py-1 rounded-full bg-amber-500/90 text-black font-black text-xs tracking-widest"
                style={{ animation: "rage-pulse 0.3s ease-in-out infinite" }}
              >
                PIN PULLED — FIRE IN THE HOLE
              </p>
            </div>
          )}

          {/* Shooting range: hanging target clips + trolley rails */}
          {isShootingRange && (
            <>
              {/* Paper clips at the top of the target */}
              <div className="absolute -top-1 left-8 w-4 h-6 border-2 border-zinc-300/80 rounded-b bg-black/20" />
              <div className="absolute -top-1 right-8 w-4 h-6 border-2 border-zinc-300/80 rounded-b bg-black/20" />
              {/* Trolley rail overhead */}
              <div className="absolute -top-3 inset-x-4 h-1.5 rounded-full bg-zinc-600/60 shadow-inner" />
            </>
          )}

          {/* Shattered post: torn fragments tumbling to the floor */}
          {postShattered && (
            <>
              {shatterPieces.map((pc) => (
                <div
                  key={pc.id}
                  className="absolute top-0 left-0 pointer-events-none"
                  style={{
                    width: pc.w,
                    height: pc.h,
                    transform: `translate(${pc.x}px, ${pc.y}px) rotate(${pc.rot0}deg)`,
                    clipPath: pc.clip,
                    background: pc.charred
                      ? "linear-gradient(160deg,#1c1209 0%,#100a05 100%)"
                      : paper.paper,
                    color: pc.charred ? "#4a3a22" : p.text,
                    opacity: 0.95,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.35)",
                    animation: `piece-fall ${pc.dur}s cubic-bezier(0.3, 0.4, 0.6, 1) ${pc.delay}s forwards`,
                    "--piece-dx": `${pc.dx}px`,
                    "--piece-rot": `${pc.rot1}deg`,
                    "--piece-fall": `${pc.fall}px`,
                  } as React.CSSProperties}
                >
                  <div className="w-full h-full overflow-hidden">
                    <div
                      className="absolute p-2 flex flex-col"
                      style={{
                        width: POST_W,
                        height: POST_H,
                        left: -pc.x,
                        top: -pc.y,
                      }}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <PlatformLogo id={p.id} className="w-5 h-5" />
                        <p className="font-bold text-[10px]">{p.handlePrefix}rage_room_user</p>
                      </div>
                      {postImage ? (
                        <img src={postImage} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <p className="text-[10px] leading-tight break-words">{postText}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <p className="text-white font-black text-2xl tracking-widest drop-shadow-lg">
                  DEMOLISHED
                </p>
                <p className="text-white/60 text-xs mt-1">The post is in pieces.</p>
              </div>
            </>
          )}

          {postDroppedBySpit && (
            <div className="absolute inset-0 flex flex-col items-end justify-end pointer-events-none">
              <div className="relative w-full">
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 h-16 rounded-[50%] bg-[#d8e8c0]/90 blur-[1px]" />
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1/2 h-8 rounded-[50%] bg-[#b8d09a]/80" />
                <div className="absolute bottom-1 left-1/4 w-10 h-4 rounded-full bg-[#f0f8e0]/70 blur-[2px]" />
                <p className="absolute -top-10 w-full text-center text-white font-black text-2xl tracking-widest drop-shadow-lg">
                  SLIMED!
                </p>
              </div>
            </div>
          )}

          {postConsumed && !postShattered && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-white font-black text-3xl tracking-widest">CONSUMED</p>
              <p className="text-white/50 text-xs mt-2">Reduced to ash and smoke.</p>
            </div>
          )}

          {noAmmoFlash && !postDown && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <div className="text-center">
                <Icons.CircleDot className="w-10 h-10 text-amber-400 mx-auto mb-2" />
                <p className="text-white font-bold">Out of ammo!</p>
                <p className="text-white/60 text-sm">Buy more in the shop.</p>
              </div>
            </div>
          )}
        </div>

        {/* Shooting range: retrieve the target to inspect your grouping */}
        {isShootingRange && rangeShots > 0 && !postDown && !targetRetrieved && (
          <button
            onClick={handleRetrieveTarget}
            className="px-5 py-2.5 rounded-xl bg-zinc-200 hover:bg-white text-zinc-900 text-sm font-bold transition flex items-center gap-2 shadow-lg"
          >
            <Icons.Crosshair className="w-4 h-4" />
            Retrieve Target ({shotMarks.length} hit{shotMarks.length === 1 ? "" : "s"})
          </button>
        )}

        {isShootingRange && targetRetrieved && (
          <div className="w-full max-w-sm mx-auto px-4 py-3 rounded-xl bg-zinc-900/90 border border-zinc-600 text-center">
            <p className="text-zinc-200 font-bold text-sm mb-1">Target Analysis</p>
            <div className="flex items-center justify-center gap-5 text-xs">
              <span className="text-red-300 font-bold">{shotMarks.length} hit{shotMarks.length === 1 ? "" : "s"}</span>
              <span className="text-amber-300 font-bold">{bullseyes} in the 10-ring</span>
              {shotMarks.length >= 2 && (
                <span className="text-zinc-300">{Math.round(groupRadius)}px group</span>
              )}
            </div>
            <button
              onClick={handleSendTargetBack}
              className="mt-2 px-4 py-1.5 rounded-lg bg-zinc-200 hover:bg-white text-zinc-900 text-xs font-bold transition"
            >
              Send Target Back — Keep Shooting
            </button>
          </div>
        )}

        {/* Color pickers */}
        {isPaintMode && !postDown && (
          <div className="flex items-center gap-2 flex-wrap justify-center max-w-md">
            {PAINT_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => {
                  playSound("click");
                  setPaintColor(c);
                }}
                className={`w-7 h-7 rounded-full border-2 transition ${
                  paintColor === c
                    ? "border-white scale-125"
                    : "border-white/30"
                }`}
                style={{ background: c }}
              />
            ))}
          </div>
        )}

        {/* Kick shoe + style picker */}
        {weapon.mode === "kick" && !postDown && (
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-2 flex-wrap justify-center">
              <span className="text-[10px] uppercase tracking-wider text-white/50 font-bold">Footwear</span>
              {KICK_SHOES.map((s, i) => (
                <button
                  key={s}
                  onClick={() => {
                    playSound("click");
                    onSetKickShoe(i);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                    kickShoe === i
                      ? "bg-white text-black border-white"
                      : "bg-black/30 text-white/70 border-white/20 hover:border-white/40"
                  }`}
                >
                  {s === "sneakers" ? "Sneakers" : "Boots"}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap justify-center">
              {KICK_STYLES.map((k, i) => (
                <button
                  key={k.name}
                  onClick={() => {
                    playSound("click");
                    onSetKickStyle(i);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition ${
                    kickStyle === i
                      ? "bg-amber-500 text-black border-amber-500"
                      : "bg-black/30 text-white/70 border-white/20 hover:border-white/40"
                  }`}
                >
                  {k.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Spit counter */}
        {weapon.mode === "spit" && !postDown && (
          <div className="text-[11px] text-white/50 font-bold">{spitCount}/10 spits</div>
        )}

        {/* Kick rip counter */}
        {weapon.mode === "kick" && !postDown && (
          <div className="text-[11px] text-white/50 font-bold">{kickCount}/{KICKS_TO_RIP} kicks — rip it apart!</div>
        )}

        {/* Member-only hype voice: record / upload / play while raging */}
        <HypeVoicePanel isMember={isMember} onOpenMembership={onOpenMembership} />

        {/* Weapon toolbar */}
        <div className="w-full max-w-4xl">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 px-1">
            {WEAPONS.map((w) => {
              const Icon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[w.icon] ?? Icons.Circle;
              const isActive = activeWeapon === w.id;
              const wOwned = isMember || !w.premium || ownedWeapons.includes(w.id);
              return (
                <button
                  key={w.id}
                  onClick={() => {
                    playSound("click");
                    if (!wOwned) {
                      onOpenShop();
                      return;
                    }
                    setActiveWeapon(w.id);
                  }}
                  className={`shrink-0 flex flex-col items-center gap-1 px-3 py-2 rounded-xl border transition-all min-w-[72px] relative ${
                    isActive
                      ? "bg-white text-black border-white scale-105"
                      : "bg-black/30 text-white/70 border-white/10 hover:bg-black/50 hover:border-white/30"
                  } ${!wOwned ? "opacity-60" : ""}`}
                  title={w.description}
                >
                  {!wOwned && (
                    <Icons.Lock className="absolute top-1 right-1 w-3 h-3 text-amber-400" />
                  )}
                  {w.id === "gasoline-can" && gasCanOwned && (
                    <span
                      className={`absolute top-1 left-1 text-[9px] font-black px-1 rounded ${
                        gasolineUses > 0 ? "bg-amber-500 text-black" : "bg-red-600 text-white"
                      }`}
                    >
                      {gasolineUses}
                    </span>
                  )}
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium leading-tight text-center">{w.name}</span>
                  {isMember ? (
                    <span className="text-[9px] text-amber-300 flex items-center gap-0.5">
                      <Icons.Infinity className="w-2.5 h-2.5" />
                    </span>
                  ) : (
                    w.ammoCost > 0 && (
                      <span className="text-[9px] opacity-70 flex items-center gap-0.5">
                        <Icons.CircleDot className="w-2.5 h-2.5" />
                        {w.ammoCost}
                      </span>
                    )
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {gasCanSelected && gasCanOwned && gasolineUses <= 0 && (
          <button
            onClick={() => { playSound("click"); onOpenShop(); }}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold transition flex items-center gap-2"
          >
            <Icons.Fuel className="w-4 h-4" />
            Gas can empty — refill (5 more burns, $1.99)
          </button>
        )}

        {/* Mosh pit refill prompt */}
        {moshSelected && !moshCanFight && !isMember && (
          <button
            onClick={() => { playSound("click"); onOpenShop(); }}
            className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition flex items-center gap-2"
          >
            <Icons.Users className="w-4 h-4" />
            First mosh was free — 3 more fights for $0.99
          </button>
        )}

        {/* Action bar */}
        <div className="flex items-center gap-3 flex-wrap justify-center">
          <button
            onClick={handleFinishRound}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold shadow-lg transition-all hover:scale-105 active:scale-95"
          >
            <Icons.CheckCircle className="w-5 h-5" />
            I'm Done — Finish Round
          </button>
          <button
            onClick={handleDetonate}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-700 hover:bg-red-600 text-white font-bold shadow-lg shadow-red-900/40 transition-all hover:scale-105 active:scale-95"
          >
            <Icons.Bomb className="w-5 h-5" />
            Detonate
          </button>
        </div>
      </div>

      {/* Mosh pit corner button + fight overlay */}
      {moshSelected && !postDown && !moshActive && (
        <MoshCornerButton onMosh={handleMosh} disabled={!moshCanFight && !isMember} />
      )}
      <MoshPitFight active={moshActive} onDone={handleMoshDone} />

      {/* Hype voice: loops your own recording over the rage music */}
      <HypeVoicePlayer active={!cooldown && !moshActive} />

      {/* Masked crowd cheering */}
      <Crowd active={crowdActive} />

      {/* Crowd indicator */}
      {crowdActive && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-black/70 backdrop-blur border border-white/20 flex items-center gap-2">
          <Icons.Users className="w-4 h-4 text-amber-400" />
          <span className="text-white text-sm font-medium">The crowd is cheering you on!</span>
        </div>
      )}

      {/* Cooldown */}
      {cooldown && (
        <CooldownOverlay
          onContinueRaging={handleContinueRaging}
          onDone={handleDoneCalm}
        />
      )}

      {detonating && (
        <DetonationBomb
          onDefused={() => setDetonating(false)}
          onDetonated={handleDetonated}
          onCancel={() => setDetonating(false)}
        />
      )}
    </div>
  );
}
