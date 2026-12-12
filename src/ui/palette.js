import { state, LINKS, EMAIL } from '../state.js';
import { scrollToTarget } from './smooth-scroll.js';
import { copyEmail } from './contact.js';

const icon = (id) => `<svg width="18" height="18" aria-hidden="true"><use href="#i-${id}"/></svg>`;

const COMMANDS = [
  { group: 'Navigate', label: 'Home', keywords: 'top hero start', icon: 'arrow', hint: '00', run: () => scrollToTarget('#hero') },
  { group: 'Navigate', label: 'About', keywords: 'bio me profile stats', icon: 'arrow', hint: '01', run: () => scrollToTarget('#about') },
  { group: 'Navigate', label: 'Expertise', keywords: 'ai ml genai llm rag pipeline focus skills', icon: 'arrow', hint: '02', run: () => scrollToTarget('#expertise') },
  { group: 'Navigate', label: 'Tech Stack', keywords: 'skills tools python fastapi django ml', icon: 'arrow', hint: '03', run: () => scrollToTarget('#stack') },
  { group: 'Navigate', label: 'Work & Research', keywords: 'projects portfolio paper publication', icon: 'arrow', hint: '04', run: () => scrollToTarget('#work') },
  { group: 'Navigate', label: 'Education & Experience', keywords: 'journey timeline university internship ibm', icon: 'arrow', hint: '05', run: () => scrollToTarget('#journey') },
  { group: 'Navigate', label: 'Certifications', keywords: 'certificates courses', icon: 'arrow', hint: '05', run: () => scrollToTarget('#certifications') },
  { group: 'Navigate', label: 'Contact', keywords: 'hire message form reach', icon: 'arrow', hint: '06', run: () => scrollToTarget('#contact') },
  { group: 'Projects', label: 'ClaimSense — live demo', keywords: 'healthcare rag lightgbm', icon: 'arrow-up-right', run: () => window.open('https://claimsense-red.vercel.app', '_blank', 'noopener') },
  { group: 'Projects', label: 'Counter — live demo', keywords: 'shopping assistant langgraph multi-agent', icon: 'arrow-up-right', run: () => window.open('https://counter-shopping-assistant.vercel.app', '_blank', 'noopener') },
  { group: 'Projects', label: 'FinGuard — live demo', keywords: 'fraud kafka xgboost agent', icon: 'arrow-up-right', run: () => window.open('https://finguard-swart.vercel.app', '_blank', 'noopener') },
  { group: 'Projects', label: 'InsightAgent — live demo', keywords: 'agent sql analyst', icon: 'arrow-up-right', run: () => window.open('https://insightagent-mocha.vercel.app', '_blank', 'noopener') },
  { group: 'Projects', label: 'Deep Research Agent — live demo', keywords: 'multi-agent rag research', icon: 'arrow-up-right', run: () => window.open('https://bgvrkreddy18-deep-research-agent-app-pbr9si.streamlit.app/', '_blank', 'noopener') },
  { group: 'Projects', label: 'LLM Checkpoint — live demo', keywords: 'evaluation llm testing', icon: 'arrow-up-right', run: () => window.open('https://huggingface.co/spaces/krishnareddy07/llm-checkpoint', '_blank', 'noopener') },
  { group: 'Actions', label: 'Copy email address', keywords: 'mail clipboard', icon: 'copy', hint: EMAIL, run: () => copyEmail() },
  { group: 'Actions', label: 'Send an email', icon: 'mail', run: () => { location.href = `mailto:${EMAIL}`; } },
  { group: 'Actions', label: 'View résumé', keywords: 'resume cv pdf open', icon: 'arrow-up-right', when: () => state.resumeAvailable, run: () => window.open(LINKS.resume, '_blank', 'noopener') },
  { group: 'Actions', label: 'Download résumé', keywords: 'resume cv pdf save', icon: 'download', when: () => state.resumeAvailable, run: () => {
    const a = document.createElement('a');
    a.href = LINKS.resume; a.download = 'BGVRKrishnaReddy_AI_Engineer_Resume.pdf';
    document.body.appendChild(a); a.click(); a.remove();
  } },
  { group: 'Links', label: 'GitHub', keywords: 'code repositories', icon: 'github', hint: '@BGVRkReddy18', run: () => window.open(LINKS.github, '_blank', 'noopener') },
  { group: 'Links', label: 'LinkedIn', keywords: 'connect network', icon: 'linkedin', run: () => window.open(LINKS.linkedin, '_blank', 'noopener') },
];

