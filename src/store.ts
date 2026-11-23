import type { PlayerState, WeaponId, RoomId } from "@/types";
import {
  DEFAULT_OWNED_WEAPONS,
  FREE_ROOM_IDS,
  DAILY_REWARD_AMMO,
  CONTACT_BONUS_AMMO,
  CONTACT_BONUS_WEAPONS,
  REFERRAL_BONUS_AMMO,
  REFERRAL_BONUS_WEAPONS,
  BONUS_KIT_DURATION_MS,
} from "@/data";

const LS_KEY = "postitnot_player_v1";

export function defaultPlayer(): PlayerState {
  return {
    ammo: 60,
    ownedWeapons: [...DEFAULT_OWNED_WEAPONS],
    ownedRooms: [...FREE_ROOM_IDS],
    streak: 0,
    lastClaimDate: null,
    referralCode: makeCode(),
    referredBy: null,
    bonusKit: null,
    contact: null,
    contactBonusClaimed: false,
    claimedReferrals: 0,
    totalReferrals: 0,
    rounds: 0,
    roundRewardsClaimed: 0,
    rageMeter: 80,
    meterUpdatedAt: Date.now(),
    smashBest: 0,
    gasolineUses: 0,
    moshUses: 0,
    moshFreeUsed: false,
    kickShoe: 0,
    kickStyle: 0,
  };
}

function makeCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export function loadPlayer(): PlayerState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultPlayer();
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    const base = defaultPlayer();
    return { ...base, ...parsed };
  } catch {
    return defaultPlayer();
  }
}

export function savePlayer(state: PlayerState): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function canClaimDaily(state: PlayerState): boolean {
  return state.lastClaimDate !== todayKey();
}

export function claimDaily(state: PlayerState): PlayerState {
  if (!canClaimDaily(state)) return state;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const streak = state.lastClaimDate === yesterday ? state.streak + 1 : 1;
  return {
    ...state,
    ammo: state.ammo + DAILY_REWARD_AMMO,
    streak,
    lastClaimDate: todayKey(),
  };
}

export function spendAmmo(state: PlayerState, amount: number): PlayerState {
  return { ...state, ammo: Math.max(0, state.ammo - amount) };
}

export function addAmmo(state: PlayerState, amount: number): PlayerState {
  return { ...state, ammo: state.ammo + amount };
}

export function ownWeapon(state: PlayerState, id: WeaponId): PlayerState {
  if (state.ownedWeapons.includes(id)) return state;
  return { ...state, ownedWeapons: [...state.ownedWeapons, id] };
}

export function ownRoom(state: PlayerState, id: RoomId): PlayerState {
  if (state.ownedRooms.includes(id)) return state;
  return { ...state, ownedRooms: [...state.ownedRooms, id] };
}

/** Optional contact info → 3-day bonus kit. */
export function claimContactBonus(
  state: PlayerState,
  contact: { phone?: string; email?: string },
): PlayerState {
  if (state.contactBonusClaimed) return state;
  return {
    ...state,
    contact,
    contactBonusClaimed: true,
    ammo: state.ammo + CONTACT_BONUS_AMMO,
    ownedWeapons: Array.from(new Set([...state.ownedWeapons, ...CONTACT_BONUS_WEAPONS])),
    bonusKit: {
      weapons: CONTACT_BONUS_WEAPONS,
      ammo: CONTACT_BONUS_AMMO,
      expiresAt: Date.now() + BONUS_KIT_DURATION_MS,
    },
  };
}

/** Referral bonus when a new user enters your code. */
export function applyReferralBonus(state: PlayerState): PlayerState {
  return {
    ...state,
    ammo: state.ammo + REFERRAL_BONUS_AMMO,
    ownedWeapons: Array.from(new Set([...state.ownedWeapons, ...REFERRAL_BONUS_WEAPONS])),
    bonusKit: {
      weapons: REFERRAL_BONUS_WEAPONS,
      ammo: REFERRAL_BONUS_AMMO,
      expiresAt: Date.now() + BONUS_KIT_DURATION_MS,
    },
  };
}

