import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import Guestbook from "@/components/guestbook";
import ParticleRose, { type RoseMode } from "@/components/particle-rose";
import { Lamp, Sparkline } from "@/components/fleet";
import { EMAIL, getIdentity, LINKS, PROJECTS } from "@/lib/content";
import type { Fleet } from "@/lib/fleet";
import { baseUrlOf, embedLink, preloadFont } from "@/lib/head";
import { PUBLISHED_META } from "@/lib/posts-meta";
import { SCALE, sfx } from "@/lib/sfx";
import { useNowPlaying } from "@/lib/use-now-playing";
import { usePreview } from "@/lib/use-preview";
import { beacon } from "@/lib/use-stats";
import { getJson } from "@/lib/utils";
import italic from "../fonts/instrument-serif-italic-core.woff2?url";
import homeCss from "../home.css?url";

const root = getRouteApi("__root__");
const stations = [
  { name: "projects", mode: "cube", x: 23, y: 14 },
  { name: "writing", mode: "caret", x: 77, y: 14 },
  { name: "workshop", mode: "churn", x: 95, y: 50 },
  { name: "music", mode: "art", x: 77, y: 86 },
  { name: "contact", mode: "hi", x: 23, y: 86 },
  { name: "about", mode: "shiver", x: 5, y: 50 },
] as const;

export const Route = createFileRoute("/")({
  component: Home,
  validateSearch: (search): { section?: string } => ({
    section: stations.find((s) => s.name === search.section)?.name,
  }),
  head: ({ matches }) => ({
    links: [
      { rel: "stylesheet", href: homeCss },
      embedLink(`${baseUrlOf(matches)}/api/embed.json`),
      preloadFont(italic),
    ],
  }),
});

function Instrument() {
  return (
    <svg
      className="instrument"
      viewBox="-320 -320 640 640"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <defs>
        <path
          id="star"
          d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z"
          fill="currentColor"
          stroke="none"
        />
        <g id="division">
          <path d="M0 -294v13" />
          <path
            opacity=".6"
            strokeWidth=".65"
            d="M5 -294v6m5-6v6m5-6v6m5-6v6"
          />
        </g>
        <g id="sector">
          {Array.from({ length: 6 }, (_, i) => (
            <use key={i} href="#division" transform={`rotate(${i * 5})`} />
          ))}
        </g>
      </defs>
      <g opacity=".48" strokeWidth=".8">
        <circle r="295" />
        <circle r="280" />
        {Array.from({ length: 12 }, (_, i) => (
          <use key={i} href="#sector" transform={`rotate(${i * 30})`} />
        ))}
        <circle r="266" strokeDasharray="1 5" />
        <circle r="195" />
        <circle r="186" strokeDasharray="2 6" />
        <path d="M0 -308V-195M0 195V308M-307 0H-195M195 0H307" />
        <g transform="rotate(-28)">
          <ellipse rx="368" ry="165" />
          <ellipse rx="369" ry="170" strokeDasharray="2 5" />
        </g>
        <ellipse
          transform="rotate(39)"
          rx="316"
          ry="174"
          strokeDasharray="3 5"
        />
      </g>
      <use href="#star" y="-295" />
      <use href="#star" y="295" />
      <g className="revolve" stroke="var(--rose)">
        <circle cx="96" cy="-170" r="6" fill="var(--background)" />
        <circle cx="96" cy="-170" r="2" fill="var(--rose)" />
        <circle cx="-149" cy="126" r="4" fill="var(--rose)" />
        <path d="M-195 0a195 195 0 0 1 44 -124" />
      </g>
      <g transform="rotate(-28)">
        <circle cx="368" r="4" fill="currentColor" />
        <circle cx="-368" r="7" fill="var(--background)" />
      </g>
      <use href="#star" x="-165" y="165" />
      <use href="#star" x="-103" y="-210" />
      <use href="#star" x="221" y="79" />
    </svg>
  );
}

function Projects() {
  const [graph, setGraph] = useState<{
    weeks: number[][];
    total: number;
  } | null>(null);
  useEffect(() => {
    void getJson<NonNullable<typeof graph>>("/api/github/contributions").then(
      setGraph
    );
  }, []);
  return (
    <>
      {PROJECTS.map((p) => (
        <a key={p.name} href={p.href} className="atlas-row">
          <span>
            {p.name}
            <small>{p.description}</small>
          </span>
          <span aria-hidden="true">→</span>
        </a>
      ))}
      <a href={LINKS.github} className="sky-graph">
        <svg viewBox="0 0 312 42" aria-hidden="true">
          {graph?.weeks
            .slice(-52)
            .map((week, i) =>
              week.map((level, j) =>
                level >= 0 ? (
                  <circle
                    key={`${i}-${j}`}
                    cx={3 + i * 6}
                    cy={3 + j * 6}
                    r={level ? 2.1 : 1}
                    fill={level ? "var(--rose)" : "currentColor"}
                    opacity={level ? level / 4 : 0.3}
                  />
                ) : null
              )
            )}
        </svg>
        {graph
          ? `${graph.total.toLocaleString("en-US")} contributions, past year`
          : "more on github"}{" "}
        →
      </a>
    </>
  );
}

function Workshop() {
  const [fleet, setFleet] = useState<Fleet | null>(null);
  useEffect(() => {
    void getJson<Fleet>("/api/fleet").then(setFleet);
  }, []);
  return (
    <>
      <div className="min-h-48">
        {fleet?.hosts.map((host) => (
          <div key={host.id} className="fleet-peek-row">
            <Lamp health={host.health} />
            <span>{host.id}</span>
            <Sparkline
              className="text-rose"
              data={host.cpuSpark.slice(-24)}
              max={100}
              delay={0}
            />
            <span>{host.health === "up" ? `${host.cpu}%` : host.health}</span>
          </div>
        )) ?? "four machines and what they run."}
      </div>
      <Link className="atlas-action" to="/status">
        full readings →
      </Link>
    </>
  );
}

