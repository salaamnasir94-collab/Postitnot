import { useState } from "react";
import * as Icons from "lucide-react";
import { playSound } from "@/sound";

interface Props {
  referralCode: string;
  referredBy: string | null;
  totalReferrals: number;
  onEnterCode: (code: string) => Promise<boolean>;
  onClose: () => void;
}

export function ReferralModal({
  referralCode,
  referredBy,
  totalReferrals,
  onEnterCode,
  onClose,
}: Props) {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!code.trim() || busy) return;
    setBusy(true);
    const ok = await onEnterCode(code.trim().toUpperCase());
    setBusy(false);
    if (ok) {
      setStatus("ok");
      setMessage("Code accepted! You both earned bonus ammo & weapons.");
      playSound("reward");
    } else {
      setStatus("error");
      setMessage("That code wasn't found. Check it and try again.");
      playSound("flag");
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(referralCode);
      playSound("click");
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#12121a] shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Icons.Share2 className="w-6 h-6 text-green-400" />
            <h2 className="text-white font-bold text-lg">Refer & Earn</h2>
          </div>
          <button onClick={() => { playSound("click"); onClose(); }} className="text-white/40 hover:text-white">
            <Icons.X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-white/60 text-sm mb-5">
          Share your code or the app's hashtag. When a friend joins with your
          code, you both get a bonus kit of weapons and ammo.
        </p>

        {/* Your code */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-4 mb-5">
          <p className="text-white/50 text-xs mb-2">Your referral code</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black tracking-widest text-white">
              {referralCode}
            </span>
            <button
              onClick={copyCode}
              className="ml-auto px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition flex items-center gap-1.5"
            >
              <Icons.Copy className="w-3.5 h-3.5" /> Copy
            </button>
          </div>
          <p className="text-white/40 text-xs mt-2">
            Hashtag: <span className="text-green-400 font-medium">#PostItNot</span>
          </p>
          {totalReferrals > 0 && (
            <p className="text-green-400 text-xs mt-1 font-medium">
              {totalReferrals} friend{totalReferrals === 1 ? "" : "s"} joined with your code
            </p>
          )}
        </div>

        {/* Enter a code */}
        {referredBy ? (
          <div className="rounded-xl bg-green-500/10 border border-green-500/30 p-4 mb-5">
            <p className="text-green-300 text-sm font-medium flex items-center gap-2">
              <Icons.CheckCircle className="w-4 h-4" />
              You were referred by {referredBy}
            </p>
          </div>
        ) : (
          <div className="mb-5">
            <label className="text-white/50 text-xs mb-2 block">
              Have a friend's code? Enter it here:
            </label>
            <div className="flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ABC123"
                maxLength={6}
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm outline-none focus:border-white/30 tracking-widest uppercase"
              />
              <button
                onClick={handleSubmit}
                disabled={busy || !code.trim()}
                className="px-4 py-2.5 rounded-lg bg-green-500 hover:bg-green-400 text-black font-bold text-sm transition disabled:opacity-50"
              >
                {busy ? "Checking..." : "Redeem"}
              </button>
            </div>
          </div>
        )}

        {status !== "idle" && (
          <p
            className={`text-sm mb-3 ${
              status === "ok" ? "text-green-400" : "text-red-400"
            }`}
          >
            {message}
          </p>
        )}

        <p className="text-white/30 text-xs">
          Bonus kits last 3 days from the moment they're earned.
        </p>
      </div>
    </div>
  );
}
