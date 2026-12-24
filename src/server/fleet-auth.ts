import { env } from "cloudflare:workers";
import { HOSTS, hmac, hostKey, type Sample } from "@/lib/fleet";
import { readBody } from "@/server/api";
import { safeEqual } from "@/server/auth";

const SKEW_S = 300;
const MAX_BODY = 16 * 1024;
const SIG_RE = /^[0-9a-f]{64}$/;

// FLEET_SECRET is fixed per deploy, so a box's derived key can live as long as the isolate.
const keys = new Map<string, Promise<string>>();

type Verified =
  | { ok: true; host: string; sample: Sample; ts: number }
  | { ok: false; status: number };

export async function verify(request: Request): Promise<Verified> {
  if (!env.FLEET_SECRET) return { ok: false, status: 503 };
  const host = request.headers.get("x-fleet-host") ?? "";
  const ts = Number(request.headers.get("x-fleet-ts"));
  const sig = request.headers.get("x-fleet-sig") ?? "";
  if (!(Object.hasOwn(HOSTS, host) && Number.isInteger(ts) && SIG_RE.test(sig)))
    return { ok: false, status: 400 };
  if (Math.abs(Date.now() / 1000 - ts) > SKEW_S)
    return { ok: false, status: 401 };
  const body = await readBody(request, MAX_BODY);
  if (body === null) return { ok: false, status: 413 };
  const key = keys.get(host) ?? hostKey(env.FLEET_SECRET, host);
  keys.set(host, key);
  const expected = await hmac(await key, `${ts}.${body}`);
  if (!safeEqual(expected, sig)) return { ok: false, status: 401 };
  const sample = parse(body);
  return sample
    ? { ok: true, host, sample, ts: ts * 1000 }
    : { ok: false, status: 400 };
}

const num = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const nums = <N extends 2 | 3>(
  v: unknown,
  n: N
): v is N extends 2 ? [number, number] : [number, number, number] =>
  Array.isArray(v) && v.length === n && v.every(num);

const parse = (text: string): Sample | null => {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text) ?? {};
  } catch {
    return null;
  }
  const { boot, cpu, cpus, disk, load, mem, os } = raw;
  // Older agents list every container instead of counting them.
  const containers = Array.isArray(raw.containers)
    ? raw.containers.length
    : raw.containers;
  if (
    !(
      num(boot) &&
      num(containers) &&
      num(cpu) &&
      num(cpus) &&
      nums(disk, 2) &&
      nums(mem, 2) &&
      nums(load, 3) &&
      typeof os === "string"
    )
  ) {
    return null;
  }
  return {
    boot,
    containers,
    cpu: Math.round(cpu),
    cpus,
    disk,
    load,
    mem,
    os: os.slice(0, 32),
  };
};
