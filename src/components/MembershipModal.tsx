import { useEffect, useState } from "react";
import * as Icons from "lucide-react";
import {
  fetchMembership,
  fetchShareFeed,
  postShare,
  MEMBERSHIP_PRICE_LABEL,
  MEMBERSHIP_DURATION_DAYS,
  type MembershipStatus,
  type SharePost,
} from "@/membership";
import { ROOMS } from "@/data";
import { startCheckout } from "@/checkout";
import { playSound } from "@/sound";

interface Props {
  onClose: () => void;
  /** Set when returning from a successful membership checkout */
  justPurchased?: boolean;
}

export function MembershipModal({ onClose, justPurchased }: Props) {
  const [status, setStatus] = useState<MembershipStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMembership().then(setStatus);
  }, []);

  const handleSubscribe = async () => {
    setBusy(true);
    setError(null);
    const result = await startCheckout("membership", "3day-pass");
    setBusy(false);
    if (result.url) {
      window.location.href = result.url;
    } else {
      setError(result.error ?? "Could not start checkout. Please try again.");
    }
  };

  const daysLeft = status?.expiresAt
    ? Math.max(
        0,
        Math.ceil(
          (new Date(status.expiresAt).getTime() - Date.now()) / (24 * 3600 * 1000),
        ),
      )
    : 0;

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-amber-500/30 bg-[#0d0d14] shadow-2xl">
        <div className="sticky top-0 bg-[#0d0d14]/95 backdrop-blur border-b border-white/10 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <Icons.Crown className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">Post It... Not</h2>
              <p className="text-white/40 text-xs">Membership</p>
            </div>
          </div>
          <button
            onClick={() => {
              playSound("click");
              onClose();
            }}
            className="text-white/40 hover:text-white"
          >
            <Icons.X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {justPurchased && (
            <div className="mb-4 rounded-xl bg-green-500/15 border border-green-500/40 p-4 flex items-start gap-3">
              <Icons.CheckCircle className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-green-300 font-semibold text-sm">
                  Welcome, member!
                </p>
                <p className="text-green-200/70 text-xs mt-1">
                  All weapons unlocked and unlimited ammo for{" "}
                  {MEMBERSHIP_DURATION_DAYS} days.
                </p>
              </div>
            </div>
          )}

          {status === null ? (
            <div className="py-8 text-center text-white/40 text-sm">
              Checking membership...
            </div>
          ) : status.active ? (
            <ActiveMembership daysLeft={daysLeft} expiresAt={status.expiresAt!} />
          ) : (
            <Pitch onSubscribe={handleSubscribe} busy={busy} error={error} />
          )}
        </div>
      </div>
    </div>
  );
}

function Pitch({
  onSubscribe,
  busy,
  error,
}: {
  onSubscribe: () => void;
  busy: boolean;
  error: string | null;
}) {
  const perks = [
    "Every weapon unlocked — nothing to buy",
    "Unlimited ammo for the whole pass",
    "Share your rage in the member-only feed",
    "Works even if you leave the app mid-pass",
    "Renews in one tap whenever you want",
  ];

  return (
    <div>
      <div className="text-center mb-6">
        <div className="text-5xl font-black text-white mb-1">
          {MEMBERSHIP_PRICE_LABEL}
        </div>
        <p className="text-white/60 text-sm">
          {MEMBERSHIP_DURATION_DAYS} days of pure, unfiltered destruction
        </p>
      </div>

      <div className="space-y-2.5 mb-6">
        {perks.map((perk) => (
          <div key={perk} className="flex items-start gap-2.5">
            <Icons.Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span className="text-white/80 text-sm">{perk}</span>
          </div>
        ))}
      </div>

      <button
        onClick={onSubscribe}
        disabled={busy}
        className="w-full py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-lg transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        <Icons.Crown className="w-5 h-5" />
        {busy ? "Opening checkout..." : "Become a Member"}
      </button>
      <p className="text-white/30 text-[11px] text-center mt-3">
        One-time pass. No auto-charge — you choose when to renew. Secure
        payment through Stripe.
      </p>
      {error && <p className="text-red-400 text-sm mt-3 text-center">{error}</p>}
    </div>
  );
}

function ActiveMembership({
  daysLeft,
  expiresAt,
}: {
  daysLeft: number;
  expiresAt: string;
}) {
  return (
    <div>
      <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Icons.Crown className="w-4 h-4 text-amber-400" />
          <span className="text-amber-300 font-bold text-sm">
            Membership Active
          </span>
        </div>
        <p className="text-white/70 text-sm">
          {daysLeft} day{daysLeft === 1 ? "" : "s"} remaining — expires{" "}
          {new Date(expiresAt).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </p>
        <p className="text-white/50 text-xs mt-1">
          All weapons and unlimited ammo are live on this device.
        </p>
      </div>
      <MemberFeed />
    </div>
  );
}

function MemberFeed() {
  const [posts, setPosts] = useState<SharePost[] | null>(null);
  const [denied, setDenied] = useState(false);
  const [caption, setCaption] = useState("");
  const [roomId, setRoomId] = useState(ROOMS[0].id);
  const [posting, setPosting] = useState(false);

  const load = () => {
    fetchShareFeed().then((res) => {
      if (res.ok) setPosts(res.posts);
      else setDenied(true);
    });
  };

  useEffect(load, []);

  const handlePost = async () => {
    if (!caption.trim() || posting) return;
    setPosting(true);
    const ok = await postShare({
      rageName: null,
      roomId,
      caption: caption.trim(),
      rounds: 0,
      durationSeconds: 0,
    });
    setPosting(false);
    if (ok) {
      playSound("reward");
      setCaption("");
      load();
    }
  };

  return (
    <div>
      <h3 className="text-white/80 text-sm font-semibold mb-3 flex items-center gap-2">
        <Icons.Users className="w-4 h-4 text-amber-400" />
        Member Rage Feed
      </h3>

      <div className="rounded-xl bg-white/5 border border-white/10 p-3 mb-4">
        <select
          value={roomId}
          onChange={(e) => setRoomId(e.target.value as typeof roomId)}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-2 text-white text-xs outline-none mb-2"
        >
          {ROOMS.map((r) => (
            <option key={r.id} value={r.id} className="bg-[#12121a]">
              {r.name}
            </option>
          ))}
        </select>
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Tell the crew how the rage went..."
          rows={2}
          maxLength={280}
          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none resize-none focus:border-amber-400/40"
        />
        <button
          onClick={handlePost}
          disabled={!caption.trim() || posting}
          className="mt-2 w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition disabled:opacity-40"
        >
          {posting ? "Sharing..." : "Share with Members"}
        </button>
      </div>

      {denied ? (
        <p className="text-white/40 text-xs">
          Feed unavailable — your membership may have expired.
        </p>
      ) : posts === null ? (
        <p className="text-white/40 text-xs">Loading feed...</p>
      ) : posts.length === 0 ? (
        <p className="text-white/40 text-xs">
          No shares yet. Be the first to post your rage!
        </p>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {posts.map((post) => (
            <div
              key={post.id}
              className="rounded-lg bg-white/5 border border-white/10 p-3"
            >
              <div className="flex items-center gap-2 mb-1">
                <Icons.Flame className="w-3.5 h-3.5 text-red-400" />
                <span className="text-white/80 text-xs font-semibold">
                  {post.rageName || "Anonymous Rager"}
                </span>
                <span className="text-white/30 text-[10px] ml-auto">
                  {ROOMS.find((r) => r.id === post.roomId)?.name ?? post.roomId}
                </span>
              </div>
              <p className="text-white/70 text-sm">{post.caption}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
