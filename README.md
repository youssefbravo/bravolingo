# Bravolingo

My personal German app, A1 to B2: 62 units on a Berlin U-Bahn map and a bank of
about 6,500 words. A1 follows the topic order of *Menschen*. All lessons are
original.

- **Heute:** a daily plan (review, new words, next station, speaking, listening)
- **Words in three rounds:** meet, recall, use. Every word also comes back in
  spaced reviews, with a different exercise each time. From the second meeting on,
  "I memorized this" takes a word out, with one check 30 days later.
- **Tap any German word** for its meaning, gender, forms and examples
- **Hands-free player:** listen, recall, or echo
- der / die / das trainer, speaking drills, Echt Deutsch, a grammar card per unit

**Live:** https://youssefbravo.github.io/bravolingo/

## Develop

```bash
npm install
npm run dev      # http://localhost:5173/bravolingo/
npm test         # answer checker, session builder, game rules, render tests
npm run build
```

Pushing to `main` runs the tests, builds and deploys to GitHub Pages.

## Editing content

- Units: edit `content-src/units/*.txt`, then `npm run units`. The format is
  described in `scripts/build-units.mjs`, which stops on mistakes.
- Words: edit `content-src/words/*.txt`, then `npm run words -- <folder>`, where the
  folder holds `deu.txt` and `de_50k.txt` from the sources below.
- Run `npm test`: it sends every word and unit through every exercise.

## Layout

- `src/content/` units, word bank (generated JSON), daily tips
- `src/engine/` exercises, answer checker, memory engine (`words.ts`), word forms
- `src/state/` progress in localStorage (versioned) and the game rules
- `src/audio/` text-to-speech, speech recognition, sounds
- `src/ui/` React components

## Credits

- Most word examples: [Tatoeba](https://tatoeba.org) contributors via
  [manythings.org/anki](https://www.manythings.org/anki/), CC BY 2.0
- Word frequencies: [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0
