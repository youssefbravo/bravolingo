# Bravolingo

My personal German teacher as a phone app, A1 to B2: 85 course lessons and a bank of about
6,500 words. The interface is in English. A1 to B1 follow the topic order of
*Menschen*, B2 follows *Sicher!*.
All lessons are original.

- **Home:** today's plan, one big button for the next step
- **Course:** picture units, from the rule to the test. Every lesson is a full course
  lesson with 14 steps or so: all topic words in packs, a conversation to listen to, a
  text to read, questions you answer about yourself and a talk at the end
- **Grammar:** 85 guided lessons. One idea at a time, examples, a quick check, then
  the rules to say from memory
- **Talk:** spoken or typed sessions with an AI partner that corrects you and tells
  you at the end if you were okay. Needs your own Claude API key
- **Words in three rounds:** meet, remember, use, plus spaced reviews. From round
  two, "I memorized this" takes a word out, with one check 30 days later
- **Recorded German voice** where a recording exists, the phone's voice elsewhere
- Tap any German word for its meaning, gender, forms and examples

**Live:** https://youssefbravo.github.io/bravolingo/

## Develop

```bash
npm install
npm run dev      # http://localhost:5173/bravolingo/
npm test         # answer checker, session builder, game rules, screens, AI talk
npm run build
```

Pushing to `main` runs the tests, builds and deploys to GitHub Pages.

## Keys

There is no server. The Claude key and the optional Azure or ElevenLabs voice key are
entered in Settings, stay in that browser's storage, are left out of backups, and are
sent only to the service they belong to. Use a key with a spending limit.

## Editing content

- Grammar lessons: edit `content-src/lessons/*.txt`, then `npm run lessons`
- Units: edit `content-src/units/*.txt`, then `npm run units`
- Full lessons: edit `content-src/deep/*.txt`, then `npm run deep` (format at the top of
  `scripts/build-deep.mjs`; it says what a lesson is still missing)
- Words: edit `content-src/words/*.txt`, then `npm run words -- <folder>`, where the
  folder holds `deu.txt` and `de_50k.txt` from the sources below
- Run `npm test`: it sends every word, unit and lesson through every exercise

## Recording the voice

Needs an NVIDIA card and a Python environment with `chatterbox-tts` and Whisper.

```bash
node scripts/voice/texts.mjs texts.json          # every German text, in learning order
python scripts/voice/record.py                   # keeps only takes Whisper hears correctly
node scripts/voice/pack.mjs texts.json clips     # bundles in public/audio
```

`record.py` can be stopped and started again. For the full set use `scripts/voice/run.sh`, which
restarts it every 25 minutes (it slowly fills the memory); `retry.py` gives rejected texts a second chance.

## Layout

- `src/content/` units, grammar lessons, word bank (generated JSON), daily tips
- `src/engine/` exercises, answer checker, memory engine (`words.ts`), word forms
- `src/ai/` talk partner, keys, live voice
- `src/state/` progress in localStorage (versioned) and the game rules
- `src/audio/` recordings, text-to-speech, speech recognition, sounds
- `src/ui/` React components

## Credits

- Most word examples: [Tatoeba](https://tatoeba.org) contributors via
  [manythings.org/anki](https://www.manythings.org/anki/), CC BY 2.0
- Word frequencies: [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0
- Recorded voice: AI-generated with [Chatterbox](https://github.com/resemble-ai/chatterbox) (MIT)
