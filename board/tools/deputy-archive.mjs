// Archive a Deputy pool worker's transcripts before its history is cleared.
// Usage: node deputy-archive.mjs <pool-name e.g. pool-03> <label e.g. before-1184>
// Copies every *.jsonl in that worker's Claude project folder(s) to
// <board folder>/transcripts/<pool>/<label>-<utc>/ (the board folder is this script's parent's parent).
// Keep transcripts/ in .gitignore: transcripts are private.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const [pool, label = 'archive'] = process.argv.slice(2);
if (!/^pool-\d\d$/.test(pool || '')) { console.error('usage: deputy-archive.mjs pool-NN <label>'); process.exit(2); }
const projects = path.join(os.homedir(), '.claude', 'projects');
const dirs = fs.readdirSync(projects).filter(d => d.includes(`-claude-worktrees-${pool}-`));
if (!dirs.length) { console.error(`no project folder for ${pool} under ${projects}`); process.exit(1); }
const stamp = new Date().toISOString().replace(/[:.]/g, '').slice(0, 15) + 'Z';
const board = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(board, 'transcripts', pool, `${label}-${stamp}`);
fs.mkdirSync(out, { recursive: true });
let n = 0;
for (const d of dirs) {
  for (const f of fs.readdirSync(path.join(projects, d))) {
    const src = path.join(projects, d, f);
    if (f.endsWith('.jsonl') || (fs.statSync(src).isDirectory())) {
      fs.cpSync(src, path.join(out, f), { recursive: true }); n++;
    }
  }
}
console.log(`archived ${n} item(s) to ${out}`);
