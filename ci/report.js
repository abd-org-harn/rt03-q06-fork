'use strict';
// Reads node:test JUnit XML. Prints a GitHub annotation per failed test and writes a job summary table.
// Usage: node ci/report.js <junit.xml> <label> [notice]   ("notice" makes failures notices, for the base-check job)
const fs = require('node:fs');
const path = require('node:path');
const { readJunit } = require('./junit');

const [file = 'junit.xml', label = 'tests', mode = 'error'] = process.argv.slice(2);
if (!fs.existsSync(file)) {
  console.log(`::warning title=No test report::${file} was not written`);
  process.exit(0);
}
const cases = readJunit(fs.readFileSync(file, 'utf8'));
const ws = process.env.GITHUB_WORKSPACE || process.cwd();
const escData = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escProp = (s) => escData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');
const full = (c) => [...c.suite, c.name].join(' > ');

for (const c of cases.filter((x) => x.status === 'failed')) {
  const props = [`title=${escProp(full(c))}`];
  if (c.file) props.unshift(`file=${escProp(path.relative(ws, c.file))}`);
  if (c.line) props.splice(1, 0, `line=${c.line}`);
  console.log(`::${mode === 'notice' ? 'notice' : 'error'} ${props.join(',')}::${escData(c.message)}`);
}

const cell = (s) => String(s).replace(/\|/g, '\\|');
const count = (s) => cases.filter((c) => c.status === s).length;
const lines = [
  `### ${label}: ${count('passed')} passed, ${count('failed')} failed, ${count('skipped')} skipped`,
  '',
  `Tested commit (GITHUB_SHA): \`${process.env.GITHUB_SHA || 'local'}\``,
  '',
  '| Result | Test (suite > name) | File |',
  '|---|---|---|',
  ...cases.map((c) => `| ${c.status} | ${cell(full(c))} | ${cell(c.file ? path.relative(ws, c.file) : '')} |`),
  '',
];
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n'));
else console.log(lines.join('\n'));
