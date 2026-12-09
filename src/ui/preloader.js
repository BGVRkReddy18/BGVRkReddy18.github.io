import gsap from 'gsap';
import { state } from '../state.js';

function pageLoaded() {
  return new Promise((resolve) => {
    if (document.readyState === 'complete') resolve();
    else window.addEventListener('load', resolve, { once: true });
  });
}

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((r) => setTimeout(r, ms))]);
}

/** Counts 000 → 100, waits for fonts + load, then wipes upward. */
export function runPreloader() {
  const el = document.getElementById('preloader');
  if (!el) return Promise.resolve();
  if (state.reducedMotion) {
    el.remove();
    return Promise.resolve();
  }

  const count = el.querySelector('.preloader-count');
  const bar = el.querySelector('.preloader-bar span');
  const progress = { v: 0 };

  const counter = gsap.to(progress, {
    v: 100,
    duration: 1.8,
    ease: 'power2.inOut',
    onUpdate: () => {
      count.textContent = String(Math.round(progress.v)).padStart(3, '0');
      bar.style.transform = `scaleX(${progress.v / 100})`;
    },
  });

  const ready = withTimeout(
    Promise.all([pageLoaded(), document.fonts ? document.fonts.ready : null]),
    4000
  );

  return Promise.all([counter.then(), ready]).then(
    () =>
      new Promise((resolve) => {
        gsap.to(el.querySelector('.preloader-inner'), { y: -40, opacity: 0, duration: 0.6, ease: 'power3.in' });
        gsap.to(el, {
          yPercent: -100,
          duration: 1.1,
          delay: 0.35,
          ease: 'expo.inOut',
          onComplete: () => el.remove(),
        });
        setTimeout(resolve, 750);
      })
  );
}
