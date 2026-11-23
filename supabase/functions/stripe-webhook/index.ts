import Stripe from "npm:stripe@16.12.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") ?? "", {
  apiVersion: "2025-03-31.basil",
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      return json({ error: "Missing signature" }, 400);
    }

    const raw = await req.text();
    const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";

    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(
        raw,
        signature,
        secret,
      );
    } catch (err) {
      console.error("webhook signature verification failed", err);
      return json({ error: "Invalid signature" }, 400);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const sessionId = session.id;

      const { createClient } = await import("npm:@supabase/supabase-js@2.45.4");
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      );

      // Mark the order paid. This is the ONLY place an order becomes paid.
      // Only pending orders move: a redelivered webhook must not reset a granted order.
      const { error: updateErr } = await supabase
        .from("orders")
        .update({ status: "paid" })
        .eq("session_id", sessionId)
        .eq("status", "pending");
      if (updateErr) {
        console.error("order paid update failed", updateErr);
        return json({ error: "Could not record payment" }, 500);
      }
    }

    return json({ received: true });
  } catch (err) {
    console.error("stripe-webhook error", err);
    return json({ error: "Webhook error" }, 500);
  }
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
