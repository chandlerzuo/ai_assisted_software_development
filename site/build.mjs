#!/usr/bin/env node
// Builds the static course website into ../_site.
//
//   cd site && npm ci && node build.mjs
//
// - Every Markdown file becomes an HTML page (README.md -> index.html, X.md -> X.html)
//   with a shared layout, navigation, syntax highlighting, and Mermaid diagrams.
// - Links between Markdown files are rewritten to the generated pages. Links to other
//   files (lab scripts, data) point to the file on GitHub, which renders them nicely.
// - slides/ is copied as-is (minus its tools), so the decks work exactly as they do locally.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const OUT = path.join(ROOT, '_site');
const REPO = 'https://github.com/chandlerzuo/ai_assisted_software_development';
const BRANCH = 'main';
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', '_site', 'site', 'tools', 'vendor']);

// ------------------------------------------------------------------ helpers
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const exists = (p) => fs.existsSync(p);
const isDir = (p) => exists(p) && fs.statSync(p).isDirectory();
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') && e.name !== '.') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p, out); }
    else out.push(p);
  }
  return out;
}
const outPathFor = (mdAbs) => {
  const r = rel(mdAbs);
  return /(^|\/)README\.md$/i.test(r) ? r.replace(/README\.md$/i, 'index.html') : r.replace(/\.md$/i, '.html');
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slugify = (t) => t.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
const titleOf = (md) => { const m = md.match(/^#\s+(.+)$/m); return m ? m[1].replace(/[`*_]/g, '').trim() : 'Untitled'; };
const shortTitle = (t) => t.replace(/^Module\s+\d+:\s*/, '').replace(/^Toolkit\s+T\d+:\s*/, '').replace(/^T\d+[:·]\s*/, '');

// ------------------------------------------------------------------ navigation model
const modules = fs.readdirSync(path.join(ROOT, 'modules')).filter((d) => /^\d\d-/.test(d)).sort();
const toolkit = fs.readdirSync(path.join(ROOT, 'toolkit')).filter((d) => /^T\d-/.test(d)).sort();
const projects = fs.readdirSync(path.join(ROOT, 'projects')).filter((d) => /^p\d-/.test(d)).sort();
const resources = fs.readdirSync(path.join(ROOT, 'resources')).filter((f) => f.endsWith('.md') && f !== 'README.md').sort();
const readTitle = (p) => titleOf(fs.readFileSync(p, 'utf8'));
const UNITS = [
  ['Unit 0 · Orientation', 0, 0], ['Unit 1 · Foundations', 1, 5], ['Unit 2 · Data structures & algorithms', 6, 8],
  ['Unit 3 · Computer systems', 9, 12], ['Unit 4 · Software design', 13, 17], ['Unit 5 · Production engineering', 18, 22],
  ['Unit 6 · System design', 23, 27],
];
const nav = [
  { title: 'Course', items: [['Home', 'index.html'], ['Syllabus', 'SYLLABUS.html'], ['Philosophy', 'PHILOSOPHY.html'], ['Setup', 'setup/index.html'], ['All slides', 'slides/index.html']] },
  ...UNITS.map(([name, a, b]) => ({ title: name, items: modules.slice(a, b + 1).map((d) => [`${d.slice(0, 2)} ${shortTitle(readTitle(path.join(ROOT, 'modules', d, 'README.md')))}`, `modules/${d}/index.html`]) })),
  { title: 'Toolkit track', items: [['Overview', 'toolkit/index.html'], ...toolkit.map((d) => [`${d.slice(0, 2)} ${shortTitle(readTitle(path.join(ROOT, 'toolkit', d, 'README.md')))}`, `toolkit/${d}/index.html`])] },
  { title: 'Projects', items: [['Overview', 'projects/index.html'], ...projects.map((d) => [shortTitle(readTitle(path.join(ROOT, 'projects', d, 'README.md'))), `projects/${d}/index.html`])] },
  { title: 'Resources', items: [['Overview', 'resources/index.html'], ...resources.map((f) => [shortTitle(readTitle(path.join(ROOT, 'resources', f))), `resources/${f.replace(/\.md$/, '.html')}`])] },
];

// ------------------------------------------------------------------ markdown
function makeMarked(srcAbs, outRel) {
  const srcDir = path.dirname(srcAbs);
  const fromDir = path.posix.dirname(outRel);
  const toRel = (targetOutRel) => path.posix.relative(fromDir, targetOutRel) || path.posix.basename(targetOutRel);
  function rewrite(href) {
    if (!href || /^(https?:|mailto:|#|data:)/i.test(href)) return href;
    const [p, hash] = href.split('#');
    const h = hash != null ? '#' + hash : '';
    if (!p) return href;
    const abs = path.resolve(srcDir, decodeURI(p));
    const r = rel(abs);
    if (r.startsWith('..')) return href;
    if (isDir(abs)) {
      if (exists(path.join(abs, 'README.md'))) return toRel(path.posix.join(r, 'index.html')) + h;
      if (exists(path.join(abs, 'index.html'))) return toRel(path.posix.join(r, 'index.html')) + h;
      return `${REPO}/tree/${BRANCH}/${r}${h}`;
    }
    if (/\.md$/i.test(abs) && exists(abs)) return toRel(outPathFor(abs)) + h;
    if (/\.html$/i.test(abs) && exists(abs)) return toRel(r) + h;
    if (exists(abs)) return `${REPO}/blob/${BRANCH}/${r}${h}`;
    return href;
  }
  const m = new Marked(
    markedHighlight({
      langPrefix: 'hljs language-',
      highlight(code, lang) {
        if (lang === 'mermaid') return code;
        const l = hljs.getLanguage(lang) ? lang : null;
        return l ? hljs.highlight(code, { language: l }).value : hljs.highlightAuto(code).value;
      },
    }),
  );
  const seen = {};
  m.use({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        let id = slugify(text) || 'section';
        if (seen[id] != null) id = `${id}-${++seen[id]}`; else seen[id] = 0;
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true">#</a>${text}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const url = rewrite(href);
        const ext = /^https?:/i.test(url) && !url.startsWith(REPO) ? ' rel="noopener"' : '';
        return `<a href="${esc(url)}"${title ? ` title="${esc(title)}"` : ''}${ext}>${text}</a>`;
      },
      code({ text, lang }) {
        if (lang === 'mermaid') return `<pre class="mermaid">${esc(text)}</pre>\n`;
        return false; // fall back to the default (already highlighted by marked-highlight)
      },
    },
  });
  // raw <a href> inside inline HTML in markdown
  m.rewrite = rewrite;
  return m;
}

// ------------------------------------------------------------------ layout
const CSS = fs.readFileSync(path.join(here, 'site.css'), 'utf8');
function layout({ title, body, outRel, slidesHref, sourceRel, hasMermaid }) {
  const up = (target) => path.posix.relative(path.posix.dirname(outRel), target) || path.posix.basename(target);
  const navHtml = nav.map((sec) => {
    const open = sec.items.some(([, href]) => href === outRel);
    return `<details class="nav-sec"${open || sec.title === 'Course' ? ' open' : ''}><summary>${esc(sec.title)}</summary><ul>${sec.items
      .map(([label, href]) => `<li><a href="${up(href)}"${href === outRel ? ' class="active" aria-current="page"' : ''}>${esc(label)}</a></li>`).join('')}</ul></details>`;
  }).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · AI-Assisted Software Development</title>
<link rel="stylesheet" href="${up('assets/github.min.css')}">
<link rel="stylesheet" href="${up('assets/site.css')}">
</head>
<body>
<header class="topbar">
  <button class="menu" aria-label="Toggle navigation" onclick="document.body.classList.toggle('nav-open')">☰</button>
  <a class="brand" href="${up('index.html')}">AI-Assisted Software Development</a>
  <nav class="top-links"><a href="${up('SYLLABUS.html')}">Syllabus</a><a href="${up('slides/index.html')}">Slides</a><a href="${REPO}">GitHub</a></nav>
</header>
<div class="wrap">
  <aside class="sidebar">${navHtml}</aside>
  <main class="content">
    ${slidesHref ? `<a class="slides-btn" href="${slidesHref}">▶ Open the slides</a>` : ''}
    ${body}
    <footer class="page-foot">
      <a href="${REPO}/blob/${BRANCH}/${sourceRel}">View source on GitHub</a>
    </footer>
  </main>
</div>
${hasMermaid ? `<script src="${up('assets/mermaid.min.js')}"></script><script>mermaid.initialize({ startOnLoad: true, theme: 'neutral', securityLevel: 'strict' });</script>` : ''}
</body>
</html>`;
}

// ------------------------------------------------------------------ build
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'assets', 'site.css'), CSS);
fs.copyFileSync(path.join(here, 'node_modules/highlight.js/styles/github.min.css'), path.join(OUT, 'assets', 'github.min.css'));
fs.copyFileSync(path.join(here, 'node_modules/mermaid/dist/mermaid.min.js'), path.join(OUT, 'assets', 'mermaid.min.js'));

const mdFiles = walk(ROOT).filter((p) => p.endsWith('.md') && !rel(p).startsWith('slides/'));
let pages = 0;
for (const src of mdFiles) {
  const md = fs.readFileSync(src, 'utf8');
  const outRel = outPathFor(src);
  const marked = makeMarked(src, outRel);
  // Metadata blockquotes ("> **Slides:** …\n> **Time:** …") read better one field per line.
  const mdBroken = md.replace(/^(>.*\S)[ \t]*\n(?=> \*\*)/gm, '$1\\\n');
  let body = marked.parse(mdBroken);
  body = body.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, '</table></div>');
  body = body.replace(/(<a\s[^>]*href=")([^"]+)(")/g, (all, a, href, b) => a + esc(marked.rewrite(href.replace(/&amp;/g, '&'))) + b);
  const r = rel(src);
  let slidesHref = null;
  const mm = r.match(/^(modules|toolkit)\/((\d\d|T\d)-[^/]+)\/README\.md$/);
  if (mm && exists(path.join(ROOT, 'slides', mm[2], 'index.html'))) slidesHref = path.posix.relative(path.posix.dirname(outRel), `slides/${mm[2]}/index.html`);
  const html = layout({ title: titleOf(md), body, outRel, slidesHref, sourceRel: r, hasMermaid: body.includes('class="mermaid"') });
  fs.mkdirSync(path.join(OUT, path.dirname(outRel)), { recursive: true });
  fs.writeFileSync(path.join(OUT, outRel), html);
  pages++;
}

// slides: copy everything except the checker tooling
function copyDir(from, to, skip) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (skip.has(e.name) || e.name === '.DS_Store') continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b, skip); else fs.copyFileSync(a, b);
  }
}
copyDir(path.join(ROOT, 'slides'), path.join(OUT, 'slides'), new Set(['tools', 'node_modules']));
// The slides catalog links back to the site home.
const cat = path.join(OUT, 'slides', 'index.html');
fs.writeFileSync(cat, fs.readFileSync(cat, 'utf8').replace('<p class="sub">', '<p class="sub"><a href="../index.html">← Course home</a> · '));
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`Built ${pages} pages + slides into ${path.relative(process.cwd(), OUT) || OUT}`);
