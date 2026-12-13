export const PAPER = {
  name: "paper",
  type: "light" as const,
  settings: [
    { settings: { foreground: "var(--body)" } },
    {
      scope: ["keyword", "storage", "keyword.control", "keyword.operator"],
      settings: { foreground: "var(--rose)" },
    },
    {
      scope: ["string", "punctuation.definition.string"],
      settings: { foreground: "var(--code-string)" },
    },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "var(--faint)", fontStyle: "italic" },
    },
    {
      scope: ["constant.numeric", "constant.language", "constant.character"],
      settings: { foreground: "var(--code-constant)" },
    },
    {
      scope: ["entity.name.function", "support.function", "entity.name.type"],
      settings: { foreground: "var(--ink)" },
    },
  ],
};
