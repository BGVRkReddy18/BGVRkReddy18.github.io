import './style.css';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { state, LINKS } from './state.js';
import { initSmoothScroll } from './ui/smooth-scroll.js';
import { runPreloader } from './ui/preloader.js';
import { prepareHero, playHeroIntro, initScrollAnimations } from './ui/animations.js';
import { initCursor } from './ui/cursor.js';
import { initInteractions } from './ui/interactions.js';
import { initNav } from './ui/nav.js';
import { initPalette } from './ui/palette.js';
import { initContact } from './ui/contact.js';
import { initTypewriter, initClock } from './ui/hero.js';
import { initPipeline } from './ui/pipeline.js';
import { initProjectFilters } from './ui/projects.js';

const root = document.documentElement;
root.classList.toggle('reduced-motion', state.reducedMotion);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

// Pointer position for the 3D scene (normalised -1..1)
window.addEventListener('pointermove', (e) => {
  state.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  state.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
}, { passive: true });

// Hide résumé buttons if /resume.pdf hasn't been added to /public yet
async function checkResume() {
  try {
    const res = await fetch(LINKS.resume, { method: 'HEAD' });
    const type = res.headers.get('content-type') || '';
    state.resumeAvailable = res.ok && type.includes('pdf');
  } catch {
    state.resumeAvailable = false;
  }
  root.classList.toggle('resume-missing', !state.resumeAvailable);
}

// --- Boot ---
initSmoothScroll();
state.lenis?.stop();
prepareHero();
initNav();
initCursor();
initInteractions();
initPalette();
initContact();
initPipeline();
initProjectFilters();
initClock();
checkResume();

// The 3D scene loads as its own chunk so text paints instantly.
const experience = import('./three/experience.js')
  .then((m) => m.initExperience(document.getElementById('webgl')))
  .catch((err) => {
    console.warn('WebGL experience unavailable:', err);
    root.classList.add('no-webgl');
    return null;
  });

runPreloader().then(() => {
  state.lenis?.start();
  playHeroIntro();
  initTypewriter();
  initScrollAnimations();
  experience.then((exp) => {
    exp?.intro();
    ScrollTrigger.refresh();
  });
});

window.addEventListener('load', () => ScrollTrigger.refresh());
