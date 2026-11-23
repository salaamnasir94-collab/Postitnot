import { supabase } from "@/supabase";

export interface StarCenterData {
  generated_at: string;
  totals: {
    installs: number;
    shares: number;
    rewards: number;
    purchases: number;
    rounds: number;
    feedback: number;
    revenue_cents: number;
  };
  downloads_by_day: { day: string; count: number; ios: number; android: number; web: number }[];
  downloads_by_geo: { country: string | null; region: string | null; city: string | null; continent: string | null; count: number }[];
  shares_by_day: { day: string; count: number }[];
  rewards_by_day: { day: string; count: number; ammo: number }[];
  weapon_ranking: { item_id: string; purchases: number; revenue_cents: number }[];
  room_ranking: { item_id: string; purchases: number; revenue_cents: number }[];
  ammo_ranking: { item_id: string; purchases: number; revenue_cents: number }[];
  rage_durations: {
    rounds: number;
    total_seconds: number;
    avg_seconds: number;
    max_seconds: number;
  };
  demographics: {
    gender: { gender: string; count: number }[];
    by_geo: { country: string; count: number }[];
    email_opt_in: number;
    feedback_total: number;
  };
  recent_feedback: {
    email: string | null;
    gender: string | null;
    rating: number | null;
    category: string | null;
    message: string;
    created_at: string;
  }[];
}

export async function callStarCenter(
  pin: string,
): Promise<{ ok: boolean; data?: StarCenterData; error?: string }> {
  try {
    const { data, error } = await supabase.rpc("star_center_data", {
      p_pin: pin,
    });
    if (error) {
      // Wrong PIN or unauthorized caller — same neutral failure
      return { ok: false };
    }
    return { ok: true, data: data as StarCenterData };
  } catch {
    return { ok: false };
  }
}

/** Submit user feedback. Email and gender are optional. */
export async function submitFeedback(input: {
  playerId: string;
  email?: string;
  gender?: string;
  rating?: number;
  category?: string;
  message: string;
}): Promise<boolean> {
  try {
    const { error } = await supabase.from("feedback").insert({
      player_id: input.playerId,
      email: input.email ?? null,
      gender: input.gender ?? null,
      rating: input.rating ?? null,
      category: input.category ?? null,
      message: input.message,
    });
    return !error;
  } catch {
    return false;
  }
}
