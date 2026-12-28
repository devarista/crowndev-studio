import { captionAt, captionPhrases, drawCaption } from "./look/captions.js";
import { createOverlay } from "./look/overlay.js";
import { createStage, createPicture } from "./look/scene.js";
import { cameraAt, sceneAt, skyAt, stateAt, themeFor } from "./look/state.js";
import { includeCaptions, scenes } from "./topic/demo.js";

let stage;
let shots;
let caption;
let phrases;
let frames;
let active;
let boot;

async function prepare() {
  await Promise.all([
    document.fonts.load("700 36px Inter"),
    document.fonts.load("800 44px Inter"),
  ]);
  caption = document.querySelector("#caption");
  const overlay = document.querySelector("#landscape");
  stage = createStage(document.querySelector("#picture"));
  shots = scenes.map((fixture) => {
    const theme = themeFor(fixture.mode);
    const top = createOverlay(overlay, fixture);
    const bottom = createPicture(fixture, theme);
    stage.scene.add(bottom.picture);
    bottom.picture.visible = false;
    return { fixture, theme, ...top, ...bottom };
  });
  frames = scenes.reduce((sum, s) => sum + s.frames, 0);
  let voice;
  if (includeCaptions) {
    const response = await fetch("/voice.json");
    if (response.ok) voice = await response.json();
    else if (response.status !== 404) throw new Error(`Voice timing could not be loaded (${response.status})`);
  }
  phrases = captionPhrases(voice?.words);
  window.seek(0);
  return { gpu: stage.gpu, frames };
}

window.init = () => boot ??= prepare();
window.seek = (number) => {
  const frame = Math.min(frames - 1, Math.max(0, Math.floor(number)));
  const { fixture, local } = sceneAt(frame, scenes);
  const shot = shots.find((s) => s.fixture === fixture);
  if (shot !== active) {
    if (active) {
      active.sheet.hidden = true;
      active.picture.visible = false;
    }
    shot.sheet.hidden = false;
    shot.picture.visible = true;
    active = shot;
  }
  shot.pose(local);
  const state = stateAt(local, fixture);
  shot.update(state, includeCaptions);
  const cam = cameraAt(local, fixture);
  stage.camera.position.set(cam.position[0], cam.position[1], cam.position[2]);
  stage.camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);
  drawCaption(caption, captionAt(phrases, frame));
  return stage.draw(skyAt(fixture, local), state.nightMix ?? 0);
};
window.memory = () => stage.memory();
window.ready = true;

const previewFrame = new URLSearchParams(location.search).get("frame");
if (previewFrame !== null) {
  await window.init();
  window.seek(Number(previewFrame));
}
