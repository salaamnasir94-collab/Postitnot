export type PlatformId =
  | "instagram"
  | "facebook"
  | "tiktok"
  | "x"
  | "snapchat";

export type RoomId =
  | "shooting-range"
  | "dirty-garage"
  | "rooftop"
  | "beach"
  | "casino"
  | "airplane"
  | "vac-cage"
  | "basketball"
  | "football"
  | "tennis"
  | "soccer"
  | "music-studio"
  | "car"
  | "volcano"
  | "space-station"
  | "arena";

export type WeaponId =
  | "grenade"
  | "molotov"
  | "glock19"
  | "shotgun"
  | "uzi"
  | "sword"
  | "gasoline"
  | "kick"
  | "spit"
  | "middle-finger"
  | "paint-splash"
  | "mosh-pit"
  | "rocket-launcher"
  | "gasoline-can"
  | "railgun"
  | "emp-grenade";

export type ToolMode =
  | "throw"
  | "shoot"
  | "stab"
  | "burn"
  | "kick"
  | "spit"
  | "middle-finger"
  | "paint"
  | "mosh"
  | "rocket"
  | "gasoline-can"
  | "rail"
  | "emp";

export interface Platform {
  id: PlatformId;
  name: string;
  accent: string;
  bg: string;
  text: string;
  composerLabel: string;
  handlePrefix: string;
  tagline: string;
}

export interface Room {
  id: RoomId;
  name: string;
  description: string;
  premium: boolean;
  priceLabel: string;
  price: number;
  backdrop: string;
  floor: string;
  vignette: string;
  accent: string;
  /** Realistic photo of the room shown behind the post */
  image: string;
  /** True when the room is a real-world location (Infuriating Room) */
  realWorld?: boolean;
}

export interface Weapon {
  id: WeaponId;
  name: string;
  icon: string;
  mode: ToolMode;
  sound: SoundId;
  description: string;
  ammoCost: number;
  premium: boolean;
  price: number;
  priceLabel: string;
  power: number;
}

export type SoundId =
  | "grenade"
  | "molotov"
  | "fire"
  | "fire-loop"
  | "window-shatter"
  | "glock"
  | "shotgun"
  | "uzi"
  | "sword"
  | "kick"
  | "spit"
  | "paint"
  | "mosh"
  | "middle-finger"
  | "gasoline"
  | "bat"
  | "bat-alu"
  | "bat-steel"
  | "sledge"
  | "detonate"
  | "pin-pull"
  | "target-slide"
  | "wire-cut"
  | "alert"
  | "click"
  | "cash"
  | "rocket"
  | "railgun"
  | "emp"
  | "reward"
  | "flag"
  | "smash-glass"
  | "smash-ceramic"
  | "smash-electronic";

export interface Stroke {
  color: string;
  points: { x: number; y: number }[];
}

export interface PaintSplat {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  rotation: number;
  scale: number;
}

export interface DamageMark {
  id: number;
  x: number;
  y: number;
  kind: ToolMode;
  variant: number;
  scale: number;
  rotation: number;
}

export interface BurnZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  intensity: number;
}

export interface AmmoPack {
  id: string;
  ammo: number;
  price: number;
  priceLabel: string;
  bonus: number;
  popular?: boolean;
}

export interface PlayerState {
  ammo: number;
  ownedWeapons: WeaponId[];
  ownedRooms: RoomId[];
  streak: number;
  lastClaimDate: string | null;
  referralCode: string;
  referredBy: string | null;
  bonusKit: { weapons: WeaponId[]; ammo: number; expiresAt: number } | null;
  contact: { phone?: string; email?: string } | null;
  contactBonusClaimed: boolean;
  claimedReferrals: number;
  totalReferrals: number;
  /** Completed rage rounds (each finish/continue cycle = 1 round) */
  rounds: number;
  roundRewardsClaimed: number;
  /** Rage Meter 0-100: drops with smash/journal/zen sessions, rebuilds over time */
  rageMeter: number;
  meterUpdatedAt: number;
  /** Best objects smashed in a 60s Challenge */
  smashBest: number;
  /** Remaining uses of the premium Gasoline Can (5 per purchase) */
  gasolineUses: number;
  /** Remaining mosh pit fights (first one free; then 3 per $0.99 purchase) */
  moshUses: number;
  /** Whether the free first mosh pit fight has been used */
  moshFreeUsed: boolean;
  /** 0 = sneakers, 1 = boots for the kick feature */
  kickShoe: number;
  /** Last selected kick style index */
  kickStyle: number;
}

export interface ScanResult {
  ok: boolean;
  flagged: boolean;
  reason: string;
  dataUrl?: string;
}
