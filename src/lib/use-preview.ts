import { useCallback, useEffect, useRef, useState } from "react";
import type { NowPlaying } from "@/lib/spotify";
import { isTouch } from "@/lib/utils";

// iOS ignores media element volume. Share one context across previews.
let context: AudioContext | undefined;

interface Preview {
  track: NowPlaying;
  url: string;
}

interface Player {
  play: () => void;
  stop: () => void;
  warm: () => void;
}

// A playing preview keeps its track even if the next poll moves on.
export function usePreview(live: {
  previewUrl: string | null;
  track: NowPlaying | null;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [playing, setPlaying] = useState(false);
  const player = useRef<Player | null>(null);
  const artFadeRef = useRef(0);
  const track = preview?.track ?? live.track;
  const url = preview?.url ?? live.previewUrl;

  useEffect(() => {
    if (!url) return;
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.preload = "none";
    audio.volume = 0;
    audio.src = url;

    let source: MediaElementAudioSourceNode | undefined;
    let gain: GainNode | undefined;
    let fadeTimer: ReturnType<typeof setInterval>;
    let progressTimer: ReturnType<typeof setInterval>;
    let volume = 0;
    let fadingOut = false;
    let attempt = 0;

    const fade = (from: number, to: number, ms: number) => {
      clearInterval(fadeTimer);
      const start = performance.now();
      const update = () => {
        const t = Math.min(1, (performance.now() - start) / ms);
        const level = from + (to - from) * t;
        if (gain) gain.gain.value = level;
        else audio.volume = level;
        if (t === 1) clearInterval(fadeTimer);
      };
      update();
      fadeTimer = setInterval(update, 30);
    };

    const pause = () => {
      clearInterval(progressTimer);
      setPlaying(false);
    };
    const stop = () => {
      attempt += 1;
      clearInterval(fadeTimer);
      audio.pause();
      pause();
      artFadeRef.current = 0;
      setPreview(null);
    };

    const play = () => {
      if (!source && audio.crossOrigin && typeof AudioContext !== "undefined") {
        try {
          context ??= new AudioContext();
          const node = context.createGain();
          source = context.createMediaElementSource(audio);
          source.connect(node).connect(context.destination);
          gain = node;
          audio.volume = 1;
        } catch {
          // Keep native playback when Web Audio isn't available.
        }
      }
      if (gain && context?.state !== "running") {
        context?.resume().catch(() => undefined);
      }
      volume = isTouch() ? 0.28 : 0.5;
      fadingOut = false;
      fade(0, volume, 2000);
      attempt += 1;
      const current = attempt;
      audio.play().catch(() => {
        if (current === attempt) stop();
      });
    };

    const events = new AbortController();
    const { signal } = events;
    audio.addEventListener(
      "play",
      () => {
        setPlaying(true);
        clearInterval(progressTimer);
        progressTimer = setInterval(() => {
          const total =
            Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : 30;
          artFadeRef.current = Math.min(1, audio.currentTime / total);
          if (!fadingOut && total - audio.currentTime < 6) {
            fadingOut = true;
            fade(volume, 0, 5500);
          }
        }, 250);
      },
      { signal }
    );
    audio.addEventListener("pause", pause, { signal });
    audio.addEventListener("ended", stop, { signal });
    audio.addEventListener(
      "error",
      () => {
        // A failed preload can still work without CORS on the native path.
        if (!audio.crossOrigin || source) return stop();
        audio.crossOrigin = null;
        audio.src = url;
        audio.load();
      },
      { signal }
    );

    player.current = {
      play,
      stop,
      warm: () => {
        audio.preload = "auto";
      },
    };
    return () => {
      attempt += 1;
      events.abort();
      clearInterval(fadeTimer);
      clearInterval(progressTimer);
      audio.pause();
      source?.disconnect();
      gain?.disconnect();
      audio.removeAttribute("src");
      audio.load();
      player.current = null;
    };
  }, [url]);

  useEffect(() => {
    if (!playing || !track) return;
    const previous = document.title;
    const title = `♫ ${track.name} · ${track.artist}`;
    document.title = title;
    return () => {
      if (document.title === title) document.title = previous;
    };
  }, [playing, track]);

  const warm = useCallback(() => player.current?.warm(), []);
  const toggle = useCallback(() => {
    if (!player.current) return;
    if (preview) return player.current.stop();
    if (track && url) {
      setPreview({ track, url });
      player.current.play();
    }
  }, [preview, track, url]);

  return {
    artFadeRef,
    previewing: !!preview,
    previewUrl: url,
    toggle,
    track,
    warm,
  };
}
