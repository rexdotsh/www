import { env } from "cloudflare:workers";
import type { Fleet } from "@/lib/fleet";
import { PUBLISHED_META } from "@/lib/posts-meta";
import { resolveSiteInfo } from "@/lib/site";

// What the sitemap lists and what a beacon may report.
export const PAGES = [
  "/",
  "/blog",
  "/status",
  ...PUBLISHED_META.map((post) => `/blog/${post.slug}`),
];

export const STATIC_CACHE = {
  "Cache-Control": "public, max-age=3600",
  "Cloudflare-CDN-Cache-Control":
    "public, max-age=86400, stale-while-revalidate=604800",
};

export const LIVE_CACHE = {
  "Cache-Control": "public, max-age=15",
  "Cloudflare-CDN-Cache-Control": "public, max-age=30",
};

export const room = () => env.ROOM.getByName("site");

export const fleet = () => env.FLEET.getByName("fleet");

export const fleetSnapshot = async (): Promise<Fleet> => {
  // RPC results carry Symbol.dispose and widen tuples; the DO built a real Fleet.
  const { hosts, services, measuredAt } = await fleet().snapshot();
  return { hosts, services, measuredAt } as Fleet;
};

const BOT_RE =
  /bot|crawl|spider|slurp|preview|fetch|curl|wget|headless|lighthouse|monitor/i;

export const notAllowed = (allow: string) => () =>
  new Response(null, { status: 405, headers: { Allow: allow } });

// A chunked body has no Content-Length. Stop reading at the byte limit.
export async function readBody(request: Request, max: number) {
  if (Number(request.headers.get("content-length")) > max) return null;
  if (!request.body) return "";
  const bytes = new Uint8Array(max);
  let size = 0;
  for await (const chunk of request.body) {
    if (size + chunk.length > max) return null;
    bytes.set(chunk, size);
    size += chunk.length;
  }
  return new TextDecoder().decode(bytes.subarray(0, size));
}

export async function visitorPost(
  request: Request,
  scope: "beacon" | "guestbook"
): Promise<Record<string, unknown> | Response> {
  // Preview URLs share the production Room (dev has its own), and text/plain
  // skips preflight.
  const beacon = scope === "beacon";
  if (
    BOT_RE.test(request.headers.get("user-agent") ?? "") ||
    !(import.meta.env.DEV || resolveSiteInfo(request).isPublicHost) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return new Response(null, { status: beacon ? 204 : 403 });
  }
  const ip = request.headers.get("cf-connecting-ip");
  if (ip && env.RATE_LIMIT) {
    const { success } = await env.RATE_LIMIT.limit({ key: `${scope}:${ip}` });
    if (!success) {
      return beacon
        ? new Response(null, { status: 429 })
        : Response.json({ ok: false, reason: "cooldown" }, { status: 429 });
    }
  }
  const text = await readBody(request, beacon ? 512 : 1024);
  if (text === null) return new Response(null, { status: 413 });
  try {
    const data: unknown = JSON.parse(text);
    return data && typeof data === "object"
      ? (data as Record<string, unknown>)
      : {};
  } catch {
    return new Response(null, { status: 400 });
  }
}

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

const incoming = (
  cf: CfProperties | undefined
): cf is IncomingRequestCfProperties => Boolean(cf && "country" in cf);

const plain = (name: string) =>
  name.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase();

const INDIAN_METROS = new Set([
  "bengaluru",
  "mumbai",
  "delhi",
  "new delhi",
  "hyderabad",
  "chennai",
  "kolkata",
  "pune",
  "ahmedabad",
  "jaipur",
  "lucknow",
  "chandigarh",
  "kochi",
  "gurugram",
  "noida",
  "indore",
  "bhopal",
  "surat",
  "nagpur",
  "coimbatore",
  "bangalore",
  "gurgaon",
  "ghaziabad",
  "faridabad",
  "thane",
  "navi mumbai",
  "visakhapatnam",
  "vijayawada",
  "thiruvananthapuram",
  "kozhikode",
  "thrissur",
  "mysuru",
  "mangaluru",
  "hubballi",
  "madurai",
  "tiruchirappalli",
  "bhubaneswar",
  "guwahati",
  "patna",
  "ranchi",
  "raipur",
  "kanpur",
  "varanasi",
  "agra",
  "dehradun",
  "ludhiana",
  "amritsar",
  "vadodara",
  "rajkot",
  "nashik",
  "aurangabad",
]);

export const placeOf = (request: Request) => {
  const cf = incoming(request.cf) ? request.cf : undefined;
  // Cloudflare sends "XX" for unknown, which its types leave out.
  const country: string | undefined = cf?.country;
  const city = cf?.city;
  const place =
    country === "IN" && city && !INDIAN_METROS.has(plain(city))
      ? (cf?.region ?? city)
      : city;
  if (place) {
    return plain(place);
  }
  if (!country || country === "XX" || country === "T1") {
    return "somewhere";
  }
  try {
    return (regionNames.of(country) ?? "somewhere").toLowerCase();
  } catch {
    return "somewhere";
  }
};

export const ipHash = async (request: Request) => {
  const ip = request.headers.get("cf-connecting-ip");
  if (!ip) {
    return null;
  }
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`www:${ip}`)
  );
  return new Uint8Array(digest, 0, 12).toHex();
};
