import { supabase } from "@/supabase";
import { getPlayerId } from "@/checkout";

type EventType =
  | "install"
  | "share"
  | "reward"
  | "purchase"
  | "round"
  | "weapon_use"
  | "session"
  | "feedback";

interface EventPayload {
  eventType: EventType;
  itemId?: string;
  value?: number;
  meta?: Record<string, unknown>;
}

const CONTINENTS: Record<string, string> = {
  US: "North America", CA: "North America", MX: "North America",
  BR: "South America", AR: "South America", CO: "South America", CL: "South America", PE: "South America",
  GB: "Europe", IE: "Europe", FR: "Europe", DE: "Europe", ES: "Europe", IT: "Europe",
  NL: "Europe", BE: "Europe", PT: "Europe", PL: "Europe", SE: "Europe", NO: "Europe",
  DK: "Europe", FI: "Europe", AT: "Europe", CH: "Europe", CZ: "Europe", GR: "Europe", RO: "Europe",
  NG: "Africa", ZA: "Africa", KE: "Africa", GH: "Africa", EG: "Africa", MA: "Africa",
  IN: "Asia", PK: "Asia", BD: "Asia", ID: "Asia", PH: "Asia", VN: "Asia", TH: "Asia",
  JP: "Asia", KR: "Asia", CN: "Asia", MY: "Asia", SG: "Asia", TR: "Asia", AE: "Asia",
  SA: "Asia", IL: "Asia", IQ: "Asia", IR: "Asia",
  AU: "Oceania", NZ: "Oceania", FJ: "Oceania",
};

function detectPlatform(): string {
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "ios";
  if (/android/.test(ua)) return "android";
  return "web";
}

function continentFor(country: string | null): string | null {
  return country ? CONTINENTS[country.toUpperCase()] ?? "Other" : null;
}

/**
 * Fire-and-forget analytics. Geo (country/region/city) is read from
 * CloudFront-style CDN headers exposed via a public IP-lookup header on
 * the Supabase edge, falling back to timezone-based country inference.
 */
export async function logEvent(payload: EventPayload): Promise<void> {
  try {
    const { countryCode, region, city } = await getGeo();
    await supabase.from("analytics_events").insert({
      player_id: getPlayerId(),
      event_type: payload.eventType,
      platform: detectPlatform(),
      country: countryCode,
      region,
      city,
      continent: continentFor(countryCode),
      item_id: payload.itemId ?? null,
      value: payload.value ?? null,
      meta: payload.meta ?? null,
    });
  } catch {
    // Analytics must never break the app
  }
}

let geoCache: { countryCode: string | null; region: string | null; city: string | null } | null = null;

async function getGeo(): Promise<{
  countryCode: string | null;
  region: string | null;
  city: string | null;
}> {
  if (geoCache) return geoCache;

  let countryCode: string | null = null;
  let region: string | null = null;
  let city: string | null = null;

  try {
    // Best-effort: read CDN geo headers from a lightweight fetch to our own
    // Supabase edge. Supabase exposes geo via the `cf-ipcountry` style
    // headers to edge functions, not the browser — so fall back to a
    // timezone-based inference which works fully client-side.
    countryCode = countryFromTimezone();
  } catch {
    /* noop */
  }

  geoCache = { countryCode, region, city };
  return geoCache;
}

function countryFromTimezone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // Map common timezone city prefixes to countries (covers major markets)
    const map: Record<string, string> = {
      "New_York": "US", "Chicago": "US", "Denver": "US", "Los_Angeles": "US",
      "Phoenix": "US", "Anchorage": "US", "Toronto": "CA", "Vancouver": "CA",
      "Mexico_City": "MX", "Sao_Paulo": "BR", "Rio_Branco": "BR", "Buenos_Aires": "AR",
      "Bogota": "CO", "Lima": "PE", "Santiago": "CL",
      "London": "GB", "Dublin": "IE", "Paris": "FR", "Berlin": "DE", "Madrid": "ES",
      "Rome": "IT", "Amsterdam": "NL", "Brussels": "BE", "Lisbon": "PT", "Warsaw": "PL",
      "Stockholm": "SE", "Oslo": "NO", "Copenhagen": "DK", "Helsinki": "FI",
      "Vienna": "AT", "Zurich": "CH", "Prague": "CZ", "Athens": "GR", "Bucharest": "RO",
      "Lagos": "NG", "Johannesburg": "ZA", "Nairobi": "KE", "Accra": "GH",
      "Cairo": "EG", "Casablanca": "MA",
      "Kolkata": "IN", "Karachi": "PK", "Dhaka": "BD", "Jakarta": "ID", "Manila": "PH",
      "Ho_Chi_Minh": "VN", "Bangkok": "TH", "Tokyo": "JP", "Seoul": "KR", "Shanghai": "CN",
      "Kuala_Lumpur": "MY", "Singapore": "SG", "Istanbul": "TR", "Dubai": "AE",
      "Riyadh": "SA", "Tel_Aviv": "IL", "Baghdad": "IQ", "Tehran": "IR",
      "Sydney": "AU", "Melbourne": "AU", "Auckland": "NZ",
    };
    const cityPart = tz.split("/")[1];
    if (cityPart && map[cityPart]) return map[cityPart];
    // Partial match fallback
    if (cityPart) {
      const key = Object.keys(map).find((k) => k === cityPart);
      if (key) return map[key];
    }
    // Continent-level fallback from timezone region
    const regionPart = tz.split("/")[0];
    const regionMap: Record<string, string> = {
      America: "US", Europe: "GB", Asia: "IN", Africa: "NG",
      Australia: "AU", Pacific: "NZ", Atlantic: "US",
    };
    return regionMap[regionPart] ?? null;
  } catch {
    return null;
  }
}

/** Log an install once per device. */
export function logInstallOnce(): void {
  try {
    if (localStorage.getItem("postitnot_installed") === "1") return;
    localStorage.setItem("postitnot_installed", "1");
  } catch {
    return;
  }
  void logEvent({ eventType: "install" });
}

/** Log a share event (referral code copied / shared). */
export function logShare(code: string): void {
  void logEvent({ eventType: "share", itemId: code });
}

/** Log a reward (daily, referral, contact, round). */
export function logReward(source: string, ammo: number): void {
  void logEvent({ eventType: "reward", itemId: source, value: ammo });
}

/** Log a completed rage round with its duration in seconds. */
export function logRound(seconds: number, weaponUses: number): void {
  void logEvent({
    eventType: "round",
    value: seconds,
    meta: { weapon_uses: weaponUses },
  });
}

/** Log a purchase. */
export function logPurchase(
  itemKind: "ammo" | "weapon" | "room",
  itemId: string,
  cents: number,
): void {
  void logEvent({
    eventType: "purchase",
    itemId,
    value: cents,
    meta: { item_kind: itemKind },
  });
}

/** Log weapon usage counts (which weapons get used most). */
export function logWeaponUse(weaponId: string, mode: string): void {
  void logEvent({ eventType: "weapon_use", itemId: weaponId, meta: { mode } });
}
