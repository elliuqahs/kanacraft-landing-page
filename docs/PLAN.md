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
1. **Vertical slice (done):** room shell, floor, rug, window view per time, furniture sprites, maker routine, grade filter + light map, integer zoom, drag pan, `/dev/sprites`.
2. **Visitors + editing (done):**
   - Look mode: click an object (Sakuin shelf, desk, poster, note board, window, door, bed, bookshelf, plant, the maker) to open its panel. EN/ID.
   - Build mode: glass inventory with category tabs and real sprite thumbnails; grid-snapped ghost tinted green/red with an iso footprint; click to place, R rotate (2 facings, mirrored frames), V next design, Esc cancel; click a piece to select, drag to move, Delete to remove.
   - Eraser mode. Undo/redo (Ctrl/Cmd+Z, Shift+Z). Autosave to localStorage; export/import JSON; reset.
   - Pop + dust puff + soft sounds on place/erase; WebAudio room tone and keyboard ticks, muted until turned on. Screenshot (PNG at current zoom). Wheel to zoom.
   - Desk and Sakuin shelf are fixed (can move, cannot delete).
3. Depth sort debug overlay; split slices for long furniture if a sort bug shows up.
4. Living room: curtains and plant in wind from an open window, rain/snow outside, birds on the sill, dust in the sunbeam, coffee steam, cat routine.
5. More items: rugs (painted), posters, shelves, tech, lights (desk lamp, string lights as items); resizable desk/shelf (frontage/height) with live re-bake.
6. Weather + season grading, audio per weather/time.
7. Polish: WGSL filter for WebGPU, mobile touch (long-press to move), 60 fps check, simple view toggle.
