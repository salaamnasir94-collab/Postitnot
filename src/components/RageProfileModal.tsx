import { useEffect, useState } from "react";
import * as Icons from "lucide-react";
import {
  fetchRageProfile,
  saveRageProfile,
  type RageProfile,
} from "@/membership";
import { playSound } from "@/sound";

interface Props {
  onClose: () => void;
}

const ETHNICITIES = [
  "Prefer not to say", "African", "Asian", "Black", "Caribbean",
  "East Asian", "Hispanic / Latino", "Middle Eastern", "Mixed",
  "Native American", "Pacific Islander", "South Asian", "Southeast Asian",
  "White", "Other",
];

export function RageProfileModal({ onClose }: Props) {
  const [profile, setProfile] = useState<RageProfile>({
    rageName: "", age: "", ethnicity: "", hometown: "",
  });
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchRageProfile().then((p) => {
      setProfile(p);
      setLoaded(true);
    });
  }, []);

  const set = (key: keyof RageProfile, value: string) => {
    setProfile((p) => ({ ...p, [key]: value }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    const ok = await saveRageProfile(profile);
    setSaving(false);
    if (ok) {
      playSound("reward");
      setSaved(true);
      setTimeout(() => onClose(), 900);
    }
  };

  const inputCls =
    "w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-white text-sm outline-none focus:border-amber-400/40";

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#12121a] shadow-2xl p-6">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
              <Icons.Flame className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">Rage Profile</h2>
              <p className="text-white/40 text-xs">
                Shows on your member shares
              </p>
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

        {!loaded ? (
          <p className="text-white/40 text-sm py-8 text-center">Loading...</p>
        ) : (
          <div className="space-y-4 mt-4">
            <p className="text-white/40 text-xs">
              Every field is optional — fill in only what you want other
              members to see.
            </p>

            <div>
              <label className="text-white/50 text-xs mb-1.5 block">
                Rage Name
              </label>
              <input
                value={profile.rageName}
                onChange={(e) => set("rageName", e.target.value)}
                placeholder="e.g. Furnace Fury"
                maxLength={30}
                className={inputCls}
              />
            </div>

            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Age</label>
              <input
                value={profile.age}
                onChange={(e) => set("age", e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
                inputMode="numeric"
                placeholder="Optional"
                className={inputCls}
              />
            </div>

            <div>
              <label className="text-white/50 text-xs mb-1.5 block">
                Ethnicity (self-identified)
              </label>
              <select
                value={profile.ethnicity}
                onChange={(e) => set("ethnicity", e.target.value)}
                className={inputCls}
              >
                <option value="" className="bg-[#12121a]">
                  Prefer not to say
                </option>
                {ETHNICITIES.filter((x) => x !== "Prefer not to say").map((x) => (
                  <option key={x} value={x} className="bg-[#12121a]">
                    {x}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-white/50 text-xs mb-1.5 block">
                Hometown
              </label>
              <input
                value={profile.hometown}
                onChange={(e) => set("hometown", e.target.value)}
                placeholder="e.g. Detroit, MI"
                maxLength={60}
                className={inputCls}
              />
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold transition disabled:opacity-50"
            >
              {saving ? "Saving..." : saved ? "Saved!" : "Save Profile"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
