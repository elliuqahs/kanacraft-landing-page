# KanaCraft · landing page

Our workshop as an isometric pixel-art room. Next.js 16 + PixiJS v8. All art is generated in code at boot.

```
npm install
npm run dev      # http://localhost:3000, sprite sheet at /dev/sprites (dev only)
npm run build    # static export to out/
```

## Deploy (kanacraft.com)

`npm run build` writes a static site to `out/`. Upload the contents of `out/` to the web root. No Node server needed.
`/dev/sprites` is left out of production builds (`page.dev.tsx`).

Docs: `docs/STYLE.md` (pixel rules) and `docs/PLAN.md` (architecture and phases).
