#!/usr/bin/env node
/**
 * sync-materials.mjs
 *
 * Copies the source course materials (HTML lectures + PDFs) into
 * public/materials and generates src/data/catalog.json for the hub UI.
 *
 * Source layout: ./AI-Course (dev workspace) or the repo root itself
 * (when the hub is committed into NsdHSO/AI-Course for GitHub Pages).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIBLING_SRC = path.join(ROOT, 'AI-Course');
const hasCourseFiles = (dir) =>
  fs.existsSync(dir) &&
  fs.readdirSync(dir).some((f) => /\.html$/i.test(f) && !f.startsWith('.'));
const SRC = hasCourseFiles(SIBLING_SRC) ? SIBLING_SRC : ROOT;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DEST = path.join(PUBLIC_DIR, 'materials');
const CATALOG = path.join(ROOT, 'src', 'data', 'catalog.json');

const LANGS = {
  en: { name: 'English', native: 'English', dir: 'ltr', flag: '🇬🇧' },
  ro: { name: 'Romanian', native: 'Română', dir: 'ltr', flag: '🇷🇴' },
  ru: { name: 'Russian', native: 'Русский', dir: 'ltr', flag: '🇷🇺' },
  es: { name: 'Spanish', native: 'Español', dir: 'ltr', flag: '🇪🇸' },
  fr: { name: 'French', native: 'Français', dir: 'ltr', flag: '🇫🇷' },
  ar: { name: 'Arabic', native: 'العربية', dir: 'rtl', flag: '🇸🇦' },
};

const LECTURES = {
  5: {
    label: 'Neural Networks I',
    topic: 'Perceptron, activations, universal approximation',
    accent: '#22d3ee',
  },
  6: {
    label: 'Neural Networks II',
    topic: 'Forward pass, backpropagation, cost, optimizers',
    accent: '#7c5cff',
  },
  7: {
    label: 'Gradient Optimization',
    topic: 'Momentum, RMSProp, Adam, Xavier init, batch norm',
    accent: '#f472b6',
  },
  8: {
    label: 'Bias vs Variance',
    topic: 'Overfitting, regularization, model selection',
    accent: '#facc15',
  },
  9: {
    label: 'Deep Learning',
    topic: 'Dense walls, priors, locality, weight sharing',
    accent: '#34d399',
  },
  10: {
    label: 'Convolutional Networks',
    topic: 'Convolutions, feature maps, efficient architectures',
    accent: '#fb923c',
  },
};

/* ---------- helpers ---------- */

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  mdash: '—', ndash: '–', hellip: '…', laquo: '«', raquo: '»',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', middot: '·',
};

function decodeEntities(str = '') {
  return str
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m);
}

