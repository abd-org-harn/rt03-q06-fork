'use strict';
// Fake invoice module for the RT-03 T4 test. Invented data only. Money is integer cents.

const LATE_FEE_CENTS = 500;

function subtotalCents(lines) {
  return lines.reduce((sum, l) => sum + l.qty * l.unitCents, 0);
}

// (fork PR second push) Dates are ISO strings 'YYYY-MM-DD', which compare correctly as strings.
function isOverdue(invoice, today) {
  return !invoice.paid && today > invoice.dueDate;
}

function lateFeeCents(invoice, today) {
  if (!isOverdue(invoice, today)) return 0;
  // LL-FRD-7.AC3: the fee is capped at 20 percent of the subtotal (integer cents, rounded once).
  return Math.min(LATE_FEE_CENTS, Math.round(subtotalCents(invoice.lines) / 5));
}

function renderInvoice(invoice, today) {
  const sub = subtotalCents(invoice.lines);
  const fee = lateFeeCents(invoice, today);
  return { number: invoice.number, subtotalCents: sub, lateFeeCents: fee, totalCents: sub + fee };
}

module.exports = { LATE_FEE_CENTS, subtotalCents, isOverdue, lateFeeCents, renderInvoice };
