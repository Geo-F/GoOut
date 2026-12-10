const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const data = require('./data.js');
const { isOpen, recommend, explainExcluded, availability } = require('./recommender.js');

const preferences = (changes = {}) => ({ ...data.defaultPreferences, date: '2026-12-10', time: '14:00', timeMode: 'manual', ...changes });
const ids = (results) => results.map((entry) => entry.venue.id);
const venue = (id) => data.venues.find((entry) => entry.id === id);
const lookup = (id, changes = {}) => availability(venue(id), preferences(changes));

test('opening intervals include opening, exclude closing and cross midnight', () => {
  const overnight = { open: '12:00', close: '02:00' };
  for (const time of ['12:00', '23:59', '00:00', '24:00', '01:59']) assert.equal(isOpen(overnight, time), true);
  for (const time of ['02:00', '11:59', '24:01', 'wrong']) assert.equal(isOpen(overnight, time), false);
  assert.equal(isOpen({ open: '08:00', close: '20:00' }, '20:00'), false);
  assert.equal(isOpen({ open: '09:00', close: '00:00' }, '00:00'), false);
  assert.equal(isOpen({ open: '08:00', close: '08:00' }, '08:00'), false);
  assert.equal(isOpen(null, '12:00'), false);
});

test('all 18 fictional venues have stable unique IDs, image paths and seven-day schedules', () => {
  assert.equal(data.venues.length, 18);
  assert.equal(new Set(data.venues.map(({ id }) => id)).size, 18);
  assert.equal(new Set(data.venues.map(({ image }) => image)).size, 18);
  for (const area of data.areas) assert.equal(data.venues.filter((item) => item.area === area).length, 6);
  for (const id of ['stasi', 'misofeggaro', 'chartino', 'nima', 'mikriavli', 'rythmos', 'kokkos', 'panokipos', 'triapiata', 'defterosgyros', 'proiniselida', 'kryfistoa']) assert.ok(venue(id));
  for (const item of data.venues) {
    assert.equal(item.image, 'assets/venues/' + item.id + '.jpg');
    assert.deepEqual(Object.keys(item.schedule), ['0', '1', '2', '3', '4', '5', '6']);
    assert.notEqual(JSON.stringify(item.schedule[3]), JSON.stringify(item.schedule[6]));
  }
});

test('food excludes closed kitchens while the venue itself remains open', () => {
  assert.ok(ids(recommend(preferences({ area: 'Κουκάκι', time: '22:29' }))).includes('mikriavli'));
  assert.ok(!ids(recommend(preferences({ area: 'Κουκάκι', time: '22:30' }))).includes('mikriavli'));
  const excluded = explainExcluded(preferences({ area: 'Κουκάκι', time: '22:30' })).find((item) => item.venue.id === 'mikriavli');
  assert.ok(excluded.reasons.some((reason) => reason.includes('κουζίνα')));
  assert.ok(!excluded.reasons.some((reason) => reason.includes('Είναι κλειστό')));
});

test('Friday and Saturday selections change venue and kitchen availability', () => {
  const settings = { area: 'all', time: '14:00' };
  assert.ok(!ids(recommend(preferences({ ...settings, date: '2026-12-11' }))).includes('panokipos'));
  assert.ok(ids(recommend(preferences({ ...settings, date: '2026-12-12' }))).includes('panokipos'));
  assert.equal(lookup('mikriavli', { date: '2026-12-11', time: '23:00' }).food, false);
  assert.equal(lookup('mikriavli', { date: '2026-12-12', time: '23:00' }).food, true);
});

test('after midnight uses the previous weekday kitchen, not the coming evening', () => {
  assert.equal(lookup('misofeggaro', { date: '2026-12-12', time: '01:29' }).food, true);
  assert.equal(lookup('misofeggaro', { date: '2026-12-12', time: '01:30' }).food, false);
  assert.equal(lookup('misofeggaro', { date: '2026-12-13', time: '01:59' }).food, true);
  assert.equal(lookup('misofeggaro', { date: '2026-12-13', time: '02:00' }).food, false);
  const sundayMorning = lookup('misofeggaro', { date: '2026-12-13', time: '01:30' });
  assert.equal(sundayMorning.kitchen.close, '02:00');
  assert.ok(sundayMorning.kitchenLabel.includes('από προηγούμενη ημέρα'));
});

