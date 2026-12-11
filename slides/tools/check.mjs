#!/usr/bin/env node
// Check slide decks in headless Chrome.
//
//   cd slides/tools && npm install         # once
//   node check.mjs                         # all decks
//   node check.mjs 08-algorithms-in-practice --shots /tmp/shots
//
// For every deck: loads it from file://, visits every slide, steps every
// visualization to its last frame and back, and reports:
//   - JavaScript errors and console errors
//   - slides whose content overflows the 1280x720 canvas
//   - slide and visualization counts
// With --shots DIR, saves a PNG of every slide (visualizations shown mid-way).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const here = path.dirname(fileURLToPath(import.meta.url));
const slidesDir = path.resolve(here, '..');
const args = process.argv.slice(2);
let shots = null;
let deckFile = 'index.html'; // --file index.zh.html checks the Chinese decks
const names = [];
for (let k = 0; k < args.length; k++) {
  if (args[k] === '--shots') shots = args[++k];
  else if (args[k] === '--file') deckFile = args[++k];
  else names.push(args[k].replace(/\/$/, '').replace(/\/index\.html$/, '').split('/').pop());
}
const decks = (names.length ? names : fs.readdirSync(slidesDir).filter((d) => /^(\d\d|T\d)-/.test(d)).sort())
  .map((d) => path.join(slidesDir, d, deckFile))
  .filter((p) => { if (!fs.existsSync(p)) { console.log(`missing: ${p}`); return false; } return true; });

const chromeCandidates = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean);
const executablePath = chromeCandidates.find((p) => fs.existsSync(p));
if (!executablePath) { console.error('Chrome not found; set CHROME_PATH'); process.exit(2); }

const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--allow-file-access-from-files'] });
let failed = 0;
for (const deck of decks) {
  const name = path.basename(path.dirname(deck));
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));
  await page.goto(pathToFileURL(deck).href, { waitUntil: 'load' });
  try {
    await page.waitForFunction('window.Reveal && Reveal.isReady && Reveal.isReady()', { timeout: 10000 });
  } catch (e) { errors.push('Reveal never became ready'); }
  await page.evaluate(() => Reveal.configure({ transition: 'none', backgroundTransition: 'none' }));
  await page.addStyleTag({ content: '*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition-duration: 0s !important; }' });
  await new Promise((r) => setTimeout(r, 400));
  const info = await page.evaluate(() => {
    const slides = Reveal.getSlides();
    return { count: slides.length, viz: (window.Viz && Viz.registry.length) || 0, math: document.querySelectorAll('.katex').length };
  });
  const overflow = [];
  if (shots) fs.mkdirSync(path.join(shots, name), { recursive: true });
  for (let k = 0; k < info.count; k++) {
    await page.evaluate((k) => { const i = Reveal.getIndices(Reveal.getSlides()[k]); Reveal.slide(i.h, i.v, -1); }, k);
    await new Promise((r) => setTimeout(r, 60));
    const res = await page.evaluate((k) => {
      const slide = Reveal.getSlides()[k];
      const idx = Reveal.getIndices(slide);
      Reveal.slide(idx.h, idx.v, -1);
      // show all fragments so overflow accounts for them
      slide.querySelectorAll('.fragment').forEach((f) => f.classList.add('visible'));
      const problems = [];
      const here = Viz.registry.filter((v) => slide.contains(v.el));
      const scale = Reveal.getScale();
      const box = document.querySelector('.reveal .slides').getBoundingClientRect();
      let maxB = 0, maxR = 0;
      const walk = (el) => {
        for (const c of el.children) {
          if (c.tagName === 'ASIDE' || c.classList.contains('notes')) continue;
          const cs = getComputedStyle(c);
          if (cs.display === 'none' || cs.position === 'fixed') continue;
          const r = c.getBoundingClientRect();
          if (r.width && r.height) { maxB = Math.max(maxB, (r.bottom - box.top) / scale); maxR = Math.max(maxR, (r.right - box.left) / scale); }
          if (cs.overflow === 'visible' || cs.overflow === '') walk(c);
        }
      };
      // measure with every visualization at its first, last, and middle frame
      for (const pick of [(v) => 0, (v) => v.frames.length - 1, (v) => Math.floor((v.frames.length - 1) / 2)]) {
        for (const v of here) {
          try { v.show(pick(v)); } catch (e) { problems.push('viz error: ' + e.message); }
        }
        walk(slide);
      }
      const title = (slide.querySelector('h1,h2,h3') || {}).textContent || '';
      return { problems, maxB: Math.round(maxB), maxR: Math.round(maxR), title: title.trim().slice(0, 60), h: idx.h, v: idx.v };
    }, k);
    res.problems.forEach((p) => errors.push(`slide ${k + 1} (${res.title}): ${p}`));
    if (res.maxB > 724 || res.maxR > 1284) overflow.push(`slide ${k + 1} "${res.title}" content reaches ${res.maxR}x${res.maxB}`);
    if (shots) {
      await new Promise((r) => setTimeout(r, 120));
      await page.screenshot({ path: path.join(shots, name, `${String(k + 1).padStart(3, '0')}.png`) });
    }
  }
  const ok = !errors.length && !overflow.length;
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: ${info.count} slides, ${info.viz} visualizations, ${info.math} math`);
  [...new Set(errors)].forEach((e) => console.log('     error: ' + e));
  overflow.forEach((o) => console.log('     overflow: ' + o));
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
