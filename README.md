# fede.love

The whole site is one text file. Its source code draws the star, the writing runs around it, and a seismometer on the Matterhorn moves it.

## Writing

- **A note:** add a line to `content/notes.md`, like `- Your sentence. | 2026-12`. At most 160 letters. Each note is a ring around the star.
- **A book:** add a line to `content/reads.md`, like `- The title | reading`.

Pushing to `main` publishes the site.

## Development

```
npm install
npm run build
npx vite preview
```

`site/build.mjs` squeezes `site/body.js` and the writing into `dist/index.html`. The other parts are in `docs/motion.md` and `docs/matterhorn-signal.md`.
