import * as Icons from "lucide-react";
import { DAILY_REWARD_AMMO } from "@/data";
import { playSound } from "@/sound";

interface Props {
  streak: number;
  canClaim: boolean;
  onClaim: () => void;
  onClose: () => void;
}

export function DailyRewardModal({ streak, canClaim, onClaim, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#12121a] shadow-2xl p-6 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/20 flex items-center justify-center mb-4">
          <Icons.Gift className="w-8 h-8 text-amber-400" />
        </div>
        <h2 className="text-white font-bold text-xl mb-1">Daily Reward</h2>
        <p className="text-white/50 text-sm mb-4">
          Log in every day to keep your streak alive and earn free ammo.
        </p>

        <div className="rounded-xl bg-white/5 border border-white/10 p-4 mb-5">
          <div className="text-4xl font-black text-amber-400 flex items-center justify-center gap-2">
            <Icons.CircleDot className="w-6 h-6" />
            +{DAILY_REWARD_AMMO}
          </div>
          <p className="text-white/60 text-xs mt-2">
            Current streak: <span className="text-white font-bold">{streak} day{streak === 1 ? "" : "s"}</span>
          </p>
        </div>

        {canClaim ? (
          <button
            onClick={() => { playSound("reward"); onClaim(); }}
            className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold transition-all hover:scale-[1.02] active:scale-95"
          >
            Claim {DAILY_REWARD_AMMO} Ammo
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="py-3 rounded-xl bg-white/5 text-white/50 text-sm font-medium">
              Already claimed today
            </div>
            <button
              onClick={() => { playSound("click"); onClose(); }}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/70 text-sm font-medium transition"
            >
              Come back tomorrow
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
