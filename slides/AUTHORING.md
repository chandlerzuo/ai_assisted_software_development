# Authoring Slide Decks

Each module has a deck at `slides/NN-slug/index.html`: plain HTML using [reveal.js](https://revealjs.com) (vendored in `slides/vendor/`, so no network or build step is needed) and the course's animation library `shared/viz.js`.

**The reference deck is [`08-algorithms-in-practice/index.html`](08-algorithms-in-practice/index.html).** Copy its boilerplate and match its quality bar.

## Quality bar

- **45–65 slides** per module, covering the module README's core concepts in more depth than the README, not less. Add worked examples, numbers, and edge cases the README only mentions.
- **At least 12 animated or interactive visualizations** per deck, using `Viz.*` components. Abstract ideas (state changing over time, data moving between components, algorithms, protocols, interleavings) should be animated, not described.
- **Concrete demos with real input and output.** When a slide shows what a command, compiler, or program produces, capture the output by actually running it (in a scratch directory outside the repo), and say so in the speaker notes. If something can't be run locally, label it as *illustrative*.
- **Every module section of the README is represented:** why it matters, objectives, core concepts, what we skip, how AI gets it wrong (`.callout.ai`), labs preview (`.callout.lab`), review checklist (`.callout.review`), a check-your-understanding slide (`.callout.q`) with answers revealed by fragments, and key takeaways.
- **Speaker notes** (`<aside class="notes">`) on every content slide that isn't self-explanatory: what to say, what to click, what to emphasize. Press `S` to open the speaker view.
- **One idea per slide.** At most about 6 bullets. Prefer a visualization plus one sentence over a wall of text.
- **Nothing overflows** the 1280×720 canvas. `tools/check.mjs` enforces this.
- Facts must be correct. Visualizations are generated from real logic where possible (as in deck 08's binary search and DP frames) rather than hand-typed, so they can't drift from the code they illustrate.

## Boilerplate

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>NN · Module title</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="../vendor/reveal/reset.css">
<link rel="stylesheet" href="../vendor/reveal/reveal.css">
<link rel="stylesheet" href="../vendor/reveal/plugin/highlight/monokai.css">
<link rel="stylesheet" href="../shared/theme.css">
<link rel="stylesheet" href="../shared/viz.css">
</head>
<body data-footer="Module NN · Module title">
<div class="reveal"><div class="slides">
  <section class="title-slide">…</section>
  <section> <h2>…</h2> <div id="my-viz"></div> <aside class="notes">…</aside> </section>
</div></div>
<script src="../vendor/reveal/reveal.js"></script>
<script src="../vendor/reveal/plugin/highlight/highlight.js"></script>
<script src="../vendor/reveal/plugin/notes/notes.js"></script>
<script src="../vendor/reveal/plugin/math/math.js"></script>
<script src="../vendor/reveal/plugin/zoom/zoom.js"></script>
<script src="../shared/viz.js"></script>
<script src="../shared/deck.js"></script>
<script>
Deck.ready(() => {
  Viz.bars('#my-viz', { algorithm: 'merge', n: 16 });
});
</script>
</body>
</html>
```

Always create visualizations inside `Deck.ready(...)`, which runs after reveal.js and its highlight plugin have loaded.

## Slide building blocks (theme.css)

| Class | Use |
|---|---|
| `section.title-slide` with `.kicker`, `h1`, `.subtitle`, `.meta` | First slide |
| `section.section-slide` with `h2`, `p` | Section dividers |
| `.cols`, `.cols.c3`, `.cols.w60`, `.cols.w40`, `.cols.middle` | Two or three columns |
| `.card` | Grey box with an `h4` heading |
| `.callout` + `.warn` / `.bad` / `.ok` / `.ai` / `.review` / `.lab` / `.q` | Callouts. `.ai`, `.review`, `.lab`, and `.q` add their own heading. |
| `.pipeline > div` (add `.on` to highlight) | Row of boxes with arrows: compiler stages, CI stages, request path |
| `.tag` + `.blue` / `.green` / `.red` / `.amber` / `.purple` | Small label chips, e.g. legends |
| `ul.checks`, `ul.crosses` | ✓ / ✕ lists |
| `.smaller`, `.tiny`, `.muted`, `.center`, `.hl`, `.good`, `.bad` | Text sizing and emphasis |
| `.fragment` (reveal.js) | Reveal step by step; `data-fragment-index` to group |
| `<pre><code class="language-python" data-trim data-line-numbers="1|2-3">` | Code with step-through line highlighting |
| `$…$` and `$$…$$` | Math (KaTeX). Because two `$` in one paragraph start math, write prices as `&#36;0.50` or `USD 0.50`. |

## Viz components (shared/viz.js)

Every component is a **stepper**: a list of frames with ⏮ ◀ ▶ ▶| ⏭ controls, a speed selector, a step counter, and a caption line. During a presentation, `]` steps forward, `[` steps back, and `\` plays or pauses the visualization on the current slide. Common options for all components: `frames`, `interval` (ms per step at 1×), `autoplay`, `loop`, `title`, `controls: false`, `className` (`short`, `tall`, `compact`). Each frame may have `caption` (HTML) and `hold` (a multiplier on how long the frame shows during playback).

### `Viz.bars(el, opts)`: sorting and searching

```js
Viz.bars('#x', { algorithm: 'quick', n: 16, input: 'random', seed: 7, inputs: true, choose: true, interval: 350 });
Viz.bars('#y', { algorithm: 'binary', values: [2, 5, 8, 13], target: 8 });
```

Algorithms: `bubble`, `insertion`, `selection`, `merge`, `quick`, `quickRandom`, `heap`, `linear`, `binary`. Inputs: `random`, `sorted`, `reversed`, `nearly`, `few`. `inputs: true` adds an input-shape selector; `choose: true` adds an algorithm selector. Comparisons, swaps, and writes are counted.

You can pass your own generator as `algorithm`. It receives `(a, ctx)` and yields operations after performing them on `a`: `{cmp: [i, j]}`, `{swap: [i, j]}`, `{move: [from, to]}`, `{sorted: [indices]}`, `{range: [lo, hi] | null}`, `{pivot: i | null}`, `{found: i}`, `{note: 'caption'}`.

### `Viz.race(el, opts)`: algorithms side by side

```js
Viz.race('#x', { algorithms: ['insertion', 'merge', 'quick'], n: 24, input: 'nearly', interval: 80 });
```

### `Viz.trace(el, opts)`: step through code

```js
Viz.trace('#x', {
  code: `def f(x):\n    y = x * 2\n    return y\n\nprint(f(3))`,
  lang: 'python',
  frames: [
    { line: 5, vars: {}, caption: 'Call f(3)' },
    { line: 2, vars: { x: 3, y: 6 } },
    { line: 5, vars: {}, out: '6' },
    // call stack instead of flat vars:
    { line: 2, stack: [{ fn: '<module>', vars: {} }, { fn: 'f', vars: { x: 3 } }] },
    // highlight an error:
    { line: 3, vars: { y: 6 }, error: 'TypeError: …' },
  ],
});
```

`line` may be a number or an array. Changed variables flash automatically. String values are shown verbatim, so include quotes yourself (`"'abc'"`). Arrays and objects are formatted Python-style. Keep code under about 16 lines.

### `Viz.graph(el, opts)`: graphs, trees, architectures, networks

```js
Viz.graph('#x', {
  width: 960, height: 400, directed: true, side: true,
  groups: [{ x: 20, y: 20, w: 400, h: 200, label: 'Region A', cls: 'blue' }],
  nodes: [
    { id: 'lb', x: 120, y: 200, shape: 'rect', w: 120, h: 52, label: 'Load balancer', sub: 'L7' },
    { id: 'db', x: 700, y: 200, shape: 'db', label: 'Postgres' },
    { id: 'n1', x: 400, y: 100 },  // circle, r: 24
  ],
  edges: [{ from: 'lb', to: 'n1', label: 'HTTP' }, { from: 'n1', to: 'db' }],
  frames: [
    { caption: 'A request arrives', packets: [{ from: 'lb', to: 'n1', label: 'GET /', cls: 'blue' }] },
    { nodes: { n1: 'current', db: { cls: 'ok', badge: 'hit', sub: 'p99 4ms' } }, edges: { 'n1-db': 'active' },
      packets: [{ from: 'n1', to: 'db', label: 'SELECT' }], side: '<b>any HTML</b>' },
    { nodes: { db: 'down' }, packets: [{ from: 'n1', to: 'db', lost: true, label: 'timeout' }] },
  ],
});
```

- Shapes: `circle` (default), `rect`, `pill`, `db`.
- Frames are **cumulative**: each frame's `nodes` and `edges` changes merge onto the previous state. Use `reset: true` to start fresh.
- Node or edge props: `cls`, `label`, `sub`, `badge`, `hidden`. A string is shorthand for `{cls}`. `hidden: true` on a node or edge *definition* hides it until a frame sets `hidden: false`. A non-empty frame `cls` *replaces* the definition's `cls`; `cls: ''` restores the definition's class.
- Node classes: `current`, `frontier`, `visited`, `ok`, `bad`, `down`, `blue`, `purple`, `amber`, `green`, `ghost`.
- Edge classes: `tree`, `ok`, `active`, `hl`, `bad`, `blue`, `dashed`, `faint`.
- Edge key is `"from-to"`, or set `id`. Edges whose endpoint node is hidden are hidden too.
- Packets: `{from, to, via: [ids], label, cls, lost, stay, delay}` animate along edges when stepping forward. `lost: true` drops the packet partway with an ✕. `delay` is in packet durations. Edges are straight lines, so two edges in opposite directions between the same pair of nodes overlap. Use one edge, and send packets both ways along it.
- `side: true` adds a 230 px side panel that each frame's `side` HTML fills. It carries over to later frames until a frame sets a new `side` (or `''`). Helpers: `Viz.util.sideList(title, items)` and `Viz.util.sideTable(head, rows)`.
- Built-in algorithms return frames: `Viz.graphAlgo.bfs(g, start)`, `.dfs(g, start)`, `.dijkstra(g, start)`, where `g = {nodes, edges, directed}`.
- Sizing: use a `width: 960` viewBox. Keep `height` at or below about 400 with `side`, and about 420 without, leaving room for the title and caption.

### `Viz.sequence(el, opts)`: message sequence diagrams

Use this for protocols (TCP, TLS, HTTP, DNS), retries, idempotency, sagas, and thread interleavings.

```js
Viz.sequence('#x', {
  actors: [{ id: 'c', label: 'Client', cls: 'blue' }, { id: 's', label: 'Server' }],
  intro: 'TCP three-way handshake',
  steps: [
    { from: 'c', to: 's', label: 'SYN seq=100', caption: 'Client picks a sequence number' },
    { from: 's', to: 'c', label: 'SYN-ACK', dashed: true, cls: 'green' },
    { from: 'c', to: 's', label: 'request', lost: true },
    { note: '… 3 s timeout …', over: ['c', 's'] },
    { from: 's', to: 's', label: 'process' },
    { from: 'c', to: 's', label: 'retry', time: 't=3s', cls: 'amber' },
  ],
});
```

Each step appears in turn with a drawing animation. Colours: `blue`, `green`, `red`, `amber`, `purple`. Notes can take `cls: 'bad'` or `'ok'`. Keep to about 11 steps or fewer (`rowHeight` defaults to 40).

### `Viz.cells(el, opts)`: arrays, hash tables, DP tables, memory, caches, page tables

```js
Viz.cells('#x', { frames: [
  { rows: [
      { label: 'a', cells: [3, { v: 7, cls: 'hl', top: 1, sub: 'mid' }, { v: '', cls: 'ghost' }] },
      { label: 'bucket 0', cells: ['k1', 'k9'], note: 'collision' },
    ],
    pointers: [{ row: 0, col: 1, label: 'i', cls: 'amber' }],
    caption: '…' },
] });
```

Each frame is a full state, so generate frames with a loop. Changed cells flash automatically. Cell props: `v`, `cls` (`hl`, `cur`, `blue`, `ok`, `done`, `bad`, `purple`, `amber`, `dim`, `ghost`), `top` (small label above, e.g. an index or address), `sub` (small label below), `w` (relative width). A frame may also include `html` shown above the rows.

### `Viz.plot(el, opts)`: growth curves, latency, error budgets

```js
Viz.plot('#x', { x: [1, 1000], y: [0, 1e5], logX: false, logY: false, xlabel: 'n', ylabel: 'steps',
  mode: 'reveal',   // one more series per step (the first is shown at once), drawn with an animation; or 'sweep' (cursor moves along x with live values)
  series: [{ label: 'n²', f: (n) => n * n, color: 3, caption: '…' }, { label: 'measured', points: [[10, 120], [100, 9800]] }],
  sweepCaption: (x) => `…`,
});
```

Colours 0–6 are blue, green, amber, red, purple, cyan, and grey. Series may be `dashed`. You can pass custom `frames` such as `{show: 2}` or `{sweep: x}`.

### `Viz.terminal(el, opts)`: shell sessions and REPL demos

```js
Viz.terminal('#x', { title: 'zsh', prompt: '$', steps: [
  { comment: 'compile to assembly', cmd: 'clang -O2 -S add.c -o -', out: '_add:\n  add w0, w0, w1\n  ret' },
  { cmd: 'git status', outHtml: 'On branch <span class="g">main</span>', caption: '…' },
  { cmd: 'python3 bad.py', out: 'Traceback …', cls: 'err' },   // out classes: err, ok, dim
] });
```

Commands type themselves out when you step forward. In `outHtml`, the colour spans `.y`, `.g`, `.r`, `.b`, `.m`, and `.d` are available. **Use real captured output.**

### `Viz.frames(el, {frames: [{html, caption}]})` and `Viz.custom(el, {frames, init(stage), render(frame, i, stage, prev)})`

Use these for anything else: memory diagrams, timelines, custom SVG, side-by-side before/after. `custom` gives you the stage element and the full stepper API (`this.frames`, `this.speed`, `this.opts.interval`). Build components a deck needs *inside that deck* with `Viz.custom`. Don't edit `shared/viz.js` without coordinating, because every deck depends on it.

### Declarative form

```html
<div data-viz="bars" data-opts='{"algorithm":"heap","n":20}'></div>
```

## Checking a deck

```bash
cd slides/tools && npm install          # once; uses your installed Chrome
node check.mjs 08-algorithms-in-practice --shots /tmp/shots
```

The checker loads the deck in headless Chrome, visits every slide, and steps every visualization through its first, middle, and last frames. It reports JavaScript errors, failed file loads, and any slide whose content extends past 1280×720, then saves screenshots. **Look at the screenshots.** The checker can't tell you whether a slide is clear or a diagram is legible.

## Presenting and exporting

- Open `slides/index.html` in a browser. No server is needed.
- `S` opens speaker notes, `F` goes fullscreen, `O` or `Esc` shows the slide overview, `B` blanks the screen.
- To export a PDF, open a deck with `?print-pdf` appended to the URL and print to PDF from Chrome. Animations export as their first frame.
- For recorded lectures (Coursera, Udemy, YouTube), record the browser window and step through the animations with `]`.
