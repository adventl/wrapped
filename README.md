# Wrapped story generator

A browser-only app that turns numbers you type in into an animated, Wrapped-style
Instagram story. Everything runs on your device; there is no backend.

- Cards made of elements (Text for now; Image and Icon next) that you add, reorder,
  drag on the preview and configure one by one. Each card has its own gradient background.
- Templates (Blank, Metric, Ranking) that fill a new card with a ready-made layout and look.
- Text in seven fonts: Maplestory, Figtree, Archivo, Inter, Poppins, Bebas Neue and
  Playfair Display, all bundled and loaded only when used.
- Emoji drawn with the bundled [Twemoji](https://github.com/jdecked/twemoji) font, so they
  look the same on every device (graphics © Twitter and contributors, CC-BY 4.0).
- iPhone HEIC/HEIF photos, converted to JPEG on import. Browsers other than Safari use
  [heic-to](https://github.com/hoppergee/heic-to) ([libheif](https://github.com/strukturag/libheif),
  LGPL-3.0), downloaded only the first time a HEIC photo is picked.
- A story editor with drag-to-reorder, undo and redo, autosave in the browser, and
  `.wrapped` project files (a ZIP of `project.json` plus `assets/`).
- Music from your own audio file, mixed into MP4 exports.
- Exports: the story or one slide as MP4 (H.264 + AAC through WebCodecs), every slide as
  a ZIP of MP4s, one slide as GIF, or one frame as PNG. On phones, a share button can
  save the file to Photos.

Coming next: Image and Icon elements, text animations, and keyframes.

## Run it

Needs Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev      # open the URL it prints
npm test         # unit tests
npm run build    # static files in dist/
```

## How it fits together

- `src/model/` – the project schema (Zod), the fonts, the card templates, the sample story.
- `src/render/renderFrame.ts` – `renderFrame(ctx, project, t)` draws any moment
  of the story. The preview and every export call the same function, so files match
  the preview exactly.
- `src/render/elements.ts` – draws a card's elements.
- `src/render/timeline.ts` – where each card starts and ends.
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
