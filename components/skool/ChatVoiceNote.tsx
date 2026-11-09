"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/**
 * WhatsApp-style voice note: round play/pause button, thin progress track and
 * the clip length. The native <audio> element stays in the DOM but hidden.
 */
export default function ChatVoiceNote({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTime = () => setCurrent(audio.currentTime);
    const onMeta = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onEnded = () => {
      setPlaying(false);
      setCurrent(0);
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onMeta);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onMeta);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  const clock = (value: number) => {
    if (!Number.isFinite(value) || value <= 0) return "0:00";
    return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
  };

  const progress = duration > 0 ? Math.min(1, current / duration) : 0;

  return (
    <div className="flex w-[232px] max-w-full items-center gap-2.5 py-0.5">
      <button
        type="button"
        onClick={() => void toggle()}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
      >
        {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
      </button>

      <div className="relative h-1 min-w-0 flex-1 rounded-full bg-white/25">
        <div className="h-full rounded-full bg-white/85" style={{ width: `${progress * 100}%` }} />
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={current}
          onChange={(event) => {
            const audio = audioRef.current;
            if (!audio) return;
            const next = Number(event.target.value);
            audio.currentTime = next;
            setCurrent(next);
          }}
          aria-label="Voice message progress"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      <span className="shrink-0 text-[11px] tabular-nums text-white/75">
        {clock(playing || current > 0 ? current : duration)}
      </span>

      <audio ref={audioRef} src={src} preload="metadata" className="hidden" />
    </div>
  );
}
