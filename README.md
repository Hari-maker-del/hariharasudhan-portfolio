# Hariharasudhan P | Portfolio

A 3D portfolio built on one idea: a **kolam**, the pattern drawn at the doorstep of Tamil homes. A single unbroken line of light runs through space, each project is a small world inside one of its loops, and at the end the camera rises to show the whole drawing.

Live: https://hariharasudhan-portfolio-eight.vercel.app

## Run it

```bash
npm install
npm run dev        # local development
npm run build      # type check, build and prerender to dist/
npm test           # unit tests
npm run test:e2e   # browser tests (run build first)
```

## How it is put together

| Where | What |
|---|---|
| `src/content.ts` | **Every fact, link and colour. Edit this to update the site.** |
| `src/App.tsx`, `src/styles.css` | The page: real HTML text above the 3D |
| `src/Art.tsx` | The 2D drawings |
| `src/kolam.ts` | The line's formula |
| `src/three/Stage.tsx` | Camera, scroll, light and world loading |
| `src/three/worlds/` | One file per world, loaded only when it is near |
| `scripts/trace_name.py` | Traces the name from Anek Tamil and Anek Latin |

Stack: Vite, React, TypeScript, Three.js, React Three Fiber, drei, GSAP ScrollTrigger.

## 3D and 2D

The text is prerendered, so it shows before any JavaScript runs. The 3D loads afterwards. Visitors get the designed 2D version when they prefer reduced motion, have no WebGL or graphics chip, or when 3D still stutters at the lowest quality. Add `?view=2d` or `?view=3d` to the address to choose.

## Adding a project screenshot

Save `name-480.webp` (480x300) and `name-960.webp` (960x600) in `public/shots`, then add `shot: { src: 'name', alt: '...' }` to the project in `src/content.ts`.

Fonts: Anek by EkType, SIL Open Font License (`public/fonts/OFL.txt`).
