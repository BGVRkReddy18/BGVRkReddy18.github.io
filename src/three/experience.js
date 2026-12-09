import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { state } from '../state.js';
import {
  coreVertex, coreFragment,
  pointsVertex, pointsFragment,
  linesVertex, linesFragment,
} from './shaders.js';

const BG = new THREE.Color('#070a12');
const BLUE = new THREE.Color('#3b82f6');
const ICE = new THREE.Color('#bcd6ff');
const WHITE = new THREE.Color('#e8ecf4');

/*
 * Where the core sits for each section. The core glides between these as you scroll.
 * x/y are in world units (≈ ±4 is the edge of the screen), s = scale.
 */
const POSES = {
  hero:     { x: 2.95, y: 0.05, s: 0.92, distort: 0.30, glow: 1.0, net: 1 },
  about:    { x: 3.2,  y: -0.5, s: 0.58, distort: 0.22, glow: 0.9, net: 0.45 },
  expertise:{ x: 3.25, y: 1.8,  s: 0.4,  distort: 0.34, glow: 0.9, net: 0.35 },
  stack:    { x: 3.1,  y: 1.35, s: 0.42, distort: 0.36, glow: 0.9, net: 0.4 },
  work:     { x: 3.35, y: 1.85, s: 0.38, distort: 0.26, glow: 0.85, net: 0.4 },
  journey:  { x: 3.25, y: 1.75, s: 0.42, distort: 0.3,  glow: 0.85, net: 0.4 },
  contact:  { x: 2.75, y: 0.95, s: 0.78, distort: 0.42, glow: 1.05, net: 0.85 },
  footer:   { x: 0.0,  y: -1.25, s: 0.62, distort: 0.5, glow: 1.15, net: 0.9 },
};
const MOBILE_POSES = {
  hero:     { x: 1.1, y: 2.3, s: 0.62, glow: 0.75 },
  footer:   { x: 0,   y: -1.6, s: 0.5, glow: 0.8 },
  contact:  { x: 0,   y: 1.4, s: 0.7, glow: 0.8 },
  default:  { x: 0.4, y: 0,   s: 0.45, glow: 0.6 },
};

const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

function randomOnSphere(r) {
  const u = Math.random() * 2 - 1;
  const th = Math.random() * Math.PI * 2;
  const s = Math.sqrt(1 - u * u);
  return new THREE.Vector3(s * Math.cos(th), u, s * Math.sin(th)).multiplyScalar(r);
}

