import { useState } from "react";
import * as Icons from "lucide-react";
import { ROOMS } from "@/data";
import type { RoomId } from "@/types";
import { playSound } from "@/sound";

interface Props {
  ownedPremium: RoomId[];
  onPick: (id: RoomId) => void;
  onPurchase: (id: RoomId) => void;
  onBack: () => void;
}

export function RoomSelector({ ownedPremium, onPick, onPurchase, onBack }: Props) {
  const [tab, setTab] = useState<"free" | "premium">("free");

  const freeRooms = ROOMS.filter((r) => !r.premium);
  const premiumRooms = ROOMS.filter((r) => r.premium);
  const list = tab === "free" ? freeRooms : premiumRooms;

  return (
    <div className="min-h-screen w-full bg-[#08090f] text-white flex flex-col">
      <header className="px-6 py-5 flex items-center gap-4 border-b border-white/10">
        <button
          onClick={() => {
            playSound("click");
            onBack();
          }}
          className="flex items-center gap-2 text-sm text-white/60 hover:text-white transition"
        >
          <Icons.ChevronLeft className="w-5 h-5" /> Back
        </button>
        <h1 className="text-lg font-semibold tracking-tight">
          Choose your rage room
        </h1>
      </header>

      <div className="flex gap-2 px-6 pt-4">
        <button
          onClick={() => {
            playSound("click");
            setTab("free");
          }}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition ${
            tab === "free"
              ? "bg-white text-black"
              : "bg-white/10 text-white/60 hover:bg-white/20"
          }`}
        >
          Free Rooms ({freeRooms.length})
        </button>
        <button
          onClick={() => {
            playSound("click");
            setTab("premium");
          }}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
            tab === "premium"
              ? "bg-white text-black"
              : "bg-white/10 text-white/60 hover:bg-white/20"
          }`}
        >
          <Icons.Crown className="w-4 h-4" />
          Infuriating Rooms ({premiumRooms.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
          {list.map((room) => {
            const owned = !room.premium || ownedPremium.includes(room.id);
            return (
              <div
                key={room.id}
                className="group relative rounded-2xl overflow-hidden border border-white/10 hover:border-white/30 transition-all"
              >
                <div
                  className="h-44 relative flex items-end p-4 bg-cover bg-center"
                  style={{ backgroundImage: `url(${room.image})` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />
                  {room.realWorld && (
                    <div className="absolute top-3 left-3 flex items-center gap-1 px-2 py-1 rounded-full bg-red-600/90 text-white text-[10px] font-bold tracking-wide">
                      INFURIATING ROOM
                    </div>
                  )}
                  {room.premium && (
                    <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500 text-black text-xs font-bold">
                      <Icons.Crown className="w-3 h-3" />
                      {room.priceLabel}
                    </div>
                  )}
                  <h3 className="relative text-lg font-bold text-white drop-shadow-lg">
                    {room.name}
                  </h3>
                </div>

                <div className="p-4 bg-[#0e1018]">
                  <p className="text-sm text-white/60 mb-3 min-h-[40px]">
                    {room.description}
                  </p>
                  {owned ? (
                    <button
                      onClick={() => {
                        playSound("click");
                        onPick(room.id);
                      }}
                      className="w-full py-2.5 rounded-lg bg-white/10 hover:bg-white text-white hover:text-black font-medium text-sm transition-all flex items-center justify-center gap-2"
                    >
                      Enter Room
                      <Icons.ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        playSound("cash");
                        onPurchase(room.id);
                      }}
                      className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm transition-all flex items-center justify-center gap-2"
                    >
                      <Icons.ShoppingCart className="w-4 h-4" />
                      Unlock {room.priceLabel}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
