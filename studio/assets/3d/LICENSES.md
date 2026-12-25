# 3D asset ledger — licence per file

Rule (CEO, 2026-12-25): only CC0 or CC-BY assets may be used. Non-commercial (NC), ND, and proprietary "free" licences (e.g. Fab Standard) are rejected even at $0. Use only files listed here; for CC-BY copy the credit into the job assets list and delivery notes. Original pack zips are kept unmodified; extracted files are byte-identical copies from those zips.

## Downloaded packs (2026-12-25)

| Pack (kept file) | Creator | Licence | Source page | Contents / extracted files |
|---|---|---|---|---|
| studio/assets/3d/modular-space-kit.zip (6.8 MB, 40 models) | Kenney (kenney.nl) | CC0 1.0 | https://kenney.nl/assets/modular-space-kit | FBX/OBJ/GLB + textures, sci-fi modular tiles/props |
| studio/assets/3d/space-station-kit.zip (1.8 MB, 97 models) | Kenney (kenney.nl) | CC0 1.0 | https://kenney.nl/assets/space-station-kit | FBX/OBJ/GLB + textures |
| studio/assets/3d/kenney-space-station-kit/glb/*.glb (10 files extracted) | Kenney (kenney.nl) | CC0 1.0 | https://kenney.nl/assets/space-station-kit | computer-system.glb (PC tower), computer.glb, computer-screen.glb, computer-wide.glb, container.glb, container-tall.glb, container-wide.glb, display-wall.glb, display-wall-wide.glb, pipe.glb — GLB magic verified at extraction |

Both zips contain the Kenney License.txt (CC0) inside the pack.

## Vetted sources not yet downloaded

| Source | Licence (verified 2026-12-25) | Login / automation note |
|---|---|---|
| Quaternius (quaternius.com, packs via itch.io) | CC0 — e.g. Sci-Fi Essentials Kit, Modular Sci-Fi Megakit (FBX/OBJ/glTF) | itch.io $0 name-your-price download needs the itch buy/download flow in a browser; automated fetch exposes no direct upload URL. CEO can download in a browser ($0) or leave to a future asset stage with browser access. |
| Poly Pizza (poly.pizza) | Per-model CC0 or CC-BY (check each model page) | Web GLB download needs no account, but the site bot-blocks automated fetch (403) and the API needs a free account key. Browser download by CEO works; automated download would need a CEO-created API key. |
| Fab (fab.com) | Mixed: CC-BY listings (free) + proprietary Standard licence (Personal = under $100k revenue) | Excluded by default: Standard-licence assets are not CC0/CC-BY and fail the CEO rule even when $0. Only listings explicitly tagged CC-BY would qualify; anonymous download of free items is allowed by Epic docs, adding to library needs sign-in. Revisit only if CEO asks for a CC-BY-only Fab hunt. |

## Adding new files

1. Verify licence on the source page at download time: must state CC0 or CC-BY (commercial use and derivatives allowed). Reject NC, ND, and any non-CC "free" licence.
2. If a download needs an account, API key or payment flow, stop: add a line to studio/ceo-requests.md and skip the asset. Never create accounts or pay.
3. Save the original pack file under studio/assets/3d/, extract the formats downstream needs (prefer GLB), verify each kept file (GLB magic header, GLTF JSON parses, zip listing), then add a row above before first use.