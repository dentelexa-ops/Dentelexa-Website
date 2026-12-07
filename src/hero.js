import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createToothGeometry, createSparkleGeometry, glowTexture, createRenderer, runWhenVisible, reducedMotion } from './tooth.js';

/** Hero: a glossy enamel tooth with orbit rings, data "nodes", the logo sparkle and a particle field. */
export function initHero(stage) {
  const canvas = stage.querySelector('canvas');
  const renderer = createRenderer(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 11.5);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // Brand-coloured rim lights over the studio reflections.
  scene.add(new THREE.AmbientLight(0x8fb5ff, 0.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 4, 6);
  scene.add(key);
  const blue = new THREE.PointLight(0x2f7dff, 40, 20, 2);
  blue.position.set(-4, 1.5, 2.5);
  scene.add(blue);
  const teal = new THREE.PointLight(0x2ee3c4, 34, 20, 2);
  teal.position.set(4, -2, 1.5);
  scene.add(teal);

  const rig = new THREE.Group(); // mouse parallax + scroll
  scene.add(rig);
  const floater = new THREE.Group(); // idle float
  rig.add(floater);

  // --- Tooth -------------------------------------------------------------
  const enamel = new THREE.MeshPhysicalMaterial({
    color: 0xf3f7ff,
    roughness: 0.16,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    sheen: 0.6,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color(0x7fd8ff),
    iridescence: 0.4,
    iridescenceIOR: 1.35,
    iridescenceThicknessRange: [180, 520],
    envMapIntensity: 1.25,
  });
  const tooth = new THREE.Mesh(createToothGeometry(), enamel);
  tooth.scale.setScalar(1.18);
  floater.add(tooth);

  // Glow behind the tooth.
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85,
  }));
  glow.scale.set(7.5, 7.5, 1);
  glow.position.z = -1.6;
  rig.add(glow);

  // --- Orbit rings with travelling nodes --------------------------------
  const rings = [];
  const ringDefs = [
    { r: 2.25, tube: 0.018, color: 0x3a95ff, tilt: [1.25, 0.25, 0], speed: 0.35, nodes: 3 },
    { r: 2.75, tube: 0.012, color: 0x2ee3c4, tilt: [1.05, -0.5, 0.3], speed: -0.22, nodes: 2 },
  ];
  for (const d of ringDefs) {
    const g = new THREE.Group();
    g.rotation.set(...d.tilt);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(d.r, d.tube, 12, 240),
      new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: 0.55 }),
    );
    g.add(ring);
    const nodes = [];
    for (let i = 0; i < d.nodes; i++) {
      const n = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 24, 24),
        new THREE.MeshPhysicalMaterial({ color: d.color, emissive: d.color, emissiveIntensity: 0.9, roughness: 0.2, clearcoat: 1 }),
      );
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture('rgba(120,220,255,0.9)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      halo.scale.set(0.7, 0.7, 1);
      n.add(halo);
      n.userData.phase = (i / d.nodes) * Math.PI * 2;
      g.add(n);
      nodes.push(n);
    }
    rig.add(g);
    rings.push({ g, d, nodes });
  }

  // --- Logo sparkle ------------------------------------------------------
  const sparkle = new THREE.Mesh(createSparkleGeometry(), new THREE.MeshPhysicalMaterial({
    color: 0x2ee3c4, emissive: 0x14d3bd, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1, clearcoat: 1,
  }));
  sparkle.scale.setScalar(0.42);
  sparkle.position.set(1.55, 1.65, 0.4);
  floater.add(sparkle);
  const sparkle2 = sparkle.clone();
  sparkle2.scale.setScalar(0.2);
  sparkle2.position.set(-1.85, -1.35, 0.6);
  floater.add(sparkle2);

  // --- Particle field ----------------------------------------------------
  const COUNT = 700;
  const pos = new Float32Array(COUNT * 3);
  const col = new Float32Array(COUNT * 3);
  const cA = new THREE.Color(0x3a95ff);
  const cB = new THREE.Color(0x2ee3c4);
  const tmp = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const r = 3.4 + Math.random() * 6;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.7;
    pos[i * 3 + 2] = r * Math.cos(ph) - 2;
    tmp.copy(cA).lerp(cB, Math.random());
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.035, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  scene.add(particles);

  // --- Interaction -------------------------------------------------------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  const still = reducedMotion();
  let intro = still ? 1 : 0;
  let spin = 0;

  runWhenVisible(stage, renderer, camera, (dt, t) => {
    intro = Math.min(1, intro + dt * 0.6);
    const e = 1 - Math.pow(1 - intro, 3); // ease-out
    const scrollP = Math.min(1, window.scrollY / (window.innerHeight || 1));

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    // Narrow screens: pull the camera back a little so the rings fit.
    const narrow = camera.aspect < 0.9;
    camera.position.z = narrow ? 12.5 : 11.5;

    if (!still) spin += dt * 0.35;
    tooth.rotation.y = -1.2 * (1 - e) + Math.sin(spin) * 0.45 + scrollP * 1.4;
    tooth.rotation.x = Math.sin(spin * 0.7) * 0.08;
    tooth.scale.setScalar(1.18 * (0.75 + 0.25 * e));

    floater.position.y = still ? 0 : Math.sin(t * 1.1) * 0.08;
    rig.rotation.y = pointer.x * 0.35;
    rig.rotation.x = pointer.y * 0.2 + scrollP * 0.25;
    rig.position.y = scrollP * 0.6;

    sparkle.rotation.y = t * 0.9;
    sparkle.rotation.z = Math.sin(t) * 0.1;
    sparkle2.rotation.y = -t * 1.2;

    for (const { g, d, nodes } of rings) {
      g.rotation.z += still ? 0 : dt * d.speed * 0.3;
      for (const n of nodes) {
        const a = n.userData.phase + (still ? 0 : t * d.speed);
        n.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r, 0);
      }
      g.scale.setScalar(0.6 + 0.4 * e);
    }
    particles.rotation.y = still ? 0 : t * 0.02;
    particles.rotation.x = pointer.y * 0.05;
    glow.material.opacity = 0.85 * e;

    renderer.render(scene, camera);
  });
}
