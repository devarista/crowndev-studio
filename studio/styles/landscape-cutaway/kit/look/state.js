// Pure look logic for landscape-cutaway: palette, camera paths, terrain and
// machine motion. No THREE, no DOM; every value is a deterministic function
// of the frame number alone.

export const FPS = 30;

// Palette of the 2D studio families (isometric-dive / flat-industrial-2d).
// Three.js materials reuse these exact hexes; colour is never derived from
// lighting, shading or tone mapping.
export const THEME = {
  cream: "#F4F0EB",
  rose: "#D5B0B0",
  slate: "#3B3B5E",
  navy: "#1A1D46",
  paper: "#FBF9F6",
  roseTint: "#EBD6D5",
  lowerRose: "#EADBD8",
  lightSlate: "#50507A",
  darkSlate: "#2A2B52",
  lilacGrey: "#A9A6BC",
  // Derived tints only — never new hues.
  water: "#8B8DB4",
  roseDeep: "#B07A86",
  grain: "#EAD9BE",
};

export const themeFor = (mode) =>
  mode === "dark"
    ? { ...THEME, background: THEME.navy, ink: THEME.cream, panel: THEME.slate, accent: THEME.rose, accentText: THEME.navy }
    : { ...THEME, background: THEME.cream, ink: THEME.navy, panel: THEME.paper, accent: THEME.rose, accentText: THEME.navy };

export const TERRAIN_KINDS = new Set(["wall", "pressure", "night"]);
export const MECHANISM_KINDS = new Set(["cutter", "drum", "screw"]);

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smooth = (t) => { const x = clamp01(t); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Seeded pseudo-random in [0,1): deterministic across machines and seeks. */
export const hash = (i, salt = 0) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Two-hex colour mix, uppercase, clamped. */
export function hexMix(a, b, t) {
  const x = clamp01(t);
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(lerp(v, pb[i], x)).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** Camera eases over the first 70% of a scene and then holds still for reading. */
export function cameraAt(local, fixture) {
  const p = smooth(clamp01(local / (fixture.frames * 0.7)));
  return {
    position: lerp3(fixture.camera.from, fixture.camera.to, p),
    target: lerp3(fixture.camera.targetFrom, fixture.camera.targetTo, p),
    settled: p >= 1,
  };
}

/** Which scene a global frame belongs to, and its local frame. */
export function sceneAt(frame, scenes) {
  let start = 0;
  for (const fixture of scenes) {
    if (frame < start + fixture.frames) return { fixture, local: frame - start };
    start += fixture.frames;
  }
  const fixture = scenes[scenes.length - 1];
  return { fixture, local: fixture.frames - 1 };
}

/* ------------------------------ Terrain family ------------------------------ */

/** Underground leak route on the front strata face, from lakebed to far end. */
export const LEAK_PATH = [
  [-2.6, -0.15],
  [-1.7, -0.5],
  [-0.9, -0.95],
  [0.1, -1.35],
  [1.1, -1.6],
  [2.0, -1.75],
];

/** Point at parameter u in [0,1] by arc length along the leak path. */
export function leakPointAt(u) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < LEAK_PATH.length - 1; i++) {
    const d = Math.hypot(LEAK_PATH[i + 1][0] - LEAK_PATH[i][0], LEAK_PATH[i + 1][1] - LEAK_PATH[i][1]);
    segs.push(d);
    total += d;
  }
  let want = clamp01(u) * total;
  for (let i = 0; i < segs.length; i++) {
    if (want <= segs[i] || i === segs.length - 1) {
      const p = segs[i] === 0 ? 0 : Math.min(1, want / segs[i]);
      return [lerp(LEAK_PATH[i][0], LEAK_PATH[i + 1][0], p), lerp(LEAK_PATH[i][1], LEAK_PATH[i + 1][1], p)];
    }
    want -= segs[i];
  }
  return LEAK_PATH[LEAK_PATH.length - 1];
}

/** Terrain scene state, fraction-timed so scenes can be re-timed freely. */
export function terrainAt(local, fixture) {
  const t = local / fixture.frames;
  return {
    kind: fixture.kind,
    t,
    nightMix: fixture.kind === "night" ? smooth(clamp01((t - 0.23) / 0.57)) : 0,
    leakProgress: fixture.kind === "wall" ? smooth(clamp01((t - 0.2) / 0.73)) : 1,
    seepPhase: local * 0.006,
    spillPhase: local * 0.018,
    arrowPulse: 0.5 + 0.5 * Math.sin(local * 0.11),
    labelAlpha: clamp01((local - fixture.revealFrame) / 14),
  };
}

