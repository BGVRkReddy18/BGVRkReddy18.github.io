// Shared, mutable app state used across UI and the WebGL experience.
export const state = {
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  finePointer: window.matchMedia('(pointer: fine) and (hover: hover)').matches,
  lenis: null,
  scrollVelocity: 0,
  pointer: { x: 0, y: 0 }, // normalised -1..1
  resumeAvailable: true,
};

export const EMAIL = 'bommareddy.7vs@gmail.com';
export const LINKS = {
  github: 'https://github.com/BGVRkReddy18',
  linkedin: 'https://www.linkedin.com/in/bgvr-krishna-reddy-4aa6b61b1/',
  resume: '/resume.pdf',
};
