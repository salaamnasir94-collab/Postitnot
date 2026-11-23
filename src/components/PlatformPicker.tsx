import { useState } from "react";
import * as Icons from "lucide-react";
import { PLATFORMS } from "@/data";
import type { PlatformId } from "@/types";
import { playSound } from "@/sound";
import { PlatformLogo } from "@/components/PlatformLogo";

interface Props {
  onPick: (id: PlatformId) => void;
  onBack: () => void;
}

export function PlatformPicker({ onPick, onBack }: Props) {
  const [hovered, setHovered] = useState<PlatformId | null>(null);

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
          Which platform is making you rage?
        </h1>
      </header>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl w-full">
          {PLATFORMS.map((p) => {
            const isHover = hovered === p.id;
            return (
              <button
                key={p.id}
                onMouseEnter={() => setHovered(p.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => {
                  playSound("click");
                  onPick(p.id);
                }}
                className="group relative overflow-hidden rounded-2xl border border-white/10 p-6 text-left transition-all duration-300 hover:scale-[1.03] hover:border-white/30"
                style={{ background: p.bg }}
              >
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors" />
                <div className="relative flex items-center gap-4">
                  <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0 shadow-lg"
                    style={{
                      background: p.id === "snapchat" ? "#000" : "#ffffff22",
                      backdropFilter: "blur(8px)",
                    }}
                  >
                    <PlatformLogo id={p.id} className="w-8 h-8" />
                  </div>
                  <div>
                    <h2
                      className="text-xl font-bold"
                      style={{ color: p.text }}
                    >
                      {p.name}
                    </h2>
                    <p
                      className="text-sm opacity-80"
                      style={{ color: p.text }}
                    >
                      {p.tagline}
                    </p>
                  </div>
                </div>
                <div
                  className="relative mt-4 text-xs font-medium"
                  style={{ color: p.text, opacity: isHover ? 1 : 0.6 }}
                >
                  {p.composerLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
