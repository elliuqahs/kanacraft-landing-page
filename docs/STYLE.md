# KanaCraft room · pixel style

Source of truth for every sprite generator. If a sprite breaks a rule here, fix the sprite, not the rule.

## View
- 2:1 isometric. 1 tile = 16 world units = a 32×16 px diamond. `iso(x, y, z) = [x − y, (x + y) / 2 − z]`.
- The room is 10 × 8 tiles with two back walls (72 units high): back-right wall on plane y = 0 (window), back-left wall on plane x = 0 (door).
- 1 texel = 1 art pixel. Shown at integer zoom 2×–5× only.

## Palette (`src/game/palette.ts`)
Material ramps, dark → light, hue-shifted (shadows lean blue/purple, highlights warm):
ink, wood (floor), oak (furniture frames), plaster, paper, red, honey, leaf, metal, skin, hair, mint (Sakuin), cat, city, sky, dusk, glow.
Generators only write palette indices. Index 0 is transparent.

## Light
- One sun from the top-left.
- Iso faces: top = light step, left face = mid step, right face = dark step (`rf(ramp, top, left, right)`).
- Night and dusk: the grade filter darkens and tints; light sources (lamp, monitors, Sakuin pedestal, string lights, sunbeam) come from a smooth light map that the filter adds back before dithering to the palette.

## Outline, clusters, dither
- Selective outline (`Pix.selout`): a darker step of the neighbour's own ramp; one step darker on the sun side (top/left), two steps on the shade side. Never pure black.
- Clusters, not noise: `Pix.cleanup` removes orphan pixels. Textures are made of runs (planks, spines, stripes), not random speckle.
- No pillow shading. Shade by face or by the clump's own normal.
- Dither only for gradients or texture (sky, glow, drop shadows). 4×4 Bayer, same formula on CPU (`pix.ts`) and GPU (`filter.ts`).
- Every object: dithered drop shadow toward the bottom-right (`Pix.shadow`) and an outline contact line at the floor.

## Do / don't
- Do: build furniture from iso boxes; paint detail on faces (drawer seams, book spines, screens) in face space so it follows the 2:1 lines.
- Do: leaves as several overlapping clumps, each shaded by its own normal, with a few stray edge pixels.
- Don't: rotate or fractionally scale sprites at runtime. Motion is pre-baked frames or whole-pixel offsets.
- Don't: smooth gradients or blur in visible art. (The light map is smooth on purpose; it never reaches the screen without the palette dither.)
- Don't: off-palette colours in generators.
