'use strict';
// Minimal reader for the JUnit XML that node:test writes. Node built-ins only.
// Returns one entry per <testcase>: suite path, own name, file, status, first failure line, source line.

const unesc = (s) => s
  .replace(/&#10;/g, '\n').replace(/&#13;/g, '\r').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

function attr(attrs, name) {
  const m = new RegExp(`\\b${name}="([^"]*)"`).exec(attrs);
  return m ? unesc(m[1]) : undefined;
}

function readJunit(xml) {
  const re = /<(\/?)(testsuite|testcase)\b([^>]*?)(\/?)>/g;
  const suites = [];
  const cases = [];
  let m;
  while ((m = re.exec(xml))) {
    const [, close, tag, attrs, selfClose] = m;
    if (tag === 'testsuite') {
      if (close) suites.pop();
      else if (!selfClose) suites.push(attr(attrs, 'name') || '');
      continue;
    }
    if (close) continue;
    const c = { suite: suites.slice(), name: attr(attrs, 'name') || '', file: attr(attrs, 'file') || '', status: 'passed' };
    if (!selfClose) {
      const end = xml.indexOf('</testcase>', re.lastIndex);
      const body = xml.slice(re.lastIndex, end < 0 ? undefined : end);
      if (/<skipped\b/.test(body)) c.status = 'skipped';
      else if (/<(failure|error)\b/.test(body)) {
        c.status = 'failed';
        const msg = /<(?:failure|error)\b[^>]*\bmessage="([^"]*)"/.exec(body);
        c.message = msg ? unesc(msg[1]).split('\n')[0] : 'failed';
        const esc = c.file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const loc = c.file ? new RegExp(`${esc}:(\\d+):(\\d+)`).exec(unesc(body)) : null;
        if (loc) c.line = Number(loc[1]);
      }
    }
    cases.push(c);
  }
  return cases;
}

module.exports = { readJunit };
