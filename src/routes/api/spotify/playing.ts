import { createFileRoute } from "@tanstack/react-router";
import { getNowPlaying } from "@/lib/spotify";
import { notAllowed } from "@/server/api";

export const Route = createFileRoute("/api/spotify/playing")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const track = await getNowPlaying(request.signal);
          return Response.json(track, {
            headers: {
              "Cache-Control": "public, max-age=10",
              "Cloudflare-CDN-Cache-Control":
                "public, max-age=30, stale-while-revalidate=60",
            },
          });
        } catch (error) {
          console.error("spotify playing", error);
          return Response.json(null, {
            headers: { "Cache-Control": "no-store" },
          });
        }
      },
      ANY: notAllowed("GET"),
    },
  },
});
