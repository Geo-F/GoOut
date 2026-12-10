(function (root) {
  'use strict';

  // Every venue, address and opening time below is fictional demo content.
  // Weekly demo schedules below vary by day; times are local to Athens.
  const venues = [
    {
      id: 'stasi', name: 'Στάση', area: 'Παγκράτι', category: 'All-day café & φαγητό',
      description: 'Ένα ήσυχο τραπέζι στην αυλή, εποχικά πιάτα και jazz στο βάθος. Για μεσημέρια που γίνονται χαλαρά βράδια.',
      price: 22, tags: ['food', 'coffee', 'outdoor', 'quiet'], music: ['jazz'],
      hours: { open: '08:00', close: '01:00' }, kitchen: { open: '12:00', close: '23:30' },
      image: 'assets/cafe.jpg', address: 'Σε μια φανταστική αυλή στο Παγκράτι', walkMinutes: 7, featured: true
    },
    {
      id: 'misofeggaro', name: 'Μισό Φεγγάρι', area: 'Παγκράτι', category: 'Φαγητό & cocktail bar',
      description: 'Πιάτα για τη μέση, cocktails και μια παρέα που δεν κοιτάζει το ρολόι. Τις περισσότερες ημέρες η κουζίνα μένει ανοιχτή και μετά τα μεσάνυχτα.',
      price: 28, tags: ['food', 'bar', 'outdoor', 'lively'], music: ['pop', 'electronic'],
      hours: { open: '12:00', close: '03:00' }, kitchen: { open: '12:00', close: '00:30' },
      image: 'assets/food.jpg', address: 'Σε έναν φανταστικό πεζόδρομο στο Παγκράτι', walkMinutes: 11, featured: true
    },
    {
      id: 'chartino', name: 'Χάρτινο', area: 'Παγκράτι', category: 'Brunch & καφές',
      description: 'Μεγάλα παράθυρα, προσεγμένος καφές και brunch για ένα αργό μεσημέρι. Ο καφές συνεχίζεται και μετά το κλείσιμο της κουζίνας.',
      price: 14, tags: ['food', 'coffee', 'quiet'], music: ['jazz'],
      hours: { open: '08:00', close: '21:00' }, kitchen: { open: '09:00', close: '17:00' },
      image: 'assets/cafe.jpg', address: 'Σε έναν φανταστικό μικρό δρόμο στο Παγκράτι', walkMinutes: 5, featured: false
    },
    {
      id: 'nima', name: 'Νήμα', area: 'Παγκράτι', category: 'Bar & ζωντανή μουσική',
      description: 'Μικρή μουσική σκηνή, φωτισμός χαμηλά και ποτό κοντά στην μπάντα. Δεν διαθέτει κουζίνα.',
      price: 18, tags: ['bar', 'live', 'lively'], music: ['jazz', 'greek'],
      hours: { open: '18:00', close: '03:00' }, kitchen: null, liveHours: { open: '21:00', close: '00:30' },
      image: 'assets/bar.jpg', address: 'Σε μια φανταστική στοά στο Παγκράτι', walkMinutes: 9, featured: false
    },
    {
      id: 'mikriavli', name: 'Μικρή Αυλή', area: 'Κουκάκι', category: 'Μεσογειακή κουζίνα & καφές',
      description: 'Πράσινη αυλή, μεσογειακά πιάτα και ήρεμη μουσική. Ταιριάζει σε κουβέντα και φαγητό χωρίς βιασύνη.',
      price: 20, tags: ['food', 'coffee', 'outdoor', 'quiet'], music: ['jazz', 'greek'],
      hours: { open: '09:00', close: '00:00' }, kitchen: { open: '10:00', close: '22:30' },
      image: 'assets/terrace.jpg', address: 'Σε μια φανταστική αυλή στο Κουκάκι', walkMinutes: 8, featured: true
    },
    {
      id: 'rythmos', name: 'Ρυθμός', area: 'Κουκάκι', category: 'Μεζέδες & ζωντανή μουσική',
      description: 'Μεζέδες για όλη την παρέα και μουσική που δυναμώνει το βράδυ. Η έξοδος ξεκινά από το μεσημεριανό τραπέζι.',
      price: 30, tags: ['food', 'bar', 'live', 'lively'], music: ['greek', 'pop'],
      hours: { open: '13:00', close: '03:00' }, kitchen: { open: '13:00', close: '00:00' }, liveHours: { open: '20:30', close: '23:30' },
      image: 'assets/food.jpg', address: 'Σε μια φανταστική πλατεία στο Κουκάκι', walkMinutes: 12, featured: false
    },
    {
      id: 'kokkos', name: 'Κόκκος & Φως', area: 'Κουκάκι', category: 'Specialty coffee',
      description: 'Καφές, φως και ήσυχα τραπέζια έξω. Μια μικρή στάση για διάβασμα ή κουβέντα· δεν σερβίρει γεύματα.',
      price: 9, tags: ['coffee', 'outdoor', 'quiet'], music: ['jazz'],
      hours: { open: '07:30', close: '20:00' }, kitchen: null,
      image: 'assets/cafe.jpg', address: 'Σε έναν φανταστικό πεζόδρομο στο Κουκάκι', walkMinutes: 4, featured: false
    },
    {
      id: 'panokipos', name: 'Πάνω Κήπος', area: 'Κουκάκι', category: 'Terrace bar & φαγητό',
      description: 'Μια ανοιχτή ταράτσα για το πρώτο ποτό της ημέρας και μικρά πιάτα που συνοδεύουν την παρέα.',
      price: 27, tags: ['food', 'bar', 'outdoor', 'lively'], music: ['electronic', 'pop'],
      hours: { open: '17:00', close: '02:00' }, kitchen: { open: '17:00', close: '23:00' },
      image: 'assets/terrace.jpg', address: 'Σε μια φανταστική ταράτσα στο Κουκάκι', walkMinutes: 10, featured: true
    },
    {
      id: 'triapiata', name: 'Τρία Πιάτα', area: 'Ψυρρή', category: 'Μεζεδοπωλείο & bar',
      description: 'Μεζέδες, μεγάλη παρέα και ελληνικές μουσικές. Ανοιχτό από το μεσημέρι για μια έξοδο που μπορεί να κρατήσει.',
      price: 24, tags: ['food', 'bar', 'lively'], music: ['greek'],
      hours: { open: '12:00', close: '02:00' }, kitchen: { open: '12:00', close: '23:30' },
      image: 'assets/food.jpg', address: 'Σε έναν φανταστικό πεζόδρομο στου Ψυρρή', walkMinutes: 6, featured: true
    },
    {
      id: 'defterosgyros', name: 'Δεύτερος Γύρος', area: 'Ψυρρή', category: 'Cocktail & music bar',
      description: 'Cocktails, ηλεκτρονική μουσική και βραδινή ενέργεια μέχρι αργά. Για ποτό μετά το φαγητό, καθώς δεν διαθέτει κουζίνα.',
      price: 19, tags: ['bar', 'live', 'lively'], music: ['electronic', 'pop'],
      hours: { open: '19:00', close: '04:00' }, kitchen: null, liveHours: { open: '22:00', close: '02:00' },
      image: 'assets/bar.jpg', address: 'Σε μια φανταστική στοά στου Ψυρρή', walkMinutes: 8, featured: false
    },
    {
      id: 'proiniselida', name: 'Πρωινή Σελίδα', area: 'Ψυρρή', category: 'Πρωινό, brunch & καφές',
      description: 'Τοστ, brunch και καφές σε μια ήσυχη γωνιά. Το Σαββατοκύριακο το πρωινό τραπέζι κρατά λίγο περισσότερο.',
      price: 15, tags: ['food', 'coffee', 'quiet'], music: ['jazz'],
      hours: { open: '08:00', close: '19:00' }, kitchen: { open: '09:00', close: '16:00' },
      image: 'assets/cafe.jpg', address: 'Σε μια φανταστική γωνιά στου Ψυρρή', walkMinutes: 5, featured: false
    },
    {
      id: 'kryfistoa', name: 'Κρυφή Στοά', area: 'Ψυρρή', category: 'All-day αυλή & bar',
      description: 'Μια προστατευμένη αυλή για καφέ, φαγητό ή χαλαρό ποτό. Την Παρασκευή και το Σάββατο η κουζίνα συνεχίζει μέχρι αργά.',
      price: 26, tags: ['food', 'coffee', 'bar', 'outdoor', 'quiet'], music: ['jazz', 'pop'],
      hours: { open: '10:00', close: '02:00' }, kitchen: { open: '12:00', close: '01:00' },
      image: 'assets/terrace.jpg', address: 'Σε μια φανταστική αυλή στου Ψυρρή', walkMinutes: 13, featured: true
    },
    {
      id: 'platia', name: 'Πλατεία', area: 'Παγκράτι', category: 'Καφές & μικρά πιάτα',
      description: 'Πολύχρωμα τραπέζια, απλά πιάτα και καφές έξω. Μια εύκολη συνάντηση για την παρέα πριν συνεχιστεί η μέρα.',
      price: 16, tags: ['food', 'coffee', 'outdoor', 'lively'], music: ['pop', 'greek'],
      address: 'Σε μια φανταστική πλατεία στο Παγκράτι', walkMinutes: 6, featured: false
    },
    {
      id: 'kipos', name: 'Κήπος των Φίλων', area: 'Παγκράτι', category: 'Αυλή & wine bar',
      description: 'Κρασί, μικρά πιάτα και χαμηλή μουσική ανάμεσα στα φυτά. Για ήρεμο φαγητό και κουβέντα στην αυλή.',
      price: 25, tags: ['food', 'bar', 'outdoor', 'quiet'], music: ['jazz'],
      address: 'Σε έναν φανταστικό κήπο στο Παγκράτι', walkMinutes: 10, featured: false
    },
    {
      id: 'limoni', name: 'Λεμόνι', area: 'Κουκάκι', category: 'Brunch & μεσογειακά πιάτα',
      description: 'Ανοιχτή κουζίνα, λεμονάδες και καθημερινά πιάτα σε φωτεινό χώρο. Για ένα οικονομικό μεσημέρι χωρίς βιασύνη.',
      price: 17, tags: ['food', 'coffee', 'quiet'], music: ['greek', 'jazz'],
      address: 'Σε μια φανταστική γωνιά στο Κουκάκι', walkMinutes: 7, featured: false
    },
    {
      id: 'stegaki', name: 'Στεγάκι', area: 'Κουκάκι', category: 'Cocktail bar & live sessions',
      description: 'Μικρό μπαρ με ζεστό φωτισμό και μουσικές συναντήσεις το Σαββατοκύριακο. Για ένα ποτό στην αυλή με φίλους.',
      price: 16, tags: ['bar', 'live', 'outdoor', 'lively'], music: ['jazz', 'pop'],
      address: 'Σε μια φανταστική αυλή στο Κουκάκι', walkMinutes: 9, featured: false
    },
    {
      id: 'rodi', name: 'Ρόδι', area: 'Ψυρρή', category: 'Καφές & σπιτικά πιάτα',
      description: 'Πρωινός καφές, πιάτα ημέρας και μια μικρή αυλή μακριά από τη φασαρία. Για διάβασμα ή ήσυχη παρέα.',
      price: 18, tags: ['food', 'coffee', 'outdoor', 'quiet'], music: ['jazz'],
      address: 'Σε μια φανταστική αυλή στου Ψυρρή', walkMinutes: 6, featured: false
    },
    {
      id: 'nychteri', name: 'Νυχτέρι', area: 'Ψυρρή', category: 'Μεζέδες & μουσική σκηνή',
      description: 'Ελληνικοί μεζέδες και live μουσική για βραδιές που παρατείνονται. Τα Παρασκευοσάββατα η κουζίνα ακολουθεί την παρέα.',
      price: 29, tags: ['food', 'bar', 'live', 'lively'], music: ['greek'],
      address: 'Σε μια φανταστική στοά στου Ψυρρή', walkMinutes: 12, featured: false
    }
  ];

  // A day's overnight interval belongs to its opening date, e.g. Saturday
  // 18:00–03:00 continues into Sunday. null means no service on that day.
  const interval = (value) => value ? { open: value.split('–')[0], close: value.split('–')[1] } : null;
  const service = (hours, kitchen = null, live = null) => ({ hours: interval(hours), kitchen: interval(kitchen), liveHours: interval(live) });
  function week(weekday, saturday, sunday, overrides = {}) {
    return Object.fromEntries(Array.from({ length: 7 }, (_, day) => [day,
      Object.prototype.hasOwnProperty.call(overrides, day) ? overrides[day] : day === 0 ? sunday : day === 6 ? saturday : weekday]));
  }
  const schedules = {
    stasi: week(service('08:00–01:00', '12:00–23:30'), service('09:00–02:00', '12:00–00:00'), service('09:00–23:00', '12:00–22:00')),
    misofeggaro: week(service('12:00–03:00', '12:00–00:30'), service('12:00–04:00', '12:00–02:00'), service('12:00–01:00', '12:00–23:00'), { 1: null, 5: service('12:00–04:00', '12:00–01:30') }),
    chartino: week(service('08:00–21:00', '09:00–17:00'), service('09:00–22:00', '09:00–18:00'), service('09:00–20:00', '09:00–17:00')),
    nima: week(service('18:00–03:00', null, '21:00–00:30'), service('18:00–04:00', null, '21:30–02:30'), service('18:00–01:00', null, '20:00–23:00'), { 1: service('18:00–01:00'), 2: service('18:00–01:00'), 5: service('18:00–04:00', null, '22:00–02:00') }),
    mikriavli: week(service('09:00–00:00', '10:00–22:30'), service('09:00–01:00', '10:00–23:30'), service('10:00–23:00', '11:00–22:00')),
    rythmos: week(service('13:00–03:00', '13:00–00:00', '20:30–23:30'), service('12:00–04:00', '12:00–01:30', '21:30–02:00'), service('12:00–01:00', '12:00–23:00', '19:00–22:00'), { 1: null, 5: service('13:00–04:00', '13:00–01:00', '21:00–01:00') }),
    kokkos: week(service('07:30–20:00'), service('08:30–22:00'), service('09:00–19:00')),
    panokipos: week(service('17:00–02:00', '17:00–23:00'), service('13:00–03:00', '13:00–00:00'), service('13:00–01:00', '13:00–22:00'), { 1: null }),
    triapiata: week(service('12:00–02:00', '12:00–23:30'), service('12:00–03:00', '12:00–01:00'), service('12:00–00:00', '12:00–23:00')),
    defterosgyros: week(service('19:00–04:00', null, '22:00–02:00'), service('19:00–05:00', null, '23:00–03:00'), service('19:00–02:00', null, '21:00–00:00'), { 1: null, 2: service('19:00–03:00'), 5: service('19:00–05:00', null, '23:00–03:00') }),
    proiniselida: week(service('08:00–19:00', '09:00–16:00'), service('09:00–20:00', '09:00–18:00'), service('09:00–19:00', '09:00–17:00')),
    kryfistoa: week(service('10:00–02:00', '12:00–01:00'), service('10:00–03:00', '12:00–02:00'), service('10:00–01:00', '12:00–23:00'), { 5: service('10:00–03:00', '12:00–02:00') }),
    platia: week(service('08:00–23:00', '10:00–21:00'), service('09:00–01:00', '10:00–23:00'), service('09:00–22:00', '10:00–20:00')),
    kipos: week(service('16:00–01:00', '17:00–23:00'), service('12:00–02:00', '12:00–00:00'), service('12:00–23:00', '12:00–22:00'), { 1: null }),
    limoni: week(service('08:00–22:00', '09:00–21:00'), service('09:00–00:00', '09:00–23:00'), service('09:00–21:00', '09:00–20:00')),
    stegaki: week(service('18:00–02:00'), service('17:00–04:00', null, '21:00–01:00'), service('17:00–01:00', null, '20:00–23:00'), { 1: null, 5: service('18:00–03:00', null, '22:00–01:00') }),
    rodi: week(service('08:00–21:00', '11:00–20:00'), service('09:00–23:00', '10:00–22:00'), service('09:00–20:00', '10:00–19:00')),
    nychteri: week(service('18:00–02:00', '18:00–23:30', '21:00–00:00'), service('17:00–04:00', '18:00–02:00', '22:00–03:00'), service('13:00–00:00', '13:00–23:00', '19:00–22:00'), { 1: null, 5: service('18:00–04:00', '18:00–01:00', '22:00–02:00') })
  };
  venues.forEach((venue) => {
    venue.schedule = schedules[venue.id];
    venue.image = 'assets/venues/' + venue.id + '.jpg';
    // Retained for older display code; availability must use schedule + date.
    Object.assign(venue, venue.schedule[3]);
  });

  const data = {
    venues,
    areas: ['Παγκράτι', 'Κουκάκι', 'Ψυρρή'],
    tagLabels: { food: 'Φαγητό', coffee: 'Καφές', bar: 'Bar', outdoor: 'Εξωτερικός χώρος', quiet: 'Ήρεμη ατμόσφαιρα', lively: 'Ζωντανή ατμόσφαιρα', live: 'Ζωντανή μουσική' },
    musicLabels: { jazz: 'Jazz', greek: 'Ελληνική', electronic: 'Electronic', pop: 'Pop' },
    defaultPreferences: { timeMode: 'now', sort: 'match', area: 'Παγκράτι', budget: 30, required: ['food'], wanted: ['outdoor'], music: 'any' },
    demoNote: 'Demo με 18 φανταστικά μαγαζιά, ενδεικτικές εικόνες, τιμές και εβδομαδιαία ωράρια. Οι συστάσεις προσομοιώνονται τοπικά.'
  };

  root.GoOutData = data;
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
})(typeof globalThis !== 'undefined' ? globalThis : window);
