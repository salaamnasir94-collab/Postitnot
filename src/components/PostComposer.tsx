import { useState } from "react";
import * as Icons from "lucide-react";
import { PLATFORMS } from "@/data";
import type { PlatformId } from "@/types";
import { playSound } from "@/sound";
import { PlatformLogo } from "@/components/PlatformLogo";
import { PhotoUploadModal } from "@/components/PhotoUploadModal";

interface Props {
  platform: PlatformId;
  onCompose: (text: string, image: string | null) => void;
  onBack: () => void;
}

export function PostComposer({ platform, onCompose, onBack }: Props) {
  const p = PLATFORMS.find((x) => x.id === platform)!;
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  const isLight = p.id === "snapchat";

  const handleVent = () => {
    playSound("click");
    setPosting(true);
    setTimeout(
      () => onCompose(text || "This is the post I almost sent...", image),
      600,
    );
  };

  const charCount = text.length;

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
          Draft the post you want to send
        </h1>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-6">
        <p className="text-white/50 text-sm max-w-xl text-center">
          Type out exactly what you're itching to post. Nobody will ever see
          this — it lives only in the rage room. Once you're done, we'll go
          destroy it together.
        </p>

        {/* Mock post card styled like the platform */}
        <div
          className="w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl border border-white/10"
          style={{ background: p.bg }}
        >
          <div
            className="flex items-center gap-3 px-4 py-3"
            style={{ color: p.text }}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{
                background:
                  p.id === "snapchat" ? "#000" : "rgba(255,255,255,0.2)",
              }}
            >
              <PlatformLogo id={p.id} className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-sm">
                {p.handlePrefix}rage_room_user
              </span>
              <span className="text-xs opacity-70">{p.name}</span>
            </div>
            <Icons.MoreHorizontal
              className="ml-auto w-5 h-5 opacity-60"
              style={{ color: p.text }}
            />
          </div>

          <div className="px-4 pb-4">
            {image && (
              <div className="relative mb-2">
                <img
                  src={image}
                  alt="Your upload"
                  className="w-full max-h-56 rounded-xl object-cover"
                />
                <button
                  onClick={() => setImage(null)}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center text-white hover:bg-black/80 transition"
                >
                  <Icons.X className="w-4 h-4" />
                </button>
              </div>
            )}
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={p.composerLabel}
              rows={5}
              maxLength={600}
              className="w-full bg-black/20 rounded-xl p-4 text-base outline-none resize-none placeholder:opacity-50 focus:ring-2 focus:ring-white/30 transition"
              style={{
                color: p.text,
                caretColor: p.text,
                fontWeight: isLight ? 500 : 400,
              }}
            />
            <div className="flex items-center justify-between mt-2">
              <span
                className="text-xs opacity-60"
                style={{ color: p.text }}
              >
                {charCount}/600
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => { playSound("click"); setShowUpload(true); }}
                  className="text-xs px-2 py-1 rounded-full bg-black/20 opacity-70 hover:opacity-100 transition"
                  style={{ color: p.text }}
                >
                  <Icons.Image className="w-3 h-3 inline mr-1" />
                  {image ? "Change Photo" : "Add Photo"}
                </button>
                <span className="text-xs px-2 py-1 rounded-full bg-black/20 opacity-70" style={{ color: p.text }}>
                  <Icons.MapPin className="w-3 h-3 inline mr-1" />
                  Location
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            onClick={handleVent}
            disabled={posting}
            className="px-8 py-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-lg shadow-lg shadow-red-900/40 transition-all hover:scale-105 active:scale-95 disabled:opacity-60"
          >
            {posting ? "Loading the rage room..." : "Take it to the Rage Room"}
            {!posting && <Icons.Flame className="inline w-5 h-5 ml-2" />}
          </button>
          <p className="text-white/40 text-xs max-w-md text-center">
            Instead of posting this for real, you're about to obliterate it.
            This is your filter. Vent first, decide later.
          </p>
        </div>
      </div>

      {showUpload && (
        <PhotoUploadModal
          onDone={(dataUrl) => {
            setImage(dataUrl);
            setShowUpload(false);
          }}
          onClose={() => setShowUpload(false)}
        />
      )}
    </div>
  );
}
