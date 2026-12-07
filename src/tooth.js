import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The Dentelexa tooth: the same silhouette as the logo mark (two rounded crown
 * lobes with a notch, two roots), drawn as cubic curves for the right half and
 * mirrored for the left.
 */
const RIGHT_HALF = [
  // [c1, c2, end] — starts at the top notch (0, 0.78)
  [[0.32, 1.06], [1.02, 1.08], [1.03, 0.42]],
  [[1.04, -0.02], [0.8, -0.22], [0.7, -0.7]],
  [[0.62, -1.1], [0.54, -1.28], [0.4, -1.28]],
  [[0.26, -1.28], [0.24, -1.02], [0.19, -0.74]],
  [[0.15, -0.48], [0.08, -0.4], [0, -0.4]],
];
const START = [0, 0.78];

export function toothShape() {
  const s = new THREE.Shape();
  s.moveTo(...START);
  for (const [c1, c2, e] of RIGHT_HALF) s.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], e[0], e[1]);
  // Left half: walk the right half backwards, mirrored in x.
  const starts = [START, ...RIGHT_HALF.map((seg) => seg[2])];
  for (let i = RIGHT_HALF.length - 1; i >= 0; i--) {
    const [c1, c2] = RIGHT_HALF[i];
    const from = starts[i];
    s.bezierCurveTo(-c2[0], c2[1], -c1[0], c1[1], -from[0], from[1]);
  }
  return s;
}

/** A smooth, chunky extruded tooth, centred on the origin. Front face points +z. */
export function createToothGeometry({ depth = 0.5, bevel = 0.13, curveSegments = 56, bevelSegments = 10 } = {}) {
  let geo = new THREE.ExtrudeGeometry(toothShape(), {
    depth,
    curveSegments,
    bevelEnabled: true,
    bevelThickness: bevel * 2.1,
    bevelSize: bevel,
    bevelOffset: -bevel * 0.5,
    bevelSegments,
  });
  // ExtrudeGeometry is faceted; merge shared positions so the normals are smooth.
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo, 1e-4);
  geo.computeVertexNormals();
  geo.center();
  return geo;
}

/** The four-point sparkle from the logo. */
export function createSparkleGeometry() {
  const s = new THREE.Shape();
  const k = 0.16;
  s.moveTo(0, 1);
  s.quadraticCurveTo(k, k, 1, 0);
  s.quadraticCurveTo(k, -k, 0, -1);
  s.quadraticCurveTo(-k, -k, -1, 0);
  s.quadraticCurveTo(-k, k, 0, 1);
  let geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.12, curveSegments: 24, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 6,
  });
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo, 1e-4);
  geo.computeVertexNormals();
  geo.center();
  return geo;
}

/** A soft radial glow texture for additive sprites. */
export function glowTexture(inner = 'rgba(80,170,255,0.9)', outer = 'rgba(0,194,176,0)') {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.45, 'rgba(20,184,230,0.25)');
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Shared renderer setup: tone mapping, sRGB, capped pixel ratio, studio reflections. */
export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  return renderer;
}

/**
 * Runs `frame(dt, t)` only while the element is on screen and the tab is visible,
 * and keeps the renderer sized to the element.
 */
export function runWhenVisible(el, renderer, camera, frame) {
  let visible = false;
  let raf = 0;
  let last = performance.now();
  const resize = () => {
    const w = el.clientWidth || 1;
    const h = el.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    frame(dt, now / 1000);
  };
  const start = () => {
    if (raf || !visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  new ResizeObserver(resize).observe(el);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }, { rootMargin: '120px' }).observe(el);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  resize();
  frame(0, performance.now() / 1000);
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
