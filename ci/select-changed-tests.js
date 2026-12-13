'use strict';
// Option B helper. Finds test files added or changed between the merge base and the PR head, and the
// criterion IDs of the tests whose lines changed. Writes GitHub step outputs and base-check.json.
// Env: BASE_SHA, HEAD_SHA. Needs full history (checkout fetch-depth 0).
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
const ID = /\b[A-Za-z]{2,}-[A-Za-z]{2,}-\d+\.[Aa][Cc]\d+\b/g;
const TEST_CALL = /\b(test|it|describe|suite)(\.\w+)?\s*\(/;

const head = process.env.HEAD_SHA;
const mergeBase = git('merge-base', process.env.BASE_SHA, head).trim();
let files = git('diff', '--name-only', '--diff-filter=AMR', mergeBase, head, '--', 'test/')
  .split('\n').filter((f) => /\.test\.[cm]?js$/.test(f));

const ids = new Set();
for (const f of files) {
  const src = git('show', `${head}:${f}`).split('\n');
  const diff = git('diff', '-U0', mergeBase, head, '--', f);
  for (const h of diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const start = Number(h[1]);
    const len = h[2] === undefined ? 1 : Number(h[2]);
    for (let n = Math.max(start, 1); n <= Math.max(start, start + len - 1); n++) {
      for (const id of (src[n - 1] || '').match(ID) || []) ids.add(id);
      for (let k = n - 1; k >= 0; k--) { // nearest enclosing test or suite call above the changed line
        if (TEST_CALL.test(src[k])) { for (const id of src[k].match(ID) || []) ids.add(id); break; }
      }
    }
  }
}

// T4.9 extension: also select the criterion IDs named for the task in the PR title or body (NAMED_IDS_TEXT,
// passed through env, never interpolated into a script), even when their tests are unchanged. Their test
// files are found at head with git grep; unchanged files are the same on base, so they run on base code.
const named = [...new Set(((process.env.NAMED_IDS_TEXT || '').match(ID) || []).map((i) => i.toUpperCase()))];
const namedUnchanged = [];
for (const id of named) {
  if ([...ids].some((x) => x.toUpperCase() === id)) continue;
  let hits = '';
  try { hits = git('grep', '-l', '-i', '-F', id, head, '--', 'test/'); } catch { hits = ''; }
  const found = hits.split('\n').filter(Boolean).map((h) => h.slice(h.indexOf(':') + 1)).filter((f) => /\.test\.[cm]?js$/.test(f));
  if (!found.length) continue;
  ids.add(id);
  namedUnchanged.push({ id, files: found });
  for (const f of found) if (!files.includes(f)) files.push(f);
}

const pattern = [...ids].map((i) => i.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const out = { merge_base: mergeBase, head, files, ids: [...ids], pattern, named_ids: named, named_unchanged: namedUnchanged };
fs.writeFileSync('base-check.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT,
    `merge_base=${mergeBase}\nfiles=${files.join(' ')}\npattern=${pattern}\n`);
}
