(function (root) {
  'use strict';
  const data = root.GoOutData || require('./data.js');
  const clock = root.GoOutTime || require('./time.js');
  const object = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
  const validTime = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  const unique = (values, allowed) => [...new Set(values.filter(value => allowed.includes(value)))];
  const knownIds = new Set(data.venues.map(venue => venue.id));
  const copy = value => JSON.parse(JSON.stringify(value));

  function preferences(input, now = new Date(), allowPast = false) {
    const current = clock.athensNow(now);
    const result = { ...copy(data.defaultPreferences), ...current, timeMode: 'now', sort: 'match' };
    if (!object(input)) return result;
    if (input.area === 'all' || data.areas.includes(input.area)) result.area = input.area;
    if (Number.isFinite(input.budget) && input.budget >= 10 && input.budget <= 50 && input.budget % 5 === 0) result.budget = input.budget;
    if (Array.isArray(input.required)) result.required = unique(input.required, ['food', 'coffee', 'bar']);
    if (Array.isArray(input.wanted)) result.wanted = unique(input.wanted, ['outdoor', 'quiet', 'lively', 'live']);
    if (input.music === 'any' || Object.hasOwn(data.musicLabels, input.music)) result.music = input.music;
    if (input.sort === 'price') result.sort = 'price';
    const dateInRange = clock.isValidDate(input.date) && (allowPast || (input.date >= current.date && input.date <= clock.addDays(current.date, 6)));
    if (input.timeMode === 'fixed' && dateInRange && validTime(input.time)) {
      result.date = input.date;
      result.time = input.time;
      result.timeMode = 'fixed';
    }
    return result;
  }

  function restore(current, legacy, now = new Date()) {
    const isV2 = object(current) && current.version === 2;
    const source = isV2 ? current : (object(legacy) ? legacy : {});
    const storedPrefs = object(source.preferences) ? source.preferences : {};
    const savedSearches = [];
    const ids = new Set();
    if (isV2 && Array.isArray(source.savedSearches)) source.savedSearches.forEach(search => {
      if (!object(search) || typeof search.id !== 'string' || !search.id || ids.has(search.id) || typeof search.name !== 'string' || !search.name.trim() || !object(search.preferences)) return;
      // A broken fixed date must not silently become a reusable "now" search.
      if (search.preferences.timeMode !== 'now' && (search.preferences.timeMode !== 'fixed' || !clock.isValidDate(search.preferences.date) || !validTime(search.preferences.time))) return;
      ids.add(search.id);
      savedSearches.push({ id: search.id, name: search.name.trim().slice(0, 60), preferences: preferences(search.preferences, now, true) });
    });
    return {
      version: 2,
      preferences: preferences(isV2 ? storedPrefs : { ...storedPrefs, timeMode: 'now' }, now),
      favorites: [...new Set((Array.isArray(source.favorites) ? source.favorites : []).filter(id => knownIds.has(id)))],
      feedback: Object.fromEntries(Object.entries(object(source.feedback) ? source.feedback : {}).filter(([id, value]) => knownIds.has(id) && ['like', 'dislike'].includes(value))),
      savedSearches,
      tasteHintDismissed: isV2 && source.tasteHintDismissed === true
    };
  }

  function applySearch(search, now = new Date()) {
    const selected = preferences(search.preferences, now, true);
    const today = clock.athensNow(now).date;
    const needsDate = selected.timeMode === 'fixed' && (selected.date < today || selected.date > clock.addDays(today, 6));
    return { preferences: selected, needsDate };
  }

  const api = { preferences, restore, applySearch };
  root.GoOutState = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
