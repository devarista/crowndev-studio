# Lessons for flat-industrial-2d
General rules only, for any topic. Add to this list; merge rules that repeat.

## The CEO's taste
- Strong zooms and a lot of camera movement. The first, cautious draft was sent back for zooming too little and moving too little. The bold version was approved at once. Start bold.
- Scripts talk to a 9th grade student: short everyday words, like telling a friend, never like a professor.
- Tell the script as a story: like one friend telling another, sentences joined with conjunctions (and, so, but, because, when), not a row of short clipped fragments.
- For an adult audience, tell the topic as a parable: one grown-up situation a stranger recognises at once, in the plain words of a 9th grade explanation.
- Never stage a list of bad examples with a harsh verdict word. Say what happens plainly and softly instead.
- End on a payoff that answers the hook in the same words, then one spoken call to action.
- No music unless the CEO asks. Voice and dry mechanical effects only.
- A question a review leaves for the CEO is asked and written down before the next stage builds on it. Never let a stage silently bake in either choice.
- A plain picture gets sent back. Every machine view carries the house details: wall, trusses, lamps, pipes, fittings, and parts that move when something happens.
- Keep the script short. The spoken hook fits in about 3 s.

## Clear at phone size
- Check every symbol at 360 px wide. It must read at once. If it takes a second look, redraw its outline, not its details.
- A circle with a slash reads as "not allowed". Show an unlit lamp as a dark lens with a ring.
- A small movement that matters needs a close-up or a much larger movement. A 10 px slip in the wide is invisible on a phone.
- Show a result long enough: at least 0.6 s with the camera at rest for a mark, 1.3 s for a summary people may want to save.
- Readability at the real camera zooms is unverified until stills are rendered at those frames.

## Fair and true pictures
- Things that are compared get equal fills, equal type, equal zoom and equal time. Rose never marks a winner.
- Anything drawn as having happened must have happened. An example of "it could also be" must not look like a real event.
- Words or objects added after the fact check go back to the fact checker before the final render.
- A figure stated in a plan or a note comes from a measurement, never an estimate. When a number changes, re-sync every file that repeats it.
- Proof images are saved in the folder and newer than the page they prove. A claim about frames nobody rendered is unverified.

## Layout and text fit
- A rule or divider stops at the text: it never runs through a word, a label or the wordmark.
- Size a plate or pocket from the measured width of its text at the drawn font size, plus padding. Re-measure after any type or size change.
- Stack fields with enough gap that no border sits against a word, and keep a clear gap between a column header and its column rule.
- An emphasis or "old" pattern never covers the value it exists to show: keep the marked value on a plain halo above the pattern.
- Give cards inner margins and keep neighbouring cards apart.
- Screws and fittings on a name plate stay clear of the longest name it will ever show.

## Labels
- A label must not hang over the wrong object during a camera move. Take it away before the move and bring it back when its object is in place again.
- The labels that carry the payoff are the largest, about 48 px, and each leader ends on the object itself, not on its container.
- In the opening, nothing covers the things being compared: floating cards sit clear of them.
- A leader is drawn only while the camera rests or makes a slow push, and its end is worked out from the camera on every frame.
- Look for needed words cut by the frame edge, the caption beam, a label or a moving part, also in the middle of an action.
- No half-covered word on a machine. Cover all of it or none.

## Motion
- Moving parts stay joined: an arm reaches its tool on every frame.
- Parts that roll or slide in must come from behind an edge and leave behind one. Nothing pops.
- Stillness is a tool. Keep a real standstill only where the story needs it, and measure that it is still.

## Rendering
- Full-quality GitHub renders of about 1845 frames worked with `--machines 15`; with 16 the join failed. Time: about 3 to 4 minutes.
- Judge the camera on a full-quality draft (`--quality full`). The half-rate draft makes fast moves look jerky.
- The video is encoded in parts. Where two parts meet in a still hold, the grain changes very slightly. The reviewers could not see it at 3x zoom.
- A long dark edge exactly 3 px from a multiple of 16 px can flash for one frame at such a join. Move that edge by 1 px.
- Before the full render, compare the drawings of all frames with the approved version as text. It shows at once if anything else changed.
- When transforms are nested, measure the resulting stroke weight in the render, not by arithmetic.
- State the scenery limits (what may sit under the caption shadow strip) in the plan.
- Check that nothing stray is drawn below the caption beam, on every frame of the video.
