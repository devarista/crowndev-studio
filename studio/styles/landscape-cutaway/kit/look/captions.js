// Word-timed captions from /voice.json (real jobs only; silent in the demo).
import { FPS } from "./state.js";

export function captionPhrases(words = []) {
  const phrases = [];
  let group = [];
  for (const [index, entry] of words.entries()) {
    group.push(entry);
    if (group.length === 4 || /[.!?,]$/.test(entry.word) || index === words.length - 1) {
      phrases.push(group);
      group = [];
    }
  }
  return phrases;
}

export function captionAt(phrases, frame) {
  const time = frame / FPS;
  const phrase = phrases.find((group) => group[0].start <= time && time < group.at(-1).end);
  if (!phrase) return null;
  return {
    words: phrase.map(({ word }) => word),
    active: phrase.findLastIndex(({ start }) => start <= time),
  };
}

export function drawCaption(element, caption) {
  element.hidden = !caption;
  element.replaceChildren();
  if (!caption) return;
  for (const [index, word] of caption.words.entries()) {
    const span = document.createElement("span");
    span.textContent = word;
    span.classList.toggle("active", index === caption.active);
    element.append(span);
  }
}
