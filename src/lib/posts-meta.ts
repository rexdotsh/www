export interface PostMeta {
  date: string;
  dateLabel: string;
  description: string;
  draft?: boolean;
  meta: string[];
  slug: string;
  title: string;
}

export const POSTS_META: PostMeta[] = [
  {
    slug: "one-byte-of-webp",
    title: "one byte of webp, and other things my agents found",
    date: "2026-12-06",
    dateLabel: "dec 6, 2026",
    description:
      "ai agents a/b-tested a production react native app on simulators and emulators. what made it faster, and what didn't.",
    meta: ["react native", "performance", "1 of 3"],
  },
  {
    slug: "the-38-ms-tap",
    title: "the 38 ms tap that read 1.7 s",
    date: "2026-12-06",
    dateLabel: "dec 6, 2026",
    description:
      "before the app got faster, the measuring had to stop lying: b-frames, display links, a/a tests and a metric that fired late.",
    meta: ["measurement", "react native", "2 of 3"],
  },
  {
    slug: "waiting-in-line",
    title: "my agents spent half the day waiting in line",
    date: "2026-12-06",
    dateLabel: "dec 6, 2026",
    description:
      "six agents, one mac, three simulators and an emulator: where 72 agent-hours went, and how many timed runs one mac can take.",
    meta: ["agents", "device lab", "3 of 3"],
  },
  {
    slug: "parabox",
    title: "gpn ctf 2024 – parabox",
    date: "2024-11-27",
    dateLabel: "nov 27, 2024",
    description: "a gameboy reverse engineering challenge.",
    meta: ["reverse engineering", "500 pts", "1 solve"],
  },
];

export const PUBLISHED_META = POSTS_META.filter((post) => !post.draft);

export const getPostMeta = (slug: string) =>
  POSTS_META.find((post) => post.slug === slug);
