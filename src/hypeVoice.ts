import { supabase } from "@/supabase";
import { getPlayerId } from "@/checkout";

/**
 * Member-only hype voice: record in-browser (or upload an audio file)
 * and play it back on loop in the rage room. Clips live in a private
 * storage bucket; playback goes through short-lived signed URLs.
 */

export interface HypeVoice {
  filePath: string;
  durationSeconds: number | null;
  createdAt: string | null;
}

const MAX_SECONDS = 20;

export function maxVoiceSeconds(): number {
  return MAX_SECONDS;
}

/** Load this device's saved clip metadata (null when none or not a member). */
export async function fetchHypeVoice(): Promise<HypeVoice | null> {
  try {
    const { data, error } = await supabase
      .from("hype_voices")
      .select("file_path, duration_seconds, created_at")
      .maybeSingle();
    if (error || !data) return null;
    return {
      filePath: data.file_path,
      durationSeconds: data.duration_seconds != null ? Number(data.duration_seconds) : null,
      createdAt: data.created_at ?? null,
    };
  } catch {
    return null;
  }
}

export interface UploadResult {
  ok: boolean;
  error?: string;
}

/** Upload a recorded Blob as this device's hype voice (replaces any old one). */
export async function uploadHypeVoice(
  blob: Blob,
  durationSeconds: number | null,
): Promise<UploadResult> {
  const playerId = getPlayerId();
  const ext = blob.type.includes("wav") ? "wav" : blob.type.includes("ogg") ? "ogg" : "webm";
  const path = `${playerId}/hype.${ext}`;

  const { error: upErr } = await supabase.storage
    .from("hype-voices")
    .upload(path, blob, {
      contentType: blob.type || "audio/webm",
      upsert: true,
    });
  if (upErr) return { ok: false, error: upErr.message };

  const { error: dbErr } = await supabase.from("hype_voices").upsert(
    {
      player_id: playerId,
      file_path: path,
      duration_seconds: durationSeconds,
    },
    { onConflict: "player_id" },
  );
  if (dbErr) return { ok: false, error: dbErr.message };

  return { ok: true };
}

/** Remove this device's clip (storage object + metadata row). */
export async function deleteHypeVoice(): Promise<boolean> {
  const current = await fetchHypeVoice();
  if (!current) return true;
  await supabase.storage.from("hype-voices").remove([current.filePath]);
  const { error } = await supabase
    .from("hype_voices")
    .delete()
    .eq("player_id", getPlayerId());
  if (error) return false;
  return true;
}

/** Get a short-lived signed URL for playback. */
export async function getHypeVoiceUrl(filePath: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from("hype-voices")
    .createSignedUrl(filePath, 60 * 60);
  if (error || !data) return null;
  return data.signedUrl;
}

/* ---------- In-browser recording (MediaRecorder) ---------- */

export class HypeRecorder {
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private stream: MediaStream | null = null;
  private startedAt = 0;

  async start(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.chunks = [];
    const mime = MediaRecorder.isTypeSupported("audio/webm")
      ? "audio/webm"
      : "audio/mp4";
    this.recorder = new MediaRecorder(this.stream, { mimeType: mime });
    this.recorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.chunks.push(e.data);
    };
    this.startedAt = Date.now();
    this.recorder.start();
  }

  stop(): Promise<{ blob: Blob; durationSeconds: number } | null> {
    return new Promise((resolve) => {
      if (!this.recorder) {
        resolve(null);
        return;
      }
      const duration = Math.round((Date.now() - this.startedAt) / 100) / 10;
      this.recorder.onstop = () => {
        const blob = new Blob(this.chunks, {
          type: this.recorder?.mimeType || "audio/webm",
        });
        this.stream?.getTracks().forEach((t) => t.stop());
        this.recorder = null;
        this.stream = null;
        resolve({ blob, durationSeconds: duration });
      };
      this.recorder.stop();
    });
  }
}

/** Auto-stop guard: stop recording after the max clip length. */
export function voiceDurationLimitMs(): number {
  return MAX_SECONDS * 1000;
}
