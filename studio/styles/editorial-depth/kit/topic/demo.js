const timing = { frames: 96, revealFrame: 42, demo: true };

export const includeCaptions = false;

export const scenes = [
  {
    ...timing,
    kind: "news",
    label: "CITY DESK",
    headline: "A new route to the market",
    image: { src: "./topic/market.svg", alt: "An illustrated shuttle route ends at a market stall" },
    note: "A weekend shuttle adds a stop at the market entrance.",
    source: "Demo scenario  /  Original route illustration",
    sourceRequiresImage: true,
  },
  {
    ...timing,
    kind: "coding",
    mode: "dark",
    label: "CODE DESK",
    headline: "Let the browser load images later",
    filename: "article.html",
    codeLines: [
      "<article>",
      "  <img",
      '    src="market.jpg"',
      '    loading="lazy"',
      '    alt="Market stalls">',
      "</article>",
    ],
    changedLine: 3,
    note: "The image can wait until it’s near the part of the page you can see.",
    source: "Demo snippet  /  HTML image loading",
  },
  {
    ...timing,
    kind: "explainer",
    label: "HOW IT WORKS",
    headline: "Where does the rain go?",
    steps: ["Rain collects in the shallow basin", "Water seeps into the soil"],
    mechanism: {
      layers: [
        { height: 50, face: "secondary", edge: "side", surface: "panel" },
        { height: 98, face: "side", edge: "ink", surface: "secondary" },
        { height: 40, face: "ink", edge: "side", surface: "side" },
      ],
      channels: [{ x: -129, y: 2, depth: 96 }, { x: 2, y: -7, depth: 115 }, { x: 130, y: 9, depth: 84 }],
      plants: [{ x: -206, z: 71, height: 74 }, { x: -202, z: -75, height: 94 }, { x: 212, z: -57, height: 78 }],
      drops: [{ x: -97, y: 139 }, { x: 19, y: 180 }, { x: 107, y: 138 }],
    },
    source: "Demo diagram  /  Rain garden cross-section",
  },
];
