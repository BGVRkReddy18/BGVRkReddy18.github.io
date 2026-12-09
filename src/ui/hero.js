import { state } from '../state.js';

const ROLES = ['AI Engineer', 'ML Engineer', 'GenAI Engineer', 'LLM & RAG Developer', 'Software Developer'];

export function initTypewriter() {
  const el = document.querySelector('.typewriter');
  if (!el) return;
  if (state.reducedMotion) { el.textContent = ROLES[0]; return; }

  let role = 0;
  let chars = ROLES[0].length;
  let deleting = true;

  const tick = () => {
    const word = ROLES[role];
    chars += deleting ? -1 : 1;
    el.textContent = word.slice(0, chars);

    let delay = deleting ? 40 : 85;
    if (!deleting && chars === word.length) { deleting = true; delay = 2200; }
    else if (deleting && chars === 0) { deleting = false; role = (role + 1) % ROLES.length; delay = 350; }
    setTimeout(tick, delay);
  };
  setTimeout(tick, 3800);
}

export function initClock() {
  const els = document.querySelectorAll('[data-clock]');
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
  const update = () => els.forEach((el) => (el.textContent = fmt.format(new Date())));
  update();
  setInterval(update, 15000);
  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
}
