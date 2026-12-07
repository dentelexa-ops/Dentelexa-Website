import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createToothGeometry, createRenderer, runWhenVisible, reducedMotion } from './tooth.js';

/** Conditions a tooth can be charted with, in click order. */
export const CONDITIONS = [
  { key: 'healthy', label: 'Healthy', color: 0xf3f6fb },
  { key: 'caries', label: 'Caries', color: 0xf5a524 },
  { key: 'filled', label: 'Filled', color: 0x3a95ff },
  { key: 'rct', label: 'Root canal', color: 0xf26d6d },
  { key: 'crown', label: 'Crown', color: 0xb69cff },
  { key: 'missing', label: 'Missing', color: 0x8aa0c8 },
];

// Width / height per tooth position 1–8 (central incisor → third molar).
const DIMS = [
  [0.62, 1.05], [0.55, 0.96], [0.6, 1.14], [0.66, 0.96], [0.64, 0.94], [0.95, 0.9], [0.9, 0.88], [0.84, 0.84],
];
const NAMES = ['Central incisor', 'Lateral incisor', 'Canine', 'First premolar', 'Second premolar', 'First molar', 'Second molar', 'Third molar'];

// A sample chart so the arch isn't blank on first view.
const PRESET = { 16: 'filled', 26: 'crown', 36: 'caries', 46: 'rct', 38: 'missing', 24: 'caries', 47: 'filled' };

/**
 * Interactive 3D FDI dental chart: both arches, hover to identify a tooth,
 * click to cycle its condition. Calls `onChange(state)` for the HTML legend.
 */
