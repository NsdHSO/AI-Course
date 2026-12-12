import raw from '../data/catalog.json';

export interface Material {
  file: string;
  url: string;
  lang: string;
  langName: string;
  langNative: string;
  dir: 'ltr' | 'rtl';
  lecture: number | null;
  lectureLabel: string;
  topic: string;
  accent: string;
  design: 'classic' | 'studio';
  parts: string[];
  title: string;
  headline: string;
  lead: string;
  words: number;
  minutes: number;
  stats: { h2: number; h3: number; canvas: number; inputs: number; dataW: number; katex: boolean };
  widgets: number;
  size: number;
  edition: string | null;
  altOf?: string;
  alternates?: { file: string; url: string; edition: string | null }[];
}

export interface Language {
  code: string;
  name: string;
  native: string;
  dir: 'ltr' | 'rtl';
  flag: string;
}

export interface LectureMeta {
  n: number;
  label: string;
  topic: string;
  accent: string;
}

export interface Slide {
  file: string;
  url: string;
  lang: string;
  langName: string;
  langNative: string;
  lecture: number | null;
  lectureLabel: string;
  accent: string;
  kind: 'slides';
  title: string;
  size: number;
}

const BASE = import.meta.env.BASE_URL || '/';

function withBase(url: string): string {
  if (BASE === '/' || !url.startsWith('/')) return url;
  return BASE + url.slice(1);
}

export const materials = (raw.materials as Material[]).map((m) => ({ ...m, url: withBase(m.url) }));
export const slides = (raw.slides as Slide[]).map((s) => ({ ...s, url: withBase(s.url) }));
export const languages = raw.languages as Language[];
export const lectureMeta = raw.lectures as LectureMeta[];

export const canonical = materials.filter((m) => !m.altOf);

export function slugOf(file: string): string {
  return file
    .replace(/\.html$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function hrefOf(m: Material): string {
  return `${BASE}read/${slugOf(m.file)}`;
}

export interface LectureEntry extends LectureMeta {
  editions: Material[];
  canonical: Material | null;
  languages: { code: string; materials: Material[] }[];
  minutes: number;
  widgets: number;
}

export const lectures: LectureEntry[] = lectureMeta.map((meta) => {
  const editions = canonical
    .filter((m) => m.lecture === meta.n)
    .sort((a, b) => a.lang.localeCompare(b.lang));

  const byLang = new Map<string, Material[]>();
  for (const m of editions) {
    if (!byLang.has(m.lang)) byLang.set(m.lang, []);
    byLang.get(m.lang)!.push(m);
  }

  const primary = editions.find((m) => m.lang === 'en') ?? editions[0] ?? null;

  return {
    ...meta,
    editions,
    canonical: primary,
    languages: [...byLang.entries()].map(([code, ms]) => ({ code, materials: ms })),
    minutes: Math.max(0, ...editions.map((m) => m.minutes)),
    widgets: Math.max(0, ...editions.map((m) => m.widgets)),
  };
});

export const lectureBySlug = new Map<string, Material>();
for (const m of materials) lectureBySlug.set(slugOf(m.file), m);

export const totals = {
  lectures: lectureMeta.length,
  editions: canonical.length,
  languages: new Set(canonical.map((m) => m.lang)).size,
  widgets: lectures.reduce((s, l) => s + l.widgets, 0),
  minutes: canonical.reduce((s, m) => s + m.minutes, 0),
  slides: slides.length,
};
