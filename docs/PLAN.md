# KanaCraft room · plan

Concept: our workshop is a kos room in the middle of the city, drawn as an isometric pixel-art room. Visitors look around, open what is on the shelf (Sakuin, about, contact) as a small walking avatar. The room layout is ours and fixed; visitors do not edit it. The maker at the desk runs a daily routine.
Adapted from the island brief: same rendering and sprite generation rules only (no island editing); the island terrain, ocean, terraces and seasons outdoors are replaced by the room, its window view and weather outside the window.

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
2. **Visitors (done):**
   - Visitor avatar drops in by the door. Walk with arrow keys/WASD or click/tap the floor (BFS path).
   - Click/tap anything (Sakuin shelf, desk, poster, note board, window, door, bed, bookshelf, plant, the maker): the avatar walks there, faces it, and its panel opens. Standing next to something shows "E · Look". EN/ID.
   - Discoverability: SAKUIN name plate over the shelf; a bobbing sparkle until the visitor has opened it once (localStorage); mint rim on anything the pointer is over or the visitor stands next to.
   - Quick buttons: See Sakuin, Say hi (walks to the shelf / note board).
   - The maker codes, wanders to shelf/plant/window/board, codes again.
   - Generated lo-fi loop (electric-piano chords, bass, swung drums, vinyl crackle, tape wobble; no samples) and soft keyboard ticks, muted until turned on. Screenshot. Wheel zoom, drag pan.
2b. **Story page (done):** text column (EN/ID, real HTML for search and screen readers) beside a sticky room. The section in the middle of the reading area sets `focus`; the camera zooms one step and frames that object (desk, Sakuin shelf, bookshelf, note board). Mobile: room on top (58vh), text below. Room auto-fits its integer zoom. WASD anywhere, arrow keys when the room has focus; no wheel zoom (page scrolls).
   - Around the room: dithered sky per time with drifting clouds and birds by day, moon, stars and a blinking plane at night; an isometric city around our block (towers on a street grid in the same view, apartment, office-glass and older blocks, rooftop kit, lit windows in the light map with our block masked out; further back = lower so the sky stays open; sizes snapped to the tile grid, roof tops and floor lines share our block's floor module so they line up) and a distant isometric skyline strip; the apartment block under our room (white floor slabs, concrete columns, full-height glazing, glass balconies with plants; lit windows also feed the light map). Window view: city and the odd train. Story focus pans without zooming so the room stays whole; walking zooms in one step.
   - Text column: cream and navy, DotGothic16 for headings and UI labels, Zen Kaku Gothic New for body; each section shows a pixel sprite from the room; sections fade in on scroll (off with reduced motion). The wall poster is the KanaCraft mark rasterised from its SVG path (src/game/mark.ts).
   - Camera: walking (WASD or click) makes it follow the visitor; scrolling the page hands it back to the story.
   - Shelf section lists projects as cards that link to each project's own page; no per-project contact details here.
   - Story sections: what we do, Sakuin features, how we work, about this room (controls), contact; pixel icons, chips, header with EN/ID.
   - Collision: people do not walk through each other (wait, then re-route around); items are depth-sorted topologically so people draw behind/in front correctly.
3. Depth sort debug overlay; split slices for long furniture if a sort bug shows up.
4. Living room: curtains and plant in wind from an open window, rain/snow outside, birds on the sill, dust in the sunbeam, coffee steam, cat routine.
5. More things to look at (new projects on the shelf as they ship).
6. Weather + season grading, audio per weather/time.
7. Polish: WGSL filter for WebGPU, mobile touch (long-press to move), 60 fps check, simple view toggle.
