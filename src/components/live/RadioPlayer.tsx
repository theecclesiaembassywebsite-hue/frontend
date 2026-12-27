"use client";

import { useEffect, useRef, useState } from "react";
import { nowPlayingLine, nowPlayingUrl } from "@/lib/streams";

interface RadioPlayerProps {
  /** https URL of the audio stream. */
  src: string;
}

// A paused live stream resumes from whatever the browser buffered before the
// pause, which for a radio is minutes behind. Past this, resume from the live
// edge instead.
const STALE_AFTER_MS = 5_000;

// AzuraCast rewrites its now-playing file every 10 s; polling a little slower
// never misses a song by more than a few seconds.
const NOW_PLAYING_POLL_MS = 15_000;

export default function RadioPlayer({ src }: RadioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const pausedAt = useRef<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [nowPlaying, setNowPlaying] = useState("");

  useEffect(() => {
    const url = nowPlayingUrl(src);
    if (!url) return;
    let cancelled = false;

    const load = () => {
      // A background tab doesn't need updates; the next tick after it comes
      // back catches up.
      if (document.hidden) return;
      fetch(url)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled) setNowPlaying(nowPlayingLine(data));
        })
        // Network blip: keep the last line rather than flicker it away.
        .catch(() => {});
    };

    load();
    const timer = setInterval(load, NOW_PLAYING_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [src]);

  const handlePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setFailed(false);

    const stale =
      pausedAt.current !== null && Date.now() - pausedAt.current > STALE_AFTER_MS;
    pausedAt.current = null;
    if (stale) {
      audio.load();
      audio.play().catch(() => {});
    }
  };

  return (
    <div>
      {/* Always rendered so screen readers pick up the first song too. */}
      <div aria-live="polite">
        {nowPlaying && (
          <p className="mb-4 truncate font-body text-sm text-white/80" title={nowPlaying}>
            <span className="mr-2 font-heading text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
              Now playing
            </span>
            {nowPlaying}
          </p>
        )}
      </div>
      <audio
        ref={audioRef}
        className="w-full"
        controls
        preload="none"
        src={src}
        aria-label="Ecclesia Radio"
        onPlay={handlePlay}
        onPause={() => {
          pausedAt.current = Date.now();
        }}
        onError={() => setFailed(true)}
      />
      {failed && (
        <p className="mt-3 font-body text-sm text-error" role="alert">
          Couldn&apos;t reach the station. Check your connection and press play to
          try again.
        </p>
      )}
    </div>
  );
}
