export { FleetStore } from "../../src/server/fleet";
export { Room } from "../../src/server/room";

// A Worker needs a module default.
export default {
  fetch: () => new Response(null, { status: 404 }),
} satisfies ExportedHandler;
