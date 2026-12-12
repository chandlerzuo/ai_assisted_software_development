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
// Translations mirror the English tree under <lang>/ (zh/, es/); slide decks are index.<lang>.html next to index.html.
const LANGS = ['zh', 'es'];
const ALL_LANGS = ['en', ...LANGS];
const LANG_NAMES = { en: 'English', zh: '中文', es: 'Español' };
const LANG_DIRS = new Set(LANGS.map((l) => path.join(ROOT, l)));
const prefix = (l) => (l === 'en' ? '' : l + '/');
const deckName = (l) => (l === 'en' ? 'index.html' : `index.${l}.html`);
const catalogName = deckName;
const mdFor = (outRelEn) => (outRelEn === 'index.html' ? 'README.md' : outRelEn.replace(/index\.html$/, 'README.md').replace(/\.html$/, '.md'));

// ------------------------------------------------------------------ helpers
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const exists = (p) => fs.existsSync(p);
const isDir = (p) => exists(p) && fs.statSync(p).isDirectory();
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') && e.name !== '.') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !LANG_DIRS.has(p)) walk(p, out); }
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
const shortTitle = (t) => t.replace(/^(Module|模块)\s*\d+\s*[:：]\s*/, '').replace(/^(Toolkit|工具箱)\s*T\d+\s*[:：]\s*/, '').replace(/^T\d+\s*[:：·]\s*/, '');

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
const UNITS_I18N = {
  es: ['Unidad 0 · Introducción', 'Unidad 1 · Fundamentos', 'Unidad 2 · Estructuras de datos y algoritmos', 'Unidad 3 · Sistemas de cómputo', 'Unidad 4 · Diseño de software', 'Unidad 5 · Ingeniería de producción', 'Unidad 6 · Diseño de sistemas'],
  zh: ['单元 0 · 导览', '单元 1 · 基础', '单元 2 · 数据结构与算法', '单元 3 · 计算机系统', '单元 4 · 软件设计', '单元 5 · 生产工程', '单元 6 · 系统设计'],
};
const UI = {
  en: { lang: 'en', site: 'AI-Assisted Software Development', syllabus: 'Syllabus', slides: 'Slides', openSlides: '▶ Open the slides', source: 'View source on GitHub', rights: '© 2026 Chandler Zuo. All rights reserved.', licenseLabel: 'License',
        course: 'Course', home: 'Home', philosophy: 'Philosophy', setup: 'Setup', allSlides: 'All slides', toolkit: 'Toolkit track', projects: 'Projects', resources: 'Resources', overview: 'Overview' },
  zh: { lang: 'zh-CN', site: 'AI 辅助软件开发', syllabus: '教学大纲', slides: '幻灯片', openSlides: '▶ 打开幻灯片', source: '在 GitHub 上查看源文件', rights: '© 2026 Chandler Zuo。保留所有权利。', licenseLabel: '许可',
        course: '课程', home: '首页', philosophy: '课程理念', setup: '环境准备', allSlides: '全部幻灯片', toolkit: '工具箱', projects: '项目', resources: '资源', overview: '概览' },
  es: { lang: 'es', site: 'Desarrollo de software asistido por IA', syllabus: 'Programa', slides: 'Diapositivas', openSlides: '▶ Abrir las diapositivas', source: 'Ver el código fuente en GitHub', rights: '© 2026 Chandler Zuo. Todos los derechos reservados.', licenseLabel: 'Licencia',
        course: 'Curso', home: 'Inicio', philosophy: 'Filosofía', setup: 'Preparación del entorno', allSlides: 'Todas las diapositivas', toolkit: 'Herramientas', projects: 'Proyectos', resources: 'Recursos', overview: 'Resumen' },
};
// Build the navigation tree for a language. Chinese nav uses translated titles when they exist.
function buildNav(lang) {
  const base = prefix(lang);
  const ui = UI[lang];
  const srcOf = (p) => (lang !== 'en' && exists(path.join(ROOT, lang, p)) ? path.join(ROOT, lang, p) : path.join(ROOT, p));
  const title = (p) => readTitle(srcOf(p));
  const href = (h) => base + h;
  return [
    { title: ui.course, items: [[ui.home, href('index.html')], [ui.syllabus, href('SYLLABUS.html')], [ui.philosophy, href('PHILOSOPHY.html')], [ui.setup, href('setup/index.html')], [ui.allSlides, 'slides/' + catalogName(lang)]] },
    ...UNITS.map(([name, a, b], i) => ({ title: lang === 'en' ? name : UNITS_I18N[lang][i], items: modules.slice(a, b + 1).map((d) => [`${d.slice(0, 2)} ${shortTitle(title(`modules/${d}/README.md`))}`, href(`modules/${d}/index.html`)]) })),
    { title: ui.toolkit, items: [[ui.overview, href('toolkit/index.html')], ...toolkit.map((d) => [`${d.slice(0, 2)} ${shortTitle(title(`toolkit/${d}/README.md`))}`, href(`toolkit/${d}/index.html`)])] },
    { title: ui.projects, items: [[ui.overview, href('projects/index.html')], ...projects.map((d) => [shortTitle(title(`projects/${d}/README.md`)), href(`projects/${d}/index.html`)])] },
    { title: ui.resources, items: [[ui.overview, href('resources/index.html')], ...resources.map((f) => [shortTitle(title(`resources/${f}`)), href(`resources/${f.replace(/\.md$/, '.html')}`)])] },
  ];
}
const NAV = Object.fromEntries(ALL_LANGS.map((l) => [l, buildNav(l)]));

