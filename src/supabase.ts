import { createClient } from "@supabase/supabase-js";
import { getPlayerId } from "@/checkout";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

// Every request carries the device id so RLS policies (membership,
// profiles) can identify the caller without a sign-in.
export const supabase = createClient(url, anon, {
  global: {
    headers: {
      "x-player-id": getPlayerId(),
    },
  },
});

export interface ReferralRow {
  id: string;
  code: string;
  referred_by: string | null;
  created_at: string;
}

/** Record a referral when a new user enters another user's code. */
export async function recordReferral(
  code: string,
  referredBy: string,
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from("referrals").insert({
    code,
    referred_by: referredBy,
  });
  if (error) return { ok: false, error: "Could not apply that code." };
  return { ok: true };
}

/** Count how many people a given code has referred. */
export async function countReferrals(code: string): Promise<number> {
  // Reads go through a server function so referral codes are never listed
  // to the client.
  const { data, error } = await supabase.rpc("referral_count", {
    p_code: code,
  });
  if (error || data == null) return 0;
  return Number(data) || 0;
}
