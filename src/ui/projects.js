import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { state } from '../state.js';

/** Category filters for the Work section (All / GenAI / ML / MLOps / Backend / Research). */
export function initProjectFilters() {
  const buttons = [...document.querySelectorAll('.filter')];
  const cards = [...document.querySelectorAll('#work .project[data-cats]')];
  const subhead = document.querySelector('.projects-subhead');
  const grid = document.querySelector('.projects-grid');
  if (!buttons.length || !cards.length) return;

  const matches = (card, f) => f === 'all' || card.dataset.cats.split(/\s+/).includes(f);

  // Show how many projects each filter holds
  buttons.forEach((btn) => {
    const n = cards.filter((c) => matches(c, btn.dataset.filter)).length;
    let badge = btn.querySelector('span');
    if (!badge) { badge = document.createElement('span'); btn.appendChild(badge); }
    badge.textContent = n;
  });

  buttons.forEach((btn) =>
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      buttons.forEach((b) => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });

      const shown = [];
      cards.forEach((card) => {
        const show = matches(card, f);
        card.classList.toggle('is-filtered', !show);
        if (show) shown.push(card);
      });
      const gridHasAny = grid && [...grid.children].some((c) => !c.classList.contains('is-filtered'));
      subhead?.classList.toggle('is-empty', !gridHasAny);

      if (!state.reducedMotion) {
        gsap.fromTo(shown, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05, overwrite: true });
      } else {
        gsap.set(shown, { opacity: 1, y: 0 });
      }
      ScrollTrigger.refresh();
    })
  );
}
