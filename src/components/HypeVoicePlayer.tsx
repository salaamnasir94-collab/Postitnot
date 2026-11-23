import { useEffect, useRef } from "react";
import { fetchHypeVoice, getHypeVoiceUrl } from "@/hypeVoice";

/**
 * Plays the member's hype voice on loop while a rage round is live.
 * Renders nothing; the clip stays quiet during mosh fights and cooldowns
 * because `active` gates playback.
 */
export function HypeVoicePlayer({ active }: { active: boolean }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!active) {
      audioRef.current?.pause();
      audioRef.current = null;
      return;
    }

    (async () => {
      const voice = await fetchHypeVoice();
      if (!voice || cancelled) return;
      const url = await getHypeVoiceUrl(voice.filePath);
      if (!url || cancelled) return;
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = 0.9;
      audioRef.current = audio;
      audio.play().catch(() => {
        /* autoplay blocked until a gesture; user is clicking around anyway */
      });
    })();

    return () => {
      cancelled = true;
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [active]);

  return null;
}
