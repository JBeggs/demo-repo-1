import type { OnboardingState, PageHeroContent } from './types';
import { ANSWER_TEXT_FIELDS } from './answer-review-fields';

const WORD = /[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu;

function words(text: string): string[] {
  return text.match(WORD) ?? [];
}

/** Plain text of a value: page-hero JSON becomes "title heading intro", anything else is itself. */
export function answerFixPlainText(value: string): string {
  const t = value.trim();
  if (t.startsWith('{')) {
    try {
      const hero = JSON.parse(t) as PageHeroContent;
      if (hero && typeof hero === 'object') {
        return [hero.title, hero.heading, hero.intro].filter(Boolean).join(' ');
      }
    } catch {
      /* not JSON — plain text */
    }
  }
  return t;
}

function levenshtein(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, k) => k);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let k = 1; k <= y.length; k++) {
      cur[k] = Math.min(prev[k] + 1, cur[k - 1] + 1, prev[k - 1] + (x[i - 1] === y[k - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[y.length];
}

/** Cost 0..1 of reading `a` as a misspelling of `b`; Infinity when they are not alike. */
function typoCost(a: string, b: string): number {
  if (a === b) return 0;
  const longest = Math.max([...a].length, [...b].length);
  if (Math.min([...a].length, [...b].length) < 3) return Infinity;
  const d = levenshtein(a, b);
  return d <= Math.max(1, Math.floor(longest * 0.3)) ? d / longest : Infinity;
}

type TokenPair = [string, string];

/**
 * Align the words removed and added in one diff hunk and return the misspelled-token corrections:
 * one word to one word, two words run together ("reg oor" -> "regoor") or one word split in two.
 */
function alignHunk(removed: string[], added: string[]): TokenPair[] {
  const p = removed.length;
  const q = added.length;
  if (p === 1 && q === 1) return [[removed[0], added[0]]];
  type Cell = { cost: number; from?: [number, number]; pair?: TokenPair };
  const f: Cell[][] = Array.from({ length: p + 1 }, () => Array.from({ length: q + 1 }, () => ({ cost: Infinity })));
  f[0][0] = { cost: 0 };
  const relax = (i: number, j: number, cost: number, from: [number, number], pair?: TokenPair) => {
    if (cost < f[i][j].cost) f[i][j] = { cost, from, pair };
  };
  for (let i = 0; i <= p; i++) {
    for (let j = 0; j <= q; j++) {
      const here = f[i][j].cost;
      if (here === Infinity) continue;
      if (i < p) relax(i + 1, j, here + 1, [i, j]);
      if (j < q) relax(i, j + 1, here + 1, [i, j]);
      if (i < p && j < q) {
        const c = typoCost(removed[i], added[j]);
        if (c < Infinity) relax(i + 1, j + 1, here + 0.1 + c, [i, j], [removed[i], added[j]]);
      }
      if (i + 1 < p && j < q) {
        const c = typoCost(removed[i] + removed[i + 1], added[j]);
        if (c < Infinity) relax(i + 2, j + 1, here + 0.2 + c, [i, j], [`${removed[i]} ${removed[i + 1]}`, added[j]]);
      }
      if (i < p && j + 1 < q) {
        const c = typoCost(removed[i], added[j] + added[j + 1]);
        if (c < Infinity) relax(i + 1, j + 2, here + 0.2 + c, [i, j], [removed[i], `${added[j]} ${added[j + 1]}`]);
      }
    }
  }
  const out: TokenPair[] = [];
  let cell: [number, number] = [p, q];
  while (cell[0] > 0 || cell[1] > 0) {
    const c = f[cell[0]][cell[1]];
    if (!c.from) break;
    if (c.pair) out.unshift(c.pair);
    cell = c.from;
  }
  return out;
}

const PREFIXED_NOUN = /^(\p{Ll}+)(\p{Lu}[\p{L}\p{M}'’-]*)$/u;

/** Normalise one token correction: hyphen parts, then Bantu noun prefixes on proper nouns. */
function tokenCorrections(oldText: string, newText: string): TokenPair[] {
  const oldParts = oldText.split('-');
  const newParts = newText.split('-');
  if (oldParts.length > 1 && oldParts.length === newParts.length) {
    return oldParts.flatMap((o, k) => (o !== newParts[k] ? tokenCorrections(o, newParts[k]) : []));
  }
  // Bantu-language noun prefixes attach to proper nouns (kwiAfirka, baseAfirka): when both sides
  // carry the same lowercase prefix, correct the proper-noun stem so it also reaches the same
  // name under other prefixes.
  const oldM = PREFIXED_NOUN.exec(oldText);
  const newM = PREFIXED_NOUN.exec(newText);
  if (oldM && newM && oldM[1] === newM[1]) return [[oldM[2], newM[2]]];
  return [[oldText, newText]];
}

/**
 * Per-token corrections (old word/phrase -> new word/phrase) that turn `from` into `to`. When one
 * edit rewrites several words at once, each misspelled word is paired with its correction on its
 * own, so every one of them can be fixed wherever else it appears.
 */
export function answerFixReplacements(from: string, to: string): [string, string][] {
  const a = words(answerFixPlainText(from));
  const b = words(answerFixPlainText(to));
  const n = a.length;
  const m = b.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const out: [string, string][] = [];
  const seen = new Set<string>();
  const add = (oldText: string, newText: string) => {
    for (const [o, nw] of tokenCorrections(oldText, newText)) {
      if (o === nw || o.replace(/\s/g, '').length < 3 || seen.has(o)) continue;
      seen.add(o);
      out.push([o, nw]);
    }
  };
  let i = 0;
  let j = 0;
  let removed: string[] = [];
  let added: string[] = [];
  const flush = () => {
    if (removed.length && added.length) for (const [o, nw] of alignHunk(removed, added)) add(o, nw);
    removed = [];
    added = [];
  };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      flush();
      i++;
      j++;
    } else if (j >= m || (i < n && lcs[i + 1][j] >= lcs[i][j + 1])) {
      removed.push(a[i++]);
    } else {
      added.push(b[j++]);
    }
  }
  flush();
  return out;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceAll(text: string, pairs: [string, string][]): string {
  let out = text;
  for (const [oldText, newText] of pairs) {
    const pattern = oldText.split(' ').map(escapeRegExp).join('\\s+');
    // A capitalised stem (a proper noun) may follow a lowercase noun prefix: baseAfirka.
    const left = /^\p{Lu}/u.test(oldText) ? '(?<![\\p{Lu}\\p{N}])' : '(?<![\\p{L}\\p{M}\\p{N}])';
    out = out.replace(new RegExp(`${left}${pattern}(?![\\p{L}\\p{M}\\p{N}])`, 'gu'), newText);
  }
  return out;
}

/**
 * After a reviewed value changes from `from` to `to`, carry the same correction into every other
 * place that text was copied to: the business answers, the drafted page copy, the published About
 * body and the product text. Exact matches of the whole old value are replaced as well.
 */
export function propagateAnswerFix(
  state: OnboardingState,
  from: string,
  to: string
): OnboardingState {
  const pairs = answerFixReplacements(from, to);
  const wholeFrom = from.trim();
  const wholeTo = to.trim();
  const fix = (text: string | undefined): string | undefined => {
    if (!text) return text;
    if (wholeFrom && !wholeFrom.startsWith('{') && text.trim() === wholeFrom) return wholeTo;
    return replaceAll(text, pairs);
  };

  const next: OnboardingState = { ...state };
  for (const key of ANSWER_TEXT_FIELDS) {
    const v = fix(state[key]);
    if (v !== state[key]) next[key] = v;
  }
  const about = fix(state.aboutContent);
  if (about !== state.aboutContent) next.aboutContent = about;

  if (state.pageContent) {
    const pc = { ...state.pageContent };
    for (const key of ['about', 'contact', 'shop'] as const) {
      const hero = state.pageContent[key];
      if (!hero) continue;
      pc[key] = {
        ...hero,
        title: replaceAll(hero.title ?? '', pairs),
        heading: replaceAll(hero.heading ?? '', pairs),
        intro: replaceAll(hero.intro ?? '', pairs),
      };
    }
    next.pageContent = pc;
  }
  if (state.products?.length) {
    next.products = state.products.map((p) => ({
      ...p,
      name: replaceAll(p.name, pairs),
      description: replaceAll(p.description, pairs),
      categoryName: p.categoryName ? replaceAll(p.categoryName, pairs) : p.categoryName,
    }));
  }
  return next;
}
