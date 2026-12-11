import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import {
  type CSSProperties,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Guestbook from "@/components/guestbook";
import ParticleRose, { type RoseMode } from "@/components/particle-rose";
import { TheSentence, type SentenceWord } from "@/components/the-sentence";
import TintStrips from "@/components/tint-strips";
import { baseUrlOf, embedLink, preloadFont } from "@/lib/head";
import { type SiteStats, visitorTag } from "@/lib/stats";
import { useNowPlaying } from "@/lib/use-now-playing";
import { usePreview } from "@/lib/use-preview";
import { useSiteStats, visitor } from "@/lib/use-stats";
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

// Lifts are tuned for a phone page that fits the screen; --below adds whatever
// is still under the fold. They also decide whether the rose's caption shows:
// for builds, writes, workshop and hi the card sits over it on purpose. In
// landscape the rose can't clear a sheet, so it stays put behind it.
const ROSE: Record<
  SentenceWord,
  { caption: string; lift: string; mode: RoseMode }
> = {
  name: {
    mode: "shiver",
    caption: "( flustered )",
    lift: "max-md:portrait:-translate-y-[calc(50px_+_var(--below))]",
  },
  builds: {
    mode: "cube",
    caption: "( assembling )",
    lift: "max-md:portrait:-translate-y-[calc(218px_+_var(--below))]",
  },
  writes: {
    mode: "caret",
    caption: "( waiting for the first word )",
    lift: "max-md:portrait:-translate-y-[calc(66px_+_var(--below))]",
  },
  workshop: {
    mode: "churn",
    caption: "( keeping the lights on )",
    lift: "max-md:portrait:-translate-y-[calc(98px_+_var(--below))]",
  },
  music: {
    mode: "art",
    caption: "( listening for something )",
    lift: "max-md:portrait:-translate-y-[calc(85px_+_var(--below))]",
  },
  hi: {
    mode: "hi",
    caption: "( saying it back )",
    lift: "max-md:portrait:-translate-y-[calc(66px_+_var(--below))]",
  },
  resume: {
    mode: "paper",
    caption: "( pretending to be a document )",
    lift: "max-md:portrait:-translate-y-[calc(50px_+_var(--below))]",
  },
};
const MUSIC_COMPACT_LIFT =
  "max-md:portrait:-translate-y-[calc(73px_+_var(--below))]";

const GREETING_MS = 4200;
const NOTE_EVERY_MS = 11_000;
const NOTE_FOR_MS = 3800;
const RECENT_AGO_RE = /^(just now|[1-4]m)$/;

const roseNotes = (stats: SiteStats | null) => {
  if (!stats) {
    return [];
  }
  const notes: string[] = [];
  // Assumes this visit is counted: at worst, one person too few.
  const others = stats.online - 1;
  if (others === 1) {
    notes.push("( one other person is looking at this )");
  } else if (others > 1) {
    notes.push(`( ${others} others are looking at this )`);
  }
  const mine = visitorTag(visitor());
  const arrival = stats.recent.find(
    (r) =>
      r.tag !== mine && RECENT_AGO_RE.test(r.ago) && r.place !== "somewhere"
  );
  if (arrival) {
    notes.push(`( someone in ${arrival.place} just arrived )`);
  }
  if (stats.today >= 10) {
    notes.push(`( ${stats.today} of you today. hi. )`);
  }
  return notes;
};

const HOST_PREFIX_RE = /^(?:www|m|l|lm|old|mobile|out|link)\./;
const HOST_ALIASES: Record<string, string> = {
  "t.co": "x.com",
  "twitter.com": "x.com",
  "lnkd.in": "linkedin.com",
  "news.ycombinator.com": "hacker news",
  "com.google.android.gm": "gmail",
  "mail.google.com": "gmail",
};

const referrerHost = () => {
  try {
    const host = new URL(document.referrer).hostname.replace(
      HOST_PREFIX_RE,
      ""
    );
    if (!host || host === location.hostname) {
      return null;
    }
    return HOST_ALIASES[host] ?? host;
  } catch {
    return null;
  }
};

function useRoseNote(idle: boolean, stats: SiteStats | null, greet: boolean) {
  const [note, setNote] = useState<string | null>(null);
  const notesRef = useRef<string[]>([]);
  notesRef.current = roseNotes(stats);

  useEffect(() => {
    const host = greet ? referrerHost() : null;
    if (!host) {
      return;
    }
    setNote(`( ${host} sent you. hi. )`);
    const timer = setTimeout(() => setNote(null), GREETING_MS);
    return () => clearTimeout(timer);
  }, [greet]);

  useEffect(() => {
    if (!idle) {
      setNote(null);
      return;
    }
    let i = 0;
    let hide: ReturnType<typeof setTimeout>;
    const show = setInterval(() => {
      const notes = notesRef.current;
      if (notes.length === 0) {
        return;
      }
      setNote(notes[i % notes.length]);
      i += 1;
      hide = setTimeout(() => setNote(null), NOTE_FOR_MS);
    }, NOTE_EVERY_MS);
    return () => {
      clearInterval(show);
      clearTimeout(hide);
    };
  }, [idle]);

  return note;
}

let introPlayed = false;

function Home() {
  const { hostname } = rootRoute.useLoaderData();
  const [intro] = useState(() => !introPlayed);
  useEffect(() => {
    introPlayed = true;
  }, []);
  const { artFadeRef, previewing, previewUrl, toggle, track, warm } =
    usePreview(useNowPlaying());
  const [word, setWord] = useState<SentenceWord | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [below, setBelow] = useState(0);

  // A card can't be open while the page scrolls; only a resize moves this.
  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!(word && main)) {
      return;
    }
    const measure = () =>
      setBelow(main.scrollHeight - main.clientHeight - main.scrollTop);
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [word]);

  useEffect(() => {
    if (word === "music") {
      warm();
    }
  }, [word, warm]);

  const albumArt = track?.thumb ?? null;

  const mode = word ? ROSE[word].mode : previewing ? "art" : "rest";
  const stats = useSiteStats();
  const roseNote = useRoseNote(!(word || previewing), stats, intro);

  const caption = (() => {
    if (roseNote) {
      return roseNote;
    }
    if (word === "music" || (!word && previewing)) {
      if (previewing) {
        return "( humming along )";
      }
      if (albumArt) {
        return previewUrl
          ? "( dressed as the cover, press play )"
          : "( dressed as the album cover )";
      }
      return ROSE.music.caption;
    }
    return word ? ROSE[word].caption : "( alive, technically )";
  })();

  const liftClass = word
    ? word === "music" && !track?.isPlaying
      ? MUSIC_COMPACT_LIFT
      : ROSE[word].lift
    : "";

  return (
    <main
      className="fixed inset-0 overflow-y-auto paper paper-lit font-serif-display text-ink"
      ref={mainRef}
    >
      <div className="home mx-auto flex min-h-full w-full max-w-6xl flex-col justify-between gap-8 px-7 pt-14 pb-[max(2rem,env(safe-area-inset-bottom))] md:flex-row md:items-center md:justify-normal md:gap-14 md:py-[min(4rem,9vh)] md:pr-[max(3rem,env(safe-area-inset-right))] md:pl-[max(3rem,env(safe-area-inset-left))]">
        <div className="sentence-root relative max-w-2xl md:flex-1">
          <TheSentence
            className="text-[clamp(1.9rem,8.6vw,2.5rem)] leading-[1.22] tracking-[-0.01em] md:text-[clamp(1.9rem,4.4vw,3.5rem)] md:leading-[1.2]"
            hostname={hostname}
            onPreviewToggle={previewUrl ? toggle : undefined}
            onWordHover={setWord}
            previewPlaying={previewing}
            track={track}
            wordStagger={intro}
          />
        </div>

        <div
          className={`${intro ? "rise " : ""}relative z-20 flex shrink-0 flex-col items-center md:z-auto`}
          style={{ animationDelay: "200ms" }}
        >
          <div
            className={`rose-lift flex flex-col items-center transition-transform duration-300 ease-strong ${liftClass}`}
            style={{ "--below": `${below}px` } as CSSProperties}
          >
            <ParticleRose
              artFadeRef={artFadeRef}
              artUrl={albumArt}
              className="w-[min(64vw,300px)] md:w-[min(34vw,440px)]"
              intro={intro}
              mode={mode}
            />
            <svg
              aria-hidden="true"
              className="night-garden"
              viewBox="0 0 440 440"
            >
              <defs>
                <g id="forewing">
                  <path
                    d="M0 0Q-17-24-54-18C-47-12-47 4-37 8Q-24 13 0 4"
                    fill="#ffeab0"
                  />
                  <path
                    d="M-3 5Q-23 30-34 14L-46 30Q-43 15-37 8"
                    fill="#e0b77a"
                  />
                  <path
                    d="M-45-17Q-43 1-31 8M-40-17Q-37 0-27 8M-39-12L0 3M-31 8L-6 4"
                    fill="none"
                    stroke="#a7623a"
                  />
                  <ellipse cx="-24" cy="-3" fill="#25433c" rx="5" ry="4" />
                  <circle cx="-25" cy="-4" fill="#fff0ca" r="2" />
                  <path
                    d="M0 0Q-2-14-11-16"
                    fill="none"
                    stroke="#ffeab0"
                    strokeWidth="1.6"
                  />
                </g>
                <g id="moth">
                  <use href="#forewing" />
                  <use href="#forewing" transform="scale(-1 1)" />
                  <ellipse cy="5" fill="#fff4ce" rx="4" ry="13" />
                </g>
              </defs>
              <g transform="translate(348 -21) rotate(-30) scale(.76)">
                <use className="flutter" href="#moth" />
              </g>
              <g transform="translate(400 26) rotate(39) scale(.36)">
                <use className="flutter" href="#moth" />
              </g>
              <g transform="translate(22 342) rotate(-56) scale(.47)">
                <use className="flutter" href="#moth" />
              </g>
              {[
                [30, 18],
                [293, -29],
                [426, 89],
                [354, 387],
                [19, 270],
                [-25, 141],
                [470, 224],
                [90, 411],
                [409, -63],
                [77, -47],
                [444, 309],
                [-49, 373],
              ].map(([x, y], i) => (
                <circle
                  cx={x}
                  cy={y}
                  key={x}
                  r={1 + (i % 3)}
                  style={{ animationDelay: `-${i * 1.7}s` }}
                />
              ))}
            </svg>
            <p
              aria-hidden="true"
              className="mt-2.5 hidden h-4 font-mono text-faint text-[10px] italic md:block"
            >
              <span className="swap-in" key={caption}>
                {caption}
              </span>
            </p>
            <Guestbook caption={caption} />
          </div>
        </div>
      </div>
      <TintStrips />
    </main>
  );
}