function pointsMaterial({ color, size, opacity, pixelRatio }) {
  return new THREE.ShaderMaterial({
    vertexShader: pointsVertex,
    fragmentShader: pointsFragment,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: size },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: color },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export function initExperience(canvas) {
  const isMobile = window.matchMedia('(max-width: 768px)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
  } catch (err) {
    document.documentElement.classList.add('no-webgl');
    return null;
  }

  const pixelRatio = Math.min(window.devicePixelRatio, isMobile ? 1.5 : 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  // Set as scene.background (not just the clear colour) so the post-processing
  // chain colour-manages it correctly — otherwise it gets sRGB-encoded twice.
  scene.background = BG;
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 9);

  // Hierarchy: root (scroll pose) → tilt (pointer) → spin (time)
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  const spin = new THREE.Group();
  root.add(tilt);
  tilt.add(spin);
  scene.add(root);

  /* ---------- Neural core ---------- */
  const coreUniforms = {
    uTime: { value: 0 },
    uDistort: { value: POSES.hero.distort },
    uFreq: { value: 1.2 },
    uGlow: { value: 1 },
    uColorA: { value: BLUE },
    uColorB: { value: ICE },
    uBase: { value: new THREE.Color('#060c1e') },
  };
  // Indexed geometry: shared vertices → ~6× fewer vertex-shader invocations.
  let coreGeo = new THREE.IcosahedronGeometry(1.35, isMobile ? 40 : 72);
  coreGeo.deleteAttribute('normal');
  coreGeo.deleteAttribute('uv');
  coreGeo = mergeVertices(coreGeo);
  const core = new THREE.Mesh(
    coreGeo,
    new THREE.ShaderMaterial({ vertexShader: coreVertex, fragmentShader: coreFragment, uniforms: coreUniforms })
  );
  spin.add(core);

  /* ---------- Point shell ---------- */
  let shellGeo = new THREE.IcosahedronGeometry(1.95, 7);
  shellGeo.deleteAttribute('normal');
  shellGeo.deleteAttribute('uv');
  shellGeo = mergeVertices(shellGeo);
  const shellRand = new Float32Array(shellGeo.attributes.position.count).map(() => Math.random());
  shellGeo.setAttribute('aRand', new THREE.BufferAttribute(shellRand, 1));
  const shellMat = pointsMaterial({ color: ICE, size: 2.4, opacity: 0.6, pixelRatio });
  const shell = new THREE.Points(shellGeo, shellMat);
  spin.add(shell);

  /* ---------- Orbit rings + satellites ---------- */
  const rings = new THREE.Group();
  const ringDefs = [
    { r: 2.45, color: WHITE, opacity: 0.22, rx: 1.25, ry: 0.2 },
    { r: 2.85, color: BLUE, opacity: 0.2, rx: 1.75, ry: -0.5 },
  ];
  const satellites = [];
  ringDefs.forEach((d, i) => {
    const holder = new THREE.Group();
    holder.rotation.set(d.rx, d.ry, 0);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(d.r, 0.005, 6, 256),
      new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: d.opacity, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    holder.add(ring);
    const sat = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 16, 16),
      new THREE.MeshBasicMaterial({ color: i === 0 ? WHITE : BLUE })
    );
    holder.add(sat);
    satellites.push({ mesh: sat, r: d.r, speed: i === 0 ? 0.35 : -0.22, offset: i * 2 });
    rings.add(holder);
  });
  tilt.add(rings);

  /* ---------- Neural network: nodes + edges with travelling pulses ---------- */
  const nodeCount = isMobile ? 70 : 150;
  const nodes = [];
  for (let i = 0; i < nodeCount; i++) nodes.push(randomOnSphere(2.9 + Math.random() * 1.9));

  const edgePositions = [];
  const edgeT = [];
  const edgeSeed = [];
  const degree = new Array(nodeCount).fill(0);
  for (let i = 0; i < nodeCount; i++) {
    for (let j = i + 1; j < nodeCount; j++) {
      if (degree[i] >= 3 || degree[j] >= 3) continue;
      if (nodes[i].distanceTo(nodes[j]) < 1.35) {
        degree[i]++; degree[j]++;
        edgePositions.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
        edgeT.push(0, 1);
        const s = Math.random();
        edgeSeed.push(s, s);
      }
    }
  }
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
  edgeGeo.setAttribute('aT', new THREE.Float32BufferAttribute(edgeT, 1));
  edgeGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(edgeSeed, 1));
  const edgeMat = new THREE.ShaderMaterial({
    vertexShader: linesVertex,
    fragmentShader: linesFragment,
    uniforms: { uTime: { value: 0 }, uColorA: { value: BLUE }, uColorB: { value: ICE }, uOpacity: { value: 0.8 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const network = new THREE.Group();
  network.add(new THREE.LineSegments(edgeGeo, edgeMat));

  const nodeGeo = new THREE.BufferGeometry().setFromPoints(nodes);
  nodeGeo.setAttribute('aRand', new THREE.BufferAttribute(new Float32Array(nodeCount).map(() => Math.random()), 1));
  const nodeMat = pointsMaterial({ color: WHITE, size: 3.2, opacity: 0.45, pixelRatio });
  network.add(new THREE.Points(nodeGeo, nodeMat));
  tilt.add(network);

  /* ---------- Starfield (not tied to the core) ---------- */
  const starCount = isMobile ? 700 : 1600;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 50;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 34;
    starPos[i * 3 + 2] = -Math.random() * 30 - 2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aRand', new THREE.BufferAttribute(new Float32Array(starCount).map(() => Math.random()), 1));
  const starMat = pointsMaterial({ color: WHITE, size: 1.9, opacity: 0.32, pixelRatio });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* ---------- Post-processing ---------- */
  let composer = null;
  let bloom = null;
  if (!isMobile) {
    composer = new EffectComposer(renderer);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(window.innerWidth, window.innerHeight);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.95, 0.5, 0.62);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  /* ---------- Scroll choreography ---------- */
  let anchors = [];
  const measure = () => {
    const maxMid = document.documentElement.scrollHeight - window.innerHeight * 0.5 - 1;
    anchors = [...document.querySelectorAll('section[data-section], footer#footer')]
      .map((el) => {
        const base = isMobile
          ? { ...POSES[el.id], ...(MOBILE_POSES[el.id] || MOBILE_POSES.default) }
          : POSES[el.id];
        // Clamp so the final transition completes exactly at the bottom of the page
        return { top: Math.min(el.getBoundingClientRect().top + window.scrollY, maxMid), pose: base };
      })
      .filter((a) => a.pose);
  };
  measure();
  ScrollTrigger.addEventListener('refresh', measure);

  const target = { x: 0, y: 0, s: 1, distort: 0.3, glow: 1, net: 1 };
  const computeTarget = () => {
    if (!anchors.length) return;
    const mid = window.scrollY + window.innerHeight * 0.5;
    let i = 0;
    for (let k = 0; k < anchors.length; k++) if (anchors[k].top <= mid) i = k;
    const a = anchors[i];
    const b = anchors[Math.min(i + 1, anchors.length - 1)];
    const t = a === b ? 0 : smoothstep(0.35, 1, (mid - a.top) / Math.max(1, b.top - a.top));
    // Keep the core on-screen for narrower desktop windows
    const xScale = isMobile ? 1 : Math.min(1, camera.aspect / 1.7);
    for (const key of Object.keys(target)) {
      target[key] = lerp(a.pose[key] ?? 1, b.pose[key] ?? 1, t);
    }
    target.x *= xScale;
  };

  /* ---------- Intro ---------- */
  const intro = { v: 0 };
  const playIntro = () => {
    if (state.reducedMotion) { intro.v = 1; return; }
    gsap.to(intro, { v: 1, duration: 2.4, ease: 'expo.out' });
    gsap.fromTo(spin.rotation, { y: -Math.PI }, { y: 0, duration: 2.6, ease: 'expo.out' });
  };

  /* ---------- Resize ---------- */
  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer?.setSize(w, h);
    bloom?.resolution.set(w, h);
    measure();
  };
  window.addEventListener('resize', onResize);

  /* ---------- Loop ---------- */
  const clock = new THREE.Clock();
  let elapsed = 0;
  let running = true;

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) { clock.getDelta(); requestAnimationFrame(frame); }
  });

  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);

    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt * (state.reducedMotion ? 0.25 : 1);
    const ease = 1 - Math.exp(-dt * 3.2);

    computeTarget();

    // Scroll velocity briefly "excites" the core
    state.scrollVelocity *= 0.92;
    const excite = state.reducedMotion ? 0 : Math.min(Math.abs(state.scrollVelocity) * 0.012, 0.35);

    root.position.x += (target.x - root.position.x) * ease;
    root.position.y += (target.y - root.position.y) * ease;
    const s = root.scale.x + (target.s * intro.v - root.scale.x) * ease;
    root.scale.setScalar(Math.max(s, 0.0001));
    coreUniforms.uDistort.value += (target.distort + excite - coreUniforms.uDistort.value) * ease;
    coreUniforms.uGlow.value += (target.glow - coreUniforms.uGlow.value) * ease;
    edgeMat.uniforms.uOpacity.value += (0.8 * target.net - edgeMat.uniforms.uOpacity.value) * ease;
    nodeMat.uniforms.uOpacity.value += (0.45 * target.net - nodeMat.uniforms.uOpacity.value) * ease;

    // Pointer tilt (separate group, so it never fights the scroll pose)
    tilt.rotation.x += (-state.pointer.y * 0.35 - tilt.rotation.x) * ease;
    tilt.rotation.y += (state.pointer.x * 0.5 - tilt.rotation.y) * ease;

    // Idle motion
    spin.rotation.y += dt * 0.12;
    spin.rotation.x = Math.sin(elapsed * 0.2) * 0.15;
    shell.rotation.y -= dt * 0.05;
    rings.rotation.z += dt * 0.04;
    network.rotation.y += dt * 0.025;
    network.rotation.x = Math.sin(elapsed * 0.1) * 0.1;
    satellites.forEach((sat) => {
      const a = elapsed * sat.speed + sat.offset;
      sat.mesh.position.set(Math.cos(a) * sat.r, Math.sin(a) * sat.r, 0);
    });

    // Camera parallax + starfield drift
    camera.position.x += (state.pointer.x * 0.35 - camera.position.x) * ease;
    camera.position.y += (state.pointer.y * 0.25 - camera.position.y) * ease;
    stars.position.y = (window.scrollY * 0.0015) % 34;
    stars.rotation.z = elapsed * 0.005;

    coreUniforms.uTime.value = elapsed;
    shellMat.uniforms.uTime.value = elapsed;
    nodeMat.uniforms.uTime.value = elapsed;
    starMat.uniforms.uTime.value = elapsed;
    edgeMat.uniforms.uTime.value = elapsed;

    if (composer) composer.render();
    else renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  return { intro: playIntro, refresh: measure };
}
