const URL = import.meta.env.VITE_SUPABASE_URL as string;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

const PLAYER_KEY = "postitnot_player_id_v1";

/** Stable anonymous device id used to tie orders to this device. */
export function getPlayerId(): string {
  try {
    let id = localStorage.getItem(PLAYER_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(PLAYER_KEY, id);
    }
    return id;
  } catch {
    return "anon-player";
  }
}

export interface CheckoutResult {
  url?: string;
  error?: string;
}

export async function startCheckout(
  itemType: "ammo" | "weapon" | "room" | "membership",
  itemId: string,
): Promise<CheckoutResult> {
  try {
    const res = await fetch(`${URL}/functions/v1/create-checkout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ANON}`,
      },
      body: JSON.stringify({
        itemType,
        itemId,
        playerId: getPlayerId(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.error ?? "Could not start checkout" };
    }
    return { url: data.url };
  } catch {
    return { error: "Network error. Please try again." };
  }
}

export interface VerifyResult {
  ok: boolean;
  itemType?: string;
  itemId?: string;
  ammo?: number;
  error?: string;
}

export async function verifyCheckout(sessionId: string): Promise<VerifyResult> {
  try {
    const res = await fetch(`${URL}/functions/v1/verify-checkout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ANON}`,
      },
      body: JSON.stringify({
        sessionId,
        playerId: getPlayerId(),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error ?? "Could not verify payment" };
    }
    return { ok: true, ...data };
  } catch {
    return { ok: false, error: "Network error. Please try again." };
  }
}
