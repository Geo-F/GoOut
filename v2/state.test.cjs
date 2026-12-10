const test = require('node:test');
const assert = require('node:assert/strict');
const state = require('./state.js');
const now = new Date('2026-12-10T12:05:00Z');
const fixed = { timeMode: 'fixed', date: '2026-12-12', time: '21:30', area: 'all', budget: 40, required: ['bar'], wanted: ['live'], music: 'jazz', sort: 'price' };

test('fresh defaults use Athens current time, including a different UTC calendar date', () => {
  assert.equal(state.preferences({}, now).time, '14:05');
  const late = state.preferences({}, new Date('2026-12-10T23:15:00Z'));
  assert.equal(late.date, '2026-12-11');
  assert.equal(late.time, '01:15');
});

test('v1 migration keeps favorites, feedback and filters but replaces its sample time', () => {
  const migrated = state.restore(null, { preferences: { ...fixed, day: 'saturday', time: '14:00' }, favorites: ['stasi', 'stasi', 'missing'], feedback: { stasi: 'like', nima: 'dislike', missing: 'like' } }, now);
  assert.deepEqual(migrated.favorites, ['stasi']);
  assert.deepEqual(migrated.feedback, { stasi: 'like', nima: 'dislike' });
  assert.equal(migrated.preferences.area, 'all');
  assert.equal(migrated.preferences.budget, 40);
  assert.equal(migrated.preferences.timeMode, 'now');
  assert.equal(migrated.preferences.time, '14:05');
});

test('v2 respects fixed dates and re-resolves now, with expired fixed dates reset to now', () => {
  assert.deepEqual(state.preferences(fixed, now), fixed);
  const restored = state.restore({ version: 2, preferences: { ...fixed, timeMode: 'now', time: '00:00' } }, null, now);
  assert.equal(restored.preferences.time, '14:05');
  assert.equal(state.preferences({ ...fixed, date: '2026-12-09' }, now).timeMode, 'now');
});

test('saved queries retain all filters and expired dates require a new selection', () => {
  const source = { version: 2, savedSearches: [{ id: 'one', name: 'Jazz το Σάββατο', preferences: fixed }] };
  const restored = state.restore(source, null, now);
  assert.deepEqual(restored.savedSearches[0].preferences, fixed);
  assert.equal(state.applySearch(restored.savedSearches[0], now).needsDate, false);
  const expired = state.applySearch(restored.savedSearches[0], new Date('2026-12-13T10:00:00Z'));
  assert.equal(expired.needsDate, true);
  assert.equal(expired.preferences.date, '2026-12-12');
  assert.equal(source.savedSearches[0].preferences.date, '2026-12-12');
});

test('a saved now search follows the clock when reused instead of restoring old results', () => {
  const result = state.applySearch({ preferences: { ...fixed, timeMode: 'now' } }, new Date('2026-12-20T08:40:00Z'));
  assert.equal(result.needsDate, false);
  assert.equal(result.preferences.date, '2026-12-20');
  assert.equal(result.preferences.time, '10:40');
  assert.equal(result.preferences.sort, 'price');
});

test('corrupt local storage and searches cannot inject unknown filters or crash restoration', () => {
  assert.equal(state.restore([], null, now).version, 2);
  const restored = state.restore({ version: 2, preferences: { budget: -1, required: ['food', 'unknown', 'food'] }, favorites: {}, feedback: [], savedSearches: [null, {}, { id: 'bad', name: 'bad', preferences: { timeMode: 'fixed', date: '2026-02-31', time: '25:00' } }] }, null, now);
  assert.deepEqual(restored.preferences.required, ['food']);
  assert.deepEqual(restored.savedSearches, []);
  assert.deepEqual(restored.favorites, []);
});
