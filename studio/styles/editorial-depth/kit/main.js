import { captionAt, captionPhrases, drawCaption } from "./look/captions.js";
import { createOverlay } from "./look/overlay.js";
import { createPicture, createStage } from "./look/scene.js";
import { stateAt } from "./look/layout.js";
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
    document.fonts.load("800 70px Inter"),
    document.fonts.load('700 37px "JetBrains Mono"'),
  ]);
  caption = document.querySelector("#caption");
  const overlay = document.querySelector("#editorial");
  stage = createStage(document.querySelector("#picture"));
  let start = 0;
  shots = await Promise.all(scenes.map(async (fixture, index) => {
    const first = start;
    start += fixture.frames;
    const top = await createOverlay(overlay, fixture, index, scenes.length);
    const bottom = createPicture(fixture, top.layout, top.theme);
    stage.scene.add(bottom.picture);
    bottom.picture.visible = false;
    return { fixture, first, last: first + fixture.frames - 1, ...top, ...bottom };
  }));
  frames = start;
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
  const shot = shots.find(({ last }) => frame <= last);
  if (shot !== active) {
    if (active) {
      active.sheet.hidden = true;
      active.picture.visible = false;
    }
    shot.sheet.hidden = false;
    shot.picture.visible = true;
    active = shot;
  }
  const state = stateAt(frame - shot.first, shot.fixture);
  shot.pose(state);
  shot.update(state);
  drawCaption(caption, captionAt(phrases, frame));
  return stage.draw(shot.theme);
};
window.memory = () => stage.memory();
window.ready = true;

const previewFrame = new URLSearchParams(location.search).get("frame");
if (previewFrame !== null) {
  await window.init();
  window.seek(Number(previewFrame));
}
