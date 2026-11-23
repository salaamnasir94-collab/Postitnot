const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// Server-side grant catalog: how much ammo / which item each purchase yields.
const GRANTS: Record<string, Record<string, { ammo?: number }>> = {
  ammo: {
    starter: { ammo: 50 },
    standard: { ammo: 170 },
    big: { ammo: 475 },
    mega: { ammo: 1250 },
  },
  weapon: {
    "rocket-launcher": {},
    "gasoline-can": {},
    "mosh-pit": {},
    railgun: {},
    "emp-grenade": {},
  },
  room: {
    beach: {},
    casino: {},
    airplane: {},
    "vac-cage": {},
    basketball: {},
    football: {},
    tennis: {},
    soccer: {},
    "music-studio": {},
    car: {},
    volcano: {},
    "space-station": {},
    arena: {},
  },
  membership: {
    "3day-pass": {},
  },
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const sessionId = String(body.sessionId ?? "");
    const playerId = String(body.playerId ?? "").slice(0, 64);

    if (!sessionId || !playerId) {
      return json({ error: "Missing session or player id" }, 400);
    }

    const { createClient } = await import("npm:@supabase/supabase-js@2.45.4");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Find the order. It must be paid AND belong to this player.
    const { data: order, error } = await supabase
      .from("orders")
      .select("id, player_id, item_type, item_id, status")
      .eq("session_id", sessionId)
      .maybeSingle();

    if (error || !order) {
      return json({ error: "Order not found" }, 404);
    }
    if (order.player_id !== playerId) {
      return json({ error: "Order does not belong to this player" }, 403);
    }
    if (order.status === "granted") {
      return json({ error: "This purchase has already been applied" }, 409);
    }
    if (order.status !== "paid") {
      return json({ error: "Payment not confirmed yet" }, 402);
    }

    const grant = GRANTS[order.item_type]?.[order.item_id];
    if (!grant) {
      return json({ error: "Unknown item" }, 400);
    }

    // Single-use claim: flip paid -> granted in one statement so two
    // concurrent or replayed calls can never both be served. If no row
    // comes back, another request already consumed this order.
    const { data: claimed, error: claimErr } = await supabase
      .from("orders")
      .update({ status: "granted" })
      .eq("session_id", sessionId)
      .eq("player_id", playerId)
      .eq("status", "paid")
      .select("id")
      .maybeSingle();

    if (claimErr) {
      console.error("order claim failed", claimErr);
      return json({ error: "Could not verify payment" }, 500);
    }
    if (!claimed) {
      return json({ error: "This purchase has already been applied" }, 409);
    }

    // Membership purchase: activate the 3-day pass server-side so the
    // browser can never grant itself membership. Active members get every
    // weapon and unlimited ammo for the duration of the pass.
    if (order.item_type === "membership") {
      let expiresAt = new Date(Date.now() + 3 * 24 * 3600 * 1000);
      const { data: existing } = await supabase
        .from("memberships")
        .select("expires_at, active")
        .eq("player_id", playerId)
        .maybeSingle();
      if (existing?.active && new Date(existing.expires_at) > new Date()) {
        expiresAt = new Date(
          new Date(existing.expires_at).getTime() + 3 * 24 * 3600 * 1000,
        );
      }
      const { error: upsertErr } = await supabase
        .from("memberships")
        .upsert({
          player_id: playerId,
          active: true,
          expires_at: expiresAt.toISOString(),
          updated_at: new Date().toISOString(),
        });
      if (upsertErr) {
        console.error("membership upsert failed", upsertErr);
        return json({ error: "Could not activate membership" }, 500);
      }
      return json({ ok: true, itemType: "membership", itemId: "3day-pass" });
    }

    // Return what the client should grant. The client applies this to its
    // local player state (ammo/weapons/rooms). The authoritative record of
    // "paid" lives in the orders table, which the client cannot touch.
    return json({
      ok: true,
      itemType: order.item_type,
      itemId: order.item_id,
      ammo: grant.ammo ?? 0,
    });
  } catch (err) {
    console.error("verify-checkout error", err);
    return json({ error: "Could not verify payment" }, 500);
  }
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
