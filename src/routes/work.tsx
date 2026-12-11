import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import BackLink from "@/components/back-link";
import { getIdentity, LINKS, PROJECTS } from "@/lib/content";
import { baseUrlOf, pageMeta, preloadFont } from "@/lib/head";
import { SCALE, sfx } from "@/lib/sfx";
import newsreader from "../fonts/newsreader-core.woff2?url";
import bodyCss from "../fonts-body.css?url";
import workCss from "../work.css?url";

const notes = [
  {
    name: "kleis",
    kind: "oauth proxy",
    text: "signing in on every machine got old. kleis keeps my sessions in one place, with a single address for codex and claude in opencode.",
    mark: "M-46 -122 C-134 -97 -112 54 -54 103 S63 76 94 9 S44 -149 -46 -122Z",
    copies: 56,
    turn: 40,
    limit: 48,
  },
  {
    name: "www",
    kind: "personal site",
    text: "the rose on the front page started as a block of text. each character has a home and a spring pulling it back there. the same letters make up a cube, a cursor and an album cover.",
    mark: "M-8 -149 C-130 -149 -98 -37 0 -20 C95 -38 80 -134 -8 -149Z",
    copies: 39,
    turn: 64,
  },
  {
    name: "flora",
    kind: "a collective",
    text: "a collection of small tools we built together. sakura draws avatars, faux makes placeholders, and orchid edits images in the browser.",
    mark: "M0 -161 Q-94 -74 -16 -10 Q78 -71 0 -161Z",
    copies: 42,
    turn: 24,
  },
];

export const Route = createFileRoute("/work")({
  component: Work,
  validateSearch: (search): { project?: string } => ({
    project: notes.find((note) => note.name === search.project)?.name,
  }),
  head: ({ matches }) => ({
    meta: pageMeta({
      matches,
      title: "selected work",
      description: "a few things i've built, and why.",
      image: `/social-card-${getIdentity(new URL(baseUrlOf(matches)).hostname).name}.png`,
    }),
    links: [
      { rel: "stylesheet", href: bodyCss },
      { rel: "stylesheet", href: workCss },
      preloadFont(newsreader),
    ],
  }),
});

function Plate({ note }: { note: (typeof notes)[number] }) {
  const [angle, setAngle] = useState(note.turn);
  return (
    <figure className="plate">
      <svg
        aria-hidden="true"
        viewBox="-200 -200 400 400"
        fill="none"
        stroke="currentColor"
      >
        <defs>
          <path id="mark" d={note.mark} transform={`rotate(${angle} 0 -80)`} />
        </defs>
        <g strokeWidth=".7" opacity=".55">
          <circle r="176" strokeDasharray="1 5" />
          <path d="M-192 -185h14m-7 -7v14M178 -185h14m-7 -7v14M-192 185h14m-7 -7v14M178 185h14m-7 -7v14" />
        </g>
        <g stroke="var(--rose)" strokeWidth=".9" className="print">
          {Array.from({ length: note.copies }, (_, i) => (
            <use
              href="#mark"
              key={i}
              transform={`rotate(${(i * 360) / note.copies})`}
            />
          ))}
        </g>
      </svg>
      <label>
        turn
        <input
          type="range"
          min="0"
          max={note.limit ?? 90}
          value={angle}
          onChange={(event) => setAngle(event.target.valueAsNumber)}
        />
        <span>{angle}°</span>
      </label>
    </figure>
  );
}

function Work() {
  const { project = notes[0].name } = Route.useSearch();
  const index = notes.findIndex((note) => note.name === project);
  const note = notes[index];
  const link = PROJECTS.find((item) => item.name === project);
  return (
    <main className="min-h-dvh paper px-7 py-12 text-ink md:py-14">
      <div className="mx-auto max-w-4xl">
        <BackLink className="text-xs text-muted" to="/">
          home
        </BackLink>
        <header className="mt-7 flex items-baseline justify-between gap-3 md:mt-10">
          <h1 className="font-serif-display text-[clamp(2.6rem,7vw,5rem)] leading-none">
            selected work<span className="full-stop text-rose">.</span>
          </h1>
          <a className="text-xs text-muted hover:text-rose" href={LINKS.github}>
            github →
          </a>
        </header>
        <nav
          aria-label="projects"
          className="register mt-7 flex border-y border-ink/20"
        >
          {notes.map((entry, i) => (
            <Link
              to="/work"
              search={{ project: entry.name }}
              resetScroll={false}
              aria-current={i === index ? "page" : undefined}
              key={entry.name}
              onClick={() => sfx("tick", SCALE[i])}
            >
              <span>0{i + 1}</span>
              {entry.name}
            </Link>
          ))}
        </nav>
        <div className="mt-4 grid items-center gap-4 md:mt-10 md:grid-cols-2 md:gap-16">
          <Plate note={note} key={project} />
          <article aria-live="polite">
            <div key={project} className="rise">
              <p className="text-[11px] text-muted">
                fig. 0{index + 1} · {note.kind}
              </p>
              <h2 className="mt-1 font-serif-display text-[clamp(3.75rem,8vw,6.5rem)] leading-none">
                {project}
              </h2>
              <p className="mt-4 font-serif-body text-lg leading-relaxed text-[var(--body)] md:max-w-[33ch] md:text-xl">
                {note.text}
              </p>
              <a
                href={link?.href}
                className="mt-4 inline-block py-2 text-rose text-xs hover:underline"
              >
                {project === "flora" ? "visit flora" : "view source"} →
              </a>
            </div>
          </article>
        </div>
      </div>
    </main>
  );
}
