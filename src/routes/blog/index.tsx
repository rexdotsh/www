import { createFileRoute, Link } from "@tanstack/react-router";
import BackLink from "@/components/back-link";
import { LINKS } from "@/lib/content";
import { pageMeta, preloadFont, RSS_LINK } from "@/lib/head";
import { PUBLISHED_META } from "@/lib/posts-meta";
import newsreaderItalicWoff2 from "../../fonts/newsreader-italic-core.woff2?url";
import bodyCss from "../../fonts-body.css?url";
import writingCss from "../../writing.css?url";

const DESCRIPTION = "occasional writeups and notes.";

export const Route = createFileRoute("/blog/")({
  component: BlogIndex,
  head: ({ matches }) => ({
    meta: pageMeta({
      description: DESCRIPTION,
      image: "/og/blog.png",
      matches,
      title: "writing",
    }),
    links: [
      { rel: "stylesheet", href: bodyCss },
      { rel: "stylesheet", href: writingCss },
      preloadFont(newsreaderItalicWoff2),
    ],
  }),
});

function Handheld() {
  return (
    <svg
      aria-hidden="true"
      className="handheld"
      viewBox="0 0 260 220"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern
          id="hatch"
          width="3"
          height="3"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <path d="M0 0v3" strokeWidth="1.4" />
        </pattern>
      </defs>
      <path
        opacity=".45"
        d="M14 16h8m-4-4v8m220-4h8m-4-4v8M14 204h8m-4-4v8m220-4h8m-4-4v8"
      />
      <g transform="translate(65 46) skewY(-14) scale(1 .93)">
        <g className="cartridge">
          <path d="M22 0v-22h58v22Z" fill="var(--background)" />
          <path d="M26-18h50v4H26zm4 9h42V0H30z" fill="url(#hatch)" />
        </g>
        <path d="M99 0l19 14v119q0 27-27 27H17L0 146Z" fill="url(#hatch)" />
        <path d="M102 3l11 9v121q0 23-23 23H12m89-140 17 13" />
        <path
          d="M4 0H98q4 0 4 4v119q0 24-24 24H4q-4 0-4-4V4q0-4 4-4Z"
          fill="var(--background)"
          strokeWidth="1.5"
        />
        <path d="M0 11h102M8 0v11m86-11v11M12 5h14" />
        <path d="M9 18h84v49q0 11-11 11H9Z" fill="url(#hatch)" />
        <path d="M22 24h58v47H22z" fill="var(--background)" />
        <path d="M25 27h52v41H25z" className="screen" />
        <path
          fill="var(--rose)"
          stroke="none"
          d="M34 34h25v6h7v22H41v-6h-7zm3 3v16h4V40h15v-3zm7 6v16h19V43zm5 4h9v8h-9Z"
          fillRule="evenodd"
        />
        <path d="M18 91h9v10h10v9H27v10h-9v-10H8v-9h10z" fill="url(#hatch)" />
        <path
          d="M18 89h9v10h10v9H27v10h-9v-10H8v-9h10z"
          fill="var(--background)"
        />
        <path
          d="M19 95h7m-7 17h7m-12-12v7m17-7v7M32 134l11-4m5 4 11-4"
          strokeWidth="2.5"
        />
        <g fill="var(--rose)" stroke="var(--rose)">
          <circle cx="70" cy="107" r="6" />
          <circle cx="86" cy="99" r="6" />
          <circle cx="15" cy="43" r="1.5" />
        </g>
        <path d="M63 108a7 7 0 0 0 14 0m2-8a7 7 0 0 0 14 0m-23 26 6 12m-1-14 6 12m-1-14 6 12m-1-14 6 12m-1-14 6 12" />
      </g>
    </svg>
  );
}

function BlogIndex() {
  return (
    <main className="min-h-dvh paper px-7 py-14 font-serif-display text-ink md:py-24">
      <div className="mx-auto w-full max-w-3xl">
        <BackLink className="rise font-mono text-muted text-xs" to="/">
          home
        </BackLink>

        <header className="rise mt-10 flex items-baseline justify-between border-b border-ink/30 pb-6 md:mt-16">
          <h1 className="text-[clamp(4rem,10vw,6.5rem)] leading-none tracking-tight">
            writing<span className="full-stop text-rose">.</span>
          </h1>
          <a
            href={RSS_LINK.href}
            className="flex items-center gap-2 py-2 font-mono text-xs text-muted hover:text-rose"
          >
            <svg
              aria-hidden="true"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              className="text-rose"
            >
              <circle cx="2" cy="10" r="1.5" fill="currentColor" />
              <path
                d="M1 5q6 0 6 6M1 1q10 0 10 10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>
            rss
          </a>
        </header>

        <ul className="divide-y divide-ink/20">
          {PUBLISHED_META.map((post, index) => (
            <li
              className="rise"
              key={post.slug}
              style={{ animationDelay: `${150 + Math.min(index, 4) * 70}ms` }}
            >
              <Link
                className="entry group flex flex-col-reverse items-start justify-between gap-7 py-8 sm:flex-row sm:items-center sm:py-12"
                params={{ slug: post.slug }}
                to="/blog/$slug"
              >
                <span>
                  <time
                    dateTime={post.date}
                    className="block font-mono text-muted text-[11px] tabular-nums"
                  >
                    {post.dateLabel}
                  </time>
                  <span
                    className="mt-3 block w-fit text-[clamp(2rem,4.6vw,2.875rem)] leading-tight transition-colors duration-200 group-focus-visible:text-rose group-hover:text-rose"
                    style={{ viewTransitionName: `post-${post.slug}` }}
                  >
                    {post.title}
                  </span>
                  <span className="mt-2 block font-serif-body text-muted text-lg italic">
                    {post.description}
                  </span>
                  <span className="mt-7 block font-mono text-rose text-xs">
                    read post{" "}
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-200 ease-strong group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </span>
                </span>
                {post.slug === "parabox" ? <Handheld /> : null}
              </Link>
            </li>
          ))}
        </ul>

        <footer
          className="rise border-ink/20 border-t pt-6"
          style={{ animationDelay: "360ms" }}
        >
          <a
            className="font-mono text-faint text-[11px] transition-colors duration-150 hover:text-rose"
            href={LINKS.archive}
            rel="noopener noreferrer"
            target="_blank"
          >
            older ctf writeups live on github →
          </a>
        </footer>
      </div>
    </main>
  );
}
