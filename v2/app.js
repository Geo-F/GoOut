(() => {
  'use strict';
  const data = window.GoOutData;
  const engine = window.GoOutEngine;
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const paths = {
    pin:'<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    food:'<path d="M5 3v7m3-7v7M2 3v7c0 2 6 2 6 0M5 12v9M18 3c-4 4-4 10 0 10h2M20 3v18"/>',
    coffee:'<path d="M4 8h12v6a6 6 0 0 1-12 0V8Zm12 1h2a3 3 0 0 1 0 6h-2M3 21h15M7 2v3m5-3v3"/>',
    bar:'<path d="m3 3 9 10 9-10H3Zm9 10v8m-4 0h8M6 7h12"/>',
    music:'<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="17" cy="16" rx="3" ry="3"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    bookmark:'<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    filter:'<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"/>',
    sort:'<path d="M4 6h16M4 12h11M4 18h6"/>',
    like:'<path d="M7 10v11H3V10h4Zm0 0 4-7h2v6h6a2 2 0 0 1 2 2l-2 8a2 2 0 0 1-2 2H7"/>',
    dislike:'<path d="M7 14V3H3v11h4Zm0 0 4 7h2v-6h6a2 2 0 0 0 2-2l-2-8a2 2 0 0 0-2-2H7"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',
    search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.spark}</svg>`;
  const clock = window.GoOutTime;
  const model = window.GoOutState;
  const venueById = id => data.venues.find(venue => venue.id === id);
  const storageKey = 'goout-demo-v2';
  function readStorage(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
  const restored = model.restore(readStorage(storageKey), readStorage('goout-demo-v1'));
  const state = { ...restored, favorites: new Set(restored.favorites), page: 'discover', savedTab: 'venues', results: [], currentVenue: null };
  const dialog = $('#venue-dialog');
  const filtersDialog = $('#filters-dialog');
  const saveSearchDialog = $('#save-search-dialog');
  let draftTimeMode = state.preferences.timeMode;
  let draftSort = state.preferences.sort;
  let dialogReturnElement = null;
  let searchToSave = null;
  let toastTimer;
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify({ version: 2, preferences: state.preferences, favorites: [...state.favorites], feedback: state.feedback, savedSearches: state.savedSearches, tasteHintDismissed: state.tasteHintDismissed })); }
    catch { /* The same flows remain usable in memory if storage is unavailable. */ }
  }
  function toast(message) {
    const element = $('#toast'); element.textContent = message; element.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => element.classList.remove('show'), 4200);
  }
  function hydrateIcons(parent = document) { $$('[data-icon]', parent).forEach(element => { element.innerHTML = icon(element.dataset.icon); }); }
  function setChip(button, selected) { button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', String(selected)); }
  function areaLabel(prefs) { return prefs.area === 'all' ? 'Όλες οι περιοχές' : prefs.area; }
  function dateLabel(prefs) { return clock.dateLabel(prefs.date); }
  function timeLabel(prefs) { return prefs.timeMode === 'now' ? `Τώρα, ${prefs.time}` : `${dateLabel(prefs)}, ${prefs.time}`; }
  function querySummary(prefs) {
    const category = prefs.required.map(tag => data.tagLabels[tag]).join(' + ') || 'Ανοιχτά μέρη';
    const when = prefs.timeMode === 'now' ? 'Τώρα' : `${dateLabel(prefs)}, ${prefs.time}`;
    const wanted = prefs.wanted.map(tag => data.tagLabels[tag]);
    if (prefs.music !== 'any') wanted.push(data.musicLabels[prefs.music]);
    return `${category} · ${areaLabel(prefs)} · ${when} · έως ${prefs.budget}€ / άτομο${wanted.length ? ' · ' + wanted.join(', ') : ''}`;
  }
  function updateTimeMode() {
    $('#use-now').setAttribute('aria-pressed', String(draftTimeMode === 'now'));
    $('#time-mode-label').textContent = draftTimeMode === 'now' ? 'Τρέχουσα ώρα Αθήνας' : 'Ώρα που διάλεξες · Αθήνα';
  }
  function setForm(preferences, needsDate = false) {
    $('#day').innerHTML = `${needsDate ? '<option value="">Διάλεξε νέα ημέρα</option>' : ''}${clock.dayOptions().map(day => `<option value="${day.value}">${escape(day.label)}</option>`).join('')}`;
    ['area', 'time', 'budget', 'music'].forEach(name => { $('#' + name).value = preferences[name]; });
    $('#day').value = needsDate ? '' : preferences.date;
    draftTimeMode = needsDate ? 'fixed' : preferences.timeMode;
    draftSort = preferences.sort;
    updateTimeMode(); updateBudget();
    $$('[data-required]').forEach(button => setChip(button, preferences.required.includes(button.dataset.required)));
    $$('[data-wanted]').forEach(button => setChip(button, preferences.wanted.includes(button.dataset.wanted)));
  }
  function updateBudget() { $('#budget-value').textContent = $('#budget').value + '€'; $('#budget').setAttribute('aria-valuetext', $('#budget').value + ' ευρώ ανά άτομο'); }
  function getForm() {
    const when = draftTimeMode === 'now' ? clock.athensNow() : { date: $('#day').value, time: $('#time').value };
    return { ...when, timeMode: draftTimeMode, sort: draftSort, area: $('#area').value, budget: Number($('#budget').value), music: $('#music').value,
      required: $$('[data-required][aria-pressed="true"]').map(button => button.dataset.required), wanted: $$('[data-wanted][aria-pressed="true"]').map(button => button.dataset.wanted) };
  }
  function renderCounts() { $$('.saved-count').forEach(element => { element.textContent = state.favorites.size; }); $('#search-count').textContent = state.savedSearches.length; }
  function card(entry) {
    const venue = entry.venue;
    const saved = state.favorites.has(venue.id);
    const availability = engine.availability(venue, state.preferences);
    const reason = entry.reasons?.find(text => text.startsWith('Ταιριάζει στην')) || entry.reasons?.find(text => text.startsWith('Η κουζίνα')) || entry.reasons?.[0] || 'Αποθηκευμένο για μια επόμενη έξοδο.';
    const shownTags = venue.tags.filter(tag => (tag !== 'live' || availability.live) && (tag !== 'food' || availability.food)).slice(0, 3);
    return `<article class="venue-card" data-venue="${escape(venue.id)}"><div class="card-image-wrap"><a href="#venue-${escape(venue.id)}" data-detail="${escape(venue.id)}" aria-label="Δες το ${escape(venue.name)}"><img class="card-image" src="${escape(venue.image)}" alt="Ενδεικτική ατμόσφαιρα για ${escape(venue.category)}" loading="lazy"></a>
      ${typeof entry.score === 'number' ? `<span class="match-badge">${icon('spark')}${entry.score}/100 ταίριασμα</span>` : ''}<button class="icon-button save-button ${saved ? 'is-saved' : ''}" data-save="${escape(venue.id)}" aria-label="${saved ? 'Αφαίρεση από' : 'Αποθήκευση στα'} αγαπημένα: ${escape(venue.name)}" aria-pressed="${saved}">${icon('heart')}</button></div>
      <div class="card-content"><p class="card-kicker">${icon('pin')}${escape(venue.area)} <span>·</span> ${escape(venue.category)}</p><div class="card-title-line"><h3 class="card-title"><a href="#venue-${escape(venue.id)}" data-detail="${escape(venue.id)}">${escape(venue.name)}</a></h3><span class="price">${venue.price}€<small>ανά άτομο</small></span></div>
      <p class="card-description">${escape(venue.description)}</p><div class="card-tags">${shownTags.map(tag => `<span class="card-tag">${escape(data.tagLabels[tag])}</span>`).join('')}</div><p class="card-why">${icon('check')}<span>${escape(reason)}</span></p>
      <div class="card-footer"><span class="open-status ${availability.open ? '' : 'closed'}">${availability.open ? 'Ανοιχτό' : 'Κλειστό'} · ${escape(timeLabel(state.preferences))}</span><button class="detail-button" data-detail="${escape(venue.id)}">Δες περισσότερα ${icon('arrow')}</button></div></div></article>`;
  }
  function renderResults() {
    state.results = engine.recommend(state.preferences, state.feedback);
    const prefs = state.preferences;
    $('#results-count').textContent = state.results.length;
    $('#summary-title').textContent = `${areaLabel(prefs)} · ${timeLabel(prefs)}`;
    $('#summary-subtitle').textContent = `${prefs.required.map(tag => data.tagLabels[tag]).join(' + ') || 'Ανοιχτά μέρη'} · έως ${prefs.budget}€ / άτομο`;
    $('#sort-results').value = prefs.sort;
    $$('[data-preset]').forEach(button => setChip(button, prefs.required.length === 1 && prefs.required.includes(button.dataset.preset)));
    $$('[data-preset]').forEach(button => button.classList.toggle('active', button.getAttribute('aria-pressed') === 'true'));
    const soft = prefs.wanted.map(tag => data.tagLabels[tag]);
    if (prefs.music !== 'any') soft.push(data.musicLabels[prefs.music]);
    $('#active-filters').innerHTML = soft.map(label => `<span>${escape(label)}</span>`).join('');
    $('#active-filters').hidden = !soft.length;
    $('#results-grid').innerHTML = state.results.map(card).join('');
    let insight = prefs.required.includes('food') ? 'Ανοιχτή κουζίνα την ημέρα και ώρα που διάλεξες.' : 'Ανοιχτά την ημέρα και ώρα που διάλεξες, μέσα στο budget σου.';
    if (Object.values(state.feedback).includes('like')) insight += ' Με βάση και το γούστο σου.';
    $('#recommendation-insight').innerHTML = icon('spark') + `<span>${insight}</span>`;
    $('#recommendation-insight').hidden = !state.results.length;
    $('#results-empty').hidden = Boolean(state.results.length);
    if (!state.results.length) {
      const excluded = engine.explainExcluded(prefs).filter(entry => prefs.area === 'all' || entry.venue.area === prefs.area).slice(0, 3);
      $('#results-empty').innerHTML = `<div class="empty-symbol">${icon('search')}</div><h3>Δεν βρήκαμε το σωστό ταίριασμα.</h3><p>Κρατήσαμε όλα όσα ζήτησες ως απαραίτητα. Δοκίμασε άλλη ώρα, μεγαλύτερο budget ή λιγότερους περιορισμούς.</p><div class="exclusion-list">${excluded.map(entry => `<div class="excluded-venue"><strong>${escape(entry.venue.name)}</strong><span>${escape(entry.reasons.join(' '))}</span></div>`).join('')}</div><div class="empty-actions"><button class="primary-button" data-action="edit-filters">Άλλαξε τις επιλογές σου ${icon('arrow')}</button>${prefs.area !== 'all' ? '<button class="secondary-button" data-action="all-areas">Δες όλες τις περιοχές</button>' : ''}</div>`;
    }
  }
  function renderSaved() {
    const saved = [...state.favorites].map(id => state.results.find(entry => entry.venue.id === id) || { venue: venueById(id) });
    $('#saved-grid').innerHTML = saved.length ? saved.map(card).join('') : `<div class="empty-state"><div class="empty-symbol">${icon('heart')}</div><h3>Κράτα ένα μέρος για αργότερα.</h3><p>Πάτησε την καρδιά σε ένα μαγαζί. Θα το βρίσκεις εδώ, ακόμη κι αν δεν ταιριάζει στα τωρινά φίλτρα σου.</p><button class="primary-button" data-page="discover">Ανακάλυψε μέρη ${icon('arrow')}</button></div>`;
    $('#saved-searches').innerHTML = state.savedSearches.length ? state.savedSearches.map(search => {
      const expired = model.applySearch(search).needsDate;
      return `<article class="saved-search"><div class="saved-search-header"><h2>${escape(search.name)}</h2><button class="icon-button" data-delete-search="${escape(search.id)}" aria-label="Διαγραφή αναζήτησης: ${escape(search.name)}">${icon('close')}</button></div><p>${escape(querySummary(search.preferences))}</p>${expired ? '<p class="expired-note">Χρειάζεται νέα ημέρα για αυτή την αναζήτηση.</p>' : ''}<button class="primary-button" data-apply-search="${escape(search.id)}">${icon('search')}${expired ? 'Διάλεξε νέα ημέρα' : 'Επανάληψη αναζήτησης'}</button></article>`;
    }).join('') : `<div class="empty-state"><div class="empty-symbol">${icon('bookmark')}</div><h3>Οι καλές αναζητήσεις μένουν.</h3><p>Στις προτάσεις, πάτησε τον σελιδοδείκτη δίπλα στην ταξινόμηση για να κρατήσεις τα φίλτρα σου.</p><button class="primary-button" data-page="discover">Φτιάξε μια αναζήτηση ${icon('arrow')}</button></div>`;
    $('#saved-grid').hidden = state.savedTab !== 'venues'; $('#saved-searches').hidden = state.savedTab !== 'searches';
    $$('[data-saved-tab]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.savedTab === state.savedTab)));
  }
  function tasteTip() {
    return !state.tasteHintDismissed && Object.values(state.feedback).includes('like') ? `<div class="taste-tip"><div><p>Το πρώτο σου «Μου αρέσει» βοηθά να βρίσκεις παρόμοια μέρη.</p><button class="text-button" data-action="view-taste">Δες το γούστο μου</button></div><button class="icon-button" data-action="dismiss-taste-tip" aria-label="Κλείσιμο υπόδειξης προτιμήσεων">${icon('close')}</button></div>` : '';
  }
  function renderTaste() {
    const likes = Object.entries(state.feedback).filter(([, value]) => value === 'like');
    const dislikes = Object.values(state.feedback).filter(value => value === 'dislike');
    const counts = {};
    likes.forEach(([id]) => venueById(id).tags.forEach(tag => { counts[tag] = (counts[tag] || 0) + 1; }));
    const tags = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 4);
    $('#taste-content').innerHTML = `<div class="taste-layout"><div class="taste-card"><h2>Τι σου ταιριάζει;</h2><p>Οι αξιολογήσεις «Μου αρέσει» και «Όχι τόσο» επηρεάζουν τις προτάσεις. Οι καρδιές κρατούν μέρη στα αγαπημένα, χωρίς να αλλάζουν την κατάταξη.</p><div class="taste-stats"><div><strong>${likes.length}</strong><span>σου αρέσουν</span></div><div><strong>${dislikes.length}</strong><span>δεν σου ταιριάζουν</span></div></div>${tags.length ? `<p>Φαίνεται να προτιμάς</p><div class="taste-tags">${tags.map(tag => `<span>${escape(data.tagLabels[tag])}</span>`).join('')}</div>` : '<p>Άνοιξε ένα μαγαζί και πες μας αν σου ταιριάζει.</p>'}<button class="secondary-button" data-page="saved">${icon('heart')}Τα αγαπημένα μου (${state.favorites.size})</button><div class="privacy-note">${icon('lock')}<span>Αποθήκευση μόνο σε αυτόν τον browser.<br>Δεν χρειάζεσαι λογαριασμό.</span></div></div><div class="taste-card"><h2>Μαγαζιά που αξιολόγησες</h2><div class="feedback-list">${Object.entries(state.feedback).map(([id, value]) => { const venue = venueById(id); return `<div class="feedback-item"><button class="feedback-open" data-detail="${escape(id)}" aria-label="Δες το ${escape(venue.name)}"><img src="${escape(venue.image)}" alt="" loading="lazy"><span><strong>${escape(venue.name)}</strong><small>${value === 'like' ? 'Μου αρέσει' : 'Όχι τόσο'} · ${escape(venue.area)}</small></span></button><button class="icon-button" data-clear-feedback="${escape(id)}" aria-label="Αφαίρεση αξιολόγησης: ${escape(venue.name)}">${icon('close')}</button></div>`; }).join('') || '<p>Δεν έχεις αξιολογήσει κάποιο μαγαζί ακόμη.</p>'}</div>${Object.keys(state.feedback).length ? '<button class="text-button taste-reset" data-action="reset-taste">Επαναφορά όλων των αξιολογήσεων</button>' : '<button class="secondary-button" data-page="discover">Βρες την πρώτη σου πρόταση</button>'}</div></div>`;
  }
  function renderAll() { renderResults(); renderSaved(); renderTaste(); renderCounts(); }
  function focusPageHeading() { const heading = $('#' + state.page + '-page h1'); heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
  function switchPage(page, shouldFocus = true) {
    if (!['discover', 'saved', 'taste'].includes(page)) page = 'discover';
    state.page = page;
    ['discover', 'saved', 'taste'].forEach(name => { $('#' + name + '-page').hidden = name !== page; });
    $$('[data-page]').forEach(button => { const active = button.dataset.page === page; button.classList.toggle('active', active); if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current'); });
    if (shouldFocus) { $('.device-viewport').scrollTo({ top: 0, behavior: 'instant' }); focusPageHeading(); }
  }
  function navigate(page) {
    if (dialog.open) dialog.close();
    if (location.hash !== '#' + page) location.hash = page; else switchPage(page);
  }
  function openFilters(preferences = state.preferences, needsDate = false) {
    setForm(preferences, needsDate);
    $('#filter-notice').hidden = !needsDate;
    $('#filter-notice').textContent = needsDate ? 'Η αναζήτηση αφορά ημέρα εκτός των επόμενων επτά ημερών. Διάλεξε νέα ημέρα ή πάτησε «Τώρα».' : '';
    filtersDialog.showModal(); document.body.style.overflow = 'hidden';
    if (needsDate) $('#day').focus();
  }
  function renderVenue(id, preserveFocus = false) {
    const venue = venueById(id); if (!venue) return;
    const focus = preserveFocus && dialog.contains(document.activeElement) ? document.activeElement : null;
    const focusSelector = focus?.dataset.feedback ? `[data-feedback="${focus.dataset.feedback}"]` : focus?.dataset.save ? '[data-save]' : null;
    state.currentVenue = id;
    const entry = state.results.find(result => result.venue.id === id);
    const excluded = !entry ? engine.explainExcluded(state.preferences).find(result => result.venue.id === id) : null;
    const saved = state.favorites.has(id), feedback = state.feedback[id], status = engine.availability(venue, state.preferences);
    $('#dialog-content').innerHTML = `<img class="dialog-cover" src="${escape(venue.image)}" alt="Ενδεικτική φωτογραφία ατμόσφαιρας"><div class="dialog-body"><p class="dialog-kicker">${escape(venue.area)} · ${escape(venue.category)}</p><div class="dialog-title-row"><h2 id="dialog-title">${escape(venue.name)}</h2><span class="price">${venue.price}€<small>ενδεικτικά / άτομο</small></span></div><p class="dialog-description">${escape(venue.description)}</p><div class="dialog-tags">${venue.tags.map(tag => `<span>${escape(data.tagLabels[tag])}</span>`).join('')}</div><p class="schedule-date">${escape(dateLabel(state.preferences))} · ${escape(state.preferences.time)} · Αθήνα</p>
      <div class="schedule-grid"><div class="schedule-block"><h3>${icon('clock')}Ωράριο μαγαζιού</h3><p>${escape(status.hoursLabel)}</p><small>${status.open ? 'Ανοιχτό' : 'Κλειστό'} στην ώρα άφιξης</small></div><div class="schedule-block"><h3>${icon('food')}Ωράριο κουζίνας</h3><p>${escape(status.kitchenLabel)}</p><small>${status.food ? 'Σερβίρει φαγητό' : 'Δεν σερβίρει φαγητό'} στην ώρα άφιξης</small></div>${venue.tags.includes('live') ? `<div class="schedule-block"><h3>${icon('music')}Live μουσική</h3><p>${escape(status.liveLabel)}</p><small>${status.live ? 'Live την ώρα άφιξης' : 'Χωρίς live την ώρα άφιξης'}</small></div>` : ''}</div>
      <div class="why-panel"><h3>${entry ? `Γιατί σου ταιριάζει · ${entry.score}/100` : 'Για την τωρινή σου αναζήτηση'}</h3><ul>${(entry?.reasons || excluded?.reasons || ['Αποθηκευμένο για μια επόμενη έξοδο.']).map(reason => `<li>${icon(entry ? 'check' : 'info')}<span>${escape(reason)}</span></li>`).join('')}</ul>${entry?.tradeoffs.length ? `<p class="tradeoff"><strong>Για να ξέρεις:</strong> ${escape(entry.tradeoffs.join(' '))}</p>` : ''}</div>
      <p class="saved-explainer">${icon('heart')} Η καρδιά το αποθηκεύει για αργότερα, χωρίς να αλλάζει τις προτάσεις.</p><div class="dialog-actions"><button class="primary-button" data-save="${escape(id)}" aria-pressed="${saved}">${icon('heart')}${saved ? 'Στα αγαπημένα σου' : 'Κράτησέ το στα αγαπημένα'}</button><button class="secondary-button" data-action="close-dialog">Πίσω στις επιλογές</button></div><div class="feedback-block"><p>Σου ταιριάζει αυτό το μέρος;<small>Η αξιολόγηση επηρεάζει τις επόμενες προτάσεις σου.</small></p><div class="feedback-buttons"><button class="${feedback === 'like' ? 'selected' : ''}" data-feedback="like" data-id="${escape(id)}" aria-pressed="${feedback === 'like'}">${icon('like')}Μου αρέσει</button><button class="${feedback === 'dislike' ? 'selected' : ''}" data-feedback="dislike" data-id="${escape(id)}" aria-pressed="${feedback === 'dislike'}">${icon('dislike')}Όχι τόσο</button></div></div>${tasteTip()}<p class="demo-note">Φανταστικό μαγαζί για το demo. Ενδεικτικές τιμές και φωτογραφία. Το ωράριο εξαρτάται από την ημέρα.</p></div>`;
    if (!dialog.open) { dialogReturnElement = document.activeElement; dialog.showModal(); }
    document.body.style.overflow = 'hidden';
    if (focusSelector) $(focusSelector, dialog)?.focus({ preventScroll: true });
  }
  function showHow() {
    state.currentVenue = null;
    dialogReturnElement = document.activeElement;
    $('#dialog-content').innerHTML = `<div class="how-body"><p class="eyebrow dark">ΕΣΥ ΟΡΙΖΕΙΣ ΤΗΝ ΕΞΟΔΟ</p><h2 id="dialog-title">Γιατί αυτά τα μέρη;</h2><div class="how-step"><span>1</span><div><h3>Κρατάμε τα απαραίτητα</h3><p>Περιοχή, budget, ημέρα, ώρα και όσα θέλεις οπωσδήποτε. Ελέγχουμε ξεχωριστά μαγαζί, κουζίνα και live μουσική, ακόμη και μετά τα μεσάνυχτα.</p></div></div><div class="how-step"><span>2</span><div><h3>Βάζουμε το γούστο σου πρώτο</h3><p>Ατμόσφαιρα, μουσική και αξιολογήσεις καθορίζουν το ταίριασμα. Η καρδιά αποθηκεύει το μαγαζί στα αγαπημένα και δεν αλλάζει το σκορ.</p></div></div><div class="how-step"><span>3</span><div><h3>Διαλέγεις εσύ</h3><p>Βλέπεις γιατί προτείνεται κάθε μέρος και τι λείπει. Μπορείς να ταξινομήσεις και με χαμηλότερη τιμή, κρατώντας τα ίδια απαραίτητα κριτήρια.</p></div></div><p class="demo-note">Το σκορ είναι βαθμολογία κανόνων, όχι πιθανότητα ή αξιολόγηση μαγαζιού. Τα ${data.venues.length} μαγαζιά και τα εβδομαδιαία ωράρια είναι ενδεικτικά.</p><button class="primary-button" data-action="close-dialog">Το 'χω!</button></div>`;
    dialog.showModal(); document.body.style.overflow = 'hidden';
  }
  function applyPreferences(preferences, scroll = false) {
    state.preferences = model.preferences(preferences); persist(); renderAll();
    if (!filtersDialog.open) setForm(state.preferences);
    if (scroll) { $('#results-title').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#results-title').focus({ preventScroll: true }); }
  }
  function submitPreferences() {
    if (!$('#preferences-form').reportValidity()) return;
    applyPreferences(getForm()); filtersDialog.close();
    switchPage('discover', false); if (location.hash !== '#discover') history.replaceState(null, '', '#discover');
    $('#results-title').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#results-title').focus({ preventScroll: true });
    toast(state.results.length ? `Βρήκαμε ${state.results.length} επιλογές για την έξοδό σου.` : 'Δεν βρέθηκε ταίριασμα. Δες ποια κριτήρια το περιορίζουν.');
  }
  function openSaveSearch() {
    searchToSave = clone(model.preferences(state.preferences));
    $('#saved-query-summary').textContent = querySummary(searchToSave);
    $('#search-name').setCustomValidity('');
    $('#search-name').value = `${searchToSave.required.map(tag => data.tagLabels[tag]).join(' + ') || 'Έξοδος'} · ${areaLabel(searchToSave)}`.slice(0, 60);
    saveSearchDialog.showModal(); $('#search-name').focus(); $('#search-name').select(); document.body.style.overflow = 'hidden';
  }
  function refreshNow() {
    if (document.hidden || state.preferences.timeMode !== 'now') return;
    const current = clock.athensNow();
    if (current.date === state.preferences.date && current.time === state.preferences.time) return;
    const focused = document.activeElement;
    const action = ['data-detail', 'data-save', 'data-apply-search', 'data-delete-search', 'data-feedback', 'data-action'].find(attribute => focused?.hasAttribute(attribute));
    const focusedValue = action && focused.getAttribute(action);
    const focusRoot = dialog.open ? dialog : $('#' + state.page + '-page');
    state.preferences = { ...state.preferences, ...current };
    persist(); renderResults(); renderSaved();
    if (dialog.open && state.currentVenue) renderVenue(state.currentVenue, true);
    if (!filtersDialog.open) setForm(state.preferences);
    if (action && !focused.isConnected) {
      const replacement = $$('[' + action + ']', focusRoot).find(element => element.tagName === focused.tagName && element.getAttribute(action) === focusedValue);
      if (replacement) replacement.focus({ preventScroll: true }); else if (!dialog.open) focusPageHeading();
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('button,a'); if (!button) return;
    if (button.dataset.page) { event.preventDefault(); if (button.dataset.page === 'saved') state.savedTab = 'venues'; renderSaved(); navigate(button.dataset.page); return; }
    if (button.dataset.required) { setChip(button, button.getAttribute('aria-pressed') !== 'true'); return; }
    if (button.dataset.wanted) { setChip(button, button.getAttribute('aria-pressed') !== 'true'); return; }
    if (button.dataset.preset) { applyPreferences({ ...state.preferences, required: [button.dataset.preset] }); return; }
    if (button.dataset.detail) { event.preventDefault(); renderVenue(button.dataset.detail); return; }
    if (button.dataset.savedTab) { state.savedTab = button.dataset.savedTab; renderSaved(); return; }
    if (button.dataset.save) {
      const id = button.dataset.save; const wasSaved = state.favorites.has(id);
      if (wasSaved) state.favorites.delete(id); else state.favorites.add(id);
      persist(); renderSaved(); renderTaste(); renderCounts();
      $$(`.save-button[data-save="${id}"]`).forEach(control => { control.classList.toggle('is-saved', !wasSaved); control.setAttribute('aria-pressed', String(!wasSaved)); control.setAttribute('aria-label', `${wasSaved ? 'Αποθήκευση στα' : 'Αφαίρεση από'} αγαπημένα: ${venueById(id).name}`); });
      if (dialog.open && state.currentVenue === id) { renderVenue(id); $('[data-save]', dialog).focus({ preventScroll: true }); }
      else if (state.page === 'saved') { const next = $('#saved-grid .save-button'); if (next) next.focus({ preventScroll: true }); else focusPageHeading(); }
      toast(wasSaved ? 'Αφαιρέθηκε από τα αγαπημένα.' : 'Το κρατήσαμε στα αγαπημένα για αργότερα.'); return;
    }
    if (button.dataset.feedback) {
      const { id, feedback } = button.dataset;
      if (state.feedback[id] === feedback) delete state.feedback[id]; else state.feedback[id] = feedback;
      persist(); renderAll(); renderVenue(id); $(`[data-feedback="${feedback}"]`, dialog).focus({ preventScroll: true }); toast('Οι προτάσεις ενημερώθηκαν με βάση το γούστο σου.'); return;
    }
    if (button.dataset.clearFeedback) {
      delete state.feedback[button.dataset.clearFeedback]; persist(); renderAll();
      const next = $('[data-clear-feedback]'); if (next) next.focus({ preventScroll: true }); else focusPageHeading(); toast('Η αξιολόγηση αφαιρέθηκε.'); return;
    }
    if (button.dataset.deleteSearch) {
      state.savedSearches = state.savedSearches.filter(search => search.id !== button.dataset.deleteSearch); persist(); renderSaved(); renderCounts();
      const next = $('[data-delete-search]'); if (next) next.focus({ preventScroll: true }); else focusPageHeading(); toast('Η αναζήτηση διαγράφηκε.'); return;
    }
    if (button.dataset.applySearch) {
      const search = state.savedSearches.find(item => item.id === button.dataset.applySearch); if (!search) return;
      const applied = model.applySearch(search);
      if (applied.needsDate) openFilters(applied.preferences, true);
      else { applyPreferences(applied.preferences); navigate('discover'); toast('Η αναζήτηση ενημερώθηκε με τα τωρινά δεδομένα.'); }
      return;
    }
    switch (button.dataset.action) {
      case 'close-dialog': dialog.close(); break;
      case 'edit-filters': openFilters(); break;
      case 'all-areas': applyPreferences({ ...state.preferences, area: 'all' }, true); break;
      case 'reset-taste': state.feedback = {}; persist(); renderAll(); focusPageHeading(); toast('Οι αξιολογήσεις μηδενίστηκαν. Τα αγαπημένα παραμένουν.'); break;
      case 'view-taste': state.tasteHintDismissed = true; persist(); navigate('taste'); break;
      case 'dismiss-taste-tip': state.tasteHintDismissed = true; persist(); if (state.currentVenue) { renderVenue(state.currentVenue); $('[data-feedback="like"]', dialog)?.focus({ preventScroll: true }); } break;
    }
  });
  $('#preferences-form').addEventListener('submit', event => { event.preventDefault(); submitPreferences(); });
  $('#budget').addEventListener('input', updateBudget);
  $('#open-filters').addEventListener('click', () => openFilters());
  $('#close-filters').addEventListener('click', () => filtersDialog.close());
  $('#use-now').addEventListener('click', () => { const now = clock.athensNow(); $('#day').value = now.date; $('#time').value = now.time; draftTimeMode = 'now'; updateTimeMode(); $('#filter-notice').hidden = true; });
  ['day', 'time'].forEach(name => $('#' + name).addEventListener('change', () => { draftTimeMode = 'fixed'; updateTimeMode(); if ($('#day').value) $('#filter-notice').hidden = true; }));
  $('#sort-results').addEventListener('change', event => applyPreferences({ ...state.preferences, sort: event.target.value }));
  $('#reset-filters').addEventListener('click', () => { applyPreferences(model.preferences()); filtersDialog.close(); toast('Ξεκινάμε ξανά από τώρα.'); });
  $('#how-it-works').addEventListener('click', showHow);
  $('#close-dialog').addEventListener('click', () => dialog.close());
  $('#save-search').addEventListener('click', openSaveSearch);
  $('#close-save-search').addEventListener('click', () => saveSearchDialog.close());
  $('#search-name').addEventListener('input', event => event.target.setCustomValidity(''));
  $('#save-search-form').addEventListener('submit', event => {
    event.preventDefault(); const name = $('#search-name').value.trim();
    if (!name) { $('#search-name').setCustomValidity('Δώσε ένα όνομα στην αναζήτηση.'); $('#search-name').reportValidity(); return; }
    const id = window.crypto?.randomUUID ? window.crypto.randomUUID() : `search-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    state.savedSearches.push({ id, name, preferences: clone(searchToSave) }); persist(); renderSaved(); renderCounts(); saveSearchDialog.close(); toast('Αποθηκεύτηκε στα Αγαπημένα → Αναζητήσεις.');
  });
  [filtersDialog, dialog, saveSearchDialog].forEach(element => {
    element.addEventListener('click', event => { if (event.target === element) { const box = element.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) element.close(); } });
    element.addEventListener('close', () => { document.body.style.overflow = $$('dialog[open]').length ? 'hidden' : ''; });
  });
  filtersDialog.addEventListener('close', () => setForm(state.preferences));
  dialog.addEventListener('close', () => {
    const replacement = state.currentVenue ? $(`#${state.page}-page [data-detail="${state.currentVenue}"]`) : null;
    if (dialogReturnElement?.isConnected && !dialogReturnElement.closest('[hidden]')) dialogReturnElement.focus({ preventScroll: true }); else if (replacement) replacement.focus({ preventScroll: true }); else focusPageHeading();
    state.currentVenue = null; dialogReturnElement = null;
  });
  window.addEventListener('hashchange', () => switchPage(location.hash.slice(1)));
  document.addEventListener('visibilitychange', refreshNow);
  setInterval(refreshNow, 60000);
  hydrateIcons(); setForm(state.preferences); renderAll(); persist(); switchPage(location.hash.slice(1), false);
})();
