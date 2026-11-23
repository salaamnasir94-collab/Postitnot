import * as Icons from "lucide-react";
import { playSound } from "@/sound";

interface Props {
  onStart: () => void;
  alertOn: boolean;
  onToggleAlert: () => void;
  ownedCount: number;
  ammo: number;
  onOpenShop: () => void;
  onOpenDaily: () => void;
  onOpenReferral: () => void;
  onOpenProfile: () => void;
  onOpenFeedback: () => void;
  onOpenStarCenter: () => void;
  onOpenMembership: () => void;
  onOpenRageProfile: () => void;
  onShared: () => void;
  canClaimDaily: boolean;
  rounds: number;
  isMember: boolean;
  meter: number;
  smashBest: number;
  onStartSmash: () => void;
  onStartJournal: () => void;
  onStartZen: () => void;
}

export function HomeScreen({
  onStart,
  alertOn,
  onToggleAlert,
  ownedCount,
  ammo,
  onOpenShop,
  onOpenDaily,
  onOpenReferral,
  onOpenProfile,
  onOpenFeedback,
  onOpenStarCenter,
  onOpenMembership,
  onOpenRageProfile,
  onShared,
  canClaimDaily,
  rounds,
  isMember,
  meter,
  smashBest,
  onStartSmash,
  onStartJournal,
  onStartZen,
}: Props) {
  return (
    <div className="min-h-screen w-full bg-[#08090f] text-white flex flex-col relative overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-red-600/20 blur-[120px] rounded-full" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[300px] bg-amber-500/10 blur-[100px] rounded-full" />

      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 max-w-3xl mx-auto text-center">
        {/* Logo */}
        <img
          src="/postitnot-logo.webp"
          alt="Post It... Not"
          className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl object-cover shadow-2xl shadow-red-900/40 mb-4"
        />

        <h1 className="text-4xl sm:text-5xl font-black tracking-tight mb-2">
          POST IT... NOT
        </h1>
        <p className="text-lg text-white/60 max-w-xl mb-2">
          The filter between your feelings and your feed.
        </p>
        <p className="text-sm text-white/40 max-w-lg mb-6">
          Vent before you post. Smash, burn, shoot, stab, scream — destroy the
          post you almost sent. Then decide if you still want to.
        </p>

        {/* Top bar: ammo + daily */}
        <div className="flex items-center gap-2 mb-6 flex-wrap justify-center">
          <button
            onClick={() => { playSound("click"); onOpenShop(); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold text-sm hover:bg-amber-500/25 transition"
          >
            <Icons.CircleDot className="w-4 h-4" />
            {ammo} ammo
          </button>
          <button
            onClick={() => { playSound("click"); onOpenDaily(); }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition border ${
              canClaimDaily
                ? "bg-green-500/15 border-green-500/30 text-green-300 hover:bg-green-500/25"
                : "bg-white/5 border-white/10 text-white/50"
            }`}
          >
            <Icons.Gift className="w-4 h-4" />
            Daily Reward
            {canClaimDaily && (
              <span className="w-2 h-2 rounded-full bg-green-400 rage-pulse" />
            )}
          </button>
        </div>

        {/* Rage Meter */}
        <div className="w-full max-w-md mb-6">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-white/60 flex items-center gap-1.5">
              <Icons.Gauge className="w-3.5 h-3.5 text-orange-400" />
              Rage Meter
            </span>
            <span className="text-xs font-bold text-orange-300">
              {Math.round(meter)}/100
            </span>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${meter}%`,
                background:
                  meter > 66
                    ? "linear-gradient(90deg,#f97316,#ef4444)"
                    : meter > 33
                      ? "linear-gradient(90deg,#fbbf24,#f97316)"
                      : "linear-gradient(90deg,#34d399,#22d3ee)",
              }}
            />
          </div>
          <p className="text-white/30 text-[11px] mt-1">
            {meter > 66
              ? "Pressure is building — time to rage"
              : meter > 33
                ? "Simmering. Smash something to bring it down"
                : "Cool and calm. Watch it rebuild over time"}
          </p>
        </div>

        {/* CTA */}
        <button
          onClick={() => { playSound("click"); onStart(); }}
          className="px-8 py-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-lg shadow-lg shadow-red-900/40 transition-all hover:scale-105 active:scale-95 flex items-center gap-2 mb-8"
        >
          <Icons.Flame className="w-5 h-5" />
          Start Raging
        </button>

        {/* Release tools */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-2xl mb-8">
          <button
            onClick={() => { playSound("click"); onStartSmash(); }}
            className="rounded-2xl border border-orange-500/30 bg-gradient-to-b from-orange-500/15 to-transparent p-4 flex flex-col items-center gap-2 hover:border-orange-400/60 hover:from-orange-500/25 transition-all"
          >
            <Icons.Hammer className="w-7 h-7 text-orange-400" />
            <span className="text-sm font-bold">Smash Room</span>
            <span className="text-[10px] text-white/40 leading-tight">
              Fling phones, plates & glasses. Real physics. ASMR shatter.
            </span>
            {smashBest > 0 && (
              <span className="text-[10px] text-orange-300 font-bold">
                Best: {smashBest}
              </span>
            )}
          </button>
          <button
            onClick={() => { playSound("click"); onStartJournal(); }}
            className="rounded-2xl border border-purple-500/30 bg-gradient-to-b from-purple-500/15 to-transparent p-4 flex flex-col items-center gap-2 hover:border-purple-400/60 hover:from-purple-500/25 transition-all"
          >
            <Icons.BookOpen className="w-7 h-7 text-purple-300" />
            <span className="text-sm font-bold">Rage Journal</span>
            <span className="text-[10px] text-white/40 leading-tight">
              Write it. Rate it. Burn it. Gone forever.
            </span>
          </button>
          <button
            onClick={() => { playSound("click"); onStartZen(); }}
            className="rounded-2xl border border-cyan-500/30 bg-gradient-to-b from-cyan-500/15 to-transparent p-4 flex flex-col items-center gap-2 hover:border-cyan-400/60 hover:from-cyan-500/25 transition-all"
          >
            <Icons.Wind className="w-7 h-7 text-cyan-300" />
            <span className="text-sm font-bold">Zen Mode</span>
            <span className="text-[10px] text-white/40 leading-tight">
              Guided 4-4-4 breathing to return to baseline.
            </span>
          </button>
        </div>

        {/* Features grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl mb-8">
          <Feature icon="Target" label="5 Platforms" />
          <Feature icon="Palette" label="23 Weapons" />
          <Feature icon="Building2" label="3 Free Rooms" />
          <Feature icon="Crown" label={`${ownedCount} Unlocked`} />
        </div>

        {/* Secondary actions */}
        <div className="grid grid-cols-2 gap-3 w-full max-w-md mb-6">
          <button
            onClick={() => { playSound("click"); onOpenReferral(); onShared(); }}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-300 text-sm font-medium hover:bg-green-500/20 transition"
          >
            <Icons.Share2 className="w-4 h-4" />
            Refer & Earn
          </button>
          <button
            onClick={() => { playSound("click"); onOpenFeedback(); }}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-pink-500/10 border border-pink-500/30 text-pink-300 text-sm font-medium hover:bg-pink-500/20 transition"
          >
            <Icons.MessageSquareHeart className="w-4 h-4" />
            Give Feedback
          </button>
          <button
            onClick={() => { playSound("click"); onOpenProfile(); }}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-sm font-medium hover:bg-blue-500/20 transition"
          >
            <Icons.User className="w-4 h-4" />
            My Info
          </button>
          <button
            onClick={() => { playSound("click"); onOpenRageProfile(); }}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm font-medium hover:bg-red-500/20 transition"
          >
            <Icons.Flame className="w-4 h-4" />
            Rage Profile
          </button>
          <button
            onClick={() => { playSound("click"); onOpenMembership(); }}
            className={`col-span-2 flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-bold transition ${
              isMember
                ? "bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25"
                : "bg-amber-500 text-black hover:bg-amber-400 shadow-lg shadow-amber-500/20 hover:scale-[1.02]"
            }`}
          >
            <Icons.Crown className="w-4 h-4" />
            {isMember
              ? "Membership Active — Member Feed"
              : "Go Member: All Weapons + Unlimited Ammo"}
          </button>
          <div className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white/60 text-sm font-medium">
            <Icons.Repeat className="w-4 h-4" />
            {rounds} round{rounds === 1 ? "" : "s"} raged
          </div>
        </div>

        {/* Alert toggle */}
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center shrink-0">
            <Icons.BellRing className="w-6 h-6 text-red-400" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-semibold text-sm">Social Media Alert</p>
            <p className="text-xs text-white/50">
              Get warned before you open any platform
            </p>
          </div>
          <button
            onClick={() => { playSound("click"); onToggleAlert(); }}
            className={`relative w-14 h-7 rounded-full transition-colors ${
              alertOn ? "bg-green-500" : "bg-white/20"
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
                alertOn ? "translate-x-7" : ""
              }`}
            />
          </button>
        </div>

        <p className="text-white/30 text-xs mt-6 max-w-md">
          A detonation bomb scrubs all your rage room activity. Cut the green
          wire to save it, or let it blow and erase everything.
        </p>

        {/* Owner-only Star Center access */}
        <button
          onClick={() => { playSound("click"); onOpenStarCenter(); }}
          className="mt-6 flex items-center gap-2 px-4 py-2 rounded-lg text-white/25 hover:text-white/60 text-xs transition"
        >
          <Icons.Star className="w-3.5 h-3.5" />
          Star Center
        </button>
      </div>

    </div>
  );
}

function Feature({ icon, label }: { icon: string; label: string }) {
  const Icon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[icon] ?? Icons.Circle;
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-4 flex flex-col items-center gap-2">
      <Icon className="w-5 h-5 text-white/70" />
      <span className="text-xs text-white/60 font-medium">{label}</span>
    </div>
  );
}
