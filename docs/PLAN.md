# KanaCraft room · plan

Concept: our workshop is a kos room in the middle of the city, drawn as an isometric pixel-art room. Visitors look around, open what is on the shelf (Sakuin, about, contact) and decorate the room from an inventory. The maker at the desk runs a daily routine.
Adapted from the island brief: same rendering rules, sprite generation rules and editing features; the island terrain, ocean, terraces and seasons outdoors are replaced by the room, its window view and weather outside the window.

## Stack
Next.js 16 (App Router) · TypeScript strict · PixiJS v8 · zustand · Tweakpane (dev only).
- `GameClient` (client) loads `GameCanvas` with `next/dynamic` (`ssr: false`). One Pixi app per mount; `destroy()` removes ticker, listeners, textures. Strict Mode safe.
- React renders only UI (`Toolbar`). Engine ↔ UI through the zustand store (`src/game/store.ts`).
- Renderer: WebGL for now. The grade filter is GLSL only; WebGPU needs a WGSL twin of `filter.ts` (phase 8).

## Rendering
1. Default scale mode nearest, antialias off, roundPixels on.
2. World → low-res `rtWorld` (1 texel = 1 art px). Light sprites → `rtLight`. `post` sprite draws `rtWorld` through the grade filter into `rtPost`. `display` shows `rtPost` at integer zoom.
3. Camera: whole art px inside the low-res pass; sub-pixel remainder only on the upscaled `display` position.
4. Grade filter: tint/lift/saturation per time of day, light map added back, then nearest palette colour with 4×4 Bayer between the two nearest colours.

## Files
- `src/game/palette.ts` ramps · `pix.ts` indexed buffer, cleanup, selout, shadow, bayer · `iso.ts`
- `src/game/sprites/draw.ts` iso box + clump · `room.ts` room shell, window view, rug · `objects.ts` furniture, cat, characters
- `src/game/atlas.ts` registry key → generator, shelf-packed atlas (a key can be swapped for a hand-drawn sheet with the same anchor/footprint/frames)
- `src/game/world.ts` versioned world JSON · `engine.ts` Pixi app, layers, maker routine, camera · `filter.ts`, `grade.ts`
- `src/app/dev/sprites` every sprite and frame at 4×, noon/dusk/night, on checkerboard and floor

## Phases
1. **Vertical slice (done, waiting for review):** room shell, planked floor, rug, window view per time, 10 furniture sprites, maker routine with walk/type frames, cat, grade filter + light map, integer zoom, drag pan, `/dev/sprites`.
2. Depth sorting for multi-tile objects (split slices), debug sort overlay.
3. Living room: wind through the open window (curtains, plant frames), rain/snow outside, birds on the sill, dust in the sunbeam, steam from coffee, monitor flicker, cat routine.
4. Items registry (id, category, footprint, anchor, variants, facings, resizable axes, frames): furniture, rugs, plants, lights, posters, shelves, tech.
5. Inventory and editing: glass toolbar (Build, Time/Weather, Music, Eraser, Undo, Redo, Screenshot), ghost preview green/red with footprint, R rotate (mirror), V variant, Esc, drag to move, Delete, command pattern undo/redo, autosave JSON to localStorage, reset/export/import.
6. Landing content: click Sakuin pedestal, desk and board for panels (EN/ID), simple view, contact.
7. Day/night/weather grading and audio (WebAudio room tone, rain, city, UI sounds, muted until first interaction).
8. Polish and performance: WGSL filter for WebGPU, 60 fps check, clean console, mobile controls.
