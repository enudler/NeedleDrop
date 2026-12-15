// Look up every song's 30-second clip and cover on iTunes once, ahead of time, and save them in previews.json.
// The server reads that file at start, so a game never has to ask iTunes mid-play (iTunes allows only ~20 lookups
// a minute per address, which a busy evening would run through). Songs it can't find stay out of the file and are
// looked up live as before. Resumable: songs already in the file are skipped; `--all` looks everything up again.
//   node scripts/bake-previews.mjs [--all]
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const OUT = new URL('previews.json', root);
const GAP = 3300; // ms between lookups: just under iTunes' ~20 a minute
const songKey = (artist, title) => `${artist}|${title}`.toLowerCase().replace(/\s*\(.*?\)/g, '').replace(/[^\p{L}\p{N}|]+/gu, '');
const all = process.argv.includes('--all');
const baked = !all && existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const save = () => { writeFileSync(new URL('previews.json.tmp', root), JSON.stringify(baked, null, 0).replace(/\],"/g, '],\n"')); renameSync(new URL('previews.json.tmp', root), OUT); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const songs = [['songs.json', false], ['songs-he.json', true], ['songs-rock.json', false]]
  .flatMap(([f, he]) => JSON.parse(readFileSync(new URL(f, root), 'utf8')).map(([artist, title, year, id, country]) => ({ artist, title, id, country: country ?? (he ? 'IL' : 'US') })));
const todo = [...new Map(songs.map(s => [songKey(s.artist, s.title), s])).entries()].filter(([k]) => !baked[k]);
console.log(`${todo.length} to look up, ${Object.keys(baked).length} already baked, ~${Math.ceil(todo.length * GAP / 60000)} min`);

let found = 0, missing = 0, n = 0;
for (const [key, s] of todo) {
  const q = s.id ? new URLSearchParams({ id: s.id, country: s.country })
    : new URLSearchParams({ term: `${s.artist} ${s.title}`, entity: 'song', limit: '10', country: s.country });
  let results = null;
  for (let tries = 0; tries < 5 && !results; tries++) {
    const res = await fetch(`https://itunes.apple.com/${s.id ? 'lookup' : 'search'}?${q}`, { signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (res?.ok) results = (await res.json().catch(() => ({}))).results ?? [];
    else { console.log(`  ${res?.status ?? 'offline'} on ${s.artist} - ${s.title}, waiting`); await sleep(60000); }
  }
  const artist = s.artist.toLowerCase();
  const hit = results?.find(r => r.previewUrl && (s.id || r.artistName.toLowerCase().includes(artist)));
  if (hit) { baked[key] = [hit.previewUrl, hit.artworkUrl100?.replace('100x100', '600x600') ?? null]; found++; }
  else { missing++; console.log(`  no clip: ${s.artist} - ${s.title}`); }
  if (++n % 20 === 0) { save(); console.log(`${n}/${todo.length}`); }
  await sleep(GAP);
}
save();
console.log(`done: ${found} found, ${missing} without a clip, ${Object.keys(baked).length} in previews.json`);
