import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import Guestbook from "@/components/guestbook";
import Icon from "@/components/icon";
import ParticleRose, { type RoseMode } from "@/components/particle-rose";
import { EMAIL, getIdentity, LINKS, PROJECTS } from "@/lib/content";
import { baseUrlOf, embedLink, preloadFont } from "@/lib/head";
import { SCALE, sfx } from "@/lib/sfx";
import { useNowPlaying } from "@/lib/use-now-playing";
import { usePreview } from "@/lib/use-preview";
import { beacon } from "@/lib/use-stats";
import { getJson } from "@/lib/utils";
import italic from "../fonts/instrument-serif-italic-core.woff2?url";
import homeCss from "../home.css?url";

const root = getRouteApi("__root__");

export const Route = createFileRoute("/")({
  component: Home,
  head: ({ matches }) => ({
    links: [
      { rel: "stylesheet", href: homeCss },
      embedLink(`${baseUrlOf(matches)}/api/embed.json`),
      preloadFont(italic),
    ],
  }),
});

const tracks = [
  { name: "projects", mode: "cube" },
  { name: "writing", mode: "caret", to: "/blog" },
  { name: "workshop", mode: "churn", to: "/status" },
  { name: "say hi", mode: "hi" },
] as const;

function Credits({ identity }: { identity: ReturnType<typeof getIdentity> }) {
  const [graph, setGraph] = useState<{
    total: number;
    weeks: number[][];
  } | null>(null);
  useEffect(() => {
    void getJson<NonNullable<typeof graph>>("/api/github/contributions").then(
      setGraph
    );
  }, []);
  return (
    <>
      <p>liner notes</p>
      <div>
        i’m {identity.name}, also{" "}
        <a href={`https://${identity.otherDomain}`}>{identity.otherName}</a>. i
        build things, write about some of them, and keep a few machines running.
      </div>
      <a href={LINKS.github} className="credits-graph">
        <svg viewBox="0 0 312 42" aria-hidden="true">
          {graph?.weeks
            .slice(-52)
            .map((week, i) =>
              week.map((level, j) =>
                level >= 0 ? (
                  <rect
                    key={`${i}-${j}`}
                    x={i * 6}
                    y={j * 6}
                    width="5"
                    height="5"
                    fill="currentColor"
                    opacity={level ? level / 4 : 0.09}
                  />
                ) : null
              )
            )}
        </svg>
        {graph
          ? `${graph.total.toLocaleString("en-US")} contributions, past year`
          : "github"}{" "}
        →
      </a>
      <p>
        <a href={LINKS.github + "/www"}>site source →</a>
        {identity.isMridul ? <a href={LINKS.resume}>resume →</a> : null}
      </p>
    </>
  );
}

