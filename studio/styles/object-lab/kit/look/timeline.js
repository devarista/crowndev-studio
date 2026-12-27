function ease(value) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function poseAt(frame, parts, timing) {
  const current = Math.max(0, Math.min(Math.trunc(frame), timing.frames - 1));
  const close = timing.close ?? Infinity;
  const lastDelay = Math.max(0, ...parts.map(({ delay = 0 }) => delay));
  const closing = current >= close && current < close + timing.duration + lastDelay;
  const labels = current >= timing.labels && current < close;
  return {
    opening: ease((current - timing.open) / timing.duration)
      * (1 - ease((current - close) / (timing.duration + lastDelay))),
    closing,
    positions: parts.map(({ assembled, exploded, delay = 0 }) => {
      const separation = ease((current - timing.open - delay) / timing.duration);
      const returnToBase = ease((current - close - lastDelay + delay) / timing.duration);
      const amount = separation * (1 - returnToBase);
      return assembled.map((axis, index) => axis + amount * (exploded[index] - axis));
    }),
    labels,
    focused: labels && current >= timing.focus,
  };
}

export function labelRows(anchors) {
  const top = 475;
  const bottom = 1226;
  const gap = 96;
  const rows = anchors.map(({ y }, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  for (const [index, row] of rows.entries()) {
    const minimum = index === 0 ? top : rows[index - 1].y + gap;
    const maximum = bottom - (rows.length - 1 - index) * gap;
    row.y = Math.max(minimum, Math.min(row.y, maximum));
  }
  return rows;
}
