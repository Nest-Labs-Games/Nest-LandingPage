// "Make it rain": blocky coins and cash slabs falling onto a pile, built in code.
// Move the pointer to blow them sideways, click or tap to throw a burst.
import * as THREE from 'three';

export function mountMoneyRain(canvas) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 1.2, 13);
  camera.lookAt(0, -0.6, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a1fb0, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 8, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc9b6ff, 1.2); rim.position.set(-6, 2, -4); scene.add(rim);

  // blocky coin: an octagonal prism with a raised square face
  const coinG = new THREE.CylinderGeometry(0.46, 0.46, 0.16, 8);
  const coinM = new THREE.MeshStandardMaterial({ color: 0xf5b82e, metalness: 0.55, roughness: 0.32, emissive: 0x6b4a00, emissiveIntensity: 0.25 });
  const faceG = new THREE.BoxGeometry(0.34, 0.2, 0.34);
  const faceM = new THREE.MeshStandardMaterial({ color: 0xffd76a, metalness: 0.5, roughness: 0.3 });
  // cash slab: a flat green brick with a white band
  const billG = new THREE.BoxGeometry(1.1, 0.07, 0.56);
  const billM = new THREE.MeshStandardMaterial({ color: 0x5fb455, roughness: 0.55 });
  const bandG = new THREE.BoxGeometry(0.22, 0.09, 0.58);
  const bandM = new THREE.MeshStandardMaterial({ color: 0xeef9e9, roughness: 0.5 });

  const N_COIN = 70, N_BILL = 34, N_PILE = 90;
  const coins = new THREE.InstancedMesh(coinG, coinM, N_COIN + N_PILE);
  const faces = new THREE.InstancedMesh(faceG, faceM, N_COIN + N_PILE);
  const bills = new THREE.InstancedMesh(billG, billM, N_BILL);
  const bands = new THREE.InstancedMesh(bandG, bandM, N_BILL);
  [coins, faces, bills, bands].forEach(m => scene.add(m));

  const rnd = (a, b) => a + Math.random() * (b - a);
  const items = [];
  for (let i = 0; i < N_COIN + N_BILL; i++) items.push(spawn({ bill: i >= N_COIN }, true));
  function spawn(it, first) {
    it.x = rnd(-6, 6); it.y = first ? rnd(-1, 9) : rnd(6, 9); it.z = rnd(-2.5, 2.5);
    it.vx = rnd(-0.3, 0.3); it.vy = rnd(-1.5, -0.5); it.vz = 0;
    it.rx = rnd(0, 6); it.ry = rnd(0, 6); it.rz = rnd(0, 6);
    it.sx = rnd(-2, 2); it.sy = rnd(-2, 2); it.sz = rnd(-2, 2);
    it.flutter = it.bill ? rnd(0.6, 1.2) : 0; it.ph = rnd(0, 6);
    return it;
  }
  // static pile at the bottom
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (let k = 0; k < N_PILE; k++) {
    const a = rnd(0, Math.PI * 2), r = Math.pow(Math.random(), 0.7) * 6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.35;
    const y = -3.3 + Math.max(0, 1.3 - r * 0.22) + rnd(0, 0.25);
    e.set(rnd(-0.5, 0.5), rnd(0, 6), rnd(-0.5, 0.5)); q.setFromEuler(e); p.set(x, y, z);
    m4.compose(p, q, s1); coins.setMatrixAt(N_COIN + k, m4);
    p.y += 0.06; m4.compose(p, q, s1); faces.setMatrixAt(N_COIN + k, m4);
  }

  let wind = 0, tilt = 0, tiltT = 0;
  canvas.addEventListener('pointermove', ev => {
    const r = canvas.getBoundingClientRect();
    const nx = (ev.clientX - r.left) / r.width * 2 - 1;
    wind = nx * 2.2; tiltT = nx * 0.25;
  });
  canvas.addEventListener('pointerleave', () => { wind = 0; tiltT = 0; });
  canvas.addEventListener('click', ev => {
    const r = canvas.getBoundingClientRect();
    const nx = (ev.clientX - r.left) / r.width * 2 - 1, ny = 1 - (ev.clientY - r.top) / r.height * 2;
    let n = 0;
    for (const it of items) {
      if (n > 26) break;
      if (Math.random() < 0.4) { spawn(it); it.x = nx * 5 + rnd(-0.6, 0.6); it.y = ny * 3 + 1; it.vx = rnd(-3, 3); it.vy = rnd(3, 7); n++; }
    }
  });
  canvas.style.cursor = 'pointer';

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 1 ? 48 : 34; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  function draw(dt) {
    tilt += (tiltT - tilt) * 0.06;
    camera.position.x = tilt * 4; camera.lookAt(0, -0.6, 0);
    let ci = 0, bi = 0;
    for (const it of items) {
      if (dt) {
        it.vy -= 6.5 * dt * (it.bill ? 0.35 : 1);
        if (it.bill) { it.vy = Math.max(it.vy, -2.4); it.vx += Math.sin(performance.now() / 400 + it.ph) * it.flutter * dt; }
        else it.vy = Math.max(it.vy, -7);
        it.vx += (wind - it.vx) * 0.8 * dt;
        it.x += it.vx * dt; it.y += it.vy * dt;
        it.rx += it.sx * dt; it.ry += it.sy * dt; it.rz += it.sz * dt;
        if (it.y < -3.6 || Math.abs(it.x) > 9) spawn(it);
      }
      e.set(it.rx, it.ry, it.rz); q.setFromEuler(e); p.set(it.x, it.y, it.z); m4.compose(p, q, s1);
      if (it.bill) { bills.setMatrixAt(bi, m4); bands.setMatrixAt(bi, m4); bi++; }
      else { coins.setMatrixAt(ci, m4); const off = new THREE.Vector3(0, 0.06, 0).applyQuaternion(q); p.add(off); m4.compose(p, q, s1); faces.setMatrixAt(ci, m4); ci++; }
    }
    [coins, faces, bills, bands].forEach(m => { m.instanceMatrix.needsUpdate = true; });
    renderer.render(scene, camera);
  }

  let active = false, visible = false, raf = 0, last = 0;
  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    draw(dt);
    if (active && visible && !reduce) raf = requestAnimationFrame(loop);
  }
  function kick() { cancelAnimationFrame(raf); last = performance.now(); if (active && visible && !reduce) raf = requestAnimationFrame(loop); else draw(0); }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }).observe(canvas);
  draw(0);
  return { setActive(v) { if (active === v) return; active = v; kick(); } };
}
