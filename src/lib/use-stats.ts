import { useEffect, useSyncExternalStore } from "react";
import type { BeaconEvent, SiteStats } from "@/lib/stats";
import { getJson, whenIdle } from "@/lib/utils";

const VISITOR_KEY = "visitor";
let visitorId: string | null = null;

export const visitor = () => {
  if (visitorId) {
    return visitorId;
  }
  try {
    visitorId = localStorage.getItem(VISITOR_KEY);
  } catch {
    visitorId = null;
  }
  if (!visitorId) {
    visitorId = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
      b.toString(16).padStart(2, "0")
    ).join("");
    try {
      localStorage.setItem(VISITOR_KEY, visitorId);
    } catch {
      // private mode; id lives for this load only
    }
  }
  return visitorId;
};

export const beacon = (payload: BeaconEvent) => {
  const body = JSON.stringify({ ...payload, visitor: visitor() });
  if (navigator.sendBeacon?.("/api/beacon", body)) return;
  fetch("/api/beacon", { method: "POST", body, keepalive: true }).catch(
    () => undefined
  );
};

export function useBeacon(path: string) {
  useEffect(() => {
    const start = Date.now();
    let depth = 0;
    let sent = false;

    const measure = () => {
      const { scrollHeight } = document.documentElement;
      const seen =
        scrollHeight <= innerHeight
          ? 100
          : Math.round(((scrollY + innerHeight) / scrollHeight) * 100);
      depth = Math.max(depth, Math.min(100, seen));
    };

    const leave = () => {
      if (sent) {
        return;
      }
      sent = true;
      measure();
      beacon({
        type: "leave",
        path,
        depth,
        seconds: Math.round((Date.now() - start) / 1000),
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        leave();
      }
    };

    beacon({ type: "view", path });
    measure();
    addEventListener("scroll", measure, { passive: true });
    addEventListener("pagehide", leave);
    addEventListener("visibilitychange", onVisibility);
    return () => {
      leave();
      removeEventListener("scroll", measure);
      removeEventListener("pagehide", leave);
      removeEventListener("visibilitychange", onVisibility);
    };
  }, [path]);
}

const REFRESH_MS = 60_000;

let cache: SiteStats | null = null;
const listeners = new Set<() => void>();
let cancelIdle: () => void;
let timer: ReturnType<typeof setInterval> | undefined;

const publish = (stats: SiteStats) => {
  cache = stats;
  for (const listener of listeners) {
    listener();
  }
};

async function load() {
  const previous = cache;
  const stats = await getJson<SiteStats>("/api/stats");
  // A signature may have landed while this request was in flight.
  if (stats && cache === previous) publish(stats);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    cancelIdle = whenIdle(() => {
      void load();
      timer = setInterval(() => {
        if (!document.hidden) void load();
      }, REFRESH_MS);
    });
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      cancelIdle();
      clearInterval(timer);
    }
  };
}

export const patchStats = (patch: (stats: SiteStats) => SiteStats) => {
  if (cache) {
    publish(patch(cache));
  }
};

export const useSiteStats = () =>
  useSyncExternalStore(
    subscribe,
    () => cache,
    () => null
  );
