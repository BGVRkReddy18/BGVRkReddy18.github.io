import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { state } from '../state.js';

gsap.registerPlugin(ScrollTrigger);

/* ---------- Text splitting ---------- */

function splitChars(el) {
  const text = el.textContent;
  el.textContent = '';
  const chars = [];
  for (const ch of text) {
    const span = document.createElement('span');
    span.className = 'char';
    span.setAttribute('aria-hidden', 'true');
    span.textContent = ch === ' ' ? ' ' : ch;
    el.appendChild(span);
    chars.push(span);
  }
  return chars;
}

function makeMask(content) {
  const mask = document.createElement('span');
  mask.className = 'word-mask';
  const inner = document.createElement('span');
  inner.className = 'word-inner';
  if (typeof content === 'string') inner.textContent = content;
  else inner.appendChild(content);
  mask.appendChild(inner);
  return { mask, inner };
}

/** Wraps each word in a mask; inline elements (e.g. <em>) are kept as one unit. */
function splitWords(el) {
  const inners = [];
  const nodes = [...el.childNodes];
  el.textContent = '';
  let glued = false; // true when the previous unit ended without whitespace
  nodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          el.appendChild(document.createTextNode(' '));
          glued = false;
        } else if (glued && inners.length) {
          // Punctuation hugging an <em> (e.g. "experience.") stays on the same line
          inners[inners.length - 1].appendChild(document.createTextNode(part));
        } else {
          const { mask, inner } = makeMask(part);
          el.appendChild(mask);
          inners.push(inner);
          glued = true;
        }
      });
    } else {
      const { mask, inner } = makeMask(node);
      el.appendChild(mask);
      inners.push(inner);
      glued = true;
    }
  });
  return inners;
}

/* ---------- Hero intro ---------- */

let heroChars = [];

/** Called before the preloader lifts, so nothing flashes. */
export function prepareHero() {
  document.querySelectorAll('.hero-name [data-split]').forEach((el) => {
    heroChars.push(...splitChars(el));
  });
  if (state.reducedMotion) return;
  gsap.set(heroChars, { yPercent: 115, rotate: 6 });
  gsap.set('[data-intro]', { opacity: 0, y: 26 });
}

export function playHeroIntro() {
  if (state.reducedMotion) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.hero-eyebrow', { opacity: 1, y: 0, duration: 1 }, 0)
    .to(heroChars, { yPercent: 0, rotate: 0, duration: 1.4, stagger: 0.035 }, 0.05)
    .to('.hero [data-intro]:not(.hero-eyebrow)', { opacity: 1, y: 0, duration: 1.2, stagger: 0.09 }, 0.45);
  return tl;
}

/* ---------- Scroll-driven ---------- */

export function initScrollAnimations() {
  // Progress bar
  gsap.to('.scroll-progress span', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
  });

  initNavState();

  // Journey: active dots + growing line (works even with reduced motion)
  document.querySelectorAll('.journey-item').forEach((item) => {
    ScrollTrigger.create({
      trigger: item,
      start: 'top 65%',
      onEnter: () => item.classList.add('is-active'),
      onLeaveBack: () => item.classList.remove('is-active'),
    });
  });

  if (state.reducedMotion) {
    gsap.set('.journey-fill', { scaleY: 1 });
    return;
  }

  gsap.fromTo('.journey-fill', { scaleY: 0 }, {
    scaleY: 1,
    ease: 'none',
    scrollTrigger: { trigger: '.journey', start: 'top 65%', end: 'bottom 65%', scrub: 0.6 },
  });

  // Headline word reveals
  document.querySelectorAll('[data-split-words]').forEach((el) => {
    const inners = splitWords(el);
    gsap.from(inners, {
      yPercent: 115,
      rotate: 5,
      duration: 1.2,
      ease: 'expo.out',
      stagger: 0.05,
      scrollTrigger: { trigger: el, start: 'top 86%' },
    });
  });

  // Generic fade-up reveals, batched so siblings stagger together
  gsap.set('.reveal', { opacity: 0, y: 44 });
  ScrollTrigger.batch('.reveal', {
    start: 'top 90%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });

  // Counters
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const obj = { v: 0 };
    el.textContent = (0).toFixed(decimals);
    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () =>
        gsap.to(obj, {
          v: end,
          duration: 2.2,
          ease: 'power3.out',
          onUpdate: () => { el.textContent = obj.v.toFixed(decimals); },
        }),
    });
  });

  // Marquee reacts to scroll velocity
  const track = document.querySelector('.marquee-track');
  if (track) {
    const anim = track.getAnimations?.()[0];
    if (anim) {
      gsap.ticker.add(() => {
        const boost = Math.min(Math.abs(state.scrollVelocity) * 0.12, 4);
        anim.playbackRate += (1 + boost - anim.playbackRate) * 0.1;
      });
    }
  }

  // Footer name drifts in
  gsap.from('.footer-big', {
    yPercent: 40,
    opacity: 0,
    ease: 'none',
    scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 },
  });
}

function initNavState() {
  const navbar = document.getElementById('navbar');
  const links = document.querySelectorAll('.nav-link');

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const y = self.scroll();
      navbar.classList.toggle('is-scrolled', y > 40);
      const hide = self.direction === 1 && y > 500 && !document.documentElement.classList.contains('nav-open');
      navbar.classList.toggle('is-hidden', hide);
    },
  });

  document.querySelectorAll('section[data-section]').forEach((section) => {
    ScrollTrigger.create({
      trigger: section,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (self) => {
        if (!self.isActive) return;
        links.forEach((l) => l.classList.toggle('is-active', l.dataset.section === section.id));
      },
    });
  });
}
