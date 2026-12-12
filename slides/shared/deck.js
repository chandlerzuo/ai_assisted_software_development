/*
 * deck.js: initializes reveal.js with the course defaults and wires viz.js
 * steppers to slide changes and keyboard shortcuts.
 *
 * Load order in each deck: reveal.js, plugins, viz.js, deck.js, then the deck's
 * own <script> that creates visualizations (inside Deck.ready(() => { ... })
 * or directly; both work).
 */
(function () {
  'use strict';
  const here = document.currentScript && document.currentScript.src;
  const base = here ? new URL('.', here) : new URL('../shared/', location.href);
  const katexBase = new URL('../vendor/katex', base).href;

  const readyFns = [];
  let isReady = false;
  window.Deck = {
    ready(fn) { if (isReady) fn(); else readyFns.push(fn); },
  };

  const plugins = [];
  if (window.RevealHighlight) plugins.push(RevealHighlight);
  if (window.RevealNotes) plugins.push(RevealNotes);
  if (window.RevealZoom) plugins.push(RevealZoom);
  if (window.RevealMath && RevealMath.KaTeX) plugins.push(RevealMath.KaTeX);

  // Footer with the deck title (from <body data-footer="...">)
  const footerText = document.body.getAttribute('data-footer');
  if (footerText) {
    const f = document.createElement('div');
    f.className = 'deck-footer';
    f.textContent = footerText;
    document.body.append(f);
  }

  // Language switch: decks come in sets, index.html (English), index.zh.html, index.es.html.
  (function () {
    const m = location.pathname.match(/\/index(\.[a-z]{2})?\.html$/) || (location.pathname.endsWith('/') ? [] : null);
    if (!m) return;
    const cur = (document.documentElement.lang || 'en').toLowerCase().slice(0, 2);
    const langs = [['en', 'English', 'index.html'], ['zh', '中文', 'index.zh.html'], ['es', 'Español', 'index.es.html']];
    const box = document.createElement('div');
    box.className = 'lang-switch';
    box.style.cssText = 'position:fixed;top:10px;right:14px;z-index:30;display:flex;gap:6px;opacity:.7';
    box.onmouseenter = () => { box.style.opacity = 1; };
    box.onmouseleave = () => { box.style.opacity = .7; };
    for (const [code, name, file] of langs) {
      if (code === cur) continue;
      const a = document.createElement('a');
      a.textContent = name;
      a.href = file + location.hash;
      a.hreflang = code === 'zh' ? 'zh-CN' : code;
      a.style.cssText = 'font:600 13px/1 system-ui,sans-serif;color:#555;background:rgba(255,255,255,.85);border:1px solid #ccc;border-radius:6px;padding:5px 9px;text-decoration:none';
      box.append(a);
    }
    document.body.append(box);
  })();

  const vizKeys = {
    221: () => { const v = Viz.current(Reveal.getCurrentSlide()); if (v) { v.pause(); v.step(1); } }, // ]
    219: () => { const v = Viz.current(Reveal.getCurrentSlide()); if (v) { v.pause(); v.step(-1); } }, // [
    220: () => { const v = Viz.current(Reveal.getCurrentSlide()); if (v) v.toggle(); }, // backslash
  };

  // Mouse wheel / trackpad scrolling: scroll down = next, scroll up = previous.
  // Skips pinch-zoom, overview mode, and elements that can still scroll themselves
  // (e.g. long code blocks). One step per gesture: after a step, further wheel
  // events (including trackpad inertia) are ignored until the wheel goes quiet.
  (function () {
    let lockedUntil = 0;
    function canScroll(el, dy) {
      for (; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
        const oy = getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
          if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
        }
      }
      return false;
    }
    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || !window.Reveal || !Reveal.isReady || !Reveal.isReady()) return;
      if (Reveal.isOverview() || Reveal.isOverlayOpen()) return;
      const dy = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : 0;
      if (!dy || canScroll(e.target, dy)) return;
      e.preventDefault();
      const now = Date.now();
      if (now < lockedUntil) { lockedUntil = Math.max(lockedUntil, now + 150); return; }
      lockedUntil = now + 400;
      if (dy > 0) Reveal.next(); else Reveal.prev();
    }, { passive: false });
  })();

  Reveal.initialize({
    width: 1280,
    height: 720,
    margin: 0.04,
    minScale: 0.2,
    maxScale: 2.0,
    hash: true,
    slideNumber: 'c/t',
    showSlideNumber: 'all',
    transition: 'slide',
    transitionSpeed: 'fast',
    backgroundTransition: 'fade',
    center: false,
    controlsTutorial: false,
    pdfSeparateFragments: false,
    keyboard: vizKeys,
    katex: { local: katexBase, trust: false },
    highlight: { highlightOnLoad: true },
    plugins,
  }).then(() => {
    if (window.Viz) Viz.autoInit();
    isReady = true;
    readyFns.splice(0).forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
    if (window.Viz) Viz.onSlide(Reveal.getCurrentSlide());
    Reveal.on('slidechanged', (e) => Viz.onSlide(e.currentSlide));
    Reveal.layout();
  });
})();
