# ramigb.com (2027)

A static [Astro](https://astro.build) site. Node 24, see `.nvmrc`.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # into dist/
```

## Where things live

| Change this | here |
| --- | --- |
| Blog posts | `content/posts/<slug>/index.md`, served at `/blog/<slug>/` |
| The Lab (creations) | `content/lab/*.md`: `order`, `name`, `line`, optional `embed` URL; the body is the text shown when it opens |
| The Studio | `content/studio.md` (plain markdown) |
| Changelog | `content/changelog/*.md`: `date`; the body is the entry. The newest entry is also the "Now playing" line |
| Cover art | `public/scene.js` (128px canvas, shown at 3x) |
| Look | `src/styles/site.css` |
| Page layout | `src/pages/index.astro`, `src/pages/blog/[slug].astro` |

Fields are checked at build time (`src/content.config.ts`); a bad field fails the build.

Post front matter:

```md
---
title: How I Use AI
summary: One or two sentences (max 220 chars).
published: 2026-11-08
category: applied-ai   # applied-ai | engineering | leadership | product
draft: true            # optional: shows in npm run dev only
---
```

Also built: `/blog/rss.xml`, `/sitemap-index.xml`, a 404 page, and redirects from the previous site's routes (`/projects`, `/blog`, ...) in `astro.config.mjs`. The CV lives as static files in `public/pages/`. `public/og.png` is the link-preview picture.

## Deploy

`.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages on push to `main`. `public/CNAME` is `ramigb.com`.

`mockup/` is the original one-file design, kept for comparison.

Fonts: Barlow, Doto and VT323, SIL Open Font License (`public/fonts/`).
