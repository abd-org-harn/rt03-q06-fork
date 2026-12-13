'use strict';
// Fake reminder module for the RT-03 T4 test. Invented data only.

const SCHEDULE_DAYS = [7, 14];

function daysOverdue(invoice, today) {
  const ms = Date.parse(`${today}T00:00:00Z`) - Date.parse(`${invoice.dueDate}T00:00:00Z`);
  return Math.max(0, Math.round(ms / 86400000));
}

function needsReminder(invoice, today) {
  return !invoice.paid && SCHEDULE_DAYS.includes(daysOverdue(invoice, today));
}

function reminderText(invoice) {
  return `Invoice ${invoice.number} is overdue.`;
}

module.exports = { SCHEDULE_DAYS, daysOverdue, needsReminder, reminderText };