test('closed opening days do not erase yesterday continuation or promise tomorrow night', () => {
  assert.equal(lookup('misofeggaro', { date: '2026-12-14', time: '00:30' }).open, true);
  assert.equal(lookup('misofeggaro', { date: '2026-12-14', time: '01:00' }).open, false);
  assert.equal(lookup('misofeggaro', { date: '2026-12-15', time: '00:30' }).open, false);
  assert.equal(lookup('misofeggaro', { date: '2026-12-15', time: '12:00' }).open, true);
});

test('live schedules vary by date and preserve previous-day performance across midnight', () => {
  assert.equal(lookup('nima', { date: '2026-12-11', time: '21:30' }).live, false);
  assert.equal(lookup('nima', { date: '2026-12-12', time: '21:30' }).live, true);
  assert.equal(lookup('nima', { date: '2026-12-13', time: '02:29' }).live, true);
  assert.equal(lookup('nima', { date: '2026-12-13', time: '02:30' }).live, false);
  assert.equal(lookup('nima', { date: '2026-12-15', time: '22:00' }).live, false);
  const result = recommend(preferences({ date: '2026-12-13', time: '01:00', required: ['live'] })).find(({ venue }) => venue.id === 'nima');
  assert.ok(result.reasons.some((reason) => reason.includes('21:30–02:30 (από προηγούμενη ημέρα)')));
});

test('missing schedule information never promises an opening or live performance', () => {
  const incomplete = { ...venue('nima'), schedule: { 4: { hours: { open: '18:00', close: '03:00' } } } };
  const available = availability(incomplete, preferences({ time: '22:00' }));
  assert.equal(available.open, true);
  assert.equal(available.live, false);
  assert.equal(available.liveHours, null);
  assert.equal(availability({ ...incomplete, schedule: undefined }, preferences()).open, false);
});

test('area, budget and required tags remain hard constraints even for liked venues', () => {
  const settings = preferences({ area: 'Παγκράτι', budget: 22, required: ['food', 'quiet'], wanted: ['bar'], time: '13:00' });
  const matches = recommend(settings, { misofeggaro: 'like', mikriavli: 'like', nima: 'like' });
  assert.deepEqual(new Set(ids(matches)), new Set(['stasi', 'chartino']));
  matches.forEach(({ venue, score }) => {
    assert.equal(venue.area, settings.area);
    assert.ok(venue.price <= settings.budget);
    assert.ok(venue.tags.includes('food') && venue.tags.includes('quiet'));
    assert.ok(score >= 0 && score <= 100);
  });
});

test('soft preferences change ranking without removing eligible alternatives', () => {
  const base = preferences({ area: 'Παγκράτι', time: '13:00', wanted: [], music: 'any' });
  const initial = recommend(base), bars = recommend({ ...base, wanted: ['bar'] });
  const jazz = recommend({ ...base, music: 'jazz' });
  assert.deepEqual(new Set(ids(initial)), new Set(ids(bars)));
  assert.equal(bars[0].venue.id, 'misofeggaro');
  assert.ok(jazz[0].venue.music.includes('jazz'));
  assert.ok(bars.find((item) => item.venue.id === 'chartino').tradeoffs.some((reason) => reason.includes('Bar')));
});

test('optional food and live preferences respect the selected date and service times', () => {
  const results = recommend(preferences({ time: '23:45', required: ['bar'], wanted: ['food'] }));
  assert.ok(ids(results).includes('nima'));
  assert.equal(results[0].venue.id, 'misofeggaro');
  const moon = recommend(preferences({ time: '00:30', required: ['bar'], wanted: ['food'] })).find((item) => item.venue.id === 'misofeggaro');
  assert.ok(moon.tradeoffs.some((reason) => reason.includes('κουζίνα είναι κλειστή')));
  const lunch = recommend(preferences({ area: 'Κουκάκι', required: ['food'], wanted: ['live'] })).find(({ venue }) => venue.id === 'rythmos');
  assert.ok(lunch.tradeoffs.some((reason) => reason.includes('20:30–23:30')));
});

test('feedback changes score and transfers preference to similar eligible venues', () => {
  const settings = preferences({ area: 'all', time: '20:30', required: [], wanted: [], budget: 40 });
  const initial = recommend(settings), personalized = recommend(settings, { misofeggaro: 'like' });
  const score = (results, id) => results.find((item) => item.venue.id === id).score;
  assert.ok(score(personalized, 'misofeggaro') > score(initial, 'misofeggaro'));
  assert.ok(score(personalized, 'panokipos') > score(initial, 'panokipos'));
  assert.ok(score(recommend(settings, { misofeggaro: 'dislike' }), 'misofeggaro') < score(initial, 'misofeggaro'));
  assert.deepEqual(new Set(ids(initial)), new Set(ids(personalized)));
});

