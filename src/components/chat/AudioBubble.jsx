import React, { useRef, useState } from "react";
import { Play, Pause } from "lucide-react";

const fmtDuration = (ms) => {
  const s = Math.max(0, Math.round((ms || 0) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function AudioBubble({ mine, url, durationMs, voiceId }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  const toggle = (e) => {
    e?.stopPropagation();
    if (playing) {
      audioRef.current?.pause();
      return;
    }
    audioRef.current?.play();
  };

  return (
    <div
      className={`rounded-2xl px-3 py-2 flex items-center gap-2.5 min-w-[160px] ${mine
          ? "bg-[#002FA7] text-white rounded-tr-sm"
          : "bg-neutral-100 dark:bg-muted text-foreground rounded-tl-sm"
        }`}
    >
      <button
        type="button"
        onClick={toggle}
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${mine
            ? "bg-white/20 hover:bg-white/30 text-white"
            : "bg-white dark:bg-card hover:bg-neutral-200 dark:hover:bg-muted text-foreground"
          }`}
        data-testid={`chat-voice-play-${voiceId || "clip"}`}
        aria-label={playing ? "Pause voice note" : "Play voice note"}
      >
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>
      <div className="flex-1">
        <div className="h-1 rounded-full bg-current opacity-30" />
      </div>
      <span className="text-xs font-mono font-semibold shrink-0">
        {fmtDuration(durationMs)}
      </span>
      <audio
        ref={audioRef}
        src={url}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        className="hidden"
      />
    </div>
  );
}
