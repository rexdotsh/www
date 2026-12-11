import type { MDXComponents, MDXContent } from "mdx/types";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  use,
  useEffect,
  useRef,
  useState,
} from "react";
import VideoPlayer from "@/components/video-player";
import { useCopied } from "@/lib/use-copied";

const QUIET_LANGS = new Set(["text", "txt", "plaintext", "plain", ""]);
const Filename = createContext("");

function Pre({ tabIndex, ...props }: ComponentProps<"pre">) {
  const data = props as {
    "data-code"?: string;
    "data-html"?: string;
    "data-lang"?: string;
  };
  const code = data["data-code"] ?? "";
  const lang = data["data-lang"] ?? "";
  const [copied, copy] = useCopied();
  const [open, setOpen] = useState(false);
  const [wrap, setWrap] = useState(true);
  const [size, setSize] = useState(14);
  const title = use(Filename) || lang || "text";
  const dialog = useRef<HTMLDialogElement>(null);
  const block = (
    <pre
      className="code-card"
      // oxlint-disable-next-line react/no-danger -- shiki's tokens, baked at build time
      dangerouslySetInnerHTML={{ __html: data["data-html"] ?? "" }}
      tabIndex={tabIndex}
    />
  );
  const clipboard = (
    <button className="code-copy" onClick={() => copy(code)} type="button">
      <span aria-live="polite" className="swap-in" key={String(copied)}>
        {copied ? "( copied )" : "copy"}
      </span>
    </button>
  );
  return (
    <div className="code-shell">
      <span className="code-tools">
        {QUIET_LANGS.has(lang) ? null : (
          <span aria-hidden="true" className="code-lang">
            {lang}
          </span>
        )}
        {clipboard}
        <button
          type="button"
          className="enlarge"
          aria-haspopup="dialog"
          onClick={() => {
            setOpen(true);
            dialog.current?.showModal();
          }}
        >
          expand
        </button>
      </span>
      {block}
      <dialog
        className="loupe paper"
        ref={dialog}
        aria-label={title}
        onClose={() => setOpen(false)}
      >
        <header>
          <span>
            {title}
            <i>.</i>
          </span>
          <button type="button" onClick={() => dialog.current?.close()}>
            close
          </button>
        </header>
        <div
          className="listing"
          data-wrap={wrap}
          style={{ fontSize: `${size}px` }}
        >
          {open ? block : null}
        </div>
        <footer>
          <span>{code.trimEnd().split("\n").length} lines</span>
          <button
            type="button"
            aria-label="smaller text"
            disabled={size <= 11}
            onClick={() => setSize(size - 1)}
          >
            a-
          </button>
          <button
            type="button"
            aria-label="larger text"
            disabled={size >= 22}
            onClick={() => setSize(size + 1)}
          >
            a+
          </button>
          <button
            type="button"
            aria-pressed={wrap}
            onClick={() => setWrap(!wrap)}
          >
            wrap
          </button>
          {clipboard}
        </footer>
      </dialog>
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
        <Filename value={title}>{children}</Filename>
      </details>
    );
  }
  return (
    <figure className="code-figure">
      <figcaption className="code-title">{title}</figcaption>
      <Filename value={title}>{children}</Filename>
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
