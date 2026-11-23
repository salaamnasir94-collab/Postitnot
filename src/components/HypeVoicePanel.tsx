import { useEffect, useRef, useState } from "react";
import * as Icons from "lucide-react";
import { playSound } from "@/sound";
import {
  HypeRecorder,
  deleteHypeVoice,
  fetchHypeVoice,
  getHypeVoiceUrl,
  uploadHypeVoice,
  voiceDurationLimitMs,
  type HypeVoice,
} from "@/hypeVoice";

interface Props {
  isMember: boolean;
  onOpenMembership: () => void;
}

const MAX_FILE_MB = 8;

/**
 * Member-only hype voice: record in-browser or upload an audio file,
 * then hear yourself hyping yourself up in the rage room.
 */
export function HypeVoicePanel({ isMember, onOpenMembership }: Props) {
  const [open, setOpen] = useState(false);
  const [voice, setVoice] = useState<HypeVoice | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const recorderRef = useRef<HypeRecorder | null>(null);
  const limitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isMember && open && !voice) {
      fetchHypeVoice().then((v) => {
        if (v) setVoice(v);
      });
    }
  }, [isMember, open, voice]);

  useEffect(() => {
    return () => {
      if (limitTimerRef.current) clearTimeout(limitTimerRef.current);
      if (recorderRef.current) {
        recorderRef.current.stop();
        recorderRef.current = null;
      }
    };
  }, []);

  const startRecording = async () => {
    setError(null);
    try {
      recorderRef.current = new HypeRecorder();
      await recorderRef.current.start();
      setRecording(true);
      setSeconds(0);
      const tick = setInterval(() => setSeconds((s) => s + 1), 1000);
      limitTimerRef.current = setTimeout(() => {
        clearInterval(tick);
        stopRecording();
      }, voiceDurationLimitMs());
    } catch {
      setError("Microphone access was blocked. Allow it and try again.");
    }
  };

  const stopRecording = async () => {
    if (limitTimerRef.current) clearTimeout(limitTimerRef.current);
    const rec = recorderRef.current;
    if (!rec) return;
    setRecording(false);
    const result = await rec.stop();
    recorderRef.current = null;
    if (!result) return;
    await saveClip(result.blob, result.durationSeconds);
  };

  const saveClip = async (blob: Blob, durationSeconds: number | null) => {
    setBusy(true);
    setError(null);
    const res = await uploadHypeVoice(blob, durationSeconds);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Upload failed. Try again.");
      return;
    }
    const meta = await fetchHypeVoice();
    setVoice(meta);
    setJustSaved(true);
    playSound("reward");
    setTimeout(() => setJustSaved(false), 2500);
  };

  const handleFile = async (file: File) => {
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`That file is too big (max ${MAX_FILE_MB}MB).`);
      return;
    }
    if (!file.type.startsWith("audio/")) {
      setError("That's not an audio file.");
      return;
    }
    await saveClip(file, null);
  };

  const handleDelete = async () => {
    setBusy(true);
    await deleteHypeVoice();
    setBusy(false);
    setVoice(null);
    playSound("click");
  };

  if (!isMember) {
    return (
      <button
        onClick={() => { playSound("click"); onOpenMembership(); }}
        className="w-full max-w-4xl px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600/80 to-amber-500/80 hover:from-amber-500 hover:to-amber-400 text-white text-xs font-bold transition flex items-center justify-center gap-2 border border-amber-400/40"
      >
        <Icons.Lock className="w-3.5 h-3.5" />
        Members only — record your own hype voice to play while you rage
      </button>
    );
  }

  return (
    <div className="w-full max-w-4xl">
      <button
        onClick={() => { playSound("click"); setOpen((o) => !o); }}
        className="w-full px-4 py-2.5 rounded-xl bg-purple-900/0 border border-fuchsia-500/40 hover:border-fuchsia-400 text-fuchsia-300 hover:text-fuchsia-200 text-xs font-bold transition flex items-center justify-center gap-2"
        style={{ background: "rgba(120,20,120,0.15)" }}
      >
        <Icons.Mic className="w-3.5 h-3.5" />
        {voice ? "Your hype voice is ready" : "Record or upload a hype voice"}
        <Icons.ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="mt-2 rounded-xl border border-white/10 bg-black/60 backdrop-blur p-4 flex flex-col gap-3">
          {error && (
            <p className="text-red-300 text-xs font-medium flex items-center gap-1.5">
              <Icons.AlertTriangle className="w-3.5 h-3.5" /> {error}
            </p>
          )}
          {justSaved && (
            <p className="text-green-300 text-xs font-bold flex items-center gap-1.5">
              <Icons.CheckCircle className="w-3.5 h-3.5" /> Hype voice saved! It now plays while you rage.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={recording ? stopRecording : startRecording}
              disabled={busy}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
                recording
                  ? "bg-red-600 hover:bg-red-500 text-white animate-pulse"
                  : "bg-fuchsia-600 hover:bg-fuchsia-500 text-white"
              }`}
            >
              {recording ? (
                <>
                  <Icons.Square className="w-3.5 h-3.5" />
                  Stop ({Math.min(seconds, 20)}s / 20s)
                </>
              ) : (
                <>
                  <Icons.Mic className="w-3.5 h-3.5" />
                  Record
                </>
              )}
            </button>

            <button
              onClick={() => { playSound("click"); fileInputRef.current?.click(); }}
              disabled={busy || recording}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 text-xs font-bold transition flex items-center gap-2 disabled:opacity-40"
            >
              <Icons.Upload className="w-3.5 h-3.5" />
              Upload audio
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void handleFile(f);
              }}
            />

            {voice && (
              <>
                <VoicePreview filePath={voice.filePath} />
                <button
                  onClick={handleDelete}
                  disabled={busy}
                  className="px-3 py-2 rounded-lg bg-red-900/60 hover:bg-red-800 text-red-200 text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Icons.Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </>
            )}
          </div>

          <p className="text-white/40 text-[10px] leading-relaxed">
            Clips play on loop in the rage room. Max 20 seconds, {MAX_FILE_MB}MB. Only you can hear your own clip — it's tied to this device and never shown to anyone else.
          </p>
        </div>
      )}
    </div>
  );
}

/** Small inline play button that streams the clip via a signed URL. */
function VoicePreview({ filePath }: { filePath: string }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const toggle = async () => {
    playSound("click");
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }
    const url = await getHypeVoiceUrl(filePath);
    if (!url) {
      setFailed(true);
      return;
    }
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onended = () => setPlaying(false);
    audio.play()
      .then(() => setPlaying(true))
      .catch(() => setFailed(true));
  };

  return (
    <button
      onClick={toggle}
      className={`px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
        failed
          ? "bg-red-900/60 text-red-200"
          : "bg-green-900/60 hover:bg-green-800 text-green-200"
      }`}
    >
      {failed ? (
        <>
          <Icons.AlertTriangle className="w-3.5 h-3.5" /> Preview failed
        </>
      ) : playing ? (
        <>
          <Icons.Pause className="w-3.5 h-3.5" /> Stop preview
        </>
      ) : (
        <>
          <Icons.Play className="w-3.5 h-3.5" /> Preview
        </>
      )}
    </button>
  );
}
