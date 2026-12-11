import { createFileRoute, Link } from "@tanstack/react-router";
import ChartBar from "@/components/chart-bar";
import { LINKS } from "@/lib/content";
import { pageMeta, preloadFont, RSS_LINK } from "@/lib/head";
import { PUBLISHED_META } from "@/lib/posts-meta";
import newsreaderItalicWoff2 from "../../fonts/newsreader-italic-core.woff2?url";
import bodyCss from "../../fonts-body.css?url";
import postCss from "../../post.css?url";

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
      { rel: "stylesheet", href: postCss },
      preloadFont(newsreaderItalicWoff2),
    ],
  }),
});

function BlogIndex() {
  return (
    <main className="min-h-dvh paper px-7 py-14 font-serif-display text-ink md:py-24">
      <div className="page-column mx-auto w-full max-w-3xl">
        <ChartBar />

        <h1
          className="rise mt-10 text-[clamp(2.4rem,7vw,3.2rem)] leading-none"
          style={{ animationDelay: "80ms" }}
        >
          writing<span className="full-stop text-rose">.</span>
        </h1>
        <p
          className="rise mt-3 font-mono text-faint text-[11px] italic"
          style={{ animationDelay: "150ms" }}
        >
          <a className="text-rose" href={RSS_LINK.href}>
            subscribe via rss →
          </a>
        </p>

        <ul className="post-list mt-14 border-t border-ink/25">
          {PUBLISHED_META.map((post, index) => (
            <li
              className="rise"
              key={post.slug}
              style={{ animationDelay: `${230 + index * 70}ms` }}
            >
              <Link
                className="group grid items-baseline gap-2 py-8 md:grid-cols-[9rem_1fr]"
                params={{ slug: post.slug }}
                to="/blog/$slug"
              >
                <span className="block font-mono text-faint text-[11px] tabular-nums transition-colors duration-200 group-hover:text-muted">
                  {post.dateLabel}
                </span>
                <span
                  className="block w-fit text-[clamp(1.8rem,4.5vw,3.25rem)] leading-tight transition-colors duration-200 group-hover:text-rose"
                  style={{ viewTransitionName: `post-${post.slug}` }}
                >
                  {post.title}
                  <span
                    aria-hidden="true"
                    className="ml-2 inline-block text-rose transition-transform duration-200 ease-strong group-hover:translate-x-1"
                  >
                    →
                  </span>
                </span>
                <span className="block font-serif-body text-muted text-lg italic md:col-start-2">
                  {post.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <footer
          className="rise border-ink/25 border-t pt-6"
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
