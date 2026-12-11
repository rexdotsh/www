import {
  HeadContent,
  Scripts,
  createRootRoute,
  useLocation,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import CornerNotes, { FIRST_PAINT_SCRIPT } from "@/components/corner-notes";
import NotFoundPage from "@/components/not-found";
import { getIdentity, LINKS } from "@/lib/content";
import { baseUrlOf, pageMeta, preloadFont, RSS_LINK } from "@/lib/head";
import { CANONICAL_ORIGIN, getSiteInfo } from "@/lib/site";
import { useBeacon } from "@/lib/use-stats";
import geistMonoWoff2 from "../fonts/geist-mono-core.woff2?url";
import instrumentWoff2 from "../fonts/instrument-serif-core.woff2?url";
import appCss from "../styles.css?url";
import anton from "@fontsource/anton/files/anton-latin-400-normal.woff2?url";

const TRAILING_SLASH_RE = /(.)\/$/;

export const Route = createRootRoute({
  headers: () => ({
    // The document is static per hostname and deploy, and the Worker cache is
    // keyed on the deployed version: the edge can serve it until the next one,
    // re-rendering in the background now and then.
    "Cache-Control": "public, max-age=0, must-revalidate",
    "Cloudflare-CDN-Cache-Control":
      "public, max-age=86400, stale-while-revalidate=31536000",
  }),
  loader: () => getSiteInfo(),
  staleTime: Number.POSITIVE_INFINITY,
  head: ({ loaderData, matches }) => {
    const baseUrl = baseUrlOf(matches);
    const identity = getIdentity(loaderData?.hostname ?? "");
    // An unknown path flags the root (whatever prefix matched under it); an
    // unknown post's own match is notFound. The not-found page is all mono.
    const found = matches.every(
      (match) => match.status === "success" && !match._notFound
    );
    const title = found ? `${identity.name}'s space` : "not found";
    const description = "projects, writing, and whatever's playing.";
    const homeUrl = new URL("/", CANONICAL_ORIGIN).href;
    const path = (matches.at(-1)?.pathname ?? "/").replace(
      TRAILING_SLASH_RE,
      "$1"
    );
    const pageUrl = new URL(path, baseUrl).href;
    const canonicalUrl = new URL(path, CANONICAL_ORIGIN).href;

    return {
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content:
            "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
        },
        ...pageMeta({
          description,
          image: `/social-card-${identity.name}.png`,
          matches,
          title,
        }),
        { name: "author", content: identity.name },
        {
          name: "robots",
          content: loaderData?.isPublicHost
            ? "index,follow"
            : "noindex,nofollow",
        },
        ...(found ? [{ property: "og:url", content: pageUrl }] : []),
        { property: "og:type", content: "website" },
        { property: "og:locale", content: "en_US" },
        { property: "og:image:type", content: "image/png" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:site", content: `@${identity.handle}` },
        { name: "twitter:creator", content: `@${identity.handle}` },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        ...(found ? [preloadFont(anton), preloadFont(instrumentWoff2)] : []),
        preloadFont(geistMonoWoff2),
        { rel: "icon", href: "/favicon.ico" },
        { rel: "apple-touch-icon", href: "/image.png" },
        RSS_LINK,
        ...(found ? [{ rel: "canonical", href: canonicalUrl }] : []),
        {
          rel: "preconnect",
          href: "https://ingest.rex.wf",
        },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebSite",
                description,
                name: title,
                url: homeUrl,
              },
              {
                "@type": "Person",
                name: identity.name,
                sameAs: [LINKS.github, LINKS.twitter],
                url: homeUrl,
              },
            ],
          }),
        },
        {
          src: "https://ingest.rex.wf/script.js",
          async: true,
          "data-website-id": "de1c2b87-5ec8-4a14-b3f4-5b3b76599ba1",
        },
      ],
    };
  },
  notFoundComponent: () => <NotFoundPage />,
  shellComponent: RootDocument,
});

function Beacon() {
  useBeacon(useLocation({ select: (location) => location.pathname }));
  return null;
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* oxlint-disable-next-line react/no-danger -- static first-paint script */}
        <script dangerouslySetInnerHTML={{ __html: FIRST_PAINT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="antialiased">
        <CornerNotes />
        <Beacon />
        {children}
        <Scripts />
      </body>
    </html>
  );
}
