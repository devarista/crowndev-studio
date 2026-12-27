# Cutout Desk Implementation Plan

**Goal:** Save the proposed paper-collage style as a Crown Studio template and deliver a 20-second sample with no audio.

**Design:** Use the same cream, rose, slate and navy palette as the concept board. A fictional library move shows an unfolding map, a drawn route, a halftone building cutout and a pinned date strip. Put original SVG illustrations on a thin Three.js paper stack and keep text screen-aligned. The headline and callouts stay in the Studio reading band.

**Architecture:** Topic copy and artwork are separate from the stage. Each frame computes fold, trace and paper placement by frame number. Use the existing Studio frame-renderer contract.

## Deliver and verify

- [ ] Write a failing test for reveal order, exact sample duration and repeatable seek states.
- [ ] Implement the collage, editable subject and frame-number timing; save the style and document reuse.
- [ ] Capture opening, route and final stills; compare a repeated seek and inspect the frames.
- [ ] Export and decode all 600 frames at 1080 × 1920 and 30 fps. Verify that the MP4 contains one video stream and no audio.
