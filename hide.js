// Hide a name from the daily leaderboard (everyone but that player stops seeing it, today and on later days):
//   docker exec needledrop node hide.js "Some Name"
// With no name, lists what's hidden. To unhide, edit <data>/daily/hidden.json.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hide } from './names.js';

const dir = join(process.env.DATA_DIR || fileURLToPath(new URL('./data', import.meta.url)), 'daily');
const name = process.argv.slice(2).join(' ').trim();
if (!name) {
  try { console.log(JSON.parse(readFileSync(join(dir, 'hidden.json'), 'utf8')).join('\n') || '(nothing hidden)'); } catch { console.log('(nothing hidden)'); }
} else console.log(`hidden: ${hide(dir, name).join(', ')}`);
