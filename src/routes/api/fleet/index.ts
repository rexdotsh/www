import { createFileRoute } from "@tanstack/react-router";
import { fleetStatus, type PeekHost } from "@/lib/fleet";
import { fleetSnapshot, LIVE_CACHE, notAllowed } from "@/server/api";

export const Route = createFileRoute("/api/fleet/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const fleet = await fleetSnapshot();
          const view = new URL(request.url).searchParams.get("view");
          if (view === "peek") {
            const hosts = fleet.hosts.map(
              ({ id, cpu, cpuSpark, health }): PeekHost => ({
                id,
                cpu,
                cpuSpark: cpuSpark.slice(-24),
                health,
              })
            );
            return Response.json(hosts, { headers: LIVE_CACHE });
          }
          return Response.json(view === "status" ? fleetStatus(fleet) : fleet, {
            headers: LIVE_CACHE,
          });
        } catch (error) {
          console.error("fleet", error);
          return new Response(null, { status: 503 });
        }
      },
      ANY: notAllowed("GET"),
    },
  },
});
