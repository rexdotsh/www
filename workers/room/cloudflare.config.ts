import { defineConfig, defineWorker, exports } from "cf/config";
import * as entrypoint from "./index.ts" with { type: "cf-worker" };

export const room = defineWorker({
  name: "www-room",
  compatibilityDate: "2026-09-01",
  entrypoint,
  workersDev: false,
  observability: { enabled: true },
  exports: {
    // Moved over from `www` (a completed transfer), SQLite-backed since.
    Room: exports.durableObject({ storage: "sqlite" }),
    FleetStore: exports.durableObject({ storage: "sqlite" }),
  },
});

export default defineConfig({
  accountId: "f25d75d6ad4ee7c35ce50cf06f0bc21d",
  worker: room,
});
