import gsap from 'gsap';
import { state } from '../state.js';

/**
 * "Anatomy of a RAG system": auto-advances through the stages while visible,
 * and hands control to the visitor on hover / tap / keyboard focus.
 */
export function initPipeline() {
  const root = document.querySelector('.pipeline');
  if (!root) return;

  const steps = [...root.querySelectorAll('.pl-step')];
  const num = root.querySelector('.pl-detail-num');
  const title = root.querySelector('.pl-detail-title');
  const text = root.querySelector('.pl-detail-text');
  const code = root.querySelector('.pl-detail-code');
  const detailParts = [num, title, text, code];

  let current = -1;
  let timer = null;
  let interacting = false;
  let visible = false;

  const set = (i, animate = true) => {
    if (i === current) return;
    current = i;
    steps.forEach((s, k) => {
      s.classList.toggle('is-active', k === i);
      s.classList.toggle('is-done', k < i);
      s.setAttribute('aria-pressed', String(k === i));
    });
    root.style.setProperty('--progress', i / (steps.length - 1));

    const step = steps[i];
    const apply = () => {
      num.textContent = String(i + 1).padStart(2, '0');
      title.textContent = step.dataset.title;
      text.textContent = step.dataset.text;
      code.textContent = step.dataset.code;
    };
    if (!animate || state.reducedMotion) { apply(); return; }
    gsap.to(detailParts, {
      opacity: 0, y: -6, duration: 0.18, ease: 'power2.in', overwrite: true,
      onComplete: () => {
        apply();
        gsap.fromTo(detailParts, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.04 });
      },
    });
  };

  const stop = () => { clearInterval(timer); timer = null; };
  const start = () => {
    stop();
    if (state.reducedMotion || interacting || !visible) return;
    timer = setInterval(() => set((current + 1) % steps.length), 2800);
  };

  steps.forEach((step, k) => {
    step.addEventListener('pointerenter', () => { interacting = true; stop(); set(k); });
    step.addEventListener('focus', () => { interacting = true; stop(); set(k); });
    step.addEventListener('click', () => { interacting = true; stop(); set(k); });
  });
  root.addEventListener('pointerleave', () => { interacting = false; start(); });
  root.addEventListener('focusout', (e) => {
    if (!root.contains(e.relatedTarget)) { interacting = false; start(); }
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? start() : stop();
  }, { threshold: 0.35 }).observe(root);

  set(0, false);
}
