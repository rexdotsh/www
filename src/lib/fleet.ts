// `off` is a box that's meant to be off; `down` one that isn't; `none` no data yet.
export type Health = "up" | "down" | "off" | "none";

// `services` is counted by hand; a box without one keeps it private.
export const HOSTS: Record<
  string,
  { role: string; spec: string; services?: number; intermittent?: boolean }
> = {
  media: { role: "the media server", spec: "singapore", services: 8 },
  misc: { role: "everything else", spec: "oracle, us east", services: 5 },
  home: {
    role: "the homelab",
    spec: "bengaluru",
    services: 1,
    intermittent: true,
  },
  work: { role: "the day job", spec: "somewhere" },
};

export interface Host {
  beats: Health[];
  containers: number;
  cpu: number;
  cpuSpark: number[];
  diskTotal: number;
  diskUsed: number;
  health: Health;
  id: string;
  lastSeen: number;
  load: [number, number, number];
  memTotal: number;
  memUsed: number;
  role: string;
  spec: string;
  upSince: number;
}

// What the agent posts: MB for memory and disk, epoch seconds for boot.
export interface Sample {
  boot: number;
  containers: number;
  cpu: number;
  cpus: number;
  disk: [number, number];
  load: [number, number, number];
  mem: [number, number];
  os: string;
}

export interface Fleet {
  hosts: Host[];
  measuredAt: number;
}

export type PeekHost = Pick<Host, "id" | "cpu" | "cpuSpark" | "health">;

export const fmtGb = (gb: number) =>
  gb >= 1024
    ? `${(gb / 1024).toFixed(1)}t`
    : gb >= 10
      ? `${Math.round(gb)}g`
      : `${gb.toFixed(1)}g`;

export const fmtMb = (mb: number) =>
  mb >= 1024 ? `${(mb / 1024).toFixed(1)}g` : `${Math.round(mb)}m`;

export const fmtUptime = (since: number, now = Date.now()) => {
  const m = Math.max(0, Math.floor((now - since) / 60_000));
  const [d, h] = [Math.floor(m / 1440), Math.floor((m % 1440) / 60)];
  return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`;
};

export const pct = (used: number, total: number) =>
  total ? Math.round((used / total) * 100) : 0;

export const fleetStatus = ({ hosts, measuredAt }: Fleet) => ({
  measuredAt,
  hosts: hosts.map((host) => ({
    ...host,
    beats: host.beats.slice(-30),
    services: HOSTS[host.id]?.services ?? 0,
  })),
});

export type FleetStatus = ReturnType<typeof fleetStatus>;

export const hmac = async (key: string, message: string) => {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", k, enc.encode(message));
  return Array.from(new Uint8Array(mac), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
};

export const hostKey = (secret: string, host: string) =>
  hmac(secret, `fleet:${host}`);
