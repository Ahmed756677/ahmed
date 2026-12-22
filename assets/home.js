import { copyText } from './clipboard.js';

const contact = document.querySelector('#contactBtn');
const copy = document.querySelector('#copyBtn');
const status = document.querySelector('#copyStatus');
const email = contact.getAttribute('href').slice('mailto:'.length);
copy.hidden = false;
copy.addEventListener('click', async () => {
  try {
    await copyText(email);
    status.textContent = 'Email copied.';
  } catch {
    status.textContent = `Copy this address: ${email}`;
  }
});

// These enhancements start independently so a failure cannot disable contact.
import('./entry.js?v=flight').then(({ initEntry }) => initEntry()).catch(() => {
  // The regular link still works without the animated entrance.
  document.querySelector('.journey-entry')?.removeAttribute('data-counting');
});
import('./local-conditions.js').then(({ initLocalConditions }) => initLocalConditions()).catch(() => {
  const clock = document.querySelector('#local-time');
  const label = document.querySelector('#local-place');
  label.textContent = 'Local time';
  label.hidden = false;
  const update = () => { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date()); };
  update();
  setInterval(update, 30000);
});
import('./sky-game.js').then(({ initSkyGame }) => initSkyGame()).catch(() => {
  document.querySelector('#game-panel').hidden = true;
});
