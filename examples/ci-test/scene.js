// The whole video is a pure function of the time HyperFrames sends in `hf-seek`.
// Nothing here reads a clock, uses requestAnimationFrame or picks a random number,
// so frames can be drawn in any order by any number of workers.
import * as THREE from "three";
import { GLTFLoader } from "./vendor/three/addons/loaders/GLTFLoader.js";

const FPS = 30;
const DURATION = 15;
const FRAMES = FPS * DURATION;
const NAVY = 0x0a0f1c;
const CYAN = new THREE.Color(0x67e8f9);
const ICE = new THREE.Color(0xe8f6fa);
const AMBER = new THREE.Color(0xfbbf24);

const $ = (id) => document.getElementById(id);
const clamp = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 to 1 between two times, easing out. */
const out = (t, from, to) => 1 - (1 - clamp((t - from) / (to - from))) ** 4;
/** 0 to 1 between two times, easing in and out. */
const inOut = (t, from, to) => {
  const k = clamp((t - from) / (to - from));
  return k * k * (3 - 2 * k);
};

// --- 3D scene: software-rendered in CI, so three lights, no shadows, no post-processing ---

const renderer = new THREE.WebGLRenderer({ canvas: $("stage"), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(1080, 1920, false);
renderer.setClearColor(NAVY);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.1, 50);
const key = new THREE.DirectionalLight(0xffffff, 2.6);
key.position.set(2.5, 4, 4);
const rim = new THREE.DirectionalLight(0x67e8f9, 2.2);
rim.position.set(-4, 2, -3);
scene.add(new THREE.HemisphereLight(0xe8f6fa, 0x182741, 1.5), key, rim);

const floor = new THREE.Mesh(
  new THREE.CylinderGeometry(1.02, 1.02, 0.06, 64),
  new THREE.MeshStandardMaterial({ color: 0x182741, roughness: 0.8 }),
);
floor.position.y = -0.03;
const ring = new THREE.Mesh(
  new THREE.TorusGeometry(1.02, 0.012, 8, 96),
  new THREE.MeshBasicMaterial({ color: CYAN }),
);
ring.rotation.x = Math.PI / 2;
scene.add(floor, ring);

// Twelve 9:16 cards stand for the frames of the video.
const CARDS = 12;
const cardShape = new THREE.BoxGeometry(0.27, 0.48, 0.014);
const cards = Array.from({ length: CARDS }, () => {
  const card = new THREE.Mesh(cardShape, new THREE.MeshStandardMaterial({ roughness: 0.55 }));
  scene.add(card);
  return card;
});

const model = new THREE.Group();
scene.add(model);
let shell;

const ready = Promise.all([
  new GLTFLoader().loadAsync("./assets/models/computer-system.glb").then((gltf) => {
    gltf.scene.traverse((node) => {
      if (!node.isMesh) return;
      // Recolour a copy: the material that came with the file stays as it was.
      shell ??= node.material.clone();
      node.material = shell;
    });
    gltf.scene.scale.setScalar(1.35);
    model.add(gltf.scene);
  }),
  document.fonts.load('500 52px "Inter"'),
  document.fonts.load('800 176px "Inter"'),
]);

// --- Pose everything for time t ---

const tint = new THREE.Color();

function pose3d(t) {
  const steps = inOut(t, 4, 5);
  const end = inOut(t, 10.6, 11.8);

  model.rotation.y = -0.5 * Math.cos((t / DURATION) * Math.PI * 2 * 0.9);
  model.position.y = 0.05 * (1 - out(t, 0, 1.2));

  // Ice, then cyan while it works, then amber when the video is done.
  tint.copy(ICE).lerp(CYAN, inOut(t, 1.2, 2.6)).lerp(AMBER, inOut(t, 9.2, 10.4));
  shell.color.copy(tint);
  shell.emissive.copy(tint).multiplyScalar(0.08 + 0.1 * inOut(t, 6, 7) + 0.1 * end);
  ring.material.color.copy(tint);

  cards.forEach((card, i) => {
    const born = 6.2 + i * 0.14;
    const rise = out(t, born, born + 0.9);
    const stack = inOut(t, 8.7 + i * 0.05, 9.7 + i * 0.05);
    const angle = (i / CARDS) * Math.PI * 2 + (t - 6) * 0.5;
    const radius = 0.86 * rise;
    card.visible = rise > 0;
    card.position.set(
      lerp(Math.sin(angle) * radius, 0, stack),
      lerp(lerp(0.5, 1.12, rise), 1.1, stack),
      lerp(Math.cos(angle) * radius, (i - CARDS / 2) * 0.016, stack),
    );
    card.rotation.y = lerp(angle, Math.PI * 2 * Math.round(angle / (Math.PI * 2)) + Math.sin(t * 0.9) * 0.35 * stack, stack);
    card.scale.setScalar(Math.max(0.001, rise) * lerp(1, 1.1, stack));
    card.material.color.copy(i % 2 ? ICE : CYAN).lerp(AMBER, stack);
  });

  // One slow push in, a lift for the cards, and a settle at the end.
  const distance = lerp(lerp(7.9, 7.3, inOut(t, 0, 4)), 8.5, steps) - 0.4 * end;
  const sway = Math.sin(t * 0.35) * 0.25;
  camera.position.set(Math.sin(sway) * distance, 2.1, Math.cos(sway) * distance);
  camera.lookAt(0, lerp(0.5, 0.38, steps) + 0.28 * end, 0);
  renderer.render(scene, camera);
}

function show(id, opacity, y = 0) {
  const style = (typeof id === "string" ? $(id) : id).style;
  style.opacity = opacity.toFixed(4);
  style.visibility = opacity > 0 ? "visible" : "hidden";
  style.transform = `translateY(${y.toFixed(2)}px)`;
}

const rows = [...document.querySelectorAll(".step")];
const rowStart = [4.6, 6.2, 8.7];

function pose2d(t) {
  const hookOut = inOut(t, 3.7, 4.1);
  show("hook-1", 1 - hookOut, -40 * hookOut);
  const second = out(t, 0.8, 1.4);
  show("hook-2", second * (1 - hookOut), 60 * (1 - second) - 40 * hookOut);

  const how = out(t, 4.15, 4.75);
  const howOut = inOut(t, 10.4, 10.8);
  show("how", how * (1 - howOut), 50 * (1 - how) - 40 * howOut);
  rows.forEach((row, i) => {
    const enter = out(t, rowStart[i], rowStart[i] + 0.5);
    show(row, enter * (1 - howOut), 50 * (1 - enter));
    // The current step is lit; finished steps stay readable.
    const next = rowStart[i + 1] ?? DURATION;
    row.firstElementChild.style.opacity = (1 - 0.75 * inOut(t, next, next + 0.4)).toFixed(4);
  });

  const end = out(t, 10.85, 11.5);
  show("end", end, 60 * (1 - end));
  $("count").textContent = String(Math.round(FRAMES * inOut(t, 10.85, 12.2)));
  const close = out(t, 12.2, 12.8);
  show("close", close, 40 * (1 - close));

  const frame = Math.min(FRAMES, Math.round(t * FPS) + 1);
  $("frame-no").textContent = `Frame ${frame} of ${FRAMES}`;
  $("bar").style.transform = `scaleX(${(frame / FRAMES).toFixed(5)})`;
}

function draw(t) {
  pose2d(t);
  pose3d(t);
}

let loaded = false;
let latest = 0;
const firstDraw = ready.then(() => {
  loaded = true;
  draw(latest);
});

window.addEventListener("hf-seek", (event) => {
  latest = event.detail.time;
  if (loaded) draw(latest);
  // Hold the frame until the model and fonts are in, so frame 0 is never blank.
  else event.detail.waitUntil(firstDraw);
});
