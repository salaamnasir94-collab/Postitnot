import { useState } from "react";
import * as Icons from "lucide-react";
import { submitFeedback } from "@/starCenter";
import { getPlayerId } from "@/checkout";
import { logEvent } from "@/analytics";
import { playSound } from "@/sound";

interface Props {
  onClose: () => void;
}

const CATEGORIES = ["Suggestion", "Bug", "Compliment", "Other"];
const GENDERS = ["Male", "Female", "Other"];

export function FeedbackModal({ onClose }: Props) {
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState<string | null>(null);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = message.trim().length >= 5;

  const handleSubmit = async () => {
    if (!canSubmit || busy) return;
    setBusy(true);
    setError(null);
    const ok = await submitFeedback({
      playerId: getPlayerId(),
      email: email.trim() || undefined,
      gender: gender ?? undefined,
      rating: rating > 0 ? rating : undefined,
      category,
      message: message.trim(),
    });
    setBusy(false);
    if (ok) {
      void logEvent({
        eventType: "feedback",
        itemId: category,
        meta: { gender, rating, has_email: !!email.trim() },
      });
      playSound("reward");
      setDone(true);
    } else {
      setError("Couldn't send that. Please try again.");
      playSound("flag");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#12121a] shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Icons.MessageSquareHeart className="w-6 h-6 text-pink-400" />
            <h2 className="text-white font-bold text-lg">Share Your Ideas</h2>
          </div>
          <button onClick={() => { playSound("click"); onClose(); }} className="text-white/40 hover:text-white">
            <Icons.X className="w-5 h-5" />
          </button>
        </div>

        {done ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto rounded-full bg-green-500/20 flex items-center justify-center mb-4">
              <Icons.Check className="w-8 h-8 text-green-400" />
            </div>
            <p className="text-white font-bold mb-1">Thank you!</p>
            <p className="text-white/60 text-sm mb-5">
              Your feedback goes straight to the team. We read every message.
            </p>
            <button
              onClick={() => { playSound("click"); onClose(); }}
              className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
            >
              Close
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Rating */}
            <div>
              <label className="text-white/50 text-xs mb-2 block">How's your experience?</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => { playSound("click"); setRating(n); }}
                    className="text-2xl transition hover:scale-110"
                    style={{ color: n <= rating ? "#fbbf24" : "#ffffff30" }}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="text-white/50 text-xs mb-2 block">What's it about?</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => { playSound("click"); setCategory(c); }}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                      category === c
                        ? "bg-white text-black"
                        : "bg-white/5 text-white/60 hover:bg-white/10 border border-white/10"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Message */}
            <div>
              <label className="text-white/50 text-xs mb-2 block">
                Your feedback or suggestion
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what would make your rage sessions better..."
                rows={4}
                maxLength={1000}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm outline-none resize-none focus:border-white/30"
              />
            </div>

            {/* Optional email */}
            <div>
              <label className="text-white/50 text-xs mb-2 block">
                Email (optional — only if you want a reply)
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                inputMode="email"
                placeholder="you@example.com"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm outline-none focus:border-white/30"
              />
            </div>

            {/* Optional gender identity */}
            <div>
              <label className="text-white/50 text-xs mb-2 block">
                How do you identify? (optional)
              </label>
              <div className="flex gap-2">
                {GENDERS.map((g) => (
                  <button
                    key={g}
                    onClick={() => { playSound("click"); setGender(gender === g ? null : g); }}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                      gender === g
                        ? "bg-pink-500 text-white"
                        : "bg-white/5 text-white/60 hover:bg-white/10 border border-white/10"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <p className="text-white/30 text-[10px] mt-1.5">
                Optional and only used to understand our audience. Skip if you prefer.
              </p>
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}

            <button
              onClick={handleSubmit}
              disabled={!canSubmit || busy}
              className="w-full py-3.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-bold transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
            >
              {busy ? "Sending..." : "Send Feedback"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