function Home() {
  const identity = getIdentity(root.useLoaderData().hostname);
  const { section } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [hover, setHover] = useState<RoseMode | null>(null);
  const [list, setList] = useState(false);
  const active = stations.findIndex((item) => item.name === section);
  const station = stations[active];
  const { artFadeRef, previewing, previewUrl, toggle, track, warm } =
    usePreview(useNowPlaying());
  const mode = station?.mode ?? hover ?? (previewing ? "art" : "rest");
  const title = useRef<HTMLHeadingElement>(null);
  const last = useRef(-1);
  useEffect(() => {
    setHover(null);
    if (active >= 0) {
      title.current?.focus({ preventScroll: true });
    } else if (last.current >= 0) {
      document
        .getElementById(`point-${last.current}`)
        ?.focus({ preventScroll: true });
    }
    last.current = active;
  }, [active]);

  useEffect(() => {
    if (section === "music") warm();
    if (!section) return;
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !document.querySelector(".guestbook[data-open]")
      )
        void navigate({ search: {} });
    };
    addEventListener("keydown", escape);
    return () => removeEventListener("keydown", escape);
  }, [section, navigate, warm]);

  const page = () => {
    switch (section) {
      case "projects":
        return <Projects />;
      case "writing":
        return (
          <>
            {PUBLISHED_META.map((post) => (
              <Link
                className="atlas-row"
                key={post.slug}
                to="/blog/$slug"
                params={{ slug: post.slug }}
              >
                <span>
                  {post.title}
                  <small>
                    {post.dateLabel} · {post.description}
                  </small>
                </span>
                →
              </Link>
            ))}
            <Link to="/blog" className="atlas-action">
              all writing →
            </Link>
          </>
        );
      case "workshop":
        return <Workshop />;
      case "music":
        return track ? (
          <>
            <p className="kicker">
              {track.isPlaying ? "playing now" : "last played"}
            </p>
            <a className="atlas-row" href={track.url}>
              <span>
                {track.name}
                <small>{track.artist}</small>
              </span>
              →
            </a>
            {previewUrl ? (
              <button className="atlas-action" type="button" onClick={toggle}>
                {previewing ? "pause preview" : "play preview"}
              </button>
            ) : null}
          </>
        ) : (
          <p>nothing playing right now.</p>
        );
      case "contact":
        return (
          <>
            <a
              className="atlas-row"
              href={LINKS.email}
              onClick={() => beacon({ type: "hi" })}
            >
              {EMAIL} <span>→</span>
            </a>
            <a className="atlas-row" href={LINKS.twitter}>
              @{identity.handle} <span>→</span>
            </a>
          </>
        );
      case "about":
        return (
          <>
            <p className="atlas-note">
              i’m {identity.name}. i build things for the web, write about some
              of them, and keep a few servers running.
            </p>
            <a
              className="atlas-action"
              href={`https://${identity.otherDomain}`}
            >
              also {identity.otherName} →
            </a>
            {identity.isMridul ? (
              <a className="atlas-action ml-5" href={LINKS.resume}>
                resume →
              </a>
            ) : null}
          </>
        );
    }
  };

  return (
    <main
      className="atlas paper"
      data-open={station ? "" : undefined}
      data-list={list && !station ? "" : undefined}
    >
      <header className="atlas-brand">
        <h1>
          <Link to="/" search={{}}>
            hi, i’m <em>{identity.name}</em>.
          </Link>
        </h1>
        <p>software &amp; writing</p>
      </header>
      <div className="sky">
        <div className="chart">
          <Instrument />
          <ParticleRose
            mode={mode}
            artUrl={track?.thumb ?? null}
            artFadeRef={artFadeRef}
            className="w-[46%]"
            intro
          />
          <nav aria-label="explore" className="points">
            {stations.map(({ name, x, y, mode: shape }, i) => (
              <Link
                id={`point-${i}`}
                key={name}
                to="/"
                search={{ section: name }}
                aria-label={name}
                className="point"
                data-side={x < 50 ? "left" : "right"}
                style={{ "--x": `${x}%`, "--y": `${y}%` } as CSSProperties}
                onFocus={(e) => {
                  if (e.target.matches(":focus-visible")) setHover(shape);
                }}
                onBlur={() => setHover(null)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setHover(shape);
                }}
                onPointerLeave={() => setHover(null)}
                onClick={() => sfx("tick", SCALE[i])}
              >
                <span className="planet" />
                <span className="point-label">
                  <small>0{i + 1}</small>
                  {name}
                </span>
              </Link>
            ))}
          </nav>
        </div>
        {station ? (
          <section className="observation" key={section}>
            <div className="atlas-strip">
              <Link to="/" search={{}}>
                ← {list ? "list" : "map"}
              </Link>
              <span>0{active + 1} / 06</span>
              <Link
                to="/"
                search={{
                  section: stations[(active + 1) % stations.length].name,
                }}
              >
                next →
              </Link>
            </div>
            <h2 tabIndex={-1} ref={title}>
              {section}
              <span>.</span>
            </h2>
            {page()}
          </section>
        ) : null}
      </div>
      <footer>
        <Guestbook caption="( guestbook )" />
        {previewing ? (
          <button type="button" onClick={toggle}>
            pause preview
          </button>
        ) : station ? (
          <Link to="/" search={{}}>
            back to {list ? "list" : "map"}
          </Link>
        ) : (
          <button type="button" onClick={() => setList((v) => !v)}>
            {list ? "map view" : "list view"}
          </button>
        )}
      </footer>
    </main>
  );
}
