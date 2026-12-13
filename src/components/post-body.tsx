import type { MDXComponents, MDXContent } from "mdx/types";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import VideoPlayer from "@/components/video-player";
import { useCopied } from "@/lib/use-copied";

const QUIET_LANGS = new Set(["text", "txt", "plaintext", "plain", ""]);

function Pre({
  tabIndex,
  "data-html": html = "",
  "data-lang": lang = "",
}: ComponentProps<"pre"> & {
  "data-html"?: string;
  "data-lang"?: string;
}) {
  const pre = useRef<HTMLPreElement>(null);
  const [copied, copy] = useCopied();
  return (
    <div className="code-shell">
      <span className="code-tools">
        <button
          className="code-copy"
          onClick={() => copy(pre.current?.textContent ?? "")}
          type="button"
        >
          <span aria-live="polite" className="swap-in" key={String(copied)}>
            {copied ? "( copied )" : "copy"}
          </span>
        </button>
        {QUIET_LANGS.has(lang) ? null : (
          <span aria-hidden="true" className="code-lang">
            {lang}
          </span>
        )}
      </span>
      <pre
        className="code-card"
        // oxlint-disable-next-line react/no-danger -- shiki's tokens, baked at build time
        dangerouslySetInnerHTML={{ __html: html }}
        ref={pre}
        tabIndex={tabIndex}
      />
    </div>
  );
}

function heading(Tag: "h2" | "h3" | "h4") {
  return ({ id, children }: ComponentProps<"h2">) => (
    <Tag id={id}>
      <a className="heading-anchor" href={`#${id}`}>
        {children}
      </a>
    </Tag>
  );
}

function CodeFile({
  children,
  collapsed = false,
  title,
}: {
  children: ReactNode;
  collapsed?: boolean;
  title: string;
}) {
  if (collapsed) {
    return (
      <details className="code-details">
        <summary className="code-summary">{title}</summary>
        {children}
      </details>
    );
  }
  return (
    <figure className="code-figure">
      <figcaption className="code-title">{title}</figcaption>
      {children}
    </figure>
  );
}

function Figure({
  alt,
  height,
  src,
  width,
}: {
  alt: string;
  height: number;
  src: string;
  width: number;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (imageRef.current && !imageRef.current.complete) {
      setPending(true);
    }
  }, []);

  return (
    <img
      alt={alt}
      className="post-media"
      data-pending={pending ? "" : undefined}
      decoding="async"
      height={height}
      loading="lazy"
      onError={() => setPending(false)}
      onLoad={() => setPending(false)}
      ref={imageRef}
      src={src}
      width={width}
    />
  );
}

const COMPONENTS: MDXComponents = {
  a: ({ href, children }) =>
    href?.startsWith("http") ? (
      <a href={href} rel="noopener noreferrer" target="_blank">
        {children}
      </a>
    ) : (
      <a href={href}>{children}</a>
    ),
  CodeFile,
  Figure,
  h2: heading("h2"),
  h3: heading("h3"),
  h4: heading("h4"),
  pre: Pre,
  Video: VideoPlayer,
};

export function PostBody({ Content }: { Content: MDXContent }) {
  return (
    <div className="prose-post">
      <Content components={COMPONENTS} />
    </div>
  );
}
