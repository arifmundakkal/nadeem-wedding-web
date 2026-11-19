# Nadeem & Shamna Sherin — wedding invitation

This is the existing buildless HTML/CSS/JavaScript project. No framework, dependency installation, paid API or backend is needed.

## Preview

In VS Code, right-click `index.html` and choose **Open with Live Server**. Install the **Live Server** extension by Ritwick Dey if needed. Save a file to refresh the preview. Opening `index.html` directly also works.

## Authoritative wedding details

- Nadeem and Shamna Sherin
- Thursday, 26 November 2026
- 10:30 AM – 2:00 PM IST (`Asia/Kolkata`, UTC+05:30)
- Langottu House, Mundakkal
- Calendar interval in UTC: `20261126T050000Z/20261126T083000Z`

The event definition in `script.js` drives the countdown and calendar links. Keep the visible text, fallback links, dialog review and event metadata in `index.html` consistent when changing these details.

## Design

The centered invitation, introduction, Bismillah, Qur'anic verse, date/countdown, venue/map and Arabic dua with English translation are retained. The palette is midnight blue, muted dusty blue, soft ivory and subtle champagne gold, including light/dark/device themes. The typography and spacing are refined without changing the overall page structure.

The circular music control beside the theme selector uses the local `Nazar Lagi – Best Part (10 Minutes Loop) Extended Version.mp3` track. Keep this file beside `index.html`; if you rename it, update the relative audio `src` in `index.html`. Music attempts audible autoplay on page load. If the browser blocks it, the control stays paused and one genuine click/tap or Enter/Space interaction can retry; the music button always supports explicit play. Automatic retries stop after that interaction, successful playback, or any use of the music button, so a deliberate pause is respected for the rest of the page visit. Music loops, fades from silence to 55% over 4.5 seconds, and fades out over 1.8 seconds before pausing at the current position. `music.js` uses HTML5 audio with a native Web Audio gain fallback on browsers that ignore element volume, without changing device volume or using muted autoplay. Only metadata is preloaded before playback is attempted. The control follows all three themes and respects reduced motion. Photos, galleries, Our Story, RSVP and language switching remain excluded; the poster is not loaded or displayed.

Decorations and icons use CSS and inline SVG. Great Vibes is one optional Google Fonts request, loaded without blocking the page; system fonts provide a fallback. CSS entrance/reveal animations and smooth scrolling respect reduced-motion preferences. No JavaScript scroll animation loop is used.

## Reminders

**Set Reminder** opens an accessible calendar review dialog. It does not download anything or activate a reminder. The event summary and three preferences can be reviewed before choosing a calendar. The preference stays synchronized with the selector on the page.

**Google Calendar is the primary option.** It opens the event creation/review page directly. The selected preference is included in the event description as guidance. Guests must add the corresponding notification themselves, save the event, and allow Calendar notifications on their device. No notification override is claimed or sent through unsupported URL parameters. The separate **Add to Google Calendar** link remains available on the page.

[Google's notification instructions](https://support.google.com/calendar/answer/37242?hl=en) explain event notification settings and saving changes.

**Apple Calendar and Outlook** are optional, explicitly labeled `.ics` downloads under their expandable section. The file includes the actual reception event and one selected `VALARM`:

| Preference | Alert time in IST | ICS trigger | Google Calendar manual setting |
| --- | --- | --- | --- |
| One week before | 19 November 2026, 10:30 AM | `-P7D` | 7 days before |
| One day before | 25 November 2026, 10:30 AM | `-P1D` | 1 day before |
| Wedding morning | 26 November 2026, 8:30 AM | `-PT2H` | 2 hours before |

Downloading a file does not schedule an alert. Guests must import/open it, save the event, verify the selected alert and enable calendar notifications. Calendar apps may apply their own notification settings. The site never displays a false activation confirmation or requests browser notification permission.

The native dialog supports keyboard focus containment, Escape, a close button, outside-tap dismissal and focus return. Its content scrolls within short screens. Older browsers without native dialog support receive an inline review panel.

## Location

The map loads only after **View Google Map** is tapped. **Get Directions** opens Google Maps directions using the supplied venue name. No exact venue pin or coordinates have been invented; verify the destination before sharing the invitation.

## Verification and manual checks

QA scripts and browser results are in `.qa/`. All 65 deterministic logic assertions and 63 real headless Chrome checks passed. Screen widths tested: 320, 390, 768 and 1280 pixels, plus a short 640 × 360 landscape viewport. There were no runtime errors or horizontal overflow. The primary Google Calendar action fits on the smallest tested portrait screen. Checks cover event timing, countdown phases, all reminder preferences, Google Calendar links/instructions, both ICS downloads and formatting, removal of audio code, responsive layouts, modal focus/closing/scrolling, menus, themes, deferred maps and reduced motion. Results: `.qa/blue-reminders-results.json`; the current browser entry points are `.qa/browser-check.cjs` and `.qa/blue-reminders-check.cjs`.

A final physical-device check is still useful on iPhone Safari and Android Chrome, including WhatsApp's in-app browser: opening Google Calendar, saving an event, notification permissions, optional Apple/Outlook import, font rendering and the actual Maps destination. Real calendar account changes and future notification delivery are not simulated by automated tests.

No deployment has been performed.
