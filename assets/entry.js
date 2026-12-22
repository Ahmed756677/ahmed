// A visible second belongs to the visitor. A background tab spends none of it.
export function initEntry() {
  const panel = document.querySelector('.journey-entry');
  if (!panel) return;
  const link = panel.querySelector('.journey-link');
  const title = panel.querySelector('.countdown-title');
  const orbit = panel.querySelector('.countdown-orbit');
  const value = document.getElementById('countdown-value');
  const toggle = document.getElementById('countdown-toggle');
  const icon = toggle.querySelector('path');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 15000;
  const flightTime = 4400;
  let remaining = duration, started, timer = 0, animation = 0;
  let stage = 'idle', surface, paint, preloaded = false;
  const entry = new URL(link.href);
  entry.hash = 'arrival';

  function resetVisuals() {
    cancelAnimationFrame(animation);
    clearTimeout(timer);
    document.body.classList.remove('leaving-profile');
    surface?.remove();
    surface = null;
    started = undefined;
  }

  function stay() {
    resetVisuals();
    stage = 'idle';
    orbit.hidden = toggle.hidden = true;
    title.textContent = 'Explore Saudi Arabia';
    link.removeAttribute('aria-label');
    panel.removeAttribute('data-counting');
  }

  function updateClock() {
    const seconds = Math.max(0, Math.ceil(remaining / 1000));
    const next = String(seconds);
    if (value.textContent !== next) {
      value.textContent = next;
      value.setAttribute('aria-label', seconds + ' seconds remaining');
    }
    panel.style.setProperty('--remaining', Math.max(0,remaining / duration));
  }

  function updateMode(counting) {
    stage = counting ? 'counting' : 'paused';
    panel.dataset.counting = String(counting);
    title.textContent = counting ? 'Entering Suhail' : 'Suhail paused';
    toggle.title = counting ? 'Pause countdown' : 'Resume countdown';
    toggle.setAttribute('aria-label', toggle.title);
    icon.setAttribute('d', counting ? 'M4 2h2.6v12H4zM9.4 2H12v12H9.4z' : 'M4 2l10 6-10 6z');
    updateClock();
  }

  function pause() {
    if (stage !== 'counting' && stage !== 'leaving') return;
    if (stage === 'counting' && started !== undefined) remaining -= performance.now() - started;
    if (stage === 'leaving' || remaining < 1) remaining = duration;
    resetVisuals();
    updateMode(false);
  }

  function warmUp() {
    if (preloaded || navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType || '')) return;
    preloaded = true;
    // A same-origin hint only. No game code or audio runs on the profile.
    for (const file of ['', 'game.js?v=flight', 'ui.css', 'world.js', 'air.js', 'vendor/three.js']) {
      const hint = document.createElement('link');
      hint.rel = 'prefetch';
      hint.href = new URL(file, link.href).href;
      document.head.append(hint);
    }
  }

  function navigate() {
    if (stage !== 'leaving') return;
    stage = 'navigating';
    // Mark this history entry only. Back can reload the document without
    // a navigation timing entry, and another visit should get a fresh clock.
    try { history.replaceState({ ...history.state, leftForSuhail: true }, ''); } catch {}
    location.assign(entry.href);
    // Recover the profile if a browser extension prevents the navigation.
    timer = setTimeout(stay, 4500);
  }

  function enter() {
    if (stage === 'leaving' || stage === 'navigating') return;
    clearTimeout(timer);
    stage = 'leaving';
    remaining = 0;
    updateClock();
    if (motion.matches) return navigate();
    warmUp();
    surface = document.createElement('canvas');
    surface.id = 'sky-passage';
    surface.setAttribute('aria-hidden','true');
    document.body.append(surface);
    document.body.classList.add('leaving-profile');
    let draw;
    try { draw = paint?.(surface); } catch { /* Keep the CSS dissolve. */ }
    const begin = performance.now();
    const frame = now => {
      if (stage !== 'leaving') return;
      const part = motion.matches ? 1 : Math.min(1, Math.max(0, (now - begin) / flightTime));
      if (draw) {
        try { draw(part); } catch { draw = null; }
      }
      if (!draw) {
        surface.style.background = 'linear-gradient(#142b4b, #385573 56%, #293e5f)';
        surface.style.opacity = part * part * (3 - 2 * part);
      }
      if (part < 1) animation = requestAnimationFrame(frame);
      else navigate();
    };
    animation = requestAnimationFrame(frame);
  }

  function tick() {
    if (stage !== 'counting' || document.hidden) return;
    const now = performance.now();
    if (started !== undefined) remaining -= now - started;
    started = now;
    if (remaining <= 0) return enter();
    if (remaining <= 5000) warmUp();
    updateClock();
    timer = setTimeout(tick, Math.min(100, remaining));
  }

  function resume() {
    updateMode(true);
    started = undefined;
    tick();
  }

  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    enter();
  });
  toggle.addEventListener('click', () => stage === 'paused' ? resume() : pause());
  document.addEventListener('visibilitychange', () => {
    if (stage !== 'counting') return;
    clearTimeout(timer);
    if (document.hidden) {
      if (started !== undefined) remaining -= performance.now() - started;
      started = undefined;
    } else tick();
  });

  // Star play and the countdown are independent. The visitor can pause the
  // countdown explicitly to finish a round or stay on the profile.
  document.addEventListener('click', event => {
    if (event.target.closest('#contactBtn,#copyBtn,#weather-credit')) pause();
  }, true);
  document.addEventListener('keydown', event => {
    if (stage === 'leaving' && event.key === 'Escape') pause();
  });

  function returnToProfile() {
    stay();
    const state = { ...history.state };
    delete state.leftForSuhail;
    const url = location.hash === '#profile' ? location.pathname + location.search : location.href;
    try { history.replaceState(state, '', url); } catch {}
  }

  window.addEventListener('pagehide', stay);
  window.addEventListener('pageshow', event => { if (event.persisted) returnToProfile(); });
  if (!motion.matches) import('./sky-passage.js?v=flight').then(module => { paint = module.paintPassage; }).catch(() => {});

  // The game home link and browser Back both leave the profile open.
  const returned = location.hash === '#profile' || history.state?.leftForSuhail ||
    performance.getEntriesByType?.('navigation')?.[0]?.type === 'back_forward';
  if (returned) return returnToProfile();
  orbit.hidden = toggle.hidden = false;
  link.setAttribute('aria-label','Enter Suhail now');
  value.setAttribute('aria-label','15 seconds remaining');
  resume();
}
