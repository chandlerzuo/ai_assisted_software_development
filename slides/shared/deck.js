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

  const vizKeys = {
    221: () => { const v = Viz.current(Reveal.getCurrentSlide()); if (v) { v.pause(); v.step(1); } }, // ]
    219: () => { const v = Viz.current(Reveal.getCurrentSlide()); if (v) { v.pause(); v.step(-1); } }, // [
    220: () => { const v = Viz.current(Reveal.getCurrentSlide()); if (v) v.toggle(); }, // backslash
  };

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
