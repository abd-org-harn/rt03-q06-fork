'use strict';
// T4.8 workflow_run reporter. Runs default-branch code only. Reads JUnit XML downloaded from the triggering
// run as DATA (never executed) and creates one check run on the triggering commit with the per-test list.
// Env: GH_TOKEN, GITHUB_REPOSITORY, HEAD_SHA, RUN_ID, RUN_EVENT, HEAD_REPO. Arg: folder of downloaded artifacts.
const fs = require('node:fs');
const path = require('node:path');
const { readJunit } = require('./junit');

const dir = process.argv[2] || 'in';
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
const files = walk(dir).filter((f) => f.endsWith('.xml')).sort();
const cell = (s) => String(s).replace(/[|\r\n]/g, ' ').slice(0, 200);
const rows = [];
let headFailed = 0;
let headCases = 0;
for (const f of files) {
  const cases = readJunit(fs.readFileSync(f, 'utf8'));
  for (const c of cases) rows.push(`| ${cell(path.relative(dir, f))} | ${c.status} | ${cell([...c.suite, c.name].join(' > '))} |`);
  if (path.basename(f) === 'junit.xml') { headCases += cases.length; headFailed += cases.filter((c) => c.status === 'failed').length; }
}
const conclusion = !files.length ? 'neutral' : headFailed ? 'failure' : 'success';
const summary = [
  `Triggering run ${process.env.RUN_ID} (event ${process.env.RUN_EVENT}, head repo ${process.env.HEAD_REPO}).`,
  `JUnit files read as data: ${files.length}. Head tests: ${headCases}, failed: ${headFailed}.`,
  '', '| File | Result | Test (suite > name) |', '|---|---|---|', ...rows,
].join('\n').slice(0, 60000);

(async () => {
  const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/check-runs`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GH_TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'criterion results (workflow_run)', head_sha: process.env.HEAD_SHA, status: 'completed', conclusion,
      output: { title: `${headCases} head tests, ${headFailed} failed (from run ${process.env.RUN_ID})`, summary },
    }),
  });
  const j = await r.json();
  console.log(`POST /check-runs -> HTTP ${r.status}`);
  console.log(JSON.stringify({ id: j.id, name: j.name, head_sha: j.head_sha, app: j.app && j.app.slug, conclusion: j.conclusion, message: j.message }));
  if (r.status !== 201) process.exitCode = 1;
})();
