export const FRAMES = 600;

const sampleCues = {
  map: 8,
  route: 110,
  landmark: 207,
  date: 336,
  note: 418,
};

function cueFrame(cue) {
  return Array.isArray(cue) ? cue[0] : cue;
}

export function stateAt(frame, cues = sampleCues) {
  return {
    map: Number(frame >= cueFrame(cues.map)),
    route: Number(frame >= cueFrame(cues.route)),
    landmark: Number(frame >= cueFrame(cues.landmark)),
    date: Number(frame >= cueFrame(cues.date)),
    note: Number(frame >= cueFrame(cues.note)),
  };
}