function Home() {
  const identity = getIdentity(root.useLoaderData().hostname);
  const { track, previewUrl, artFadeRef, toggle, previewing, warm } =
    usePreview(useNowPlaying());
  const [back, setBack] = useState(false);
  const [hover, setHover] = useState<RoseMode | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !document.querySelector(".guestbook[data-open]")
      ) {
        document.getElementById(`track-${open}`)?.focus();
        setOpen(null);
      }
    };
    addEventListener("keydown", escape);
    return () => removeEventListener("keydown", escape);
  }, [open]);
  const mode =
    hover ?? (open !== null ? tracks[open].mode : previewing ? "art" : "rest");
  const turn = () => {
    sfx("bloom");
    setBack((v) => !v);
  };

  return (
    <main className="record-store paper">
      <div className="press-layout">
        <section
          aria-label="record sleeve"
          className="release"
          data-side={back ? "b" : "a"}
          data-playing={previewing ? "" : undefined}
        >
          <div className="disc" aria-hidden="true">
            <span />
          </div>
          <div className="jacket">
            <div className="front" inert={back}>
              <div className="edition">
                <span>software &amp; writing</span>
                <span>stereo</span>
              </div>
              <h1>
                <svg
                  viewBox="0 0 420 174"
                  role="img"
                  aria-label={identity.name}
                >
                  <text
                    x="0"
                    y="165"
                    textLength="420"
                    lengthAdjust="spacingAndGlyphs"
                  >
                    {identity.name.toUpperCase()}
                  </text>
                </svg>
              </h1>
              <ParticleRose
                mode={mode}
                artFadeRef={artFadeRef}
                artUrl={track?.thumb ?? null}
                className="cover-rose"
                intro
              />
              <div className="catalogue" aria-hidden="true">
                {identity.name}–01
                <br />
                33 1/3 rpm
              </div>
            </div>
            <div className="back" inert={!back}>
              {back ? <Credits identity={identity} /> : null}
            </div>
          </div>
          <button
            type="button"
            className="sticker"
            onClick={turn}
            aria-label={back ? "flip to front cover" : "flip to liner notes"}
          >
            <svg aria-hidden="true" viewBox="0 0 100 100">
              <polygon
                points={Array.from({ length: 40 }, (_, i) => {
                  const r = i % 2 ? 44 : 50;
                  const angle = (i * Math.PI) / 20;
                  return `${(50 + r * Math.cos(angle)).toFixed(2)},${(50 + r * Math.sin(angle)).toFixed(2)}`;
                }).join(" ")}
              />
            </svg>
            <span>
              flip
              <br />
              side
            </span>
          </button>
        </section>

        <section className="tracklist" aria-label="track list">
          <div className="press-label">
            <span>track list</span>
            <span>side a</span>
          </div>
          {tracks.map((item, i) => {
            const props = {
              className: "track",
              id: `track-${i}`,
              onPointerEnter: () => setHover(item.mode),
              onPointerLeave: () => setHover(null),
              onFocus: () => setHover(item.mode),
              onBlur: () => setHover(null),
            };
            const label = (
              <>
                <span>0{i + 1}</span>
                <strong>{item.name}</strong>
                <span aria-hidden="true">
                  {"to" in item ? "→" : open === i ? "–" : "+"}
                </span>
              </>
            );
            return (
              <div className="cut" key={item.name}>
                {"to" in item ? (
                  <Link {...props} to={item.to}>
                    {label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    {...props}
                    aria-expanded={open === i}
                    onClick={() => {
                      sfx("tick", SCALE[i]);
                      setOpen(open === i ? null : i);
                      setHover(null);
                    }}
                  >
                    {label}
                  </button>
                )}
                {open === i ? (
                  <div className="insert">
                    {i === 0 ? (
                      PROJECTS.map((project) => (
                        <a key={project.name} href={project.href}>
                          {project.name}
                          <span>{project.description}</span>
                        </a>
                      ))
                    ) : (
                      <>
                        <a
                          href={LINKS.email}
                          onClick={() => beacon({ type: "hi" })}
                        >
                          {EMAIL}
                          <span>email →</span>
                        </a>
                        <a href={LINKS.twitter}>
                          @{identity.handle}
                          <span>x →</span>
                        </a>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
          <div className="press-label">
            <span>{track?.isPlaying ? "now playing" : "last played"}</span>
            <span>side b</span>
          </div>
          <div className="listening">
            {previewUrl ? (
              <button
                type="button"
                aria-label={previewing ? "pause preview" : "play preview"}
                onClick={toggle}
                onFocus={warm}
                onPointerEnter={warm}
              >
                <Icon name={previewing ? "pause" : "play"} />
              </button>
            ) : (
              <div className="mini-disc" />
            )}
            {track ? (
              <a
                href={track.url}
                onPointerEnter={() => setHover("art")}
                onPointerLeave={() => setHover(null)}
              >
                <span>{track.name}</span>
                <small>{track.artist}</small>
              </a>
            ) : (
              <span>nothing playing</span>
            )}
          </div>
        </section>
      </div>
      <Guestbook caption="( guestbook )" />
    </main>
  );
}
