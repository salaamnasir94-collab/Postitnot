import * as Icons from "lucide-react";
import { playSound } from "@/sound";
import type { Room } from "@/types";

interface Props {
  room: Room;
  onConfirm: () => void;
  onClose: () => void;
}

export function PurchaseModal({ room, onConfirm, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#12121a] p-6 shadow-2xl">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: room.backdrop }}
            >
              <Icons.Crown className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">Unlock {room.name}</h2>
              <p className="text-white/50 text-xs">Infuriating Room</p>
            </div>
          </div>
          <button
            onClick={() => {
              playSound("click");
              onClose();
            }}
            className="text-white/40 hover:text-white transition"
          >
            <Icons.X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-white/60 mb-5">
          {room.description} This room is permanently added to your collection
          once unlocked.
        </p>

        <div className="rounded-xl bg-white/5 border border-white/10 p-4 mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-white/60 text-sm">Price</span>
            <span className="text-white font-bold text-lg">{room.priceLabel}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/40">Payment method</span>
            <span className="text-white/60 flex items-center gap-1.5">
              <Icons.CreditCard className="w-3.5 h-3.5" />
              Secure checkout
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            onClick={() => {
              playSound("cash");
              onConfirm();
            }}
            className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2"
          >
            <Icons.Lock className="w-4 h-4" />
            Pay {room.priceLabel}
          </button>
          <p className="text-center text-white/30 text-xs flex items-center justify-center gap-1.5">
            <Icons.ShieldCheck className="w-3.5 h-3.5" />
            Secure checkout powered by Stripe
          </p>
        </div>
      </div>
    </div>
  );
}
