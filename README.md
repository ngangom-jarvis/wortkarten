# wortkarten
German vocabulary flashcards for a Grade 2 learner

## Development
- Open `index.html` via a static server (e.g. `python3 -m http.server`).
- Run tests: `npm test`
- Starter words: `data/words.json`

## Offline / deployment
- Served from a sub-path (GitHub Pages `/wortkarten/`): all URLs are relative.
- `sw.js` precaches all files. When you change any file, bump `VERSION` in `sw.js` and add new files to `FILES` (a test checks the list).
- Parents add words via the small "Eltern" link: one line per word, `der Hund; Der Hund bellt laut.`
