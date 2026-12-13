import { useEffect, useEffectEvent, useState } from "react";
import type { NowPlaying } from "@/lib/spotify";

const POLL_INTERVAL = 60_000;

export function useNowPlaying() {
  const [track, setTrack] = useState<NowPlaying | null>(null);
  const [preview, setPreview] = useState<{
    id: string;
    url: string | null;
  } | null>(null);

  const loadPreview = useEffectEvent(
    async (id: string, signal: AbortSignal) => {
      if (id === preview?.id) return;
      const response = await fetch(`/api/spotify/preview/${id}`, { signal });
      // A missing clip is final. Retry server or network failures on the next poll.
      if (response.status >= 500) return;
      const data = response.ok ? await response.json<{ url: string }>() : null;
      setPreview({ id, url: data?.url ?? null });
    }
  );

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let polling = false;
    let lastPollAt = 0;
    const controller = new AbortController();
    const { signal } = controller;

    const schedule = (delay: number) => {
      clearTimeout(timeout);
      if (!signal.aborted && !document.hidden) {
        timeout = setTimeout(poll, delay);
      }
    };

    const poll = async () => {
      if (polling || document.hidden) {
        return;
      }
      polling = true;
      lastPollAt = Date.now();
      try {
        const response = await fetch("/api/spotify/playing", { signal });
        if (response.ok) {
          const data = await response.json<NowPlaying | null>();
          setTrack((current) =>
            current?.id === data?.id && current?.isPlaying === data?.isPlaying
              ? current
              : data
          );
          if (data) await loadPreview(data.id, signal);
        }
      } catch {
        // Retry on the next poll.
      } finally {
        polling = false;
      }
      schedule(POLL_INTERVAL);
    };

    const onVisibility = () =>
      schedule(Math.max(0, POLL_INTERVAL - (Date.now() - lastPollAt)));
    document.addEventListener("visibilitychange", onVisibility);

    void poll();
    return () => {
      controller.abort();
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return {
    track,
    previewUrl: preview && preview.id === track?.id ? preview.url : null,
  };
}
