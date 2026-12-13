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
const files = git('diff', '--name-only', '--diff-filter=AMR', mergeBase, head, '--', 'test/')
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

const pattern = [...ids].map((i) => i.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const out = { merge_base: mergeBase, head, files, ids: [...ids], pattern };
fs.writeFileSync('base-check.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT,
    `merge_base=${mergeBase}\nfiles=${files.join(' ')}\npattern=${pattern}\n`);
}
