# courier-world-3d: style guide

## Idea
One cutaway world seen head-on with shallow 3D depth. The parts of the system stand on top, a wide slab lies
below, and a small courier does the work on it. One main picture per beat. Side topics leave the world as cards.

## Canvas
1080x1920, 30 fps. Text and targets inside x 60-960, y 220-1500. Headline y 250-470, captions y 1310-1480,
nothing else in the caption zone.

## Colour
| Role | Hex |
|---|---|
| Background | #0A0F1C |
| Panel / sides | #182741 / #2E4A6B |
| Text / muted | #E8F6FA / #9FC6D4 |
| The thing that matters (hero courier, carried block) | #67E8F9 |
| The one accent (active word, warning, strike) | #FBBF24 |
| Large display words only | #F59E0B |

Amber only on navy, never touching ice-cyan (8 px gap). No red, no green. The old or other courier is dimmer.

## Type
Inter 800 headlines (60-72), Inter 700 captions (50), Inter 500-700 tags (32-40). Nothing under 28 px.
Current caption word in amber on a navy plate, max 2 lines.

## Light and material
Neutral tone mapping 1.05. Soft key from upper left, cool fill, ice back light, fresnel rim on characters.
Matte rounded solids with light clearcoat, glossy visor. Faint grid backdrop, soft contact shadows. No photo textures.

## Characters and props
Original and procedural: rounded-box courier with visor, antenna, mitten hands and a short chest label.
No mascots or logos of real companies.

## Motion
One lead motion per beat. Entrances 10-12 frames ease-out, exits 8 frames. Camera push at most 1.04.
No shake or roll. Everything driven by frame number.
