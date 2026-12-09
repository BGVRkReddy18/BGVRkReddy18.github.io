import gsap from 'gsap';
import { state } from '../state.js';

const HOVER_SELECTOR = 'a, button, .pill, .tag, label, [data-cursor]';
const TEXT_SELECTOR = 'input, textarea';

export function initCursor() {
  if (!state.finePointer || state.reducedMotion) return;

  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  const label = ring?.querySelector('.cursor-label');
  if (!dot || !ring) return;

  document.documentElement.classList.add('has-custom-cursor');
  gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });

  const dotX = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
  const dotY = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
  const ringX = gsap.quickTo(ring, 'x', { duration: 0.5, ease: 'power3' });
  const ringY = gsap.quickTo(ring, 'y', { duration: 0.5, ease: 'power3' });

  let visible = false;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    dotX(e.clientX); dotY(e.clientY);
    ringX(e.clientX); ringY(e.clientY);
    if (!visible) {
      visible = true;
      dot.style.opacity = 1;
      ring.style.opacity = 1;
    }
  });

  document.documentElement.addEventListener('pointerleave', () => {
    visible = false;
    dot.style.opacity = 0;
    ring.style.opacity = 0;
  });

  document.addEventListener('pointerover', (e) => {
    const labelled = e.target.closest('[data-cursor]');
    const text = e.target.closest(TEXT_SELECTOR);
    const hover = e.target.closest(HOVER_SELECTOR);

    ring.classList.toggle('has-label', !!labelled);
    ring.classList.toggle('is-text', !!text && !labelled);
    ring.classList.toggle('is-hover', !!hover && !labelled && !text);
    dot.style.opacity = labelled || text ? 0 : visible ? 1 : 0;
    if (labelled) label.textContent = labelled.dataset.cursor;
  });

  window.addEventListener('pointerdown', () => gsap.to(ring, { scale: 0.85, duration: 0.15 }));
  window.addEventListener('pointerup', () => gsap.to(ring, { scale: 1, duration: 0.4, ease: 'elastic.out(1, 0.4)' }));
}
