# Bravolingo

My personal German app: bite-size lessons on a Berlin U-Bahn map, following the
course book *Menschen* (A1.1, Lektion 1–3 so far). Real grammar cards, speaking
drills scored word by word, and "Echt Deutsch": textbook German vs what people
actually say. All content is original.

**Live:** https://youssefbravo.github.io/bravolingo/

## Develop

```bash
npm install
npm run dev      # http://localhost:5173/bravolingo/
npm test         # answer checker, session builder, game rules, render tests
npm run build
```

Pushing to `main` runs the tests, builds and deploys to GitHub Pages.

## Adding a Lektion

Content is data, the engine never changes:

1. Create `src/content/l4.ts` exporting a `Lektion` (see `src/content/types.ts`).
2. Import it in `src/content/index.ts` and add it to `lektionen`.
3. Remove its entry from `src/content/later.ts`.

`scripts/convert-content.cjs` converts a `content.js` file in the old
`window.COURSE` format into these modules without changing any wording.

## Layout

- `src/content/` course data (one file per Lektion)
- `src/engine/` answer checker, session builder, exercise types
- `src/state/` progress in localStorage (versioned) and the game rules
- `src/audio/` text-to-speech and speech recognition
- `src/ui/` React components
