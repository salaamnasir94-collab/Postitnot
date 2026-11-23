import * as Icons from "lucide-react";
import { AMMO_PACKS, WEAPONS } from "@/data";
import type { WeaponId } from "@/types";
import { playSound } from "@/sound";

interface Props {
  ammo: number;
  ownedWeapons: WeaponId[];
  onBuyAmmo: (packId: string) => void;
  onBuyWeapon: (id: WeaponId) => void;
  onClose: () => void;
}

export function ShopModal({ ammo, ownedWeapons, onBuyAmmo, onBuyWeapon, onClose }: Props) {
  const premiumWeapons = WEAPONS.filter((w) => w.premium);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#12121a] shadow-2xl">
        <div className="sticky top-0 bg-[#12121a] border-b border-white/10 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Icons.ShoppingCart className="w-6 h-6 text-amber-400" />
            <h2 className="text-white font-bold text-lg">Armory & Ammo Shop</h2>
          </div>
          <button onClick={() => { playSound("click"); onClose(); }} className="text-white/40 hover:text-white">
            <Icons.X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between rounded-xl bg-white/5 border border-white/10 px-4 py-3">
            <span className="text-white/60 text-sm">Your ammo</span>
            <span className="text-white font-bold flex items-center gap-2">
              <Icons.CircleDot className="w-4 h-4 text-amber-400" />
              {ammo}
            </span>
          </div>

          {/* Ammo packs */}
          <section>
            <h3 className="text-white/80 text-sm font-semibold mb-3">Ammo Packs</h3>
            <div className="grid grid-cols-2 gap-3">
              {AMMO_PACKS.map((pack) => (
                <button
                  key={pack.id}
                  onClick={() => { playSound("cash"); onBuyAmmo(pack.id); }}
                  className={`relative rounded-xl border p-4 text-left transition-all hover:scale-[1.02] ${
                    pack.popular
                      ? "border-amber-400/60 bg-amber-500/10"
                      : "border-white/10 bg-white/5 hover:border-white/30"
                  }`}
                >
                  {pack.popular && (
                    <span className="absolute -top-2 right-3 px-2 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-bold">
                      BEST VALUE
                    </span>
                  )}
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Icons.CircleDot className="w-4 h-4 text-amber-400" />
                    {pack.ammo}
                  </div>
                  {pack.bonus > 0 && (
                    <div className="text-green-400 text-xs font-medium">+{pack.bonus} bonus</div>
                  )}
                  <div className="text-white/50 text-xs mt-1">{pack.priceLabel}</div>
                </button>
              ))}
            </div>
          </section>

          {/* Premium weapons */}
          <section>
            <h3 className="text-white/80 text-sm font-semibold mb-3">High-Tech Weapons</h3>
            <div className="space-y-2">
              {premiumWeapons.map((w) => {
                const owned = ownedWeapons.includes(w.id);
                const Icon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[w.icon] ?? Icons.Circle;
                return (
                  <div
                    key={w.id}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3"
                  >
                    <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium text-sm">{w.name}</p>
                      <p className="text-white/50 text-xs truncate">{w.description}</p>
                      <p className="text-white/40 text-[10px] mt-0.5">
                        {w.ammoCost} ammo per shot
                      </p>
                    </div>
                    {owned ? (
                      <span className="text-green-400 text-xs font-bold flex items-center gap-1 shrink-0">
                        <Icons.Check className="w-3.5 h-3.5" /> Owned
                      </span>
                    ) : (
                      <button
                        onClick={() => { playSound("cash"); onBuyWeapon(w.id); }}
                        className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold shrink-0 transition"
                      >
                        {w.priceLabel}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <p className="text-white/30 text-xs text-center">
            Free weapons are always available. Premium weapons are yours forever
            once unlocked — ammo is what you buy to keep firing. All purchases
            go through secure Stripe checkout.
          </p>
        </div>
      </div>
    </div>
  );
}
