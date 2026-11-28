# Gowtham D — AI Engineer Portfolio

A light, story-driven portfolio built with **Next.js (App Router) + React + plain CSS**:
- 🤖 A drone-bot **guide agent** flies freely across the page on a curved path (with a trail), lands beside each chapter, scans it with a beam and narrates it with a live "tool-call" trace
- 💻 Mission frames that *open* like a laptop lid when the agent arrives, then split into floating 3D layers as you scroll
- 🪟 Scroll parallax everywhere: layered hero, drifting chapter numerals, a three-column certificate wall, self-drawing circuit dividers
- 🌐 Interactive 3D neural-network hero (canvas, zero 3D dependencies) with mouse parallax
- 🧭 One scroll story — Origin → four Missions (problem · approach · result) → Field work → Awards → Toolkit → Contact
- 🧪 Project modals with interactive lab playgrounds
- 📊 JSON-driven content — everything lives in `data/portfolio.json`

---

## Project Structure

```
AI_Portfolio/
├── app/
│   ├── layout.js              # Root layout (fonts, nav, footer, scroll-reveal observer)
│   ├── page.js                # Story home — every chapter has data-say / data-trace for the guide
│   ├── projects/page.js       # Work archive (all projects, filterable)
│   ├── contact/page.js        # Contact channels & mailto form
│   ├── not-found.js           # Branded 404
│   ├── icon.svg               # Favicon (bot-face mark)
│   ├── globals.css            # Design system (tokens, base components)
│   ├── story.css              # Story chapters, missions, guide agent + bot animations
│   ├── fx.css                 # Parallax, 3D stages, flight trail, certificate wall, circuits
│   └── api/                   # JSON endpoints
├── components/
│   ├── Guide.js               # Guide: free flight (desktop) / docked (mobile), narration, scan beam
│   ├── ScrollFX.js            # One rAF loop: sets --p on [data-fx] and parallax on [data-speed]
│   ├── GuideBot.js            # The drone-bot character (SVG, moods: idle / fly / talk / scan)
│   ├── Icons.js               # Line-icon set (no emojis anywhere)
│   ├── Logo.js                # Bot-face mark + wordmark
│   ├── NeuralSphere.js        # Interactive 3D canvas globe
│   ├── Toolkit.js             # Grouped skills with logos
│   ├── ProjectCard.js         # Project card + fallback cover
│   ├── ProjectModal.js        # Project modal + lab playgrounds
│   ├── CertificateModal.js · Tilt.js · Counter.js · RevealObserver.js · Nav.js · Footer.js
├── data/portfolio.json        # ← SINGLE SOURCE OF TRUTH
└── public/static/assets/images/
```

### Editing the story
- **Missions** are projects with `"mission": 1-4` plus `problem`, `approach`, `result` and an `architecture` string (steps separated by `→`).
- **Awards** with a `project_id` are pinned to that project's mission; the rest appear under *Awards & recognition*. `"hidden": true` hides one.
- **The guide's lines** are the `data-say` / `data-trace` attributes on each chapter in `app/page.js`; `data-target` is what it flies to and `data-wp` (`l`, `r`, `tl`, `tr`) is which side it lands on.
- **Award images:** cards use `coverImage` (or `image`) as the thumbnail; clicking opens `certificateImage` (or `image`).

---

## Quick Start

```bash
npm install
npm run dev        # http://localhost:3000
```

> **Tip:** don't run `npm run build` while `npm run dev` is running — both write to `.next` and the dev
> server will crash with `Cannot find module './NNN.js'`. To test a production build alongside dev, use a
> separate output folder: `NEXT_DIST_DIR=.next-verify npm run build`.
> If the dev server ever shows that error, stop it, delete the `.next` folder and start it again.

---

## Adding New Projects

**All content lives in `data/portfolio.json`.** Add an object to `projects`:

```json
{
  "id": "my-new-project",
  "title": "My New Project",
  "subtitle": "What it does in one line",
  "year": 2026,
  "category": "Agentic AI",
  "tags": ["LangGraph", "FastAPI"],
  "description": "Full description here...",
  "impact": "What problem it solves",
  "tech_stack": ["Python", "Next.js"],
  "architecture": "Step A → Step B → Step C",
  "github": "https://github.com/gowtham-dd/my-project",
  "demo": null,
  "image": "/static/assets/images/my-project.webp"
}
```

- `architecture` (steps separated by `→`) renders as a pipeline.
- No `image`? A gradient cover is generated from `category` and `title`.
- Categories: `Agentic AI`, `Generative AI`, `Computer Vision`, `NLP + Security`, `ML & DL`.
- Only set `demo` to a URL that is live — a dead demo link hurts more than none.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/portfolio` | Full portfolio JSON |
| GET | `/api/projects` | All projects |
| GET | `/api/projects/[id]` | Single project |
| GET | `/api/hackathons` | Hackathons |
| GET | `/api/experience` | Experience/roles |
| GET | `/api/github/stats` | Live GitHub stats |
| GET | `/api/github/repos` | Live GitHub repos |

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 14 (App Router) + React 18 |
| Styling | Plain CSS design system (Inter, Inter Tight, Instrument Serif, JetBrains Mono) |
| 3D / motion | Canvas 2D + CSS transforms — no extra libraries |
| Hosting | Vercel |
