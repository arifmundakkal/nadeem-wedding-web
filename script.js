'use strict';

(() => {
  // Explicit UTC offsets keep the event fixed in IST on every visitor's device.
  const wedding = Object.freeze({
    start: '2026-11-26T10:30:00+05:30',
    end: '2026-11-26T14:00:00+05:30',
    timezone: 'Asia/Kolkata',
    title: 'Nadeem & Shamna Sharin — Wedding Reception',
    venue: 'Langottu House, Mundakkal',
    description: 'Thursday, 26 November 2026, 10:30 AM – 2:00 PM IST. We joyfully invite you to celebrate with us at Langottu House, Mundakkal.'
  });
  const startTime = new Date(wedding.start).getTime();
  const endTime = new Date(wedding.end).getTime();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const byId = id => document.getElementById(id);
  const status = byId('calendarStatus');

  function utcStamp(value) {
    return new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }

  function updateCalendarLinks(option, alertDate) {
    const calendarURL = new URL('https://calendar.google.com/calendar/render');
    calendarURL.search = new URLSearchParams({
      action: 'TEMPLATE',
      text: wedding.title,
      dates: utcStamp(wedding.start) + '/' + utcStamp(wedding.end),
      details: wedding.description + '\n\nPreferred reminder: ' + option.label + ' (' + alertDate + '). Add a notification for ' + option.googleValue + ' manually in Google Calendar, then save the event and enable calendar notifications.',
      location: wedding.venue,
      ctz: wedding.timezone
    }).toString();
    document.querySelectorAll('[data-calendar]').forEach(link => { link.href = calendarURL.href; });
  }

  let countdownTimer;
  let lastPhase = '';
  const countNodes = ['days', 'hours', 'minutes', 'seconds'].map(key =>
    document.querySelector('[data-count="' + key + '"]')
  );
  function updateCountdown() {
    const now = Date.now();
    const remaining = Math.max(0, startTime - now);
    const values = [
      Math.floor(remaining / 86400000),
      Math.floor(remaining / 3600000) % 24,
      Math.floor(remaining / 60000) % 60,
      Math.floor(remaining / 1000) % 60
    ];
    countNodes.forEach((node, index) => {
      const text = String(values[index]).padStart(2, '0');
      if (node && node.textContent !== text) node.textContent = text;
    });
    const phase = now < startTime ? 'before' : now < endTime ? 'during' : 'after';
    if (phase !== lastPhase) {
      byId('countdownStatus').textContent = phase === 'before'
        ? 'Until we celebrate together'
        : phase === 'during' ? 'Our celebration is here.' : 'Thank you for your love and prayers.';
      lastPhase = phase;
    }
  }
  function resumeCountdown() {
    clearInterval(countdownTimer);
    updateCountdown();
    if (!document.hidden) countdownTimer = setInterval(updateCountdown, 1000);
  }
  resumeCountdown();
  document.addEventListener('visibilitychange', resumeCountdown);

  // These are alarms on the actual reception event, not separate wedding times.
  const reminderOptions = {
    week: { milliseconds: 7 * 86400000, trigger: '-P7D', label: 'One week before', googleValue: '7 days before' },
    day: { milliseconds: 86400000, trigger: '-P1D', label: 'One day before', googleValue: '1 day before' },
    morning: { milliseconds: 2 * 3600000, trigger: '-PT2H', label: 'Wedding morning', googleValue: '2 hours before' }
  };
  const reminderFormatter = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
    hour12: true, timeZone: wedding.timezone
  });
  function escapeICS(value) {
    return value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  }
  // RFC 5545 folding is measured in UTF-8 bytes, including continuation spaces.
  function foldLine(line) {
    const encoder = new TextEncoder();
    const parts = [];
    let part = '';
    let byteLength = 0;
    for (const character of line) {
      const bytes = encoder.encode(character).length;
      if (byteLength + bytes > 75) {
        parts.push(part);
        part = ' ';
        byteLength = 1;
      }
      part += character;
      byteLength += bytes;
    }
    parts.push(part);
    return parts.join('\r\n');
  }

  function downloadCalendar(provider) {
    const option = reminderOptions[byId('reminderSelect').value];
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Nadeem and Shamna Sharin//Wedding Invitation//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:nadeem-shamna-20261126@wedding.local',
      'DTSTAMP:' + utcStamp(new Date()),
      'DTSTART:' + utcStamp(wedding.start),
      'DTEND:' + utcStamp(wedding.end),
      'SUMMARY:' + escapeICS(wedding.title),
      'DESCRIPTION:' + escapeICS(wedding.description),
      'LOCATION:' + escapeICS(wedding.venue),
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:' + option.trigger,
      'DESCRIPTION:' + escapeICS(option.label + ': ' + wedding.title),
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ];
    try {
      const blob = new Blob([lines.map(foldLine).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'nadeem-shamna-wedding-' + provider + '.ics';
      link.style.display = 'none';
      byId('reminderDialog').append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      const name = provider === 'apple' ? 'Apple Calendar' : 'Outlook';
      status.textContent = name + ' file prepared. Open it in your calendar, save the event, and check that your selected alert and notifications are enabled.';
    } catch {
      status.textContent = 'The calendar file could not be prepared. Please use the Google Calendar link instead.';
    }
  }
  document.querySelectorAll('[data-download-calendar]').forEach(button => {
    button.addEventListener('click', () => downloadCalendar(button.dataset.downloadCalendar));
  });

  function updateReminderPreview(preference = byId('reminderSelect').value) {
    const key = Object.prototype.hasOwnProperty.call(reminderOptions, preference) ? preference : 'day';
    const option = reminderOptions[key];
    byId('reminderSelect').value = key;
    byId('dialogReminderSelect').value = key;
    const alertDate = reminderFormatter.format(new Date(startTime - option.milliseconds)) + ' IST';
    byId('reminderPreview').textContent = 'Preferred alert: ' + alertDate;
    byId('dialogReminderPreview').textContent = alertDate;
    byId('googleReminderInstruction').textContent = 'In Google Calendar, add a notification for ' + option.googleValue + '.';
    updateCalendarLinks(option, alertDate);
    status.textContent = '';
  }
  byId('reminderSelect').addEventListener('change', event => updateReminderPreview(event.target.value));
  byId('dialogReminderSelect').addEventListener('change', event => updateReminderPreview(event.target.value));
  updateReminderPreview();

  // Native modal focus containment and Escape work on modern iOS/Android too.
  const reminderDialog = byId('reminderDialog');
  const reminderButton = byId('openReminders');
  const nativeDialog = typeof reminderDialog.showModal === 'function';
  function finishClosingReminder() {
    document.documentElement.classList.remove('reminder-open');
    reminderButton.focus({ preventScroll: true });
  }
  function closeReminder() {
    if (nativeDialog) reminderDialog.close();
    else {
      reminderDialog.removeAttribute('open');
      finishClosingReminder();
    }
  }
  reminderButton.addEventListener('click', () => {
    updateReminderPreview();
    reminderDialog.querySelector('.other-calendars').open = false;
    if (nativeDialog) {
      if (reminderDialog.open) return;
      reminderDialog.showModal();
      document.documentElement.classList.add('reminder-open');
    } else {
      // Older browsers receive an inline panel rather than a broken modal.
      reminderDialog.classList.add('is-inline');
      reminderDialog.setAttribute('open', '');
      reminderDialog.scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth', block: 'center' });
    }
    reminderDialog.scrollTop = 0;
    byId('reminderDialogTitle').focus({ preventScroll: true });
  });
  byId('closeReminderDialog').addEventListener('click', closeReminder);
  reminderDialog.addEventListener('close', finishClosingReminder);
  function isOutsideDialog(event) {
    const bounds = reminderDialog.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
  }
  let pointerBeganOutside = false;
  reminderDialog.addEventListener('pointerdown', event => {
    pointerBeganOutside = event.target === reminderDialog && isOutsideDialog(event);
  });
  reminderDialog.addEventListener('pointerup', event => {
    if (pointerBeganOutside && event.target === reminderDialog && isOutsideDialog(event)) closeReminder();
    pointerBeganOutside = false;
  });
  reminderDialog.addEventListener('keydown', event => {
    if (!nativeDialog && event.key === 'Escape') closeReminder();
  });

  // Follow the device theme unless a guest explicitly chooses light or dark.
  const themeButtons = document.querySelectorAll('[data-theme-option]');
  const deviceTheme = window.matchMedia('(prefers-color-scheme: dark)');
  function updateBrowserColor() {
    const theme = document.documentElement.dataset.theme;
    const dark = theme === 'dark' || (theme === 'system' && deviceTheme.matches);
    document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#111e2e' : '#f7f8fa');
  }
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    themeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeOption === theme)));
    updateBrowserColor();
    try { localStorage.setItem('wedding-theme', theme); } catch { /* Theme still works without storage. */ }
  }
  themeButtons.forEach(button => button.addEventListener('click', () => setTheme(button.dataset.themeOption)));
  setTheme(document.documentElement.dataset.theme || 'system');
  if (deviceTheme.addEventListener) deviceTheme.addEventListener('change', updateBrowserColor);

  // A small disclosure menu; Escape, outside tap, link activation and resize close it.
  const menuButton = byId('menuToggle');
  const navLinks = byId('navLinks');
  function closeMenu(returnFocus = false) {
    menuButton.setAttribute('aria-expanded', 'false');
    navLinks.classList.remove('is-open');
    if (returnFocus) menuButton.focus();
  }
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    navLinks.classList.toggle('is-open', open);
  });
  navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') closeMenu(true);
  });
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.site-nav')) closeMenu();
  });
  const mobileMenu = window.matchMedia('(max-width: 680px)');
  const onMenuResize = () => { if (!mobileMenu.matches) closeMenu(); };
  if (mobileMenu.addEventListener) mobileMenu.addEventListener('change', onMenuResize);

  // No map request is made until the guest asks to view it.
  byId('loadMap').addEventListener('click', () => {
    const frame = byId('venueMap');
    frame.src = 'https://www.google.com/maps?q=' + encodeURIComponent(wedding.venue) + '&output=embed';
    frame.hidden = false;
    byId('mapPlaceholder').hidden = true;
    byId('mapStatus').textContent = 'Map opened. If it does not load, use Get Directions to search for the venue.';
  }, { once: true });

  // Progressive enhancement: content is visible if JS/observers are unavailable.
  let revealObserver;
  function showAllSections() {
    if (revealObserver) revealObserver.disconnect();
    document.querySelectorAll('.reveal-pending').forEach(node => node.classList.remove('reveal-pending'));
  }
  if ('IntersectionObserver' in window && !motion.matches) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('reveal-pending');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });
    document.querySelectorAll('[data-reveal]').forEach(node => {
      node.classList.add('reveal-pending');
      revealObserver.observe(node);
    });
  }
  if (motion.addEventListener) motion.addEventListener('change', () => { if (motion.matches) showAllSections(); });

  // A brief entrance complements the observed heart animation without a gate.
  document.documentElement.classList.add('invitation-open');
})();


