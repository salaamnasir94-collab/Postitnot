import { useRef, useState } from "react";
import * as Icons from "lucide-react";
import { scanImage } from "@/photoScan";
import { playSound } from "@/sound";

interface Props {
  onDone: (dataUrl: string) => void;
  onClose: () => void;
}

type ScanState = "idle" | "scanning" | "flagged" | "done";

export function PhotoUploadModal({ onDone, onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<ScanState>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setState("scanning");
    setPreview(URL.createObjectURL(file));
    playSound("click");

    const result = await scanImage(file);

    if (result.flagged) {
      setState("flagged");
      setReason(result.reason);
      playSound("flag");
    } else if (result.dataUrl) {
      setState("done");
      playSound("reward");
      setTimeout(() => onDone(result.dataUrl!), 700);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#12121a] shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Icons.Image className="w-6 h-6 text-white" />
            <h2 className="text-white font-bold text-lg">Upload a Photo to Rage On</h2>
          </div>
          <button onClick={() => { playSound("click"); onClose(); }} className="text-white/40 hover:text-white">
            <Icons.X className="w-5 h-5" />
          </button>
        </div>

        {state === "idle" && (
          <div
            onClick={() => inputRef.current?.click()}
            className="cursor-pointer rounded-xl border-2 border-dashed border-white/20 hover:border-white/40 p-10 text-center transition"
          >
            <Icons.Upload className="w-10 h-10 text-white/40 mx-auto mb-3" />
            <p className="text-white/70 text-sm font-medium">Tap to choose a photo</p>
            <p className="text-white/40 text-xs mt-1">
              From your gallery. It stays on your device.
            </p>
          </div>
        )}

        {state === "scanning" && (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto rounded-full border-4 border-white/10 border-t-amber-400 animate-spin mb-4" />
            <p className="text-white font-medium">Scanning your image...</p>
            <p className="text-white/50 text-xs mt-1">
              Checking for restricted content before you can rage on it.
            </p>
            {preview && (
              <img
                src={preview}
                alt="Preview"
                className="mx-auto mt-4 max-h-40 rounded-lg opacity-60"
              />
            )}
          </div>
        )}

        {state === "flagged" && (
          <div className="text-center py-6">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-500/20 flex items-center justify-center mb-4">
              <Icons.ShieldAlert className="w-8 h-8 text-red-400" />
            </div>
            <p className="text-white font-bold mb-2">This image was flagged</p>
            <p className="text-white/60 text-sm mb-4">{reason}</p>
            <p className="text-white/40 text-xs mb-5">
              To keep this a safe space, we don't allow photos of that nature.
              Please choose a different image.
            </p>
            <button
              onClick={() => { setState("idle"); setPreview(null); playSound("click"); }}
              className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
            >
              Try another photo
            </button>
          </div>
        )}

        {state === "done" && (
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto rounded-full bg-green-500/20 flex items-center justify-center mb-4">
              <Icons.Check className="w-8 h-8 text-green-400" />
            </div>
            <p className="text-white font-medium">Image cleared!</p>
            <p className="text-white/50 text-xs mt-1">Loading into the rage room...</p>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}
