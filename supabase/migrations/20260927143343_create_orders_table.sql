/*
# Create orders table for Stripe payments

1. New Tables
- `orders`
  - `id` (uuid, primary key, auto-generated)
  - `player_id` (text, not null) — anonymous device identifier for the buyer
  - `session_id` (text, unique, not null) — Stripe Checkout session id
  - `item_type` (text, not null) — 'ammo' | 'weapon' | 'room'
  - `item_id` (text, not null) — which ammo pack / weapon / room
  - `amount_cents` (integer, not null) — price charged, validated server-side
  - `status` (text, not null, default 'pending') — 'pending' | 'paid'
  - `created_at` (timestamptz, default now)

2. Security
- Enable RLS on `orders`.
- Deny all direct anon/authenticated access: no policies are created.
  The browser can NEVER read or write this table. Only the edge functions,
  which run with the service role, may touch it. This prevents anyone from
  marking their own order as paid or reading another buyer's orders.
*/

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id text NOT NULL,
  session_id text UNIQUE NOT NULL,
  item_type text NOT NULL,
  item_id text NOT NULL,
  amount_cents integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_orders_player_session ON orders (player_id, session_id);
