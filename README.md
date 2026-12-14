# Wrapped story generator

A browser-only app that turns numbers you type in into an animated, Wrapped-style
Instagram story. Everything runs on your device; there is no backend.

This is milestone 1 (skeleton) of the spec: data model, renderer core, one theme
(Bold gradients), the Metric slide with manual entry, live preview, and PNG export.

## Run it

Needs Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev      # open the URL it prints
npm test         # unit tests
npm run build    # static files in dist/
```

## How it fits together

- `src/model/` – the project schema (Zod), value formatting, the sample story.
- `src/render/renderFrame.ts` – `renderFrame(ctx, project, theme, t)` draws any moment
  of the story. The preview and every export call the same function, so files match
  the preview exactly.
- `src/slides/` – one module per slide type (fields, defaults, draw). A new type is a
  new module registered in `registry.ts`.
- `src/themes/` – each `*.json` file is a theme, validated against `schema.ts` at build time.
- `src/export/` – exporters (PNG for now).
- `src/ui/` – the editor and preview.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and
publishes the site to https://adventl.github.io/wrapped/.

One-time setup: in the repo's Settings → Pages, set Source to **GitHub Actions**.
