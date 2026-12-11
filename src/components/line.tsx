import { Link, useLocation } from "@tanstack/react-router";
import { SCALE, sfx } from "@/lib/sfx";

export const STOPS = ["home", "work", "writing", "workshop", "music", "hi"];

export function Line({ stop }: { stop: string }) {
  return (
    <nav aria-label="stations" className="rail">
      {STOPS.map((name, i) => (
        <Link
          key={name}
          activeOptions={{ exact: true, includeHash: true }}
          to="/"
          hash={i ? name : undefined}
          data-stop={name}
          aria-current={stop === name ? "location" : undefined}
          onClick={() => sfx("tick", SCALE[i])}
        >
          <span>0{i + 1}</span>
          {name}
        </Link>
      ))}
    </nav>
  );
}

export function Trail() {
  const path = useLocation({ select: (l) => l.pathname });
  if (path !== "/status" && !path.startsWith("/blog")) return null;
  return (
    <div className="trail">
      <div className="hills" />
      <Line stop={path === "/status" ? "workshop" : "writing"} />
    </div>
  );
}