export function initPalette() {
  const palette = document.getElementById('palette');
  const input = document.getElementById('palette-input');
  const list = document.getElementById('palette-list');
  if (!palette || !input || !list) return;

  let results = [];
  let active = 0;
  let lastFocus = null;

  const render = () => {
    const q = input.value.trim().toLowerCase();
    results = COMMANDS.filter((c) => (!c.when || c.when()) && `${c.label} ${c.group} ${c.keywords || ''}`.toLowerCase().includes(q));
    active = Math.min(active, Math.max(results.length - 1, 0));

    if (!results.length) {
      list.innerHTML = `<li class="palette-empty">No results for “${input.value.replace(/[<>&"]/g, '')}”</li>`;
      return;
    }
    let html = '';
    let group = '';
    results.forEach((c, i) => {
      if (c.group !== group) {
        group = c.group;
        html += `<li class="palette-group" role="presentation">${group}</li>`;
      }
      html += `<li class="palette-item" role="option" id="pi-${i}" data-index="${i}" aria-selected="${i === active}">
        ${icon(c.icon)}<span>${c.label}</span>${c.hint ? `<span class="pi-hint">${c.hint}</span>` : ''}</li>`;
    });
    list.innerHTML = html;
    input.setAttribute('aria-activedescendant', `pi-${active}`);
  };

  const setActive = (i) => {
    active = (i + results.length) % results.length;
    list.querySelectorAll('.palette-item').forEach((el) =>
      el.setAttribute('aria-selected', String(+el.dataset.index === active))
    );
    list.querySelector(`#pi-${active}`)?.scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', `pi-${active}`);
  };

  const open = () => {
    if (!palette.hidden) return;
    lastFocus = document.activeElement;
    palette.hidden = false;
    input.value = '';
    active = 0;
    render();
    state.lenis?.stop();
    requestAnimationFrame(() => input.focus());
  };

  const close = () => {
    if (palette.hidden) return;
    palette.hidden = true;
    state.lenis?.start();
    lastFocus?.focus?.();
  };

  const runActive = () => {
    const cmd = results[active];
    if (!cmd) return;
    close();
    setTimeout(() => cmd.run(), 60);
  };

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      palette.hidden ? open() : close();
      return;
    }
    if (palette.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); runActive(); }
    else if (e.key === 'Tab') { e.preventDefault(); input.focus(); }
  });

  input.addEventListener('input', () => { active = 0; render(); });
  list.addEventListener('pointermove', (e) => {
    const item = e.target.closest('.palette-item');
    if (item && +item.dataset.index !== active) setActive(+item.dataset.index);
  });
  list.addEventListener('click', (e) => {
    const item = e.target.closest('.palette-item');
    if (!item) return;
    active = +item.dataset.index;
    runActive();
  });
  palette.querySelector('[data-palette-close]').addEventListener('click', close);
  document.querySelectorAll('[data-open-palette]').forEach((b) => b.addEventListener('click', open));

  // Show the right modifier key in hints
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  if (!isMac) {
    document.querySelectorAll('.footer-hint kbd:first-child').forEach((k) => (k.textContent = 'Ctrl'));
    document.querySelectorAll('.nav-cmd span').forEach((s) => (s.textContent = 'Ctrl K'));
    document.querySelectorAll('.nav-cmd svg').forEach((s) => s.remove());
  }
}
