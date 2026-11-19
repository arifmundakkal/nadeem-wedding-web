'use strict';

(() => {
  const audio = document.getElementById('backgroundMusic');
  const button = document.getElementById('musicToggle');
  if (!audio || !button) return;

  const playbackLevel = 0.55;
  const fadeInDuration = 4500;
  const fadeOutDuration = 1800;
  let wantsPlayback = false;
  let startingAutomatically = false;
  let automaticStartAllowed = true;
  let request = 0;
  let frame = null;
  let context;
  let gain;
  let source;
  let outputReady = false;

  audio.volume = 0;
  button.hidden = false;

  function updateButton(playing) {
    const label = playing ? 'Pause background music' : 'Play background music';
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  function cancelFade() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }

  function setLevel(level) {
    if (gain) gain.gain.value = level;
    else audio.volume = level;
  }

  function currentLevel() {
    return gain ? gain.gain.value : audio.volume;
  }

  function settlePaused() {
    ++request;
    wantsPlayback = false;
    startingAutomatically = false;
    cancelFade();
    setLevel(0);
    audio.pause(); // Keep currentTime intact for the next explicit play request.
    updateButton(false);
  }

  function fadeTo(target, duration, complete = () => {}) {
    cancelFade();
    const from = currentLevel();
    const started = performance.now();
    if (from === target) {
      complete();
      return;
    }
    function tick(now) {
      const progress = Math.min(1, Math.max(0, (now - started) / duration));
      const eased = (1 - Math.cos(Math.PI * progress)) / 2;
      setLevel(from + (target - from) * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else {
        frame = null;
        complete();
      }
    }
    frame = requestAnimationFrame(tick);
  }

  function prepareOutput() {
    if (outputReady) return;
    // iOS Safari can expose a read-only volume of 1. Route the same HTML5
    // element through one native gain node only when element volume is ignored.
    if (audio.volume !== 0) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw new Error('Audio fading is unavailable');
      if (!context) context = new AudioContext();
      if (!gain) gain = context.createGain();
      gain.gain.value = 0;
      if (!source) source = context.createMediaElementSource(audio);
      source.connect(gain);
      gain.connect(context.destination);
    }
    outputReady = true;
  }

  function stopAutomaticStart() {
    automaticStartAllowed = false;
    document.removeEventListener('click', onFirstInteraction);
    document.removeEventListener('keydown', onFirstInteraction);
  }

  function startPlayback(automatic = false) {
    wantsPlayback = true;
    startingAutomatically = automatic;
    const thisRequest = ++request;
    cancelFade();

    try {
      prepareOutput();
      if (audio.paused) setLevel(0);
      // On interaction, start both operations synchronously to retain the
      // browser's user activation. No muted playback or policy workarounds.
      const resume = context && context.state !== 'running' ? context.resume() : Promise.resolve();
      // A blocked context resume can remain pending instead of rejecting.
      // Handle its rejection even if the media play call itself throws.
      resume.catch(() => {});
      const play = audio.play();
      const ready = automatic && context ? Promise.resolve(play).then(() => {
        if (context.state !== 'running') throw new Error('Audio requires interaction');
      }) : Promise.all([resume, play]);
      ready.then(() => {
        if (thisRequest !== request || !wantsPlayback || audio.paused) return;
        startingAutomatically = false;
        stopAutomaticStart();
        updateButton(true);
        fadeTo(playbackLevel, fadeInDuration);
      }).catch(() => {
        if (thisRequest === request) settlePaused();
      });
    } catch {
      settlePaused();
    }
  }

  function onFirstInteraction(event) {
    if (!automaticStartAllowed || !event.isTrusted || button.contains(event.target)) return;
    if (event.type === 'keydown' && (event.repeat || event.altKey || event.ctrlKey || event.metaKey
      || !['Enter', ' '].includes(event.key))) return;
    // One genuine interaction retry; subsequent attempts belong to the button.
    stopAutomaticStart();
    startPlayback();
  }

  button.addEventListener('click', () => {
    // Remove the document handlers before this click bubbles. An explicit
    // pause (including one during a pending start) can never trigger a retry.
    stopAutomaticStart();
    if (wantsPlayback && !startingAutomatically) {
      ++request;
      wantsPlayback = false;
      cancelFade();
      updateButton(false);
      if (audio.paused || document.hidden) settlePaused();
      else fadeTo(0, fadeOutDuration, settlePaused);
    } else {
      startPlayback();
    }
  });

  // Browser interruptions and load failures leave a quiet, retryable control.
  audio.addEventListener('pause', () => {
    // A queued pause event can arrive after a newer play request.
    if (audio.paused && (wantsPlayback || frame !== null)) {
      stopAutomaticStart();
      settlePaused();
    }
  });
  function stopPlayback() {
    stopAutomaticStart();
    settlePaused();
  }
  audio.addEventListener('error', stopPlayback);
  audio.addEventListener('ended', stopPlayback); // Native loop normally suppresses ended.
  document.addEventListener('visibilitychange', () => {
    // rAF may stop in background tabs; finish a requested pause before that.
    if (document.hidden && !wantsPlayback && frame !== null) settlePaused();
  });
  window.addEventListener('pagehide', stopPlayback);

  document.addEventListener('click', onFirstInteraction, { passive: true });
  document.addEventListener('keydown', onFirstInteraction, { passive: true });
  startPlayback(true);
})();
