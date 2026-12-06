import type { MDXContent } from "mdx/types";
import ParaboxContent, {
  type MdxTocNode,
  readingTime as paraboxReadingTime,
  tableOfContents as paraboxToc,
} from "@/content/parabox.mdx";
import OneByteContent, {
  readingTime as oneByteReadingTime,
  tableOfContents as oneByteToc,
} from "@/content/one-byte-of-webp.mdx";
import TapContent, {
  readingTime as tapReadingTime,
  tableOfContents as tapToc,
} from "@/content/the-38-ms-tap.mdx";
import WaitingContent, {
  readingTime as waitingReadingTime,
  tableOfContents as waitingToc,
} from "@/content/waiting-in-line.mdx";
import { type PostMeta, POSTS_META } from "@/lib/posts-meta";

type TocDepth = 2 | 3 | 4;

export interface TocEntry {
  depth: TocDepth;
  id: string;
  parent?: string;
  text: string;
}

const flattenToc = (nodes: MdxTocNode[], parent?: string): TocEntry[] =>
  nodes.flatMap((node) => {
    const entry: TocEntry[] =
      node.id && node.depth >= 2 && node.depth <= 4
        ? [
            {
              depth: node.depth as TocDepth,
              id: node.id,
              parent: node.depth === 4 ? parent : undefined,
              text: node.value,
            },
          ]
        : [];
    const nextParent = node.depth === 3 && node.id ? node.id : parent;
    return [...entry, ...flattenToc(node.children ?? [], nextParent)];
  });

interface PostContent {
  Content: MDXContent;
  readingMinutes: number;
  toc: TocEntry[];
}

const content = (
  Content: MDXContent,
  readingTime: { minutes: number },
  toc: MdxTocNode[]
): PostContent => ({
  Content,
  readingMinutes: Math.max(1, Math.round(readingTime.minutes)),
  toc: flattenToc(toc),
});

const CONTENT: Record<string, PostContent> = {
  parabox: content(ParaboxContent, paraboxReadingTime, paraboxToc),
  "one-byte-of-webp": content(OneByteContent, oneByteReadingTime, oneByteToc),
  "the-38-ms-tap": content(TapContent, tapReadingTime, tapToc),
  "waiting-in-line": content(WaitingContent, waitingReadingTime, waitingToc),
};

const POSTS: (PostMeta & PostContent)[] = POSTS_META.map((meta) => {
  const content = CONTENT[meta.slug];
  if (!content) {
    throw new Error(`${meta.slug} is in POSTS_META but has no content`);
  }
  return { ...meta, ...content };
});

export type Post = (typeof POSTS)[number];

export const getPost = (slug: string) =>
  POSTS.find((post) => post.slug === slug);

export const metaLine = (post: Post) =>
  [post.dateLabel, ...post.meta, `${post.readingMinutes} min read`].join(" · ");