function stripTags(html = '') {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseHtml(filePath, file) {
  // Strip base64 payloads first so text parsing stays cheap and correct.
  const raw = fs.readFileSync(filePath, 'utf8');
  const body = raw.replace(/data:[a-z0-9.+-]+\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+/gi, '');

  const lang = (body.match(/<html[^>]*\blang="([^"]+)"/i) || [])[1] || 'en';
  const title = stripTags((body.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || file);

  const dataN = (body.match(/<body[^>]*\bdata-n="(\d+)"/i) || [])[1];
  const lectureFromName = (file.match(/(?:Lab|Laborator)-0?(\d+)/i) || [])[1];
  const lectureFromText = (body.match(/Lecture\s+(\d+)/i) || [])[1];
  const lecture = Number(dataN || lectureFromName || lectureFromText) || null;

  const design = /<nav class="tabs"/.test(body) ? 'studio' : 'classic';

  const heroBlock = (body.match(/<header class="hero"[\s\S]*?<\/header>/i) || [])[0] || '';
  const headline = stripTags((heroBlock.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
  const lead = stripTags((heroBlock.match(/<p class="lead"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || '');

  const tabs = [...body.matchAll(/<button[^>]*data-t="([^"]+)"/gi)].map((m) => m[1]);
  const partLinks = [...body.matchAll(/class="partmap"[\s\S]*?<\/div>/gi)]
    .flatMap((m) => [...m[0].matchAll(/>([^<>]{2,24})<\/a>/g)])
    .map((m) => decodeEntities(m[1].trim()));

  const text = stripTags(
    (body.match(/<body[\s\S]*<\/body>/i) || [body])[0]
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' '),
  );
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;

  const lectureMeta = LECTURES[lecture] || { label: `Lecture ${lecture ?? '—'}`, topic: '', accent: '#7c5cff' };
  const langMeta = LANGS[lang] || LANGS.en;

  return {
    file,
    url: `/materials/${encodeURIComponent(file)}`,
    lang,
    langName: langMeta.name,
    langNative: langMeta.native,
    dir: langMeta.dir,
    lecture,
    lectureLabel: lectureMeta.label,
    topic: lectureMeta.topic,
    accent: lectureMeta.accent,
    design,
    parts: tabs.length ? tabs : [...new Set(partLinks)],
    title,
    headline,
    lead,
    words,
    minutes: Math.max(1, Math.round(words / 220)),
    stats: {
      h2: (body.match(/<h2\b/gi) || []).length,
      h3: (body.match(/<h3\b/gi) || []).length,
      canvas: (body.match(/<canvas\b/gi) || []).length,
      inputs: (body.match(/<input\b/gi) || []).length,
      dataW: (body.match(/\bdata-w="/gi) || []).length,
      katex: /katex/i.test(body),
    },
    widgets:
      (body.match(/\bdata-w="/gi) || []).length +
      (body.match(/<canvas\b/gi) || []).length +
      (body.match(/<input\b/gi) || []).length,
    size: fs.statSync(filePath).size,
    edition: (() => {
      const match = file.match(/-(\d+)\.html$/);
      return match && /-0\d+\.html$/.test(file) ? match[1] : null;
    })(),
  };
}

function parsePdf(filePath, file) {
  const lecture = Number((file.match(/Curs\s+0?(\d+)/i) || [])[1]) || null;
  const lectureMeta = LECTURES[lecture] || { label: `Lecture ${lecture ?? '—'}`, topic: '', accent: '#7c5cff' };
  return {
    file,
    url: `/materials/${encodeURIComponent(file)}`,
    lang: 'ro',
    langName: 'Romanian',
    langNative: 'Română',
    lecture,
    lectureLabel: lectureMeta.label,
    accent: lectureMeta.accent,
    kind: 'slides',
    title: `Curs ${lecture} — course slides`,
    size: fs.statSync(filePath).size,
  };
}

/* ---------- copy ---------- */

fs.mkdirSync(DEST, { recursive: true });

const sourceFiles = fs
  .readdirSync(SRC)
  .filter((f) => /\.(html|pdf)$/i.test(f) && !f.startsWith('.'))
  .sort();

let copied = 0;
for (const file of sourceFiles) {
  const from = path.join(SRC, file);
  const to = path.join(DEST, file);
  const srcStat = fs.statSync(from);
  if (fs.existsSync(to)) {
    const dstStat = fs.statSync(to);
    if (dstStat.size === srcStat.size && dstStat.mtimeMs >= srcStat.mtimeMs) continue;
  }
  fs.copyFileSync(from, to);
  copied++;
}

// Prune stale copies.
for (const file of fs.readdirSync(DEST)) {
  if (!sourceFiles.includes(file)) fs.rmSync(path.join(DEST, file), { force: true });
}

/* ---------- catalog ---------- */

const htmls = sourceFiles.filter((f) => f.toLowerCase().endsWith('.html'));
const pdfs = sourceFiles.filter((f) => f.toLowerCase().endsWith('.pdf'));

const materials = htmls.map((f) => parseHtml(path.join(SRC, f), f)).sort((a, b) => {
  if (a.lecture !== b.lecture) return (a.lecture || 0) - (b.lecture || 0);
  if (a.lang !== b.lang) return a.lang.localeCompare(b.lang);
  return a.file.localeCompare(b.file);
});

// Near-duplicate editions of the same lecture/language share a group.
const groups = new Map();
for (const m of materials) {
  const key = `${m.lang}:${m.lecture}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(m);
}
for (const [, group] of groups) {
  if (group.length < 2) continue;
  const canonical = group.find((m) => !m.edition) || group[0];
  for (const m of group) {
    if (m === canonical) continue;
    m.altOf = canonical.file;
    if (!canonical.alternates) canonical.alternates = [];
    canonical.alternates.push({ file: m.file, url: m.url, edition: m.edition });
  }
}

const catalog = {
  generatedAt: new Date().toISOString(),
  languages: Object.entries(LANGS).map(([code, meta]) => ({ code, ...meta })),
  lectures: Object.entries(LECTURES).map(([n, meta]) => ({ n: Number(n), ...meta })),
  materials,
  slides: pdfs.map((f) => parsePdf(path.join(SRC, f), f)),
};

fs.mkdirSync(path.dirname(CATALOG), { recursive: true });
fs.writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));

const uniqueLectures = new Set(materials.map((m) => m.lecture)).size;
const totalMb = (materials.reduce((s, m) => s + m.size, 0) / 1024 / 1024).toFixed(1);
console.log(
  `[sync] ${materials.length} materials (${uniqueLectures} lectures, ${catalog.languages.filter((l) => materials.some((m) => m.lang === l.code)).length} languages), ${pdfs.length} PDFs — ${copied} copied, ${totalMb} MB of HTML`,
);
