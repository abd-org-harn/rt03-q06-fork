'use strict';
const { describe, it, test } = require('node:test');
const assert = require('node:assert/strict');
const rem = require('../src/reminder');

const due = (over = {}) => ({ number: 'INV-0002', dueDate: '2026-11-01', paid: false, ...over });

// Edge case for matching: the criterion ID is only in the suite (describe) name.
describe('LL-FRD-8.AC1 reminder schedule', () => {
  it('first reminder after 7 days', () => {
    assert.equal(rem.needsReminder(due(), '2026-11-08'), true);
  });
  it('second reminder after 14 days', () => {
    assert.equal(rem.needsReminder(due(), '2026-11-15'), true);
  });
});

// Edge case for matching: parametrised tests that share one name (duplicates).
for (const [today, days] of [['2026-11-08', 7], ['2026-11-15', 14], ['2026-11-02', 1]]) {
  test('LL-FRD-8.AC2 days overdue counted', () => {
    assert.equal(rem.daysOverdue(due(), today), days);
  });
}

// Edge case for matching: parametrised tests with the parameter in the name.
for (const days of [7, 14]) {
  test(`LL-FRD-8.AC3 reminder needed when ${days} days overdue`, () => {
    const today = new Date(Date.parse('2026-11-01T00:00:00Z') + days * 86400000).toISOString().slice(0, 10);
    assert.equal(rem.needsReminder(due(), today), true);
  });
}

test('LL-FRD-8.AC4 reminder text names the invoice', () => {
  assert.match(rem.reminderText(due()), /INV-0002/);
});

// Edge case for matching: a skipped test carries an ID but proves nothing.
test.skip('LL-FRD-9.AC2 escalation after 30 days', () => {
  assert.fail('not built yet');
});
