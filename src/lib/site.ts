import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

export const DEFAULT_ORIGIN = "https://rex.wf";
// Both hosts serve the same pages; search engines get one of them as the original.
export const CANONICAL_ORIGIN = "https://mridul.sh";
const PUBLIC_HOSTS = new Map([
  ["mridul.sh", "mridul.sh"],
  ["rex.wf", "rex.wf"],
  ["www.mridul.sh", "mridul.sh"],
  ["www.rex.wf", "rex.wf"],
]);

// The request URL is the real host on Workers: nothing in front sets
// X-Forwarded-*, so a client-sent one would only spoof it.
export function resolveSiteInfo(request: Request) {
  const url = new URL(request.url || DEFAULT_ORIGIN);
  const host = PUBLIC_HOSTS.get(url.hostname.toLowerCase());
  if (host) {
    url.port = "";
    url.host = host;
    url.protocol = "https:";
  }
  return {
    baseUrl: url.origin,
    hostname: url.hostname.toLowerCase(),
    isPublicHost: Boolean(host),
  };
}

export const getSiteInfo = createServerFn({ method: "GET" }).handler(() =>
  resolveSiteInfo(getRequest())
);
