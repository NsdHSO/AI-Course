# AI Course Hub

> **Attribution — please read first**
>
> The course content in this repository (the lecture HTML pages and the PDF
> decks) is **not mine**. It was created by the best teacher I have ever had,
> whose lectures shaped how thousands of students understand neural networks,
> backpropagation, optimizers, bias–variance, deep learning and convolutions.
> All credit for the teaching, the ideas, the writing and the materials belongs
> to them. This repository simply preserves and serves that work honestly,
> in the form it was authored, with a small Astro hub wrapped around it.
> Thank you, Professor — this is your classroom, not mine.
>
> Content license: GPLv3 (see `LICENSE`). Materials source:
> [NsdHSO/AI-Course](https://github.com/NsdHSO/AI-Course).

A fancy Astro server around the `AI-Course` corpus: six interactive lectures
(neural networks → convolutions), 16 canonical editions in six languages, plus the
original Romanian course PDFs.

The lectures themselves are self-contained, hand-authored HTML pages with their own
navigation, themes, KaTeX and canvas experiments. This project does **not** rewrite
them — it catalogs every edition at build time and serves the originals inside a
polished reader shell.

## Run it

```bash
npm install
npm run dev      # syncs materials + starts the dev server on :4321
npm run build    # static build into dist/
npm run preview  # preview the production build
npm start        # alias for dev
```

The dev server binds to all interfaces (`server.host: true` in `astro.config.mjs`), so
you can also open it from another device on the LAN.

> If port 4321 is busy, Astro automatically picks the next free port.

## Routes

| Route | What it is |
| --- | --- |
| `/` | Landing page: hero, filters, lecture catalog, PDF slides, about |
| `/read/<slug>` | Reader shell around one lecture edition (e.g. `/read/course-seminar-lab-10-cnn-en`) |
| `/materials/<file>` | The original HTML/PDF assets, served untouched |

Extras: `⌘K` / `Ctrl+K` command palette, language filter, continue-reading memory,
fullscreen (`F`), raw file (`R`) and back (`B`) shortcuts inside the reader.

## How it works

```
AI-Course/                 source corpus (separate git repo, GPLv3)
scripts/sync-materials.mjs copies *.html + *.pdf → public/materials/,
                           scans metadata → src/data/catalog.json
src/data/catalog.json      generated catalog (gitignored)
src/lib/catalog.ts         typed accessors, slug/href helpers, lecture grouping
src/components/            Nav, LectureCard, CommandPalette, NeuralCanvas
src/pages/                 index, read/[slug], 404
src/styles/global.css      design system (dark, aurora, glass cards)
```

`npm run dev` and `npm run build` run the sync step first. New `.html` or `.pdf`
files dropped into `AI-Course/` appear in the catalog on the next run. A file named
with an `-0N.html` suffix (`…-05.html`) is treated as an alternate edition of the
same lecture/language and grouped under the canonical file in the reader.

### Metadata extracted per lecture

Language, lecture number (`data-n` or filename), design generation (`classic` vs
`studio` tabs), title, hero headline, lead paragraph, part labels, word count /
reading time, widget count (`data-w` mounts + canvases + inputs), KaTeX presence.

## Stack

- Astro 5 (static output, zero client framework)
- Vanilla JS islands for filters, palette, count-up, canvas constellation
- Local fonts loaded from Google Fonts (Inter, Space Grotesk, JetBrains Mono)
- No tracking, no external services beyond the font CDN

## License & credits

Course materials (lectures + PDFs): **not mine** — created by the best teacher I
have ever had, licensed GPLv3. See the attribution note at the top of this file.
Hub code (Astro wrapper): same spirit — do what you want, keep the attribution.