export function initArch(stage, { onHover, onChange } = {}) {
  const canvas = stage.querySelector('canvas');
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 3.2, 9.5);
  camera.lookAt(0, 0, 0.4);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.AmbientLight(0x9fbcff, 0.3));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(2, 5, 6);
  scene.add(key);
  const rim = new THREE.PointLight(0x2ee3c4, 30, 20, 2);
  rim.position.set(-4, 2, -3);
  scene.add(rim);
  const rim2 = new THREE.PointLight(0x3a95ff, 30, 20, 2);
  rim2.position.set(4, -2, -2);
  scene.add(rim2);

  const archGroup = new THREE.Group();
  scene.add(archGroup);

  const baseGeo = createToothGeometry({ curveSegments: 28, bevelSegments: 6 });
  baseGeo.computeBoundingBox();
  const bb = baseGeo.boundingBox;
  const baseW = bb.max.x - bb.min.x;
  const baseH = bb.max.y - bb.min.y;

  // Half-arch from the midline (front) round to the back.
  const half = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 2.05),
    new THREE.Vector3(0.95, 0, 1.82),
    new THREE.Vector3(1.65, 0, 1.12),
    new THREE.Vector3(2.0, 0, 0.15),
    new THREE.Vector3(2.12, 0, -0.85),
  ]);
  const L = half.getLength();
  const totalW = DIMS.reduce((s, d) => s + d[0], 0);
  const unit = (L / totalW) * 0.96;

  const teeth = [];
  const state = {};
  // FDI quadrants: 1 upper right, 2 upper left, 3 lower left, 4 lower right (patient's right = viewer's left).
  const quads = [
    { q: 1, upper: true, side: -1 },
    { q: 2, upper: true, side: 1 },
    { q: 3, upper: false, side: 1 },
    { q: 4, upper: false, side: -1 },
  ];
  for (const { q, upper, side } of quads) {
    let acc = 0;
    for (let i = 0; i < 8; i++) {
      const [w, h] = DIMS[i];
      const u = (acc + w / 2) / totalW;
      acc += w;
      const p = half.getPointAt(Math.min(u, 1));
      const tng = half.getTangentAt(Math.min(u, 1));
      const outward = new THREE.Vector3(-tng.z, 0, tng.x);
      const fdi = q * 10 + (i + 1);
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0xf3f6fb, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1,
        transparent: true, opacity: 1, emissive: 0x000000,
      });
      const mesh = new THREE.Mesh(baseGeo, mat);
      const sx = (w * unit) / baseW;
      const sy = ((h * 0.95) / baseH) * (upper ? 1 : 0.94);
      mesh.scale.set(sx, sy, sx * 0.95);
      mesh.position.set(p.x * side, upper ? 0.6 : -0.6, p.z);
      // Upper teeth point their crowns down, lower teeth up; face outward.
      mesh.rotation.set(upper ? -0.12 : 0.12, Math.atan2(outward.x * side, outward.z), upper ? Math.PI : 0);
      mesh.userData = { fdi, name: NAMES[i] };
      archGroup.add(mesh);
      teeth.push(mesh);
      state[fdi] = PRESET[fdi] || 'healthy';
    }
  }

  // Translucent "gum line" tubes for each arch.
  const gumPts = [];
  for (let i = 40; i >= 0; i--) { const p = half.getPointAt(i / 40); gumPts.push(new THREE.Vector3(-p.x, 0, p.z)); }
  for (let i = 1; i <= 40; i++) { const p = half.getPointAt(i / 40); gumPts.push(new THREE.Vector3(p.x, 0, p.z)); }
  const gumCurve = new THREE.CatmullRomCurve3(gumPts);
  const gumMat = new THREE.MeshPhysicalMaterial({
    color: 0x3a95ff, emissive: 0x0d3a8a, emissiveIntensity: 0.6, roughness: 0.3, transparent: true, opacity: 0.28, clearcoat: 1,
  });
  for (const y of [1.02, -0.98]) {
    const tube = new THREE.Mesh(new THREE.TubeGeometry(gumCurve, 160, 0.13, 16, false), gumMat);
    tube.position.y = y;
    archGroup.add(tube);
  }

  // Soft floor ring.
  const floor = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 2.64, 128),
    new THREE.MeshBasicMaterial({ color: 0x2ee3c4, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -1.9, 0.5);
  scene.add(floor);

  const condOf = (k) => CONDITIONS.find((c) => c.key === k) || CONDITIONS[0];
  const paint = (mesh, hovered = false) => {
    const c = condOf(state[mesh.userData.fdi]);
    mesh.material.color.setHex(c.color);
    mesh.material.opacity = c.key === 'missing' ? 0.18 : 1;
    mesh.material.depthWrite = c.key !== 'missing';
    mesh.material.emissive.setHex(hovered ? 0x1b6cff : (c.key === 'healthy' || c.key === 'missing' ? 0x000000 : c.color));
    mesh.material.emissiveIntensity = hovered ? 0.55 : 0.18;
  };
  teeth.forEach((m) => paint(m));
  onChange?.({ ...state });

  // --- Pointer: hover, click, drag-to-rotate ------------------------------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;
  let dragging = false;
  let moved = 0;
  let lastX = 0;
  let userYaw = 0;

  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(teeth, false)[0];
    return hit ? hit.object : null;
  };
  const setHover = (m, e) => {
    if (hovered !== m) {
      if (hovered) paint(hovered);
      hovered = m;
      if (m) paint(m, true);
      canvas.style.cursor = m ? 'pointer' : 'grab';
    }
    if (m) {
      const r = stage.getBoundingClientRect();
      onHover?.({ fdi: m.userData.fdi, name: m.userData.name, condition: condOf(state[m.userData.fdi]).label, x: e.clientX - r.left, y: e.clientY - r.top });
    } else onHover?.(null);
  };

  canvas.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; lastX = e.clientX; });
  window.addEventListener('pointerup', () => { dragging = false; });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      userYaw = Math.max(-1.1, Math.min(1.1, userYaw + dx * 0.008));
    }
    if (e.pointerType === 'mouse') setHover(pick(e), e);
  });
  canvas.addEventListener('pointerleave', () => setHover(null));
  canvas.addEventListener('click', (e) => {
    if (moved > 6) return;
    const m = pick(e);
    if (!m) return;
    const idx = CONDITIONS.findIndex((c) => c.key === state[m.userData.fdi]);
    state[m.userData.fdi] = CONDITIONS[(idx + 1) % CONDITIONS.length].key;
    paint(m, e.pointerType === 'mouse');
    setHover(m, e);
    onChange?.({ ...state });
  });

  const still = reducedMotion();
  runWhenVisible(stage, renderer, camera, (dt, t) => {
    const narrow = camera.aspect < 1;
    camera.position.set(0, narrow ? 4 : 3.8, narrow ? 13.2 : 11.6);
    camera.lookAt(0, 0, 0.4);
    const idle = still || dragging || hovered ? 0 : Math.sin(t * 0.35) * 0.35;
    archGroup.rotation.y += (userYaw + idle - archGroup.rotation.y) * 0.06;
    renderer.render(scene, camera);
  });

  return {
    reset() {
      for (const m of teeth) { state[m.userData.fdi] = 'healthy'; paint(m); }
      onChange?.({ ...state });
    },
  };
}
