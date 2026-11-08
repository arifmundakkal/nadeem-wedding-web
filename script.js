'use strict';

(() => {
  // Explicit UTC offsets keep the event fixed in IST on every visitor's device.
  const wedding = Object.freeze({
    start: '2026-11-26T10:30:00+05:30',
    end: '2026-11-26T14:00:00+05:30',
    timezone: 'Asia/Kolkata',
    title: 'Nadeem & Shamna Sherin — Wedding Reception',
    venue: 'Langottu House, Mundakkal',
    coordinates: '11.206844,75.990155',
    description: 'Thursday, 26 November 2026, 10:30 AM – 2:00 PM IST. We joyfully invite you to celebrate with us at Langottu House, Mundakkal.'
  });
  const startTime = new Date(wedding.start).getTime();
  const endTime = new Date(wedding.end).getTime();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const byId = id => document.getElementById(id);
  const status = byId('calendarStatus');

  // A decorative, bounded burst: native button clicks also cover Enter and Space.
  const welcomeHeart = byId('welcomeHeart');
  const heartBubbles = byId('heartBubbles');
  if (welcomeHeart && heartBubbles) {
    const colors = ['#6bade8', '#91c6ed', '#b8ddf4', '#d2e5f2'];
    let nextHeartBurst = 0;
    welcomeHeart.addEventListener('click', () => {
      const now = performance.now();
      if (now < nextHeartBurst || heartBubbles.childElementCount) return;
      nextHeartBurst = now + 800;
      if (motion.matches) {
        welcomeHeart.classList.add('is-acknowledged');
        setTimeout(() => welcomeHeart.classList.remove('is-acknowledged'), 350);
        return;
      }
      const stage = welcomeHeart.closest('.heart-stage').getBoundingClientRect();
      const heart = welcomeHeart.querySelector('.heart').getBoundingClientRect();
      heartBubbles.style.setProperty('--bubble-origin-x', (heart.left + heart.width / 2 - stage.left) + 'px');
      heartBubbles.style.setProperty('--bubble-origin-y', (heart.top + heart.height / 2 - stage.top) + 'px');
      const burst = document.createDocumentFragment();
      for (let index = 0; index < 8; index++) {
        const bubble = document.createElement('span');
        bubble.className = 'heart-bubble';
        const duration = 2.2 + Math.random() * 0.5;
        const delay = Math.random() * 0.18;
        const endX = (index - 3.5) * 8 + (Math.random() - 0.5) * 6;
        bubble.style.setProperty('--bubble-size', (4.5 + Math.random() * 3) + 'px');
        bubble.style.setProperty('--bubble-color', colors[index % colors.length]);
        bubble.style.setProperty('--bubble-opacity', (0.4 + Math.random() * 0.24).toFixed(2));
        bubble.style.setProperty('--bubble-duration', duration + 's');
        bubble.style.setProperty('--bubble-delay', delay + 's');
        bubble.style.setProperty('--bubble-start-x', ((Math.random() - 0.5) * 10) + 'px');
        bubble.style.setProperty('--bubble-start-y', ((Math.random() - 0.5) * 6) + 'px');
        bubble.style.setProperty('--bubble-mid-x', (endX * 0.85 + (index % 2 ? -4 : 4)) + 'px');
        bubble.style.setProperty('--bubble-end-x', endX + 'px');
        bubble.style.setProperty('--bubble-rise', (82 + Math.random() * 32) + 'px');
        const remove = () => { clearTimeout(cleanupTimer); bubble.remove(); };
        const cleanupTimer = setTimeout(remove, (duration + delay) * 1000 + 150);
        bubble.addEventListener('animationend', remove, { once: true });
        bubble.addEventListener('animationcancel', remove, { once: true });
        burst.append(bubble);
      }
      heartBubbles.append(burst);
    });
    if (motion.addEventListener) motion.addEventListener('change', () => {
      if (motion.matches) heartBubbles.replaceChildren();
    });
  }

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

  // Calendar-day highlights use India's civil date, independent of device timezone.
  const weddingCalendar = byId('wedding-calendar');
  if (weddingCalendar) {
    const dayLength = 86400000;
    const monthStart = Date.UTC(2026, 10, 1);
    const weddingDay = Date.parse(wedding.start.slice(0, 10) + 'T00:00:00Z');
    const progressDays = (weddingDay - monthStart) / dayLength;
    const indiaDate = new Intl.DateTimeFormat('en-IN', {
      timeZone: wedding.timezone, year: 'numeric', month: '2-digit', day: '2-digit'
    });
    const dateLabel = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'UTC', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    const dates = Array.from(weddingCalendar.querySelectorAll('.wedding-calendar-day'), node => ({
      node, day: Date.parse(node.dateTime + 'T00:00:00Z')
    }));
    let calendarTimer;
    let lastCalendarDay;
    function refreshWeddingCalendar() {
      clearTimeout(calendarTimer);
      const now = Date.now();
      const parts = indiaDate.formatToParts(new Date(now));
      const part = type => Number(parts.find(item => item.type === type).value);
      // UTC timestamps here represent civil dates, not event instants or local time.
      const today = Date.UTC(part('year'), part('month') - 1, part('day'));
      if (today !== lastCalendarDay) {
        lastCalendarDay = today;
        const remainingDays = Math.max(0, Math.round((weddingDay - today) / dayLength));
        dates.forEach(({ node, day }) => {
          const isWedding = day === weddingDay;
          const isToday = day === today;
          node.classList.toggle('is-past', day < today && day < weddingDay);
          node.classList.toggle('is-upcoming', day > today && day < weddingDay);
          node.classList.toggle('is-today', isToday && !isWedding);
          if (isToday) node.setAttribute('aria-current', 'date');
          else node.removeAttribute('aria-current');
          node.setAttribute('aria-label', dateLabel.format(day)
            + (isWedding ? ', our wedding reception' : '')
            + (isToday ? ', today' : '')
            + (day > today && day < weddingDay ? ', before our wedding' : ''));
        });
        byId('weddingCalendarStatus').textContent = today > weddingDay
          ? 'A beautiful day to remember.'
          : today === weddingDay ? 'Today is our wedding day.'
          : remainingDays + (remainingDays === 1 ? ' day' : ' days') + ' until our wedding';
        const progress = byId('weddingCalendarProgress');
        progress.max = progressDays;
        progress.value = Math.min(progressDays, Math.max(0, (today - monthStart) / dayLength));
        const progressTrack = byId('weddingCalendarProgressTrack');
        progressTrack.style.setProperty('--wedding-progress', (progress.value / progress.max * 100) + '%');
        progress.setAttribute('aria-valuetext', today >= weddingDay
          ? 'Our wedding date has arrived.'
          : remainingDays + (remainingDays === 1 ? ' day' : ' days') + ' remaining; progress from 1 to 26 November 2026.');
        progress.hidden = false;
        progressTrack.hidden = false;
      }
      // Modern India uses UTC+05:30. Recheck at its next midnight, and on return.
      const nextIndiaMidnight = today + dayLength - 330 * 60000;
      if (!document.hidden) calendarTimer = setTimeout(refreshWeddingCalendar, Math.max(1000, nextIndiaMidnight - now + 50));
    }
    refreshWeddingCalendar();
    document.addEventListener('visibilitychange', refreshWeddingCalendar);
    window.addEventListener('pageshow', refreshWeddingCalendar);
  }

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
      'PRODID:-//Nadeem and Shamna Sherin//Wedding Invitation//EN',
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

  // Start in dark mode; device-following is an explicit, persisted choice.
  const themeButtons = document.querySelectorAll('[data-theme-option]');
  const themeSwitcher = byId('themeSwitcher');
  const themeToggle = byId('themeToggle');
  const themeOptions = byId('themeOptions');
  const themeIcons = { light: 'sun', dark: 'moon', system: 'system' };
  const themeLabels = { light: 'light', dark: 'dark', system: 'device' };
  const deviceTheme = window.matchMedia('(prefers-color-scheme: dark)');
  function closeThemeSelector(returnFocus = false) {
    if (returnFocus) themeToggle.focus({ preventScroll: true });
    themeToggle.setAttribute('aria-expanded', 'false');
    themeSwitcher.classList.remove('is-open');
    themeOptions.inert = true;
    themeButtons.forEach(button => { button.tabIndex = -1; });
  }
  function openThemeSelector(focusChoice = false) {
    closeMenu();
    themeToggle.setAttribute('aria-expanded', 'true');
    themeSwitcher.classList.add('is-open');
    themeOptions.inert = false;
    themeButtons.forEach(button => { button.tabIndex = 0; });
    if (focusChoice) themeOptions.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  function updateBrowserColor() {
    const theme = document.documentElement.dataset.theme;
    const dark = theme === 'dark' || (theme === 'system' && deviceTheme.matches);
    document.querySelector('meta[name="theme-color"]').setAttribute('content', dark ? '#111e2e' : '#f7f8fa');
  }
  function setTheme(theme) {
    if (!Object.prototype.hasOwnProperty.call(themeIcons, theme)) theme = 'dark';
    document.documentElement.dataset.theme = theme;
    themeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeOption === theme)));
    byId('themeToggleIcon').setAttribute('href', '#icon-' + themeIcons[theme]);
    themeToggle.setAttribute('aria-label', 'Color theme: ' + themeLabels[theme] + '. Choose theme');
    themeToggle.title = 'Color theme: ' + themeLabels[theme];
    updateBrowserColor();
    try { localStorage.setItem('wedding-theme', theme); } catch { /* Theme still works without storage. */ }
  }
  themeButtons.forEach(button => button.addEventListener('click', () => {
    setTheme(button.dataset.themeOption);
    closeThemeSelector(true);
  }));
  themeToggle.addEventListener('click', () => {
    if (themeToggle.getAttribute('aria-expanded') === 'true') closeThemeSelector();
    else openThemeSelector();
  });
  themeToggle.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openThemeSelector(true);
    }
  });
  themeOptions.addEventListener('keydown', event => {
    const choices = Array.from(themeButtons);
    const index = choices.indexOf(document.activeElement);
    if (index < 0 || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? choices.length - 1
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
    choices[next].focus({ preventScroll: true });
  });
  themeSwitcher.addEventListener('focusout', event => {
    if (!themeSwitcher.contains(event.relatedTarget)) closeThemeSelector();
  });
  setTheme(document.documentElement.dataset.theme || 'dark');
  if (deviceTheme.addEventListener) deviceTheme.addEventListener('change', updateBrowserColor);

  // A small disclosure menu; Escape, outside tap, link activation and resize close it.
  const menuButton = byId('menuToggle');
  const navLinks = byId('navLinks');
  const mobileMenu = window.matchMedia('(max-width: 680px)');
  function setNavigationOpen(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    navLinks.classList.toggle('is-open', open);
    navLinks.inert = mobileMenu.matches && !open;
    navLinks.querySelectorAll('a').forEach(link => { link.tabIndex = navLinks.inert ? -1 : 0; });
  }
  function closeMenu(returnFocus = false) {
    if (returnFocus && mobileMenu.matches) menuButton.focus({ preventScroll: true });
    setNavigationOpen(false);
  }
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    closeThemeSelector();
    setNavigationOpen(open);
  });
  menuButton.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      closeThemeSelector();
      setNavigationOpen(true);
      navLinks.querySelector('a').focus({ preventScroll: true });
    }
  });
  navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
  navLinks.addEventListener('focusout', event => {
    if (mobileMenu.matches && !navLinks.contains(event.relatedTarget) && event.relatedTarget !== menuButton) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (themeToggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      closeThemeSelector(true);
    }
    if (menuButton.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      closeMenu(true);
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!themeSwitcher.contains(event.target)) closeThemeSelector();
    if (!navLinks.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
  window.addEventListener('blur', () => { closeThemeSelector(); closeMenu(); });
  const onMenuResize = () => {
    const focusWasInMenu = navLinks.contains(document.activeElement);
    closeMenu(focusWasInMenu);
    closeThemeSelector();
  };
  if (mobileMenu.addEventListener) mobileMenu.addEventListener('change', onMenuResize);
  closeMenu();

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


