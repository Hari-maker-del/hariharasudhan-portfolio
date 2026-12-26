# Hariharasudhan P | Portfolio

A walk through a dark data centre. My name and portrait form on a wall of 120 turning metal blades, the wall parts, and projects open up along the corridor. In the control room a steel gate locks at a risky command until the visitor approves or skips it.

Live: https://hariharasudhan-portfolio-eight.vercel.app

```bash
npm install
npm run dev        # local development
npm run build      # build to dist/
npm test           # unit tests
npm run test:e2e   # browser tests (run build first)
```

| Where | What |
|---|---|
| `index.html` | **All text, facts and links. Edit this to update the site.** |
| `src/main.js` | Chooses 3D or the still page, and the menu |
| `src/scene.js` | Blade wall, corridor, camera and scrolling |
| `src/farm.js` | The farm room: a sample farm, for illustration |
| `src/room.js` | The control room |
| `src/campus.js`, `src/requests.js` | The CampusOS help desk and its sample questions |
| `src/resume.js` | The resume viewer |
| `scripts/resume.py` | Builds the resume PDF and its preview. **Edit this to update the resume.** |
| `src/roof.js` | The rooftop at dusk behind Contact; an imagined view |
| `src/gallery.js`, `src/notices.js`, `src/board.js` | The Noticeboard gallery, its sample notices and the filter |
| `src/demo.js`, `src/runbook.ts` | The Approve / Skip demo. No command is ever run |

Stack: Vite, JavaScript, Three.js.

Visitors get the still page, with the same content, when they prefer reduced motion, have no graphics chip, or when 3D still stutters at its lowest quality. Add `?view=2d` or `?view=3d` to choose.

Fonts: Hanken Grotesk and Anek Tamil, both under the SIL Open Font License (see `public/fonts`).
