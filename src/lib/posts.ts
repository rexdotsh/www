import type { MDXContent } from "mdx/types";
import { POSTS_META } from "@/lib/posts-meta";

interface MdxTocNode {
  children?: MdxTocNode[];
  depth: number;
  id?: string;
  value: string;
}

interface PostModule {
  default: MDXContent;
  readingTime: { minutes: number };
  tableOfContents: MdxTocNode[];
}

export interface TocEntry {
  depth: 2 | 3 | 4;
  id: string;
  parent?: string;
  text: string;
}

function flattenToc(nodes: MdxTocNode[], parent?: string): TocEntry[] {
  const entries: TocEntry[] = [];
  for (const { children, depth, id, value } of nodes) {
    if (id && (depth === 2 || depth === 3 || depth === 4)) {
      entries.push({
        depth,
        id,
        text: value,
        parent: depth === 4 ? parent : undefined,
      });
    }
    if (children)
      entries.push(...flattenToc(children, depth === 3 ? id : parent));
  }
  return entries;
}

const content = import.meta.glob<PostModule>("../content/*.mdx", {
  eager: true,
});

const POSTS = POSTS_META.map((meta) => {
  const post = content[`../content/${meta.slug}.mdx`];
  if (!post) {
    throw new Error(`${meta.slug} is in POSTS_META but has no content`);
  }
  return {
    ...meta,
    Content: post.default,
    readingMinutes: Math.max(1, Math.round(post.readingTime.minutes)),
    toc: flattenToc(post.tableOfContents),
  };
});

export type Post = (typeof POSTS)[number];

export const getPost = (slug: string) =>
  POSTS.find((post) => post.slug === slug);

export const metaLine = (post: Post) =>
  [post.dateLabel, ...post.meta, `${post.readingMinutes} min read`].join(" · ");