export function setReferredBy(state: PlayerState, code: string): PlayerState {
  return { ...state, referredBy: code };
}

/** Expire any bonus kit whose 3-day window has passed. */
export function expireBonusKit(state: PlayerState): PlayerState {
  if (state.bonusKit && state.bonusKit.expiresAt < Date.now()) {
    return { ...state, bonusKit: null };
  }
  return state;
}

/**
 * Round rewards: every ROUNDS_PER_REWARD completed rounds grants a small
 * ammo drop for the cheapest ammo weapon. Limited per reward tier.
 */
export const ROUNDS_PER_REWARD = 3;
export const ROUND_REWARD_AMMO = 30;

export function recordRound(state: PlayerState, seconds: number): { state: PlayerState; rewardEarned: boolean } {
  const rounds = state.rounds + 1;
  const rewardEarned = rounds % ROUNDS_PER_REWARD === 0;
  return {
    state: { ...state, rounds },
    rewardEarned,
  };
}

export function claimRoundReward(state: PlayerState): PlayerState {
  return {
    ...state,
    ammo: state.ammo + ROUND_REWARD_AMMO,
    roundRewardsClaimed: state.roundRewardsClaimed + 1,
  };
}

/** Apply a verified purchase (ammo / weapon / room) to local player state. */
export function grantPurchase(
  state: PlayerState,
  itemType: "ammo" | "weapon" | "room",
  itemId: string,
  ammo: number,
): PlayerState {
  let next = state;
  if (ammo > 0) next = addAmmo(next, ammo);
  if (itemType === "weapon") {
    next = ownWeapon(next, itemId as WeaponId);
    if (itemId === "gasoline-can") next = grantGasolineUses(next);
    if (itemId === "mosh-pit") next = grantMoshUses(next);
  }
  if (itemType === "room") next = ownRoom(next, itemId as RoomId);
  return next;
}

/**
 * Rage Meter: rebuilds at ~6 points per hour since the last session, up
 * to 100. Sessions (smash, journal burn, zen) drop it immediately.
 */
export function currentRageMeter(state: PlayerState): number {
  const hours = Math.max(0, (Date.now() - state.meterUpdatedAt) / 3600000);
  return Math.min(100, state.rageMeter + hours * 6);
}

export function dropRageMeter(state: PlayerState, amount: number): PlayerState {
  return {
    ...state,
    rageMeter: Math.max(0, currentRageMeter(state) - amount),
    meterUpdatedAt: Date.now(),
  };
}

/**
 * Gasoline Can: each purchase grants 5 uses. Buying again adds 5 more.
 */
export const GAS_CAN_USES_PER_PURCHASE = 5;

export function grantGasolineUses(state: PlayerState, purchases = 1): PlayerState {
  return { ...state, gasolineUses: state.gasolineUses + GAS_CAN_USES_PER_PURCHASE * purchases };
}

export function consumeGasolineUse(state: PlayerState): PlayerState {
  return { ...state, gasolineUses: Math.max(0, state.gasolineUses - 1) };
}

/**
 * Mosh Pit: first fight free. Afterwards each purchase grants 3 fights.
 */
export const MOSH_FREE_FIGHTS = 1;
export const MOSH_USES_PER_PURCHASE = 3;

export function canMosh(state: PlayerState): boolean {
  return !state.moshFreeUsed || state.moshUses > 0;
}

export function consumeMoshUse(state: PlayerState): PlayerState {
  if (!state.moshFreeUsed) return { ...state, moshFreeUsed: true };
  return { ...state, moshUses: Math.max(0, state.moshUses - 1) };
}

export function grantMoshUses(state: PlayerState, purchases = 1): PlayerState {
  return { ...state, moshUses: state.moshUses + MOSH_USES_PER_PURCHASE * purchases };
}

export function saveSmashBest(state: PlayerState, smashed: number): PlayerState {
  if (state.smashBest >= smashed) return state;
  return { ...state, smashBest: smashed };
}
