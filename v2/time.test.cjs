const test = require('node:test');
const assert = require('node:assert/strict');
const { athensNow, addDays, isValidDate, dateLabel, dayOptions } = require('./time.js');

test('Athens time is independent of host timezone, including summer and date rollover', () => {
  assert.deepEqual(athensNow(new Date('2026-12-10T12:05:00Z')), { date: '2026-12-10', time: '14:05' });
  assert.deepEqual(athensNow(new Date('2026-07-10T21:15:00Z')), { date: '2026-07-11', time: '00:15' });
  assert.deepEqual(athensNow(new Date('2026-12-31T22:00:00Z')), { date: '2027-01-01', time: '00:00' });
});

test('Athens daylight saving transitions use the actual civil clock', () => {
  assert.deepEqual(athensNow(new Date('2026-03-29T00:59:00Z')), { date: '2026-03-29', time: '02:59' });
  assert.deepEqual(athensNow(new Date('2026-03-29T01:00:00Z')), { date: '2026-03-29', time: '04:00' });
  assert.deepEqual(athensNow(new Date('2026-10-25T01:00:00Z')), { date: '2026-10-25', time: '03:00' });
});

test('date validation rejects rollover and malformed values', () => {
  for (const date of ['2026-02-29', '2026-04-31', '2026-13-01', '2026-1-01', '', null, undefined]) assert.equal(isValidDate(date), false);
  assert.equal(isValidDate('2028-02-29'), true);
  assert.equal(isValidDate('2026-12-31'), true);
  assert.throws(() => athensNow('invalid'), RangeError);
});

test('calendar arithmetic crosses month, year and daylight saving boundaries', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(addDays('2026-03-28', 2), '2026-03-30');
  assert.equal(addDays('wrong', 1), null);
});

test('seven date options are consecutive and Greek labels disambiguate dates', () => {
  const options = dayOptions('2026-12-10');
  assert.equal(options.length, 7);
  assert.equal(options[0].label, 'Σήμερα');
  assert.equal(options[1].label, 'Αύριο');
  assert.deepEqual(options[2], { value: '2026-12-12', label: 'Σάββατο, 12/12' });
  assert.equal(options[6].value, '2026-12-16');
  assert.equal(dateLabel('wrong', '2026-12-10'), 'Επίλεξε ημέρα');
  assert.deepEqual(dayOptions('wrong'), []);
});
