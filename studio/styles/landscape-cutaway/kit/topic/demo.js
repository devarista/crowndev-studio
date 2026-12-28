// Illustrative demo fixtures: original generic scenes, no real topic.
// Two scene families share this style: terrain cutaways (wall/pressure/night)
// and mechanism close-ups (cutter/drum/screw, with a title chip).
// In a real job, replace this file's scenes; omit `demo: true` for story content.
export const includeCaptions = false;

export const scenes = [
  {
    kind: "wall",
    demo: true,
    title: "The Wall",
    frames: 75,
    revealFrame: 58,
    demoLine: [
      { t: "THE", a: 0 }, { t: "WATER", a: 0 }, { t: "FINDS", a: 0 },
      { t: "A", a: 0 }, { t: "WAY", a: 1 }, { t: "DOWN", a: 1 },
    ],
    labels: [
      { text: "Lake", x: 20, y: 47 },
      { text: "Dam wall", x: 58, y: 39 },
      { text: "Leak path", x: 64, y: 68 },
    ],
    camera: { from: [-8.0, 6.4, 16.1], to: [-4.5, 3.6, 12.1], targetFrom: [-0.8, -0.4, 0], targetTo: [-1.25, -0.25, 0.45] },
  },
  {
    kind: "pressure",
    demo: true,
    title: "Under Pressure",
    frames: 75,
    revealFrame: 56,
    demoLine: [
      { t: "PRESSURE", a: 1 }, { t: "BUILDS", a: 0 }, { t: "UNDER", a: 0 },
      { t: "THE", a: 0 }, { t: "WALL", a: 0 },
    ],
    labels: [
      { text: "Push", x: 34, y: 58 },
      { text: "Seepage", x: 58, y: 68 },
      { text: "Bedrock", x: 77, y: 74 },
    ],
    camera: { from: [-2.8, 2.8, 13.2], to: [0.6, 0.8, 12.3], targetFrom: [-0.5, -0.4, 0], targetTo: [-0.25, -0.62, 0.2] },
  },
  {
    kind: "cutter",
    demo: true,
    chip: true,
    title: "Cutter Bar",
    frames: 75,
    revealFrame: 54,
    labels: [
      { text: "Teeth", x: 30, y: 62 },
      { text: "Reel", x: 66, y: 40 },
      { text: "Stalks", x: 47, y: 72 },
    ],
    camera: { from: [7.4, 3.8, 8.6], to: [4.4, 2.6, 7.6], targetFrom: [0, 1.1, 0], targetTo: [0, 1.0, 1.2] },
  },
  {
    kind: "drum",
    demo: true,
    chip: true,
    title: "Inside the Drum",
    frames: 75,
    revealFrame: 54,
    labels: [
      { text: "Drum", x: 38, y: 34 },
      { text: "Sieve", x: 55, y: 62 },
      { text: "Outlet", x: 74, y: 60 },
    ],
    camera: { from: [-5.6, 3.0, 6.4], to: [4.2, 3.2, 10.6], targetFrom: [0, 1.5, 0], targetTo: [0, 1.4, 0] },
  },
  {
    kind: "screw",
    demo: true,
    chip: true,
    title: "Screw and Bin",
    frames: 75,
    revealFrame: 52,
    labels: [
      { text: "Screw", x: 34, y: 44 },
      { text: "Pour", x: 64, y: 51 },
      { text: "Bin", x: 77, y: 64 },
    ],
    camera: { from: [-4.6, 3.4, 7.2], to: [7.35, 4.9, 10.0], targetFrom: [0, 1.3, 0], targetTo: [0.98, 0.84, 0] },
  },
  {
    kind: "night",
    demo: true,
    title: "Night Release",
    frames: 75,
    revealFrame: 56,
    demoLine: [
      { t: "AT", a: 0 }, { t: "NIGHT,", a: 0 }, { t: "THE", a: 0 },
      { t: "SPILLWAY", a: 1 }, { t: "OPENS", a: 0 },
    ],
    labels: [
      { text: "Spillway", x: 42, y: 47 },
      { text: "Lights", x: 79, y: 52 },
    ],
    camera: { from: [4.8, 2.8, 10.0], to: [7.5, 5.5, 15.4], targetFrom: [0.35, 0.1, 0], targetTo: [0.65, -0.2, 0] },
  },
];
