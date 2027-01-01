# KanaCraft · landing page

Our workshop as a small pixel room: a kos room in the middle of the city. Visitors walk around, look at what is on the shelf, and find Sakuin and the contact note. No login, no backend.

## Files

- `index.html`: page, meta tags, simple view (also what search engines and screen readers read)
- `css/style.css`: page chrome, panels, chips, mobile layout
- `js/i18n.js`: all copy in English (`en`) and Bahasa Indonesia (`id`)
- `js/ui.js`: language switch, simple view, panels, chips
- `js/game.js`: the room, drawn in code on a 320×192 canvas (no image files). Characters are drawn into small sprites and outlined; night lighting is a multiply light map.

## Deploy

Static files. Upload the folder as is to any web server; `index.html` is the entry.
Fonts load from Google Fonts (Inter, Pixelify Sans, Kaushan Script).

## Behaviour

- Desktop: WASD / arrow keys to walk, E (or Enter / Space) to look at the nearest thing, or click anything.
- Phone: tap to walk, tap things to look. The camera follows the visitor on narrow screens.
- The maker at the desk runs a routine: coding → coffee / note board / plant / bookshelf → coding.
- The window follows the visitor's local time: day (sunbeam, dust, birds), dusk, night (city lights, string lights, lamp and monitor glow). Preview any of them with `?time=day|dusk|night`.
- Language: auto from the browser (`id` → Bahasa Indonesia), switch with the EN/ID button, or `?lang=en|id`. Choice is remembered.
- Simple view: button in the header or `?view=simple`. Shown automatically when JavaScript is off.
- `prefers-reduced-motion`: the maker stays at the desk, no clouds or floating effects.

## Editing copy

All text lives in `js/i18n.js`. Keep both languages in step.