test('price sorting keeps all matches and their scores with deterministic tie breaks', () => {
  const settings = preferences({ area: 'all', time: '20:30', required: [], budget: 40 });
  const feedback = { misofeggaro: 'like' };
  const ranked = recommend(settings, feedback), priced = recommend({ ...settings, sort: 'price' }, feedback);
  assert.deepEqual(new Set(ids(ranked)), new Set(ids(priced)));
  assert.deepEqual(new Map(ranked.map(({ venue, score }) => [venue.id, score])), new Map(priced.map(({ venue, score }) => [venue.id, score])));
  for (let index = 1; index < priced.length; index++) {
    const first = priced[index - 1], second = priced[index];
    assert.ok(first.venue.price <= second.venue.price);
    if (first.venue.price === second.venue.price) assert.ok(first.score >= second.score);
    if (first.venue.price === second.venue.price && first.score === second.score) assert.ok(first.venue.id.localeCompare(second.venue.id) < 0);
  }
  assert.deepEqual(priced, recommend({ ...settings, sort: 'price' }, feedback));
});

test('lunch, coffee, evening and no-result scenarios remain usable', () => {
  assert.ok(recommend(preferences({ area: 'all', time: '13:30' })).length >= 7);
  assert.ok(ids(recommend(preferences({ area: 'Κουκάκι', time: '09:00', budget: 15, required: ['coffee'], wanted: [] }))).includes('kokkos'));
  assert.ok(recommend(preferences({ area: 'all', time: '22:30', required: ['bar'] })).length >= 5);
  assert.deepEqual(recommend(preferences({ time: '05:30' })), []);
  assert.equal(explainExcluded(preferences({ time: '05:30' })).length, 18);
});

test('invalid input cannot create false-positive hard-filter matches', () => {
  for (const changes of [{ time: 'wrong' }, { time: '24:00' }, { date: '2026-02-30' }, { date: '' }, { date: null }, { budget: 'wrong' }, { budget: null }, { budget: -1 }, { area: 'unknown' }, { required: ['unknown-feature'] }]) assert.deepEqual(recommend(preferences(changes)), []);
  assert.deepEqual(ids(recommend(preferences({ wanted: ['unknown-feature'], music: 'unknown' }))), ids(recommend(preferences({ wanted: [], music: 'any' }))));
  assert.deepEqual(recommend(preferences(), { invented: 'like', stasi: 'invalid' }), recommend(preferences()));
  assert.deepEqual(recommend(preferences({ budget: '30' })), recommend(preferences({ budget: 30 })));
});

test('favorites are independent of recommendation feedback', () => {
  const base = preferences({ area: 'all', time: '20:30' });
  assert.deepEqual(recommend({ ...base, favorites: ['stasi', 'misofeggaro'] }), recommend(base));
});

test('recommendations do not mutate preferences, feedback or venue data', () => {
  const settings = preferences({ required: ['food'], wanted: ['bar', 'outdoor'] }), feedback = { stasi: 'like' };
  const before = JSON.stringify({ settings, feedback, venues: data.venues });
  recommend(settings, feedback);
  explainExcluded(settings);
  availability(venue('nima'), settings);
  assert.equal(JSON.stringify({ settings, feedback, venues: data.venues }), before);
});

test('ordinary browser scripts load without Node, imports or network; missing dates use Athens now', () => {
  const realDate = Date;
  class FrozenDate extends realDate { constructor(...args) { super(...(args.length ? args : ['2026-12-10T12:00:00Z'])); } }
  const context = vm.createContext({ Date: FrozenDate });
  for (const file of ['time.js', 'data.js', 'recommender.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, { filename: file });
  assert.equal(context.GoOutData.venues.length, 18);
  assert.ok(context.GoOutEngine.recommend().length > 0);
  assert.deepEqual(ids(context.GoOutEngine.recommend()), ids(context.GoOutEngine.recommend({ date: '2026-12-10', time: '14:00' })));
  assert.deepEqual(context.GoOutEngine.recommend(), context.GoOutEngine.recommend(null));
});
