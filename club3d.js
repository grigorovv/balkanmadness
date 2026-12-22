// 3D view of a club, built from the same floor plan as the table map (content/venues). Loaded by event-modal.js.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/+esm';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js/+esm';

const RED = 0xe0333f;

// onPick(label, button) runs when a table is tapped; without it the tables are only labelled.
export function createClubView(box, club, { onPick }) {
  const W = +club.width, D = +club.depth, size = Math.max(W, D);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `3D view of ${club.name}`);
  box.append(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0809);
  scene.fog = new THREE.Fog(0x0b0809, size * 1.6, size * 3.5);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, size * 6);

  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra });
  const mesh = (geo, material, x, y, z, parent = scene) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const block = (w, h, d, material, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  const X = (x) => x - W / 2, Z = (y) => y - D / 2;   // plan metres → room centred on 0,0

  function label(text, x, y, z, scale, color = '#ffffff') {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = '400 84px "Bebas Neue", sans-serif';
    g.font = font;
    c.width = Math.ceil(g.measureText(text).width) + 24;
    c.height = 100;
    g.font = font; g.fillStyle = color; g.textBaseline = 'middle';
    g.fillText(text, 12, 54);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false }));
    s.scale.set(scale * c.width / c.height, scale, 1);
    s.position.set(x, y, z);
    scene.add(s);
  }

  // Room
  block(W, 0.1, D, mat(0x3a3032, { roughness: 0.6 }), 0, -0.05, 0);
  const wall = mat(0x5a454a), H = 1.1;   // low walls, so you can look in from every side
  block(W + 0.4, H, 0.2, wall, 0, H / 2, -D / 2 - 0.1);
  block(W + 0.4, H, 0.2, wall, 0, H / 2, D / 2 + 0.1);
  block(0.2, H, D, wall, -W / 2 - 0.1, H / 2, 0);
  block(0.2, H, D, wall, W / 2 + 0.1, H / 2, 0);

  // Lights
  scene.add(new THREE.HemisphereLight(0xffece8, 0x5a3a40, 3.2));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(W * 0.4, size, D * 0.6);
  scene.add(key);
  [[RED, -W / 4, -D / 5], [0x7a3cff, W / 4, -D / 5], [0xff6a3d, 0, D / 4]].forEach(([c, x, z]) => {
    const l = new THREE.PointLight(c, size * 7, size * 1.2);
    l.position.set(x, 4, z);
    scene.add(l);
  });

  // Stage, bar, dance floor…
  for (const i of BM.itemsOf(club)) {
    const x = X(+i.x), z = Z(+i.y), w = +i.w, d = +i.d;
    let top = 1;
    if (i.type === 'stage') {
      block(w, 0.7, d, mat(0x241c1e), x, 0.35, z);
      block(w, 0.06, 0.06, new THREE.MeshBasicMaterial({ color: RED }), x, 0.7, z + d / 2);
      block(w * 0.8, 2.6, 0.12, new THREE.MeshBasicMaterial({ color: 0x7d1620 }), x, 2.1, z - d / 2 + 0.15);
      block(Math.min(2.4, w * 0.4), 1, 0.7, mat(0x0f0d0d), x, 1.2, z);
      for (const s of [-1, 1]) block(0.8, 2, 0.8, mat(0x0d0d0d), x + s * (w / 2 - 0.5), 1.7, z + d / 2 - 0.6);
      top = 3.9;
    } else if (i.type === 'bar') {
      block(w, 1.1, d, mat(0x6e4128), x, 0.55, z);
      block(w + 0.1, 0.07, d + 0.1, mat(0x9c7450, { roughness: 0.5 }), x, 1.13, z);
      const colors = [0x5fd38d, 0xffc857, 0xe0333f, 0x8ecbff];
      const n = Math.floor(Math.max(w, d) / 0.5);
      for (let k = 0; k < n; k++) {
        const o = (k - (n - 1) / 2) * 0.5;
        mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.36, 10), mat(colors[k % 4], { emissive: colors[k % 4], emissiveIntensity: 0.35 }), x + (w >= d ? o : 0), 1.34, z + (w >= d ? 0 : o));
      }
      top = 2.2;
    } else if (i.type === 'dancefloor') {
      const a = mat(0x3a1218, { emissive: RED, emissiveIntensity: 0.16 }), b = mat(0x1d1330, { emissive: 0x7a3cff, emissiveIntensity: 0.14 });
      const nx = Math.max(1, Math.round(w / 1.25)), nz = Math.max(1, Math.round(d / 1.25));
      for (let p = 0; p < nx; p++) for (let q = 0; q < nz; q++) block(w / nx - 0.05, 0.04, d / nz - 0.05, (p + q) % 2 ? a : b, x - w / 2 + (p + 0.5) * w / nx, 0.02, z - d / 2 + (q + 0.5) * d / nz);
      top = 0.5;
    } else if (i.type === 'entrance') {
      block(w, 0.03, 1.2, new THREE.MeshBasicMaterial({ color: 0x8f8a86 }), x, 0.02, z);
      top = 1.7;
    } else block(w, 1, d, mat(0x342a2c), x, 0.5, z);
    if (i.label) label(i.label, x, top, z, 0.85, '#d8d2cf');
  }

  // Tables
  const tables = new Map();
  for (const t of BM.tablesOf(club)) {
    const g = new THREE.Group();
    g.position.set(X(+t.x), 0, Z(+t.y));
    g.userData.table = t.label;
    scene.add(g);
    const topMat = mat(0xd9d2cc, { roughness: 0.35 }), seat = mat(0x8a2f38);
    const square = t.shape === 'square';
    if (square) block(1.3, 0.07, 0.9, topMat, 0, 0.72, 0, g);
    else mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.07, 28), topMat, 0, 0.72, 0, g);
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 10), mat(0x333333), 0, 0.35, 0, g);
    if (square) for (const s of [-1, 1]) {
      block(1.8, 0.42, 0.45, seat, 0, 0.21, s * 0.85, g);
    } else {
      const n = Math.min(Math.max(+t.seats || 4, 2), 8);
      for (let k = 0; k < n; k++) mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.45, 14), seat, Math.cos(k / n * Math.PI * 2) * 0.95, 0.225, Math.sin(k / n * Math.PI * 2) * 0.95, g);
    }
    // A real button floats over each table, so it is easy to tap and works with a keyboard
    const tag = document.createElement('button');
    tag.type = 'button';
    tag.className = 'table-tag';
    tag.textContent = t.label;
    if (onPick) {
      tag.setAttribute('aria-label', `Reserve table ${t.label}`);
      tag.addEventListener('click', () => onPick(t.label, tag));
    } else { tag.classList.add('is-label'); tag.tabIndex = -1; }
    box.append(tag);
    tables.set(t.label, { topMat, tag, at: new THREE.Vector3(g.position.x, 0.9, g.position.z) });
  }

  let picked = '', taken = new Set();
  function paint() {
    tables.forEach(({ topMat, tag }, name) => {
      const on = name === picked, gone = taken.has(name);
      topMat.color.set(on ? RED : gone ? 0x3a3637 : 0xd9d2cc);
      topMat.emissive.set(on ? RED : 0x000000);
      tag.classList.toggle('is-picked', on);
      if (onPick) { tag.disabled = gone; tag.title = gone ? 'Taken' : ''; }
    });
  }

  // A plain mouse wheel keeps scrolling the page; pinching on a trackpad (sent as ctrl + wheel) zooms the room.
  canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true });
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.46;
  canvas.style.touchAction = 'pan-y';   // on phones: sideways turns the room, up and down still scrolls the page

  // Camera on the entrance side, looking at the stage, as close as it can be with the whole room in view.
  const corners = [[-1, 0, -1], [1, 0, -1], [-1, 0, 1], [1, 0, 1], [-1, 3 / size, -1], [1, 3 / size, -1]]
    .map(([x, y, z]) => new THREE.Vector3(x * (W / 2 + 0.3), y * size, z * (D / 2 + 0.3)));
  let angle = 0, height = 0, dist = 0;
  const place = (a) => {
    camera.position.set(Math.sin(a) * Math.cos(height), Math.sin(height), Math.cos(a) * Math.cos(height)).multiplyScalar(dist).add(controls.target);
    camera.lookAt(controls.target);
    camera.updateMatrixWorld();
  };
  function fit() {
    const narrow = camera.aspect < 1.2;
    angle = narrow ? 0.05 : 0.35;
    height = narrow ? 1.2 : 0.85;
    controls.target.set(0, 0, 0);
    for (dist = size * 0.5; dist < size * 5; dist *= 1.03) {
      place(angle);
      if (corners.every((c) => { const p = c.clone().project(camera); return Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.92; })) break;
    }
    controls.minDistance = size * 0.35;
    controls.maxDistance = dist * 1.5;
  }

  // Swings into place once, then stays still so the tables are easy to hit.
  let swing = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1, swingFrom = 0;
  controls.addEventListener('start', () => { swing = 0; });

  let framed = false;
  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!framed) { fit(); framed = true; }
  }
  const sizeWatch = new ResizeObserver(resize);
  sizeWatch.observe(box);
  resize();

  // Only draws while visible
  let frame = 0;
  const draw = (ms) => {
    frame = requestAnimationFrame(draw);
    if (swing) {
      swingFrom = swingFrom || ms;
      const left = 1 - Math.min(1, (ms - swingFrom) / 1600);
      place(angle + 0.7 * left ** 3);
      if (!left) swing = 0;
    } else controls.update();
    const w = box.clientWidth, h = box.clientHeight, p = new THREE.Vector3();
    tables.forEach(({ tag, at }) => {
      p.copy(at).project(camera);
      tag.style.transform = `translate(${((p.x + 1) / 2 * w).toFixed(1)}px, ${((1 - p.y) / 2 * h).toFixed(1)}px)`;
    });
    renderer.render(scene, camera);
  };
  const seen = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (e.isIntersecting) frame = requestAnimationFrame(draw); });
  seen.observe(box);

  return {
    select(name) { picked = name; paint(); },
    setTaken(set) { taken = set; paint(); },
    dispose() {
      cancelAnimationFrame(frame);
      seen.disconnect(); sizeWatch.disconnect(); controls.dispose();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      tables.forEach(({ tag }) => tag.remove());
    },
  };
}
