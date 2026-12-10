(function (root) {
  'use strict';

  const data = root.GoOutData || (typeof require === 'function' ? require('./data.js') : { venues: [], tagLabels: {}, musicLabels: {}, defaultPreferences: {} });
  const clock = root.GoOutTime || (typeof require === 'function' ? require('./time.js') : null);
  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  function minutes(time) {
    if (time === '24:00') return 0;
    if (typeof time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
    const parts = time.split(':').map(Number);
    return parts[0] * 60 + parts[1];
  }

  // Half-open intervals: the venue is available at opening but not at closing.
  // Overnight intervals cross midnight; equal start/end means closed, not 24h.
  function isOpen(hours, time) {
    if (!hours || typeof hours !== 'object') return false;
    const start = minutes(hours.open);
    const end = minutes(hours.close);
    const at = minutes(time);
    if (start === null || end === null || at === null || start === end) return false;
    return start < end ? at >= start && at < end : at >= start || at < end;
  }

  function normalize(preferences) {
    const input = preferences && typeof preferences === 'object' && !Array.isArray(preferences) ? preferences : {};
    const defaults = data.defaultPreferences;
    const uniqueStrings = (values) => [...new Set(values.filter((value) => typeof value === 'string'))];
    const required = uniqueStrings(Array.isArray(input.required) ? input.required : defaults.required || []);
    const wanted = uniqueStrings(Array.isArray(input.wanted) ? input.wanted : defaults.wanted || [])
      .filter((tag) => hasOwn(data.tagLabels, tag) && !required.includes(tag));
    const budgetInput = input.budget === undefined ? defaults.budget : input.budget;
    const budget = typeof budgetInput === 'number' || (typeof budgetInput === 'string' && budgetInput.trim() !== '') ? Number(budgetInput) : NaN;
    const now = clock.athensNow();
    return {
      date: input.date === undefined ? now.date : input.date,
      time: input.time === undefined ? now.time : input.time,
      area: input.area === undefined ? defaults.area : input.area,
      budget,
      required,
      wanted,
      music: hasOwn(data.musicLabels, input.music) ? input.music : 'any',
      sort: input.sort === 'price' ? 'price' : 'match'
    };
  }

  function validTime(value) {
    return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  }

  // Only the opening day's late segment and the PREVIOUS day's overnight
  // continuation may satisfy a dated visit. Today's future night cannot.
  function serviceAt(venue, field, date, time) {
    const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
    const current = venue.schedule && venue.schedule[weekday];
    const previous = venue.schedule && venue.schedule[(weekday + 6) % 7];
    const at = minutes(time);
    const validInterval = (value) => value && minutes(value.open) !== null && minutes(value.close) !== null && minutes(value.open) !== minutes(value.close);
    const todayHours = current && current[field];
    const previousHours = previous && previous[field];
    if (validInterval(previousHours)) {
      const start = minutes(previousHours.open), end = minutes(previousHours.close);
      if (end < start && at < end) return { interval: previousHours, active: true, previousDay: true };
    }
    if (validInterval(todayHours)) {
      const start = minutes(todayHours.open), end = minutes(todayHours.close);
      return { interval: todayHours, active: at >= start && (end < start || at < end), previousDay: false };
    }
    return { interval: null, active: false, previousDay: false };
  }

  function intervalLabel(service, unavailable) {
    if (!service.interval) return unavailable;
    const hours = service.interval;
    const suffix = service.previousDay ? ' (από προηγούμενη ημέρα)' : minutes(hours.close) < minutes(hours.open) ? ' (+1 ημέρα)' : '';
    return hours.open + '–' + hours.close + suffix;
  }

  function availability(venue, preferences) {
    const prefs = normalize(preferences);
    if (!clock.isValidDate(prefs.date) || !validTime(prefs.time)) {
      return { open: false, food: false, live: false, hours: null, kitchen: null, liveHours: null,
        hoursLabel: 'Επίλεξε έγκυρη ημέρα και ώρα', kitchenLabel: 'Επίλεξε έγκυρη ημέρα και ώρα', liveLabel: 'Επίλεξε έγκυρη ημέρα και ώρα' };
    }
    const opening = serviceAt(venue, 'hours', prefs.date, prefs.time);
    const kitchen = serviceAt(venue, 'kitchen', prefs.date, prefs.time);
    const live = serviceAt(venue, 'liveHours', prefs.date, prefs.time);
    return {
      open: opening.active,
      food: opening.active && venue.tags.includes('food') && kitchen.active,
      live: opening.active && venue.tags.includes('live') && live.active,
      hours: opening.interval, kitchen: kitchen.interval, liveHours: live.interval,
      hoursLabel: intervalLabel(opening, 'Κλειστό αυτή την ημέρα'),
      kitchenLabel: intervalLabel(kitchen, 'Δεν λειτουργεί αυτή την ημέρα'),
      liveLabel: intervalLabel(live, 'Δεν έχει προγραμματιστεί live αυτή την ημέρα')
    };
  }

  function exclusions(venue, preferences) {
    const reasons = [];
    const available = availability(venue, preferences);
    if (preferences.area !== 'all' && venue.area !== preferences.area) reasons.push('Βρίσκεται σε άλλη περιοχή.');
    if (!Number.isFinite(preferences.budget) || preferences.budget < 0) reasons.push('Χρειάζεται έγκυρο όριο κόστους.');
    else if (venue.price > preferences.budget) reasons.push('Ξεπερνά το όριο κόστους ανά άτομο.');
    if (!clock.isValidDate(preferences.date)) reasons.push('Χρειάζεται έγκυρη ημέρα άφιξης.');
    if (!validTime(preferences.time)) reasons.push('Χρειάζεται έγκυρη ώρα άφιξης.');
    if (clock.isValidDate(preferences.date) && validTime(preferences.time) && !available.open) reasons.push('Είναι κλειστό την επιλεγμένη ημέρα και ώρα (' + clock.dateLabel(preferences.date) + ', ' + preferences.time + ').');

    preferences.required.forEach((tag) => {
      if (!venue.tags.includes(tag)) {
        reasons.push(tag === 'food' ? 'Δεν σερβίρει φαγητό.' : 'Δεν διαθέτει το απαραίτητο: ' + (data.tagLabels[tag] || tag) + '.');
      } else if (tag === 'food' && !available.food) {
        reasons.push('Η κουζίνα δεν λειτουργεί την ημέρα και ώρα άφιξής σου.');
      } else if (tag === 'live' && !available.live) {
        reasons.push(liveUnavailable(available));
      }
    });
    return reasons;
  }

  function liveUnavailable(available) {
    return available.liveHours ? 'Η ζωντανή μουσική είναι ' + available.liveLabel + ', εκτός της ώρας άφιξής σου.' : 'Δεν έχει προγραμματιστεί ζωντανή μουσική την επιλεγμένη ημέρα.';
  }

  function availableTag(venue, tag, available) {
    return venue.tags.includes(tag)
      && (tag !== 'food' || available.food)
      && (tag !== 'live' || available.live);
  }

  function similarity(first, second) {
    const firstFeatures = new Set(first.tags.concat(first.music.map((genre) => 'music:' + genre)));
    const secondFeatures = new Set(second.tags.concat(second.music.map((genre) => 'music:' + genre)));
    const intersection = [...firstFeatures].filter((feature) => secondFeatures.has(feature)).length;
    return intersection / new Set([...firstFeatures, ...secondFeatures]).size;
  }

  function feedbackAdjustment(venue, feedback) {
    if (!feedback || typeof feedback !== 'object' || Array.isArray(feedback)) return 0;
    let adjustment = 0;
    let count = 0;
    data.venues.forEach((rated) => {
      if (!hasOwn(feedback, rated.id) || !['like', 'dislike'].includes(feedback[rated.id])) return;
      const direction = feedback[rated.id] === 'like' ? 1 : -1;
      adjustment += direction * (rated.id === venue.id ? 1 : similarity(venue, rated));
      count += 1;
    });
    return count ? 15 * adjustment / count : 0;
  }

  function rank(venue, preferences, feedback) {
    const available = availability(venue, preferences);
    const reasons = ['Ανοιχτό: ' + clock.dateLabel(preferences.date) + ', ' + preferences.time + '.', 'Ενδεικτικά ' + venue.price + ' € / άτομο, εντός budget.'];
    const tradeoffs = [];
    if (preferences.required.includes('food')) reasons.push('Κουζίνα: ' + available.kitchenLabel + '.');
    preferences.required.filter((tag) => tag !== 'food').forEach((tag) => reasons.push(tag === 'live' ? 'Ζωντανή μουσική ' + available.liveLabel + ', την ώρα άφιξής σου.' : 'Διαθέτει: ' + data.tagLabels[tag] + '.'));

    const matchingWanted = preferences.wanted.filter((tag) => availableTag(venue, tag, available));
    matchingWanted.forEach((tag) => reasons.push(tag === 'live' ? 'Ζωντανή μουσική ' + available.liveLabel + ', την ώρα άφιξής σου.' : 'Ταιριάζει στην προτίμησή σου: ' + data.tagLabels[tag] + '.'));
    preferences.wanted.filter((tag) => !matchingWanted.includes(tag)).forEach((tag) => {
      if (tag === 'food' && venue.tags.includes('food')) {
        tradeoffs.push('Το μαγαζί είναι ανοιχτό, αλλά η κουζίνα είναι κλειστή.');
      } else if (tag === 'live' && venue.tags.includes('live')) {
        tradeoffs.push(liveUnavailable(available));
      } else {
        tradeoffs.push('Δεν διαθέτει: ' + data.tagLabels[tag] + '.');
      }
    });

    const musicMatch = preferences.music === 'any' || venue.music.includes(preferences.music);
    if (preferences.music !== 'any') {
      if (musicMatch) reasons.push('Μουσική που διάλεξες: ' + data.musicLabels[preferences.music] + '.');
      else tradeoffs.push('Δεν περιλαμβάνει ' + data.musicLabels[preferences.music] + ' στις μουσικές επιλογές του.');
    }

    const adjustment = feedbackAdjustment(venue, feedback);
    if (adjustment > 1) reasons.push('Ταιριάζει με μαγαζιά που σου αρέσουν.');
    if (adjustment < -1) tradeoffs.push('Έχει κοινά στοιχεία με μαγαζιά που δεν σου άρεσαν.');
    // This is a transparent local demonstration score, not a learned model or probability.
    const wantedPoints = preferences.wanted.length ? 20 * matchingWanted.length / preferences.wanted.length : 20;
    const pricePoints = preferences.budget > 0 ? 5 * Math.max(0, 1 - venue.price / preferences.budget) : 0;
    const score = Math.max(0, Math.min(100, Math.round(50 + wantedPoints + (musicMatch ? 10 : 0) + pricePoints + adjustment)));
    return { venue, score, reasons, tradeoffs };
  }

  function recommend(preferences, feedback) {
    const normalized = normalize(preferences);
    return data.venues
      .filter((venue) => exclusions(venue, normalized).length === 0)
      .map((venue) => rank(venue, normalized, feedback))
      .sort((first, second) => (normalized.sort === 'price' ? first.venue.price - second.venue.price || second.score - first.score : second.score - first.score || first.venue.price - second.venue.price) || first.venue.id.localeCompare(second.venue.id));
  }

  function explainExcluded(preferences) {
    const normalized = normalize(preferences);
    return data.venues
      .map((venue) => ({ venue, reasons: exclusions(venue, normalized) }))
      .filter((entry) => entry.reasons.length > 0);
  }

  const engine = { isOpen, recommend, explainExcluded, availability };
  root.GoOutEngine = engine;
  if (typeof module !== 'undefined' && module.exports) module.exports = engine;
})(typeof globalThis !== 'undefined' ? globalThis : window);
