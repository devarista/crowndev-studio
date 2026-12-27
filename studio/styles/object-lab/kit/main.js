import * as THREE from "./vendor/build/three.module.js";
import { palette } from "./look/palette.js";
import { labelRows, poseAt } from "./look/timeline.js";
import { createParts, subject } from "./topic/mouse.js";

const WIDTH = 1080;
const HEIGHT = 1920;
const LABEL_X = 728;
const svg = document.querySelector("#callouts");
const status = document.querySelector("#status");
const projection = new THREE.Vector3();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100);
const scene = new THREE.Scene();
let renderer;
let parts;
let callouts;
let started;

function svgElement(parent, tag, attributes = {}, content) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  if (content) element.textContent = content;
  parent.append(element);
  return element;
}

function makeLabel(part, index) {
  const group = svgElement(svg, "g");
  const line = svgElement(group, "path", { class: "leader" });
  const point = svgElement(group, "circle", { class: "anchor", r: 6 });
  const text = svgElement(group, "g");
  svgElement(text, "text", { class: "label-index", x: LABEL_X, y: -16 }, String(index + 1).padStart(2, "0"));
  svgElement(text, "text", { class: "label-name", x: LABEL_X, y: 19 }, part.label);
  svgElement(text, "text", { class: "label-note", x: LABEL_X, y: 51 }, part.note);
  return { group, line, point, text };
}

function placeCamera(amount) {
  const height = THREE.MathUtils.lerp(11.4, 15.9, amount);
  const width = height * WIDTH / HEIGHT;
  const shiftX = 1.18 * amount;
  const shiftY = -.76 * amount;
  const centerY = THREE.MathUtils.lerp(.55, 2.16, amount);
  const yaw = THREE.MathUtils.lerp(-.36, -.46, amount);
  const pitch = .45;
  camera.position.set(12 * Math.sin(yaw), centerY + 12 * Math.tan(pitch), 12 * Math.cos(yaw));
  camera.lookAt(0, centerY, 0);
  camera.left = -width / 2 + shiftX;
  camera.right = width / 2 + shiftX;
  camera.bottom = -height / 2 + shiftY;
  camera.top = height / 2 + shiftY;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function drawLabels(visible, focusId) {
  svg.style.visibility = visible ? "visible" : "hidden";
  if (!visible) return;
  const anchors = parts.map(({ group, anchor }) => {
    group.localToWorld(projection.fromArray(anchor));
    projection.project(camera);
    return { x: (projection.x + 1) * WIDTH / 2, y: (1 - projection.y) * HEIGHT / 2 };
  });
  for (const row of labelRows(anchors)) {
    const { x, y } = anchors[row.index];
    const { group, line, point, text } = callouts[row.index];
    group.classList.toggle("focused", parts[row.index].id === focusId);
    const elbow = Math.min(LABEL_X - 24, x + 38);
    line.setAttribute("d", `M${x},${y} H${elbow} L${LABEL_X - 18},${row.y} H${LABEL_X - 8}`);
    point.setAttribute("cx", x);
    point.setAttribute("cy", y);
    text.setAttribute("transform", `translate(0 ${row.y})`);
  }
}

async function init() {
  await Promise.all([document.fonts.load("700 36px Inter"), document.fonts.load("800 90px Inter")]);
  renderer = new THREE.WebGLRenderer({ canvas: document.querySelector("#picture"), alpha: true, antialias: true });
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.setClearColor(palette.cream, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(-4, 7, 6);
  const fill = new THREE.HemisphereLight(0xffffff, palette.slate, 1.55);
  scene.add(key, fill);
  parts = createParts();
  if (!parts.length || parts.length > 6) throw new Error("Object Lab requires one to six labeled parts.");
  callouts = parts.map((part, index) => {
    scene.add(part.group);
    return makeLabel(part, index);
  });
  document.querySelector("#kicker").textContent = subject.kicker;
  document.querySelector("#headline").textContent = subject.title;
  document.querySelector("#subtitle").textContent = subject.subtitle;
  window.seek(0);
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return { gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "WebGL", frames: subject.timing.frames };
}

window.init = () => started ??= init();
window.seek = (frame) => {
  const pose = poseAt(frame, parts, subject.timing);
  const focusId = pose.focused ? subject.focus.findLast((beat) => frame >= beat.frame)?.id : undefined;
  placeCamera(pose.opening);
  for (const [index, part] of parts.entries()) {
    part.group.position.fromArray(pose.positions[index]);
    part.highlight?.(part.id === focusId);
  }
  status.textContent = pose.closing ? "REASSEMBLING" : pose.labels ? "EXPLODED VIEW"
    : pose.opening > 0 ? "SEPARATING PARTS" : "ASSEMBLED VIEW";
  renderer.render(scene, camera);
  drawLabels(pose.labels, focusId);
  return renderer.getContext().getError();
};
window.memory = () => ({ ...renderer.info.memory, calls: renderer.info.render.calls });
window.ready = true;

const frame = new URLSearchParams(location.search).get("frame");
if (frame !== null) {
  await window.init();
  window.seek(Number(frame));
}
