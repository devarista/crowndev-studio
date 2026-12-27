import { FRAMES } from "../look/timing.js";

export const story = {
  label: "NEIGHBORHOOD DESK",
  headline: "A new home\nfor the library",
  subtitle: "One move across the square",
  demo: true,
  frames: FRAMES,
  map: "./topic/map.svg",
  mapAlt: "An illustrated neighborhood with a highlighted square",
  landmark: "./topic/library.svg",
  landmarkAlt: "A black-and-white cutout of the new library building",
  landmarkLabel: "NEW LIBRARY",
  routePath: "M108 500H199Q224 500 224 475V410Q224 383 251 383H312Q341 383 341 354V298",
  oldPin: { x: 108, y: 500, label: "OLD LIBRARY" },
  newPin: { x: 341, y: 298, label: "NEW SITE" },
  dateLabel: "MOVE DAY",
  date: "12 OCT",
  note: "The new entrance faces the square.",
};
