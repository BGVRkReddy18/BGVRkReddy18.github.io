import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { state } from '../state.js';

gsap.registerPlugin(ScrollTrigger);

export function initSmoothScroll() {
  if (!state.reducedMotion) {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on('scroll', (e) => {
      state.scrollVelocity = e.velocity;
      ScrollTrigger.update();
    });
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    state.lenis = lenis;
  }

  // Every in-page anchor gets smooth scrolling (nav, logo, CTAs, footer).
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute('href');
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    scrollToTarget(target);
    history.replaceState(null, '', id === '#hero' ? location.pathname : id);
  });
}

export function scrollToTarget(target) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (state.lenis) {
    state.lenis.scrollTo(el, { duration: 1.6 });
  } else {
    el.scrollIntoView({ behavior: state.reducedMotion ? 'auto' : 'smooth' });
  }
}
