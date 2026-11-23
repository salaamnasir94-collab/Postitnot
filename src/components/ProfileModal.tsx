import { useState } from "react";
import * as Icons from "lucide-react";
import { CONTACT_BONUS_AMMO, CONTACT_BONUS_WEAPONS } from "@/data";
import { WEAPONS } from "@/data";
import { playSound } from "@/sound";

interface Props {
  contact: { phone?: string; email?: string } | null;
  claimed: boolean;
  onSave: (contact: { phone?: string; email?: string }) => void;
  onClose: () => void;
}

export function ProfileModal({ contact, claimed, onSave, onClose }: Props) {
  const [phone, setPhone] = useState(contact?.phone ?? "");
  const [email, setEmail] = useState(contact?.email ?? "");

  const canSubmit = phone.trim() || email.trim();

  const handleSubmit = () => {
    if (!canSubmit) return;
    playSound("reward");
    onSave({ phone: phone.trim() || undefined, email: email.trim() || undefined });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#12121a] shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Icons.User className="w-6 h-6 text-blue-400" />
            <h2 className="text-white font-bold text-lg">Your Info (Optional)</h2>
          </div>
          <button onClick={() => { playSound("click"); onClose(); }} className="text-white/40 hover:text-white">
            <Icons.X className="w-5 h-5" />
          </button>
        </div>

        {claimed ? (
          <div className="rounded-xl bg-green-500/10 border border-green-500/30 p-4 mb-4">
            <p className="text-green-300 text-sm font-medium flex items-center gap-2">
              <Icons.CheckCircle className="w-4 h-4" />
              Bonus claimed! Thanks for sharing.
            </p>
            {contact?.email && (
              <p className="text-white/60 text-xs mt-1">{contact.email}</p>
            )}
            {contact?.phone && (
              <p className="text-white/60 text-xs">{contact.phone}</p>
            )}
          </div>
        ) : (
          <>
            <p className="text-white/60 text-sm mb-4">
              Add your phone or email (totally optional) and get a bonus kit of{" "}
              <span className="text-amber-400 font-semibold">+{CONTACT_BONUS_AMMO} ammo</span>{" "}
              plus these weapons for 3 days:
            </p>

            <div className="flex flex-wrap gap-2 mb-4">
              {CONTACT_BONUS_WEAPONS.map((id) => {
                const w = WEAPONS.find((x) => x.id === id)!;
                const Icon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[w.icon] ?? Icons.Circle;
                return (
                  <span key={id} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/80 text-xs">
                    <Icon className="w-3.5 h-3.5" />
                    {w.name}
                  </span>
                );
              })}
            </div>

            <div className="space-y-3 mb-5">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone number (optional)"
                inputMode="tel"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm outline-none focus:border-white/30"
              />
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address (optional)"
                inputMode="email"
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm outline-none focus:border-white/30"
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="w-full py-3.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
            >
              Claim My Bonus Kit
            </button>
          </>
        )}

        <p className="text-white/30 text-xs mt-4 text-center">
          Your info is only used for your bonus and is never shared.
        </p>
      </div>
    </div>
  );
}
