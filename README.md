# Wrapped story generator

A browser-only app that turns numbers you type in into an animated, Wrapped-style
Instagram story. Everything runs on your device; there is no backend.

It covers spec v1 (milestones 1 to 5):

- Metric and Ranking slides (numbered list, bar chart or image grid), an optional intro
  and outro, and images from your device.
- Three themes: Bold gradients, Minimal dark and Insta colors.
- A story editor with drag-to-reorder, undo and redo, autosave in the browser, and
  `.wrapped` project files (a ZIP of `project.json` plus `assets/`).
- Music from your own audio file, mixed into MP4 exports.
- Exports: the story or one slide as MP4 (H.264 + AAC through WebCodecs), every slide as
  a ZIP of MP4s, one slide as GIF, or one frame as PNG. On phones, a share button can
  save the file to Photos.

Not built yet: the Animation slide type, Instagram data import, and the ffmpeg.wasm
fallback for browsers without WebCodecs H.264.

## Run it

Needs Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev      # open the URL it prints
npm test         # unit tests
npm run build    # static files in dist/
```

## How it fits together

- `src/model/` – the project schema (Zod), migrations between schema versions, value
  formatting, the sample story.
- `src/render/renderFrame.ts` – `renderFrame(ctx, project, theme, t)` draws any moment
  of the story. The preview and every export call the same function, so files match
  the preview exactly.
- `src/slides/` – one module per slide type (fields, defaults, draw). A new type is a
  new module registered in `registry.ts`.
- `src/render/timeline.ts` – the story as segments: intro, slides, outro.
- `src/themes/` – each `*.json` file is a theme, validated against `schema.ts` at build time.
- `src/assets/` – images and audio, stored as blobs by id in IndexedDB.
- `src/audio/` – decoding and mixing music (start offset, volume, fades, loop).
- `src/export/` – exporters: MP4 (Mediabunny), GIF (gifenc), ZIP, PNG. The encoders load
  only when an export starts.
- `src/persist/` – autosave and the `.wrapped` project file.
- `src/ui/` – the editor, preview and export panel.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and
publishes the site to https://adventl.github.io/wrapped/.

One-time setup: in the repo's Settings → Pages, set Source to **GitHub Actions**.
