// Nest Roblox Incubator hero: a small blocky island, built in code.
// Drag to turn it. Pauses when off screen and respects reduced motion.
import * as THREE from 'three';

const C = {
  grass: 0x8ad46a, grass2: 0x74c058, path: 0xe9e4ff,
  soil1: 0x8b6cf7, soil2: 0x6d3bea, soil3: 0x4a1fb0,
  white: 0xffffff, indigo: 0x4d40d8, violet: 0x8864ee, gold: 0xf5b82e,
  trunk: 0x8a5a3c, leaf: 0x4fb06a, leaf2: 0x63c47d,
  teal: 0x2fb7c9, coral: 0xff8a6b, skin: 0xf2c9a0, dark: 0x2b2450
};

function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }

export function mountIsland(canvas, opts = {}) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  camera.position.set(24, 17, 24);
  camera.lookAt(0, 0.6, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x6d3bea, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(8, 16, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 });
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xc9b6ff, 1.0);
  rim.position.set(-10, 4, -8);
  scene.add(rim);

  const world = new THREE.Group();
  scene.add(world);
  const box = new THREE.BoxGeometry(1, 1, 1);

  // Static terrain as one instanced mesh
  const cubes = [];
  const R = 5.6;
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) {
    const d = Math.hypot(x, z) + hash(x, z) * 0.9;
    if (d > R) continue;
    const h = d < 2.2 ? 1 : 0;
    const onPath = (x === z || x === z + 1) && d < 4.8 && d > 1.2;
    cubes.push([x, h, z, onPath ? C.path : (hash(z, x) > 0.5 ? C.grass : C.grass2)]);
    if (h) cubes.push([x, 0, z, C.soil1]);
    const depth = Math.max(1, Math.round((R - d) * 1.3 + hash(x + 3, z) * 1.5));
    for (let y = 1; y <= depth; y++) cubes.push([x, -y, z, y < 2 ? C.soil1 : y < 4 ? C.soil2 : C.soil3]);
  }
  // half-built game: a tower of white and indigo blocks
  [[2, 1, -2], [3, 1, -2], [2, 1, -3], [3, 1, -3], [2, 2, -2], [3, 2, -3], [2, 2, -3], [2, 3, -3]].forEach(([x, y, z], i) => cubes.push([x, y, z, i % 3 ? C.white : C.indigo]));
  // trees
  [[-3, 0, 2], [-2, 0, -3], [1, 0, 4]].forEach(([x, , z]) => {
    const base = Math.hypot(x, z) < 2.2 ? 2 : 1;
    cubes.push([x, base, z, C.trunk], [x, base + 1, z, C.trunk]);
    [[0, 2, 0], [1, 2, 0], [-1, 2, 0], [0, 2, 1], [0, 2, -1], [0, 3, 0]].forEach(([a, b, c], i) => cubes.push([x + a, base + b, z + c, i % 2 ? C.leaf : C.leaf2]));
  });

  const terrainMat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0 });
  const terrain = new THREE.InstancedMesh(box, terrainMat, cubes.length);
  const m = new THREE.Matrix4(), col = new THREE.Color();
  cubes.forEach(([x, y, z, c], i) => { m.makeTranslation(x, y, z); terrain.setMatrixAt(i, m); terrain.setColorAt(i, col.set(c)); });
  terrain.castShadow = terrain.receiveShadow = true;
  world.add(terrain);

  const mat = (c, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: e });
  function block(w, h, d, c, x, y, z, parent) {
    const mesh = new THREE.Mesh(box, mat(c));
    mesh.scale.set(w, h, d); mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }

  // three blocky builders
  const people = [];
  function person(shirt, x, z, ry, y0) {
    const g = new THREE.Group();
    block(0.5, 0.5, 0.5, C.skin, 0, 1.25, 0, g);
    block(0.6, 0.6, 0.35, shirt, 0, 0.72, 0, g);
    block(0.25, 0.45, 0.3, C.dark, -0.15, 0.22, 0, g);
    block(0.25, 0.45, 0.3, C.dark, 0.15, 0.22, 0, g);
    const arm = block(0.18, 0.5, 0.2, shirt, 0.4, 0.78, 0, g);
    g.position.set(x, y0 + 0.5, z); g.rotation.y = ry; world.add(g);
    people.push({ g, arm, y0: y0 + 0.5, ph: Math.random() * 6 });
  }
  person(C.gold, 1, -1, -0.6, 1);
  person(C.teal, -1, 1, 2.2, 1);
  person(C.coral, 4, -1, -1.8, 0);

  // floating block being placed
  const placing = block(0.9, 0.9, 0.9, C.violet, 3, 4.2, -2, world);

  // rocket made of blocks
  const rocket = new THREE.Group();
  block(0.7, 1.2, 0.7, C.white, 0, 0.6, 0, rocket);
  block(0.5, 0.4, 0.5, C.indigo, 0, 1.4, 0, rocket);
  block(0.25, 0.25, 0.25, C.indigo, 0, 1.72, 0, rocket);
  block(0.25, 0.5, 0.9, C.indigo, 0, 0.25, 0, rocket);
  const flame = block(0.45, 0.45, 0.45, C.gold, 0, -0.25, 0, rocket);
  flame.material.emissiveIntensity = 0.8;
  rocket.position.set(-4, 1, -2);
  world.add(rocket);

  // gold coin
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.16, 20), mat(C.gold, 0.25));
  coin.rotation.x = Math.PI / 2; coin.position.set(-1.5, 4.6, 2.5); coin.castShadow = true;
  world.add(coin);

  // clouds
  const clouds = new THREE.Group();
  [[-9, 2, -7], [9, 6, -4], [-8, 7, 6]].forEach(([x, y, z]) => {
    [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 0.6, 0], [0.5, 0, 0.8]].forEach(([a, b, c]) => {
      const cl = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 }));
      cl.position.set(x + a, y + b, z + c); clouds.add(cl);
    });
  });
  scene.add(clouds);

  world.scale.setScalar(opts.scale || 1);

  // drag to turn
  let yaw = opts.yaw ?? -0.35, vel = 0, dragging = false, lastX = 0, pitch = 0;
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; vel = dx * 0.006; yaw += vel; });
  const end = () => { dragging = false; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.style.cursor = 'grab';

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.zoom = w / h < 1 ? 0.78 : 1;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = true, t0 = performance.now(), raf = 0;
  function frame(now) {
    const t = (now - t0) / 1000;
    if (!dragging) { vel *= 0.94; yaw += vel + (reduce ? 0 : 0.0018); }
    world.rotation.y = yaw;
    world.position.y = reduce ? 0 : Math.sin(t * 0.8) * 0.18;
    if (!reduce) {
      people.forEach(p => { p.g.position.y = p.y0 + Math.abs(Math.sin(t * 2.4 + p.ph)) * 0.12; p.arm.rotation.x = Math.sin(t * 4 + p.ph) * 0.8; });
      const k = (t * 0.35) % 1;
      placing.position.y = 4.2 - Math.min(k * 3, 1) * 0.0 + Math.sin(t * 1.6) * 0.25;
      placing.rotation.y = t * 0.6;
      const r = (t * 0.12) % 1;
      rocket.position.y = 1 + r * r * 9; rocket.visible = r < 0.92;
      flame.scale.setScalar(0.45 + Math.sin(t * 30) * 0.08);
      coin.rotation.z = t * 1.8;
      coin.position.y = 4.6 + Math.sin(t * 1.3) * 0.2;
      clouds.rotation.y = t * 0.03;
    }
    renderer.render(scene, camera);
    if (visible && !reduce) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
    cancelAnimationFrame(raf);
    if (visible) raf = requestAnimationFrame(frame);
  }).observe(canvas);
  if (reduce) { resize(); requestAnimationFrame(frame); canvas.addEventListener('pointermove', () => dragging && requestAnimationFrame(frame)); }
  return { renderer };
}