// ------------------------------------------------------------------ markdown
function makeMarked(srcAbs, outRel, lang = 'en') {
  const srcDir = path.dirname(srcAbs);
  const fromDir = path.posix.dirname(outRel);
  const toRel = (targetOutRel) => path.posix.relative(fromDir, targetOutRel) || path.posix.basename(targetOutRel);
  // In Chinese pages, links keep their English-relative targets and are mapped to the Chinese
  // counterpart when one exists (otherwise they fall back to the English page).
  const zhOut = (outRelEn) => (lang !== 'en' && exists(path.join(ROOT, lang, mdFor(outRelEn))) ? lang + '/' + outRelEn : outRelEn);
  const deckOut = (r) => (lang !== 'en' && /(^|\/)index\.html$/.test(r) && r.startsWith('slides/') && exists(path.join(ROOT, r.replace(/index\.html$/, deckName(lang)))) ? r.replace(/index\.html$/, deckName(lang)) : r);
  function rewrite(href) {
    if (!href || /^(https?:|mailto:|#|data:)/i.test(href)) return href;
    const [p, hash] = href.split('#');
    const h = hash != null ? '#' + hash : '';
    if (!p) return href;
    const abs = path.resolve(srcDir, decodeURI(p));
    const r = rel(abs);
    if (r.startsWith('..')) return href;
    if (isDir(abs)) {
      if (exists(path.join(abs, 'README.md'))) return toRel(zhOut(path.posix.join(r, 'index.html'))) + h;
      if (exists(path.join(abs, 'index.html'))) return toRel(deckOut(path.posix.join(r, 'index.html'))) + h;
      return `${REPO}/tree/${BRANCH}/${r}${h}`;
    }
    if (/\.md$/i.test(abs) && exists(abs)) return toRel(zhOut(outPathFor(abs))) + h;
    if (/\.html$/i.test(abs) && exists(abs)) return toRel(deckOut(r)) + h;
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
function layout({ title, body, outRel, slidesHref, sourceRel, hasMermaid, lang = 'en' }) {
  const ui = UI[lang];
  const up = (target) => path.posix.relative(path.posix.dirname(outRel), target) || path.posix.basename(target);
  const base = prefix(lang);
  // Links to the same page in every other language (to that language's home when it has no counterpart).
  const bare = lang === 'en' ? outRel : outRel.slice(lang.length + 1);
  const switchHtml = ALL_LANGS.filter((l) => l !== lang).map((l) => {
    const has = l === 'en' || exists(path.join(ROOT, l, mdFor(bare)));
    return `<a class="lang-switch" href="${up(has ? prefix(l) + bare : prefix(l) + 'index.html')}" hreflang="${l === 'zh' ? 'zh-CN' : l}">${LANG_NAMES[l]}</a>`;
  }).join('');
  const navHtml = NAV[lang].map((sec) => {
    const open = sec.items.some(([, href]) => href === outRel);
    return `<details class="nav-sec"${open || sec.title === ui.course ? ' open' : ''}><summary>${esc(sec.title)}</summary><ul>${sec.items
      .map(([label, href]) => `<li><a href="${up(href)}"${href === outRel ? ' class="active" aria-current="page"' : ''}>${esc(label)}</a></li>`).join('')}</ul></details>`;
  }).join('');
  return `<!doctype html>
<html lang="${ui.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${ui.site}</title>
<link rel="stylesheet" href="${up('assets/github.min.css')}">
<link rel="stylesheet" href="${up('assets/site.css')}">
</head>
<body>
<header class="topbar">
  <button class="menu" aria-label="Toggle navigation" onclick="document.body.classList.toggle('nav-open')">☰</button>
  <a class="brand" href="${up(base + 'index.html')}">${ui.site}</a>
  <nav class="top-links"><a href="${up(base + 'SYLLABUS.html')}">${ui.syllabus}</a><a href="${up('slides/' + catalogName(lang))}">${ui.slides}</a><a href="${REPO}">GitHub</a>${switchHtml}</nav>
</header>
<div class="wrap">
  <aside class="sidebar">${navHtml}</aside>
  <main class="content">
    ${slidesHref ? `<a class="slides-btn" href="${slidesHref}">${ui.openSlides}</a>` : ''}
    ${body}
    <footer class="page-foot">
      <a href="${REPO}/blob/${BRANCH}/${sourceRel}">${ui.source}</a>
      · <span>${ui.rights}</span> <a href="${REPO}/blob/${BRANCH}/LICENSE">${ui.licenseLabel}</a>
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
const langFiles = Object.fromEntries(LANGS.map((l) => [l, isDir(path.join(ROOT, l)) ? walk(path.join(ROOT, l), []).filter((p) => p.endsWith('.md')) : []]));
let pages = 0;
function buildPage(src, lang) {
  // For Chinese, src lives under zh/ but links are resolved as if it sat at its English path.
  const r = lang !== 'en' ? rel(src).slice(lang.length + 1) : rel(src);
  const enAbs = path.join(ROOT, r);
  const md = fs.readFileSync(src, 'utf8');
  const outRelEn = outPathFor(enAbs);
  const outRel = prefix(lang) + outRelEn;
  const marked = makeMarked(enAbs, outRel, lang);
  // Metadata blockquotes ("> **Slides:** …\n> **Time:** …") read better one field per line.
  const mdBroken = md.replace(/^(>.*\S)[ \t]*\n(?=> \*\*)/gm, '$1\\\n');
  let body = marked.parse(mdBroken);
  body = body.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, '</table></div>');
  body = body.replace(/(<a\s[^>]*href=")([^"]+)(")/g, (all, a, href, b) => a + esc(marked.rewrite(href.replace(/&amp;/g, '&'))) + b);
  let slidesHref = null;
  const mm = r.match(/^(modules|toolkit)\/((\d\d|T\d)-[^/]+)\/README\.md$/);
  if (mm) {
    const deck = exists(path.join(ROOT, 'slides', mm[2], deckName(lang))) ? deckName(lang) : exists(path.join(ROOT, 'slides', mm[2], 'index.html')) ? 'index.html' : null;
    if (deck) slidesHref = path.posix.relative(path.posix.dirname(outRel), `slides/${mm[2]}/${deck}`);
  }
  const html = layout({ title: titleOf(md), body, outRel, slidesHref, sourceRel: prefix(lang) + r, hasMermaid: body.includes('class="mermaid"'), lang });
  fs.mkdirSync(path.join(OUT, path.dirname(outRel)), { recursive: true });
  fs.writeFileSync(path.join(OUT, outRel), html);
  pages++;
}
for (const src of mdFiles) buildPage(src, 'en');
for (const l of LANGS) for (const src of langFiles[l]) buildPage(src, l);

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
const BACK = { en: '← Course home', zh: '← 课程首页', es: '← Inicio del curso' };
for (const l of ALL_LANGS) {
  const cat = path.join(OUT, 'slides', catalogName(l));
  if (exists(cat)) fs.writeFileSync(cat, fs.readFileSync(cat, 'utf8').replace('<p class="sub">', `<p class="sub"><a href="../${prefix(l)}index.html">${BACK[l]}</a> · `));
}
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`Built ${pages} pages + slides into ${path.relative(process.cwd(), OUT) || OUT}`);
