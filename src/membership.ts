import { supabase } from "@/supabase";
import { getPlayerId } from "@/checkout";

export const MEMBERSHIP_PRICE_LABEL = "$2.99";
export const MEMBERSHIP_DURATION_DAYS = 3;

export interface MembershipStatus {
  active: boolean;
  expiresAt: string | null;
}

/** Read this device's membership from the server (server is authoritative). */
export async function fetchMembership(): Promise<MembershipStatus> {
  try {
    const { data, error } = await supabase
      .from("memberships")
      .select("active, expires_at")
      .eq("player_id", getPlayerId())
      .maybeSingle();

    if (error || !data) return { active: false, expiresAt: null };
    const active =
      data.active === true && new Date(data.expires_at) > new Date();
    return { active, expiresAt: data.expires_at ?? null };
  } catch {
    return { active: false, expiresAt: null };
  }
}

export interface RageProfile {
  rageName: string;
  age: string;
  ethnicity: string;
  hometown: string;
}

const EMPTY_PROFILE: RageProfile = {
  rageName: "",
  age: "",
  ethnicity: "",
  hometown: "",
};

/** Load this device's rage profile (all fields optional). */
export async function fetchRageProfile(): Promise<RageProfile> {
  try {
    const { data } = await supabase
      .from("rage_profiles")
      .select("rage_name, age, ethnicity, hometown")
      .eq("player_id", getPlayerId())
      .maybeSingle();
    if (!data) return { ...EMPTY_PROFILE };
    return {
      rageName: data.rage_name ?? "",
      age: data.age != null ? String(data.age) : "",
      ethnicity: data.ethnicity ?? "",
      hometown: data.hometown ?? "",
    };
  } catch {
    return { ...EMPTY_PROFILE };
  }
}

/** Save the rage profile. All fields optional. */
export async function saveRageProfile(profile: RageProfile): Promise<boolean> {
  try {
    const { error } = await supabase.from("rage_profiles").upsert({
      player_id: getPlayerId(),
      rage_name: profile.rageName.trim() || null,
      age: profile.age.trim() ? Number(profile.age) : null,
      ethnicity: profile.ethnicity.trim() || null,
      hometown: profile.hometown.trim() || null,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

export interface SharePost {
  id: string;
  rageName: string | null;
  roomId: string;
  caption: string | null;
  rounds: number;
  durationSeconds: number;
  createdAt: string;
}

/** Member-only feed: read requires an active membership (enforced in RLS). */
export async function fetchShareFeed(): Promise<{
  ok: boolean;
  posts: SharePost[];
}> {
  try {
    const { data, error } = await supabase
      .from("rage_shares")
      // player_id is deliberately excluded: it identifies the device and is
      // not readable by the client.
      .select("id, rage_name, room_id, caption, rounds, duration_seconds, created_at")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) return { ok: false, posts: [] };
    return {
      ok: true,
      posts: (data ?? []).map((row) => ({
        id: row.id,
        rageName: row.rage_name,
        roomId: row.room_id,
        caption: row.caption,
        rounds: row.rounds ?? 0,
        durationSeconds: row.duration_seconds ?? 0,
        createdAt: row.created_at,
      })),
    };
  } catch {
    return { ok: false, posts: [] };
  }
}

/** Share a rage experience into the member-only feed. */
export async function postShare(input: {
  rageName: string | null;
  roomId: string;
  caption: string;
  rounds: number;
  durationSeconds: number;
}): Promise<boolean> {
  try {
    const { error } = await supabase.from("rage_shares").insert({
      player_id: getPlayerId(),
      rage_name: input.rageName,
      room_id: input.roomId,
      caption: input.caption,
      rounds: input.rounds,
      duration_seconds: input.durationSeconds,
    });
    return !error;
  } catch {
    return false;
  }
}
