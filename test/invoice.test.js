'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const inv = require('../src/invoice');

const sample = (over = {}) => ({
  number: 'INV-0001',
  dueDate: '2026-11-01',
  paid: false,
  lines: [{ qty: 2, unitCents: 1250 }, { qty: 1, unitCents: 999 }],
  ...over,
});

test('LL-FRD-7.AC1 invoice subtotal sums line items', () => {
  assert.equal(inv.subtotalCents(sample().lines), 3499);
});

test('LL-FRD-7.AC2 late fee shown on overdue invoice', () => {
  const r = inv.renderInvoice(sample(), '2026-12-01');
  assert.equal(r.lateFeeCents, 500);
  assert.equal(r.totalCents, 3999);
});

test('LL-FRD-7.AC3 late fee capped at 20 percent of subtotal', () => {
  const small = sample({ lines: [{ qty: 1, unitCents: 2000 }] });
  assert.equal(inv.lateFeeCents(small, '2026-12-01'), 400);
});

// Edge case for matching: two criterion IDs in one test name.
test('LL-FRD-7.AC4 LL-FRD-9.AC1 paid invoice is never overdue', () => {
  assert.equal(inv.isOverdue(sample({ paid: true }), '2026-12-01'), false);
});

// Edge case for matching: lower case and brackets.
test('[ll-frd-7.ac5] no late fee before the due date', () => {
  assert.equal(inv.lateFeeCents(sample(), '2026-10-30'), 0);
});
