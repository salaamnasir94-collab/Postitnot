import Stripe from "npm:stripe@16.12.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", {
  apiVersion: "2025-03-31.basil",
});

// Server-side catalog. Prices are NEVER taken from the client.
const CATALOG: Record<string, Record<string, { cents: number; name: string }>> = {
  ammo: {
    starter: { cents: 99, name: "50 Ammo" },
    standard: { cents: 199, name: "150 Ammo (+20 bonus)" },
    big: { cents: 399, name: "400 Ammo (+75 bonus)" },
    mega: { cents: 799, name: "1000 Ammo (+250 bonus)" },
  },
  weapon: {
    "rocket-launcher": { cents: 299, name: "Rocket Launcher" },
    "gasoline-can": { cents: 199, name: "Gasoline Can (5 burns)" },
    "mosh-pit": { cents: 99, name: "Mosh Pit Fights (3 fights)" },
    railgun: { cents: 299, name: "Railgun" },
    "emp-grenade": { cents: 249, name: "EMP Grenade" },
  },
  room: {
    beach: { cents: 99, name: "Beach Sunset Room" },
    casino: { cents: 99, name: "Casino Room" },
    airplane: { cents: 99, name: "Airplane Room" },
    "vac-cage": { cents: 99, name: "VAC Cage Room" },
    basketball: { cents: 99, name: "Basketball Court Room" },
    football: { cents: 99, name: "Football Field Room" },
    tennis: { cents: 99, name: "Tennis Court Room" },
    soccer: { cents: 99, name: "Soccer Field Room" },
    "music-studio": { cents: 199, name: "Music Studio Room" },
    car: { cents: 199, name: "In a Car Room" },
    volcano: { cents: 199, name: "Volcano's Edge Room" },
    "space-station": { cents: 299, name: "Space Station Room" },
    arena: { cents: 399, name: "Mega Arena Room" },
  },
  membership: {
    "3day-pass": { cents: 299, name: "Post It... Not 3-Day Membership" },
  },
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const itemType = String(body.itemType ?? "");
    const itemId = String(body.itemId ?? "");
    const playerId = String(body.playerId ?? "").slice(0, 64);

    if (!playerId) {
      return json({ error: "Missing player id" }, 400);
    }

    const entry = CATALOG[itemType]?.[itemId];
    if (!entry) {
      return json({ error: "Unknown item" }, 400);
    }

    const origin = req.headers.get("origin") ?? "https://postitnot.app";
    const successUrl = `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/?checkout=cancelled`;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: entry.cents,
            product_data: {
              name: entry.name,
              // Managed Payments requires an eligible tax code on every product.
              tax_code: "txcd_10000000",
            },
          },
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        player_id: playerId,
        item_type: itemType,
        item_id: itemId,
      },
    });

    const { createClient } = await import("npm:@supabase/supabase-js@2.45.4");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // No membership row is touched here. Starting a checkout proves nothing
    // about payment, and the player id arrives in the request body, so
    // writing here would let anyone disturb another player's pass.
    // Activation happens in verify-checkout, after Stripe confirms payment.

    // Record the pending order so the webhook can mark it paid.
    const { error: orderErr } = await supabase.from("orders").insert({
      player_id: playerId,
      session_id: session.id,
      item_type: itemType,
      item_id: itemId,
      amount_cents: entry.cents,
      status: "pending",
    });
    if (orderErr) {
      console.error("order insert failed", orderErr);
      return json({ error: "Could not start checkout" }, 500);
    }

    return json({ url: session.url });
  } catch (err) {
    console.error("create-checkout error", err);
    return json({ error: "Could not start checkout" }, 500);
  }
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
