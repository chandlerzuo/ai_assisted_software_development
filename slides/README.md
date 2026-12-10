# Slides

Lecture decks for every module, built with [reveal.js](https://revealjs.com) and the course's animation library.

- **Open [`index.html`](index.html)** in a browser. Everything works offline from `file://`, so no server or build step is needed.
- One deck per module: `NN-slug/index.html`.
- Animated visualizations (sorting, code tracing, graphs, protocols, memory, plots, terminal demos) are created with [`shared/viz.js`](shared/viz.js).
- Writing or editing a deck: see [AUTHORING.md](AUTHORING.md).
- Checking decks for errors and overflow: `cd tools && npm install && node check.mjs`.

Third-party code in `vendor/`: reveal.js 5.2.1 (MIT) and KaTeX 0.16 (MIT); their licenses are included.
