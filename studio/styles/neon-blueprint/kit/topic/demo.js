const timing = { frames: 180, revealFrame: 100, demo: true };

export const includeCaptions = false;

export const scenes = [
  {
    ...timing,
    kind: "compare",
    label: "TWO WAYS",
    headline: "two places to keep one note",
    keyWords: ["note"],
    sideA: {
      name: "box",
      tagline: "keepsake",
      url: "app/box",
      codeLines: [
        'box.set("theme",',
        '  "dark")',
        "// stays on close",
      ],
    },
    sideB: {
      name: "tmp",
      tagline: "short stay",
      url: "app/tmp",
      codeLines: [
        'tmp.set("theme",',
        '  "dark")',
        "// gone on close",
      ],
    },
    pills: ["box survives a restart", "tmp clears on close"],
    note: "Same line, same value. The home decides how long the note lives.",
    source: "Demo cards / Note homes",
  },
  {
    ...timing,
    kind: "code",
    label: "THE LINE",
    headline: "one line does the keeping",
    keyWords: ["keeping"],
    filename: "notes.demo.js",
    url: "app/notes",
    codeLines: [
      "const note = readNote();",
      'box.set("theme", note);',
      "render(note);",
      "// the marked line runs",
      "// before the screen redraws",
    ],
    changedLine: 1,
    note: "The marked line lands first, then the screen catches up.",
    source: "Demo snippet / Note box",
  },
  {
    ...timing,
    kind: "diagram",
    label: "THE MAP",
    headline: "one note, two homes",
    keyWords: ["two"],
    pills: ["box keeps the note", "tmp lets it go"],
    note: "Pick the home that matches how long the note should live.",
    source: "Demo diagram / Note homes",
  },
  {
    ...timing,
    kind: "statement",
    label: "LIFETIME",
    headline: "close the tab and tmp forgets",
    strikeWords: ["tmp", "forgets"],
    note: "box still holds the note when you come back.",
    source: "Demo statement / Two homes",
  },
  {
    ...timing,
    kind: "checklist",
    label: "THE RULE",
    headline: "pick a home by how long",
    keyWords: ["long"],
    items: [
      "box keeps it for the next visit",
      "tmp keeps it for this tab only",
      "match the home to the lifetime",
    ],
    note: "Choose the home before you write the line.",
    source: "Demo checklist / Two homes",
  },
];
