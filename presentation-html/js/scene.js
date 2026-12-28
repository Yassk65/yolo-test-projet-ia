/* =========================================================
   Scène 3D persistante (thème clair lumineux) :
   hall de tri éclairé en lumière du jour avec portique-caméra.
   Elle reste la même d'une slide à l'autre ; seule la caméra
   se déplace, ce qui garde la cohérence visuelle.
   ========================================================= */
(function () {
  const canvas = document.getElementById('bg3d');
  if (!window.THREE) { console.warn('three.js introuvable'); window.Scene3D = { setPreset() {}, onScan: null }; return; }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf2f7f4);
  scene.fog = new THREE.FogExp2(0xf2f7f4, 0.024);

  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 200);

  /* ---------- environnement studio clair (reflets verre/métal) ---------- */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0xeaf2ed);
  const panel = (c, p, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.copy(p); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(0xffffff, new THREE.Vector3(0, 10, 0), 16, 16);
  panel(0xd1fae5, new THREE.Vector3(-10, 4, 4), 8, 8);
  panel(0xe0f2fe, new THREE.Vector3(10, 4, -4), 8, 8);
  panel(0xfef3c7, new THREE.Vector3(0, 5, 10), 12, 6);
  scene.environment = pmrem.fromScene(env, 0.04).texture;

  /* ---------- lumières du jour ---------- */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8e8e0, 1.35));
  const key = new THREE.DirectionalLight(0xfffdf8, 2.1);
  key.position.set(7, 13, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 8, bottom: -8, near: 1, far: 40 });
  key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.PointLight(0x38bdf8, 14, 30, 2);
  rim.position.set(-6, 5, -5); scene.add(rim);
  const warm = new THREE.PointLight(0x10b981, 12, 30, 2);
  warm.position.set(8, 4, 5); scene.add(warm);

  /* ---------- sol clair d'atelier ---------- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0xe7f0eb, roughness: 0.9, metalness: 0.03 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.GridHelper(120, 120, 0xb5d1c3, 0xd1e3da);
  grid.position.y = 0.003; grid.material.transparent = true; grid.material.opacity = 0.55; scene.add(grid);

  /* ---------- tapis roulant ---------- */
  const BELT_LEN = 30, BELT_W = 2.6, BELT_Y = 1.0;
  const beltTexCanvas = document.createElement('canvas');
  beltTexCanvas.width = 256; beltTexCanvas.height = 64;
  const g = beltTexCanvas.getContext('2d');
  g.fillStyle = '#334155'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2c394b' : '#3d4d63'; g.fillRect(i * 32, 0, 6, 64); }
  g.fillStyle = '#10b981'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 61, 256, 3);
  const beltTex = new THREE.CanvasTexture(beltTexCanvas);
  beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping; beltTex.repeat.set(BELT_LEN / 2, 1);
  beltTex.colorSpace = THREE.SRGBColorSpace;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(BELT_LEN, 0.2, BELT_W), new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.78, metalness: 0.08 }));
  belt.position.y = BELT_Y - 0.1; belt.receiveShadow = true; scene.add(belt);

  const metal = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.65 });
  const legMetal = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.55 });
  [-1, 1].forEach(s => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(BELT_LEN + 0.4, 0.38, 0.14), metal);
    rail.position.set(0, BELT_Y - 0.02, s * (BELT_W / 2 + 0.07)); rail.castShadow = true; rail.receiveShadow = true; scene.add(rail);
  });
  for (let x = -BELT_LEN / 2 + 1; x <= BELT_LEN / 2 - 1; x += 3.2) {
    [-1, 1].forEach(s => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, BELT_Y - 0.2, 0.14), legMetal);
      leg.position.set(x, (BELT_Y - 0.2) / 2, s * (BELT_W / 2 + 0.07)); leg.castShadow = true; scene.add(leg);
    });
  }
  const rollers = [];
  [-BELT_LEN / 2, BELT_LEN / 2].forEach(x => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, BELT_W + 0.1, 20), metal);
    r.rotation.x = Math.PI / 2; r.position.set(x, BELT_Y - 0.1, 0); scene.add(r); rollers.push(r);
  });

  /* ---------- portique caméra (scanner) ---------- */
  const gantry = new THREE.Group(); scene.add(gantry);
  const gantryMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ec, roughness: 0.35, metalness: 0.45 });
  [-1, 1].forEach(s => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.4, 0.22), gantryMat);
    post.position.set(0, 1.7, s * 1.9); post.castShadow = true; post.receiveShadow = true; gantry.add(post);
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 4.1), gantryMat);
  beam.position.set(0, 3.45, 0); beam.castShadow = true; gantry.add(beam);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.38, 0.55), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 }));
  head.position.set(0, 3.12, 0); gantry.add(head);
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 1.6 });
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 24), lensMat);
  lens.position.set(0, 2.9, 0); gantry.add(lens);
  const stripMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 1.2 });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 3.9), stripMat);
  strip.position.set(0, 3.28, 0); gantry.add(strip);

  // cône de visée de la caméra (adapté au fond clair)
  const fanMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide });
  const fan = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.9, 4, 1, true), fanMat);
  fan.position.set(0, 1.95, 0); fan.rotation.y = Math.PI / 4; gantry.add(fan);
  // ligne laser sur le tapis
  const laserMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92, depthWrite: false });
  const laser = new THREE.Mesh(new THREE.PlaneGeometry(0.07, BELT_W), laserMat);
  laser.rotation.x = -Math.PI / 2; laser.position.set(0, BELT_Y + 0.006, 0); gantry.add(laser);
  const scanLight = new THREE.SpotLight(0x0ea5e9, 28, 6, 0.6, 0.6, 1.5);
  scanLight.position.set(0, 2.85, 0); scanLight.target.position.set(0, BELT_Y, 0);
  gantry.add(scanLight); gantry.add(scanLight.target);
  const scanColor = new THREE.Color(0x0284c7);
  const baseScan = new THREE.Color(0x0284c7);

  /* ---------- déchets (même code couleur que les slides) ---------- */
  const CLASSES = {
    verre:     { color: 0x059669 },
    papier:    { color: 0x2563eb },
    carton:    { color: 0x9a5b25 },
    plastique: { color: 0xeab308 },
    metal:     { color: 0x475569 },
    autre:     { color: 0xea580c }
  };

  function shadowAll(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }

  function makeGlassBottle() {
    const pts = [[0, 0], [0.3, 0], [0.32, 0.04], [0.32, 0.85], [0.28, 1.0], [0.13, 1.25], [0.11, 1.55], [0.125, 1.57], [0.125, 1.64], [0, 1.64]].map(p => new THREE.Vector2(p[0], p[1]));
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshPhysicalMaterial({ color: 0x0d9f58, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.84, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5 }));
    g.add(body);
    return g;
  }
  function makePlasticBottle() {
    const pts = [[0, 0], [0.26, 0], [0.29, 0.06], [0.27, 0.2], [0.3, 0.32], [0.27, 0.45], [0.3, 0.58], [0.3, 0.8], [0.24, 0.98], [0.1, 1.12], [0.1, 1.2], [0, 1.2]].map(p => new THREE.Vector2(p[0], p[1]));
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 36), new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.1, transparent: true, opacity: 0.68, clearcoat: 1, envMapIntensity: 1.3 })));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 }));
    cap.position.y = 1.25; g.add(cap);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.22, 36, 1, true), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, side: THREE.DoubleSide }));
    label.position.y = 0.69; g.add(label);
    return g;
  }
  function makeCan() {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.92 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.86, 36), m); body.position.y = 0.43; g.add(body);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.06, 36), m); top.position.y = 0.89; g.add(top);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.34, 36, 1, true), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.32, metalness: 0.55 }));
    band.position.y = 0.45; g.add(band);
    return g;
  }
  function makeCarton() {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.8), new THREE.MeshStandardMaterial({ color: 0xc28b52, roughness: 0.92 }));
    box.position.y = 0.35; g.add(box);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.705, 0.16), new THREE.MeshStandardMaterial({ color: 0xe8c796, roughness: 0.6 }));
    tape.position.y = 0.35; g.add(tape);
    return g;
  }
  function makePaper() {
    const geo = new THREE.IcosahedronGeometry(0.36, 3);
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = Math.sin(v.x * 13.1) * Math.sin(v.y * 11.7 + 1.3) * Math.sin(v.z * 12.3 + 0.7);
      const k = 1 + n * 0.22 + Math.sin(v.x * 29 + v.z * 23) * 0.04;
      v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, flatShading: true }));
    m.position.y = 0.34;
    const g = new THREE.Group(); g.add(m); return g;
  }
  function makeOrganic() {
    const g = new THREE.Group();
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 24), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42 }));
    apple.scale.set(1, 0.9, 1); apple.position.y = 0.3; g.add(apple);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.18, 8), new THREE.MeshStandardMaterial({ color: 0x5b3a1a }));
    stem.position.y = 0.64; stem.rotation.z = 0.25; g.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 8), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.45 }));
    leaf.scale.set(1.4, 0.25, 0.7); leaf.position.set(0.11, 0.66, 0); leaf.rotation.z = -0.5; g.add(leaf);
    return g;
  }

  const makers = { verre: makeGlassBottle, papier: makePaper, carton: makeCarton, plastique: makePlasticBottle, metal: makeCan, autre: makeOrganic };
  const order = ['verre', 'papier', 'carton', 'plastique', 'metal', 'autre', 'carton', 'verre', 'autre', 'metal', 'plastique', 'papier'];
  const SPAN = 28, START = -14;
  const items = order.map((cls, i) => {
    const obj = shadowAll(makers[cls]());
    obj.userData = { cls, x: START + i * (SPAN / order.length), rotY: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 0.4, z: (Math.random() - 0.5) * 0.9 };
    if (cls === 'verre' || cls === 'plastique') { obj.rotation.z = Math.PI / 2; obj.userData.lying = true; }
    scene.add(obj);
    return obj;
  });

  /* ---------- particules subtiles ---------- */
  const N = 450, pos = new Float32Array(N * 3), spd = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 14; pos[i * 3 + 2] = (Math.random() - 0.5) * 40;
    spd[i] = 0.1 + Math.random() * 0.3;
  }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dots = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x059669, size: 0.055, transparent: true, opacity: 0.28, depthWrite: false }));
  scene.add(dots);

  /* ---------- presets caméra (un par slide) ---------- */
  const PRESETS = {
    hero:  { p: [-7.2, 4.0, 8.6],  t: [-1.0, 1.3, 0] },
    side:  { p: [9, 5.5, 10],      t: [1.5, 1, 0] },
    top:   { p: [0.5, 15, 5.5],    t: [0, 0.5, 0] },
    low:   { p: [-11, 2.2, 5],     t: [0, 1.4, 0] },
    close: { p: [4.5, 2.6, 5.2],   t: [0, 1.4, 0] },
    scan:  { p: [2.4, 3.6, 4.2],   t: [0, 1.6, 0] },
    wide:  { p: [0, 6.5, 15],      t: [0, 1, 0] },
    orbit: { p: [-9, 8, -8],       t: [0, 1, 0] }
  };
  const camPos = new THREE.Vector3(...PRESETS.hero.p);
  const camTgt = new THREE.Vector3(...PRESETS.hero.t);
  camera.position.copy(camPos);
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('mousemove', e => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });

  function setPreset(name, dur = 2.2) {
    const pr = PRESETS[name] || PRESETS.hero;
    if (!window.gsap) { camPos.set(...pr.p); camTgt.set(...pr.t); return; }
    gsap.to(camPos, { x: pr.p[0], y: pr.p[1], z: pr.p[2], duration: dur, ease: 'power3.inOut', overwrite: true });
    gsap.to(camTgt, { x: pr.t[0], y: pr.t[1], z: pr.t[2], duration: dur, ease: 'power3.inOut', overwrite: true });
  }

  /* ---------- boucle ---------- */
  const SPEED = 1.15;
  const clock = new THREE.Clock();
  let scanPulse = 0;
  const tmp = new THREE.Color();

  function loop() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

    beltTex.offset.x -= dt * SPEED * (BELT_LEN / 2) / BELT_LEN;
    rollers.forEach(r => r.rotation.y += dt * SPEED / 0.16);

    items.forEach(o => {
      const u = o.userData, prev = u.x;
      u.x += dt * SPEED;
      if (u.x > START + SPAN) u.x -= SPAN;
      if (prev < 0 && u.x >= 0) onCross(u.cls);
      const edge = Math.min(u.x - START, START + SPAN - u.x);
      const s = THREE.MathUtils.smoothstep(edge, 0, 1.6);
      o.scale.setScalar(Math.max(s, 0.001));
      u.rotY += dt * u.spin;
      if (u.lying) { o.position.set(u.x, BELT_Y + 0.3, u.z); o.rotation.set(u.rotY, 0, Math.PI / 2); }
      else { o.position.set(u.x, BELT_Y, u.z); o.rotation.y = u.rotY; }
    });

    // scanner : la couleur suit la matière détectée puis revient au bleu-cyan
    scanPulse = Math.max(0, scanPulse - dt * 0.9);
    tmp.copy(baseScan).lerp(scanColor, Math.min(1, scanPulse * 1.4));
    laserMat.color.copy(tmp); fanMat.color.copy(tmp); lensMat.emissive.copy(tmp); stripMat.emissive.copy(tmp); scanLight.color.copy(tmp);
    fanMat.opacity = 0.11 + scanPulse * 0.14;
    laser.position.x = Math.sin(t * 3) * 0.35;

    const p = pGeo.attributes.position;
    for (let i = 0; i < N; i++) {
      let y = p.getY(i) + spd[i] * dt * 0.4;
      if (y > 14) y = 0;
      p.setY(i, y);
    }
    p.needsUpdate = true;

    mouse.sx += (mouse.x - mouse.sx) * 0.04; mouse.sy += (mouse.y - mouse.sy) * 0.04;
    camera.position.set(
      camPos.x + Math.sin(t * 0.21) * 0.25 + mouse.sx * 0.8,
      camPos.y + Math.sin(t * 0.17) * 0.15 - mouse.sy * 0.5,
      camPos.z + Math.cos(t * 0.19) * 0.25
    );
    camera.lookAt(camTgt);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  function onCross(cls) {
    scanColor.set(CLASSES[cls].color);
    scanPulse = 1;
    if (typeof api.onScan === 'function') api.onScan(cls);
  }

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  const api = { setPreset, onScan: null };
  window.Scene3D = api;
  loop();
})();
