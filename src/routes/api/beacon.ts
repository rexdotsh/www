import { createFileRoute } from "@tanstack/react-router";
import { waitUntil } from "cloudflare:workers";
import { type Beacon, VISITOR_RE } from "@/lib/stats";
import { notAllowed, PAGES, placeOf, room, visitorPost } from "@/server/api";

const PATHS = new Set(PAGES);

const parse = (raw: Record<string, unknown>): Beacon | null => {
  const { type, path, visitor, depth, seconds } = raw;
  if (typeof visitor !== "string" || !VISITOR_RE.test(visitor)) {
    return null;
  }
  if (type === "hi") {
    return { type, visitor };
  }
  if (typeof path !== "string" || !PATHS.has(path)) {
    return null;
  }
  if (type === "view") {
    return { type, path, visitor };
  }
  if (
    type === "leave" &&
    typeof depth === "number" &&
    typeof seconds === "number"
  ) {
    return { type, path, visitor, depth, seconds };
  }
  return null;
};

export const Route = createFileRoute("/api/beacon")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await visitorPost(request, "beacon");
        if (body instanceof Response) return body;
        const beacon = parse(body);
        if (!beacon) {
          return new Response(null, { status: 400 });
        }
        // Beacons fire as the page goes away; don't let the visitor leaving cancel the write.
        waitUntil(
          room()
            .record(beacon, placeOf(request))
            .catch((error) => console.error("beacon", error))
        );
        return new Response(null, { status: 204 });
      },
      ANY: notAllowed("POST"),
    },
  },
});
