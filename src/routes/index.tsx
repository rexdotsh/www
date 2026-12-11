import {
  createFileRoute,
  getRouteApi,
  Link,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import {
  type CSSProperties,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import Guestbook from "@/components/guestbook";
import { Gondola } from "@/components/gondola";
import ParticleRose from "@/components/particle-rose";
import { Line, STOPS } from "@/components/line";
import { EMAIL, getIdentity, LINKS, PROJECTS } from "@/lib/content";
import { type Fleet, summarize } from "@/lib/fleet";
import { getJson } from "@/lib/utils";
import { PUBLISHED_META } from "@/lib/posts-meta";
import { sfx } from "@/lib/sfx";
import { baseUrlOf, embedLink, preloadFont } from "@/lib/head";
import { useNowPlaying } from "@/lib/use-now-playing";
import { usePreview } from "@/lib/use-preview";
import instrumentItalicWoff2 from "../fonts/instrument-serif-italic-core.woff2?url";
import homeCss from "../home.css?url";

const rootRoute = getRouteApi("__root__");

export const Route = createFileRoute("/")({
  component: Home,
  head: ({ matches }) => ({
    links: [
      { rel: "stylesheet", href: homeCss },
      embedLink(`${baseUrlOf(matches)}/api/embed.json`),
      preloadFont(instrumentItalicWoff2),
    ],
  }),
});

function Home() {
  const { hostname } = rootRoute.useLoaderData();
  const person = getIdentity(hostname);
  const navigate = useNavigate();
  const hash = useLocation({ select: (l) => l.hash });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const index = mounted ? Math.max(0, STOPS.indexOf(hash)) : 0;
  const stop = STOPS[index];
  const { track, previewing, previewUrl, toggle, warm, artFadeRef } =
    usePreview(useNowPlaying());
  const [inside, setInside] = useState(false);
  const cabin = useRef<HTMLDialogElement>(null);
  const start = useRef(0);
  const move = (delta: number) => {
    const next = STOPS[index + delta];
    if (!next) return;
    sfx("tick");
    void navigate({ to: "/", hash: next === "home" ? undefined : next });
  };
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (
      inside ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      (e.target instanceof HTMLElement && e.target.isContentEditable)
    )
      return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const delta = e.key === "ArrowLeft" ? -1 : 1;
      move(delta);
      if (e.target instanceof HTMLElement && e.target.closest(".rail"))
        document
          .querySelector<HTMLElement>(`[data-stop="${STOPS[index + delta]}"]`)
          ?.focus();
    }
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <main
      data-station={stop}
      className="ride"
      style={{ "--stop": index } as CSSProperties}
    >
      <Guestbook caption="guestbook" />
      <div
        className="valley"
        onTouchStart={(e) => {
          start.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - start.current;
          if (Math.abs(dx) > 64) move(dx > 0 ? -1 : 1);
        }}
      >
        <div className="sun" />
        <div className="hills" />
        <svg className="swifts" viewBox="0 0 160 76" aria-hidden="true">
          <path d="M0 27q9 0 15 8 2-6 14-9-9 5-14 13-8-9-15-12M38 4q14-5 21 3Q68 1 79 6q-12-1-20 6Q51 4 38 4M71 50q10-3 17 2 7-7 13-5-8 3-13 10-7-7-17-7M128 17q6 0 10 5 4-6 14-5-7 1-14 9-6-7-10-9" />
        </svg>
        <Gondola
          onOpen={() => {
            setInside(true);
            cabin.current?.showModal();
            sfx("chime");
          }}
        />
        <section key={stop} className="station" aria-live="polite">
          {stop === "home" ? (
            <>
              <h1>
                hi, i’m{" "}
                <a href={`https://${person.otherDomain}`}>{person.name}</a>.
              </h1>
              <p>
                i{" "}
                <Link to="/" hash="work" activeOptions={{ includeHash: true }}>
                  build things
                </Link>{" "}
                and{" "}
                <Link
                  to="/"
                  hash="writing"
                  activeOptions={{ includeHash: true }}
                >
                  write
                </Link>
                <br /> about some of them.
              </p>
              {person.isMridul ? (
                <a className="depart" href={LINKS.resume}>
                  resume →
                </a>
              ) : null}
            </>
          ) : stop === "work" ? (
            <>
              <h1>projects.</h1>
              {PROJECTS.map((project) => (
                <a className="project" key={project.name} href={project.href}>
                  <b>{project.name}</b>
                  <span>{project.description}</span>→
                </a>
              ))}
              <a className="depart" href={LINKS.github}>
                more on github →
              </a>
            </>
          ) : stop === "writing" ? (
            <>
              <h1>writing.</h1>
              {PUBLISHED_META.slice(0, 2).map((post) => (
                <p key={post.slug}>
                  <Link to="/blog/$slug" params={{ slug: post.slug }}>
                    {post.title}
                  </Link>
                </p>
              ))}
              <Link className="depart" to="/blog">
                all writing →
              </Link>
            </>
          ) : stop === "workshop" ? (
            <Workshop />
          ) : stop === "music" ? (
            <>
              <h1>{track?.isPlaying ? "playing." : "last played."}</h1>
              {track ? (
                <>
                  <div className="track">
                    {track.cover ? (
                      <img alt="" width="76" height="76" src={track.cover} />
                    ) : null}
                    <p>
                      <a href={track.url}>{track.name}</a>
                      <span>{track.artist}</span>
                    </p>
                  </div>
                  {previewUrl ? (
                    <button
                      className="depart"
                      type="button"
                      onPointerEnter={warm}
                      onFocus={warm}
                      onClick={toggle}
                    >
                      {previewing ? "stop preview" : "play preview"}
                    </button>
                  ) : null}
                </>
              ) : (
                <p>nothing on right now.</p>
              )}
            </>
          ) : (
            <>
              <h1>say hi.</h1>
              <p>
                <a href={LINKS.email}>{EMAIL}</a>
                <br />
                <a href={LINKS.twitter}>@{person.handle}</a>
              </p>
              <a className="depart" href={`https://${person.otherDomain}`}>
                also {person.otherName} →
              </a>
            </>
          )}
        </section>
      </div>
      <Line stop={stop} />
      <dialog
        aria-label="inside the cabin"
        className="cabin paper"
        ref={cabin}
        onClose={() => setInside(false)}
      >
        <button type="button" onClick={() => cabin.current?.close()}>
          ← back outside
        </button>
        {inside ? (
          <ParticleRose
            className="w-full"
            intro
            mode={previewing ? "art" : "rest"}
            artFadeRef={artFadeRef}
            artUrl={track?.thumb ?? null}
          />
        ) : null}
        <p>{previewing ? track?.name : "( alive, technically )"}</p>
      </dialog>
    </main>
  );
}

function Workshop() {
  const [fleet, setFleet] = useState<Fleet | null>(null);
  useEffect(() => {
    void getJson<Fleet>("/api/fleet").then(setFleet);
  }, []);
  const sum = fleet ? summarize(fleet) : null;
  return (
    <>
      <h1>the workshop.</h1>
      <p>
        four machines.
        <br />
        {sum
          ? `${sum.answering} of ${sum.services} services answering.`
          : "mostly running."}
      </p>
      <Link className="depart" to="/status">
        see the machines →
      </Link>
    </>
  );
}
