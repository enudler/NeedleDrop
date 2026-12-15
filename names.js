// Names on the public daily leaderboard: turn away the worst words, and let the owner hide a name by hand.
// Party rooms are private among friends, so they aren't filtered.
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// matched inside the name once it's squashed (lowercase, look-alike digits turned to letters, everything else dropped),
// so "N1 gg-er" is caught too. Kept to words that are never part of an innocent name
const ANYWHERE = ['nigger', 'nigga', 'faggot', 'retard', 'tranny', 'rapist', 'hitler', 'heilhitler', 'siegheil', 'whitepower',
  'cunt', 'fuck', 'motherf', 'shit', 'bitch', 'whore', 'slut', 'pussy', 'penis', 'vagina', 'porn', 'jizz', 'dildo', 'blowjob',
  'handjob', 'pedo', 'molest',
  // Hebrew
  'זונה', 'שרמוטה', 'מניאק', 'מזדיין', 'לזיין', 'זיון', 'קוקסינל', 'היטלר', 'פדופיל', 'ערבוש', 'כושי'];
// only as a whole word: these sit inside ordinary words or names (Dickens, Hancock, grapes, analysis, cucumber, Nazir, spicy)
const WHOLE = ['ass', 'asshole', 'fag', 'tit', 'tits', 'hoe', 'cum', 'dick', 'cock', 'spic', 'anal', 'rape', 'chink', 'kike', 'kkk',
  'nazi', 'boob', 'boobs', 'כוס', 'זין', 'נאצי', 'אנס'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };
const squash = s => [...s.toLowerCase()].map(c => LEET[c] ?? c).join('').replace(/[^\p{L}]+/gu, '').replace(/(.)\1+/gu, '$1');
const SQUASHED = ANYWHERE.map(w => w.replace(/(.)\1+/gu, '$1'));

export function badName(name) {
  const flat = squash(name);
  if (SQUASHED.some(w => flat.includes(w))) return true;
  const words = name.toLowerCase().split(/[^\p{L}\p{N}@$!]+/u).map(w => [...w].map(c => LEET[c] ?? c).join(''));
  return WHOLE.some(w => words.includes(w));
}

// hidden names live in <data>/hidden.json (a list, any case), added with `node hide.js "Name"` inside the container.
// Re-read when the file changes; a hidden player still sees their own row, nobody else does
export function hiddenNames(dir) {
  const file = join(dir, 'hidden.json');
  let mtime = -1, names = new Set();
  return () => {
    try {
      const m = statSync(file).mtimeMs;
      if (m !== mtime) { mtime = m; names = new Set(JSON.parse(readFileSync(file, 'utf8')).map(n => String(n).trim().toLowerCase())); }
    } catch { names = new Set(); mtime = -1; }
    return names;
  };
}
export function hide(dir, name) {
  const file = join(dir, 'hidden.json');
  let list = [];
  try { list = JSON.parse(readFileSync(file, 'utf8')); } catch {}
  if (!list.some(n => n.toLowerCase() === name.toLowerCase())) list.push(name);
  writeFileSync(file, JSON.stringify(list, null, 1));
  return list;
}
