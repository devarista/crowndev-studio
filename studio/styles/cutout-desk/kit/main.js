import * as THREE from "./vendor/build/three.module.js";
import { stateAt } from "./look/timing.js";
import { story } from "./topic/demo.js";

const WIDTH = 1080;
const HEIGHT = 1920;
const palette = { cream: "#F4F0EB", rose: "#D5B0B0", slate: "#3B3B5E", navy: "#1A1D46" };
const edge = [
  [0, 2], [7, 0], [18, 2], [33, 1], [51, 3], [70, 1], [81, 2], [99, 0],
  [98, 15], [100, 29], [98, 48], [100, 63], [98, 77], [100, 97],
  [85, 98], [71, 96], [58, 99], [45, 97], [31, 100], [18, 98], [0, 99],
  [2, 82], [0, 70], [2, 51], [0, 34], [1, 21],
];
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(0, WIDTH, HEIGHT, 0, 1, 1200);
camera.position.z = 850;
let renderer;
let layers;
let ink;
let pin;
let length;
let oldPinLabel;
let newPinLabel;
let started;

const byId = (id) => document.getElementById(id);

function svg(parent, tag, fields) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(fields)) element.setAttribute(name, value);
  parent.append(element);
  return element;
}

function pinLabel(svgLayer, data, offset, accent, alignment = "start") {
  const group = svg(svgLayer, "g", {});
  svg(group, "circle", { cx: data.x, cy: data.y, r: 11, fill: accent, stroke: palette.navy, "stroke-width": 4 });
  const text = svg(group, "text", {
    x: data.x + offset, y: data.y - 18, class: "map-label", "text-anchor": alignment,
  });
  text.textContent = data.label;
  return group;
}

function buildLayer(id, x, y, width, height, color, z) {
  const panel = byId(id);
  Object.assign(panel.style, {
    left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px`,
    clipPath: `polygon(${edge.map(([a, b]) => `${a}% ${b}%`).join(",")})`,
  });
  const shape = new THREE.Shape(edge.map(([a, b]) => new THREE.Vector2(
    (a / 100 - .5) * width, (.5 - b / 100) * height,
  )));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 11, bevelEnabled: false });
  const back = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color, opacity: .51, transparent: true,
  }));
  back.position.z = z;
  scene.add(back);
  return { panel, back, x, y, width, height };
}

function place(layer, { x, y, angle, scaleX, visible }) {
  const { panel, back, width, height } = layer;
  panel.style.opacity = visible ? "1" : "0";
  panel.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg) scaleX(${scaleX})`;
  back.visible = visible;
  back.rotation.set(.052, -.061, THREE.MathUtils.degToRad(-angle));
  back.position.x = layer.x + width / 2 + x + 11;
  back.position.y = HEIGHT - (layer.y + height / 2 + y + 12);
  back.scale.x = scaleX;
}

async function loadImage(element, source, alt) {
  element.alt = alt;
  const url = new URL(source, document.baseURI);
  if (!url.pathname.toLowerCase().endsWith(".svg")) {
    element.src = url.href;
    await element.decode();
    return;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Cannot load ${source} (${response.status})`);
  const image = new Blob([await response.arrayBuffer()], { type: "image/svg+xml" });
  const objectUrl = URL.createObjectURL(image);
  try {
    element.src = objectUrl;
    await element.decode();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function init() {
  await Promise.all([
    document.fonts.load("800 29px Inter"),
    loadImage(byId("map-image"), story.map, story.mapAlt),
    loadImage(byId("landmark-image"), story.landmark, story.landmarkAlt),
  ]);
  for (const [id, value] of [
    ["label", story.label], ["headline", story.headline], ["subtitle", story.subtitle],
    ["landmark-label", story.landmarkLabel], ["date-label", story.dateLabel],
    ["date", story.date], ["note", story.note],
  ]) byId(id).textContent = value;
  byId("demo").hidden = !story.demo;
  const route = byId("route");
  const path = { d: story.routePath, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
  svg(route, "path", { ...path, stroke: palette.slate, "stroke-opacity": .43, "stroke-width": 4, "stroke-dasharray": "7 9" });
  ink = svg(route, "path", { ...path, stroke: palette.navy, "stroke-width": 8 });
  length = ink.getTotalLength();
  ink.setAttribute("stroke-dasharray", `${length} ${length}`);
  pin = svg(route, "circle", { r: 9, fill: palette.rose, stroke: palette.navy, "stroke-width": 4 });
  oldPinLabel = pinLabel(route, story.oldPin, -42, palette.cream);
  newPinLabel = pinLabel(route, story.newPin, -18, palette.rose, "end");

  layers = {
    map: buildLayer("map", 96, 565, 840, 669, palette.slate, 0),
    landmark: buildLayer("landmark", 445, 634, 458, 411, palette.navy, 20),
    date: buildLayer("date-card", 507, 1061, 391, 161, palette.navy, 30),
  };
  renderer = new THREE.WebGLRenderer({
    canvas: byId("depth"), alpha: true, antialias: true, preserveDrawingBuffer: true,
  });
  renderer.setClearColor(palette.cream, 0);
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(WIDTH, HEIGHT, false);
  window.seek(0);
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return { gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "WebGL", frames: story.frames };
}

window.init = () => started ??= init();
window.seek = (frame) => {
  const { map, route, landmark, date, note } = stateAt(frame, story.cues);
  place(layers.map, { x: -82 * (1 - map), y: 44 * (1 - map), angle: -1 - 5 * (1 - map), scaleX: .42 + .58 * map, visible: true });
  place(layers.landmark, { x: 260 * (1 - landmark), y: 75 * (1 - landmark), angle: -5 + 16 * (1 - landmark), scaleX: 1, visible: landmark > 0 });
  place(layers.date, { x: 234 * (1 - date), y: 53 * (1 - date), angle: 2 - 13 * (1 - date), scaleX: 1, visible: date > 0 });
  ink.setAttribute("stroke-dashoffset", length * (1 - route));
  ink.style.visibility = route > 0 ? "visible" : "hidden";
  const { x, y } = ink.getPointAtLength(length * route);
  pin.setAttribute("cx", x);
  pin.setAttribute("cy", y);
  pin.style.visibility = route > 0 && route < 1 ? "visible" : "hidden";
  oldPinLabel.style.visibility = map === 1 ? "visible" : "hidden";
  newPinLabel.style.visibility = route === 1 ? "visible" : "hidden";
  byId("note").style.opacity = note;
  renderer.render(scene, camera);
  return renderer.getContext().getError();
};
window.memory = () => ({ ...renderer.info.memory, calls: renderer.info.render.calls });
window.ready = true;

const frame = new URLSearchParams(location.search).get("frame");
if (frame !== null) {
  await window.init();
  window.seek(Number(frame));
}
