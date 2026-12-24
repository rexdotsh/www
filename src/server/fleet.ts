import { DurableObject } from "cloudflare:workers";
import {
  type Fleet,
  type Health,
  HOSTS,
  type Host,
  type Sample,
} from "@/lib/fleet";

// One row per host with its history rolled in as rings: one UPDATE per
// sample, nothing to prune. Cells are 1 up, 0 down, -1 no data.
const SPARK = 48;
const BEATS = 90;
const MINUTE = 60_000;
const QUIET_AFTER = 3 * MINUTE;
const CACHE_MS = 30_000;

interface Row extends Sample {
  beats: number[];
  seen: number;
  spark: number[];
}

const push = <T>(ring: T[] | undefined, value: T, size: number) =>
  [...(ring ?? []), value].slice(-size);

const pad = (ring: number[], size: number) =>
  [...new Array<number>(size).fill(-1), ...ring].slice(ring.length);

const cells = (
  ring: number[],
  size: number,
  bad: Health,
  tail: Health,
  missed: number
) => [
  ...pad(ring, size - missed).map((b): Health =>
    b === 1 ? "up" : b === 0 ? bad : "none"
  ),
  ...new Array<Health>(missed).fill(tail),
];

export class FleetStore extends DurableObject {
  private readonly sql: SqlStorage;
  private cache: { at: number; fleet: Fleet } | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS hosts (id TEXT PRIMARY KEY, blob TEXT NOT NULL)"
    );
  }

  // Returns false for a stale or replayed sample.
  ingest(host: string, sample: Sample, ts: number) {
    const prev = this.row(host);
    if (prev && ts <= prev.seen) return false;
    // A cell per sample, plus a down cell per sample that never came. Not
    // wall-clock minutes: the agent's timer drifts a second or two a minute,
    // which a minute grid would draw as outages.
    const gap = prev
      ? Math.min(BEATS, Math.max(0, Math.round((ts - prev.seen) / MINUTE) - 1))
      : 0;
    const row: Row = {
      ...sample,
      seen: ts,
      spark: push(prev?.spark, sample.cpu, SPARK),
      beats: push(
        [...(prev?.beats ?? []), ...new Array<number>(gap).fill(0)],
        1,
        BEATS
      ),
    };
    this.sql.exec(
      "INSERT INTO hosts (id, blob) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET blob = excluded.blob",
      host,
      JSON.stringify(row)
    );
    this.cache = null;
    return true;
  }

  snapshot(): Fleet {
    const now = Date.now();
    if (this.cache && now - this.cache.at < CACHE_MS) return this.cache.fleet;
    const rows = new Map(
      this.sql
        .exec<{ id: string; blob: string }>("SELECT id, blob FROM hosts")
        .toArray()
        .map((r) => [r.id, JSON.parse(r.blob) as Row])
    );
    const hosts: Host[] = [];
    let measuredAt = 0;

    for (const [id, meta] of Object.entries(HOSTS)) {
      const row = rows.get(id);
      const silent = !row || now - row.seen > QUIET_AFTER;
      const health: Health = silent
        ? meta.intermittent
          ? "off"
          : "down"
        : "up";
      const missed = row
        ? Math.min(BEATS, Math.max(0, Math.floor((now - row.seen) / MINUTE)))
        : BEATS;
      measuredAt = Math.max(measuredAt, row?.seen ?? 0);
      hosts.push({
        id,
        role: meta.role,
        spec: row
          ? `${row.os} · ${row.cpus} vcpu · ${Math.round(row.mem[1] / 1024)} gb · ${meta.spec}`
          : meta.spec,
        health,
        cpu: silent ? 0 : (row?.cpu ?? 0),
        cpuSpark: pad(row?.spark ?? [], SPARK).map((v) => Math.max(0, v)),
        load: silent ? [0, 0, 0] : (row?.load ?? [0, 0, 0]),
        memUsed: row?.mem[0] ?? 0,
        memTotal: row?.mem[1] ?? 0,
        diskUsed: (row?.disk[0] ?? 0) / 1024,
        diskTotal: (row?.disk[1] ?? 0) / 1024,
        upSince: silent ? 0 : (row?.boot ?? 0) * 1000,
        lastSeen: row?.seen ?? 0,
        beats: cells(
          row?.beats ?? [],
          BEATS,
          meta.intermittent ? "off" : "down",
          health,
          missed
        ),
        containers: row?.containers ?? 0,
      });
    }
    const fleet: Fleet = { hosts, measuredAt };
    this.cache = { at: now, fleet };
    return fleet;
  }

  private row(host: string) {
    const [r] = this.sql
      .exec<{ blob: string }>("SELECT blob FROM hosts WHERE id = ?", host)
      .toArray();
    return r ? (JSON.parse(r.blob) as Row) : null;
  }
}