/** Sky colour: cream by day, navy by night. */
export function skyAt(fixture, local) {
  return hexMix(THEME.cream, THEME.navy, terrainAt(local, fixture).nightMix);
}

/** Seepage particle on the leak path; flow accelerates downhill (gravity). */
export function seepParticleAt(index, local) {
  const raw = (hash(index, 41) + local * 0.006) % 1;
  const u = Math.min(1, raw * 0.65 + raw * raw * 0.35);
  const [x, y] = leakPointAt(u);
  return {
    u,
    position: [x, y + (hash(index, 42) - 0.5) * 0.16, 2.31],
    scale: 0.8 + hash(index, 43) * 0.5,
  };
}

/** Spillway slope endpoints and accelerating flow streak. */
export const SPILL = { top: [-0.55, 1.45, 0.55], bottom: [0.85, -0.1, 0.55] };
export function spillStreakAt(index, local) {
  const raw = (hash(index, 51) + local * 0.018) % 1;
  const u = raw * raw;
  const lateral = (hash(index, 52) - 0.5) * 0.65;
  return {
    u,
    position: [lerp(SPILL.top[0], SPILL.bottom[0], u), lerp(SPILL.top[1], SPILL.bottom[1], u), SPILL.top[2] + lateral],
    scale: 0.7 + hash(index, 53) * 0.7,
  };
}

/* ----------------------------- Mechanism family ----------------------------- */

/** Machine state for the current frame, from the local frame alone. */
export function machineAt(local, fixture) {
  const t = local / fixture.frames;
  return {
    kind: fixture.kind,
    t,
    reelAngle: local * 0.045,
    toothOffset: Math.sin(local * 0.55) * 0.06,
    drumAngle: local * 0.06,
    screwAngle: local * 0.11,
    binFill: clamp01((t - 0.35) / 0.6),
    labelAlpha: clamp01((local - fixture.revealFrame) / 14),
  };
}

/** Drum/sieve grain: ballistic arc off the drum, through the sieve, down the chute. */
export function drumParticleAt(index, local) {
  const u = (hash(index, 1) + local * 0.005) % 1;
  const spread = (hash(index, 2) - 0.5) * 2.2;
  const jitter = (hash(index, 3) - 0.5) * 0.5;
  if (u < 0.45) {
    const p = u / 0.45;
    return {
      u,
      position: [lerp(-spread, spread * 0.9, p), 2.15 + 0.38 * p - 1.28 * p * p, lerp(0.75, 0.1, p) + jitter],
      scale: 1,
    };
  }
  if (u < 0.7) {
    const p = (u - 0.45) / 0.25;
    return { u, position: [spread * 0.9, lerp(1.25, 0.65, p * p), 0.1 + jitter], scale: 1 };
  }
  const p = ((u - 0.7) / 0.3) ** 1.4;
  return { u, position: [lerp(spread * 0.9, 2.5, p), lerp(0.65, 0.42, p), 0.1 + jitter], scale: lerp(1, 0.4, p) };
}

/** Screw grain: along the screw, then a parabolic pour arc into the bin. */
export function screwParticleAt(index, local) {
  const u = (hash(index, 5) + local * 0.004) % 1;
  const y = 1.55 + (hash(index, 6) - 0.5) * 0.28;
  const z = (hash(index, 7) - 0.5) * 0.4;
  if (u < 0.7) return { u, position: [lerp(-2.1, 2.1, u / 0.7), y, z], scale: 1 };
  const p = (u - 0.7) / 0.3;
  return { u, position: [lerp(2.1, 3.05, p), y + 0.08 * p - (y - 0.98) * p * p, z], scale: lerp(1, 0.55, p) };
}

/** A stalk pivots about its base once the cutter has passed its x. */
export function stalkFallAt(index, local, fixture, x) {
  const t = local / fixture.frames;
  const passAt = 0.75 * ((x + 1.7) / 3.4);
  const p = clamp01((t - passAt) / 0.18);
  // The cut stem accelerates on release, then settles against the surface.
  const fall = 1 - (1 - p * p) ** 2;
  return { angle: fall * 1.56, index, x };
}

/** Unified overlay state dispatch for both scene families. */
export function stateAt(local, fixture) {
  return MECHANISM_KINDS.has(fixture.kind) ? machineAt(local, fixture) : terrainAt(local, fixture);
}
