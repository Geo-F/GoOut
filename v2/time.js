(function (root) {
  'use strict';

  const weekdays = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
  const athensClock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });

  function athensNow(now = new Date()) {
    const instant = now instanceof Date ? now : new Date(now);
    if (!Number.isFinite(instant.getTime())) throw new RangeError('Invalid instant');
    const parts = Object.fromEntries(athensClock.formatToParts(instant).map(({ type, value }) => [type, value]));
    return { date: parts.year + '-' + parts.month + '-' + parts.day, time: parts.hour + ':' + parts.minute };
  }

  function isValidDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function addDays(value, count) {
    if (!isValidDate(value) || !Number.isInteger(count)) return null;
    const date = new Date(value + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() + count);
    return date.toISOString().slice(0, 10);
  }

  function dateLabel(value, nowDate = athensNow().date) {
    if (!isValidDate(value)) return 'Επίλεξε ημέρα';
    if (value === nowDate) return 'Σήμερα';
    if (value === addDays(nowDate, 1)) return 'Αύριο';
    return weekdays[new Date(value + 'T12:00:00Z').getUTCDay()] + ', ' + value.slice(8) + '/' + value.slice(5, 7);
  }

  function dayOptions(nowDate = athensNow().date) {
    if (!isValidDate(nowDate)) return [];
    return Array.from({ length: 7 }, (_, index) => {
      const value = addDays(nowDate, index);
      return { value, label: dateLabel(value, nowDate) };
    });
  }

  const time = { athensNow, addDays, isValidDate, dateLabel, dayOptions };
  root.GoOutTime = time;
  if (typeof module !== 'undefined' && module.exports) module.exports = time;
})(typeof globalThis !== 'undefined' ? globalThis : window);
