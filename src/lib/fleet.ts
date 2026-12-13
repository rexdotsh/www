// `off` is a box that's meant to be off; `down` one that isn't; `none` no data yet.
export type Health = "up" | "down" | "off" | "none";

// Anything the agent reports that isn't listed here is dropped at ingest.
export const HOSTS: Record<
  string,
  { role: string; spec: string; intermittent?: boolean; private?: boolean }
> = {
  media: { role: "the media server", spec: "singapore" },
  misc: { role: "everything else", spec: "oracle, us east" },
  home: {
    role: "the homelab",
    spec: "bengaluru",
    intermittent: true,
  },
  work: { role: "the day job", spec: "somewhere", private: true },
};

// Exact docker names; several means all must be running.
export const SERVICES: {
  id: string;
  blurb: string;
  host: string;
  container: string | string[];
}[] = [
  {
    id: "plex",
    blurb: "films and shows, the whole library",
    host: "media",
    container: "plex",
  },
  {
    id: "seerr",
    blurb: "where requests go",
    host: "media",
    container: "jellyseerr",
  },
  {
    id: "the arrs",
    blurb: "sonarr and radarr. the plumbing",
    host: "media",
    container: ["sonarr", "radarr"],
  },
  {
    id: "infinidysk",
    blurb: "usenet, streamed straight into plex",
    host: "media",
    container: ["infinidysk", "rclone-infinidysk"],
  },
  {
    id: "autoscan",
    blurb: "tells plex when something new landed",
    host: "media",
    container: "autoscan",
  },
  {
    id: "byparr",
    blurb: "gets past the cloudflare pages the arrs can't",
    host: "media",
    container: "byparr",
  },
  {
    id: "the bot",
    blurb: "a discord bot for the media server",
    host: "media",
    container: "mediaserver-bot",
  },
  {
    id: "orchid",
    blurb: "a meme and pfp editor, not at 4 fps",
    host: "media",
    container: ["orchid-frontend", "orchid-backend"],
  },
  {
    id: "faux",
    blurb: "placeholders as a microservice",
    host: "misc",
    container: "faux",
  },
  {
    id: "sakura",
    blurb: "avatars as a microservice",
    host: "misc",
    container: "sakura",
  },
  {
    id: "kleis",
    blurb: "an oauth proxy for coding agents",
    host: "misc",
    container: "kleis-app",
  },
  {
    id: "hedgedoc",
    blurb: "shared markdown, for notes with people",
    host: "misc",
    container: "hedgedoc-app-1",
  },
  {
    id: "copyparty",
    blurb: "a folder, on the internet",
    host: "media",
    container: "copyparty",
  },
  {
    id: "zipline",
    blurb: "screenshots and files, by link",
    host: "misc",
    container: "zipline-zipline-1",
  },
  {
    id: "wastebin",
    blurb: "pastebin, without the pastebin",
    host: "misc",
    container: "wastebin-wastebin-1",
  },
  { id: "minio", blurb: "s3 at home", host: "misc", container: "minio" },
  {
    id: "hass",
    blurb: "home assistant",
    host: "home",
    container: "homeassistant",
  },
];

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

export interface Service {
  blurb: string;
  health: Health;
  host: string;
  id: string;
  mem: number;
  strip: Health[];
  uptime30: number;
}

// What the agent posts: MB for memory and disk, epoch seconds for boot.
export interface Sample {
  boot: number;
  containers: { n: string; s: string; m?: number }[];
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
  services: Service[];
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

export const fleetStatus = ({ hosts, services, measuredAt }: Fleet) => {
  const listed = services.filter((s) => s.health !== "off");
  return {
    measuredAt,
    hosts: hosts.map((host) => ({
      ...host,
      beats: host.beats.slice(-30),
      services: services.filter((s) => s.host === host.id).length,
    })),
    services: listed.length,
    answering: listed.filter((s) => s.health === "up").length,
  };
};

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
