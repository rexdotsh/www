import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/server.ts" with { type: "cf-worker" };
import { room } from "./workers/room/cloudflare.config.ts";

export default defineConfig({
  accountId: "f25d75d6ad4ee7c35ce50cf06f0bc21d",
  worker: {
    name: "www",
    compatibilityDate: "2026-09-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint,
    workersDev: true,
    previewUrls: true,
    cache: { enabled: true },
    observability: { enabled: true },
    env: {
      SPOTIFY_TOKENS: bindings.kv({ id: "03d58d1db51b477085e75f3d5aa7c977" }),
      // Both live in `www-room`, which deploys on its own (AGENTS.md).
      ROOM: bindings.durableObject({ worker: room, exportName: "Room" }),
      FLEET: bindings.durableObject({ worker: room, exportName: "FleetStore" }),
      RATE_LIMIT: bindings.rateLimit({
        namespace: "1001",
        simple: { limit: 60, period: 60 },
      }),
      SPOTIFY_CLIENT_ID: bindings.secret(),
      SPOTIFY_CLIENT_SECRET: bindings.secret(),
      SPOTIFY_REFRESH_TOKEN: bindings.secret(),
      SPOTIFY_CONNECT_SECRET: bindings.secret(),
      TELEGRAM_BOT_TOKEN: bindings.secret(),
      TELEGRAM_CHAT_ID: bindings.secret(),
      GUESTBOOK_ADMIN_TOKEN: bindings.secret(),
      FLEET_SECRET: bindings.secret(),
    },
  },
});
