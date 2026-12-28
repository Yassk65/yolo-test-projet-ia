/* =========================================================
   Navigation + animations des slides (GSAP)
   ========================================================= */
(function () {
  const stage = document.getElementById('stage');
  const slides = [...document.querySelectorAll('.slide')];
  const progress = document.getElementById('progress');
  const curNum = document.getElementById('curNum');
  const totNum = document.getElementById('totNum');
  const sectionName = document.getElementById('sectionName');
  const notes = document.getElementById('notes');
  const notesText = document.getElementById('notesText');
  const veilLeft = document.getElementById('veilLeft');
  const veilFull = document.getElementById('veilFull');
  let cur = -1;

  const pad = n => String(n).padStart(2, '0');
  const fmt = (v, dec) => v.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

  /* ---------- mise à l'échelle 1920×1080 ---------- */
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  }
  addEventListener('resize', fit); fit();

  /* ---------- barre de progression ---------- */
  totNum.textContent = pad(slides.length);
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.title = s.dataset.name || ('Slide ' + (i + 1));
    b.addEventListener('click', () => go(i));
    progress.appendChild(b);
  });

  /* =====================================================
     Construction des éléments dynamiques
     ===================================================== */
  const ICON = { verre: '🍾', papier: '📄', carton: '📦', plastique: '🧴', metal: '🥫', autre: '🍌' };
  const LABEL = { verre: 'verre', papier: 'papier', carton: 'carton', plastique: 'plastique', metal: 'métal', autre: 'autre' };
  const KEYS = Object.keys(ICON);

  // HUD (slide titre) : 6 barres
  const hudBars = document.getElementById('hudBars');
  KEYS.forEach(k => {
    const row = document.createElement('div');
    row.className = 'hud-row t-' + k;
    row.innerHTML = `<span>${ICON[k]} ${LABEL[k]}</span><div class="bt"><i></i></div><span>0,00</span>`;
    hudBars.appendChild(row);
  });
  function updateHud(cls) {
    const top = 0.86 + Math.random() * 0.12;
    let rest = 1 - top;
    const probs = {};
    const others = KEYS.filter(k => k !== cls);
    others.forEach((k, i) => { const v = i === others.length - 1 ? rest : rest * Math.random() * 0.6; probs[k] = v; rest -= v; });
    probs[cls] = top;
    document.getElementById('hudIcon').textContent = ICON[cls];
    const lbl = document.getElementById('hudLabel');
    lbl.textContent = LABEL[cls]; lbl.className = 'hud-label t-' + cls;
    document.getElementById('hudProb').textContent = fmt(top, 2);
    [...hudBars.children].forEach((row, i) => {
      const k = KEYS[i];
      if (window.gsap) gsap.to(row.querySelector('i'), { width: (probs[k] * 100) + '%', duration: 0.6, ease: 'power2.out' });
      else row.querySelector('i').style.width = (probs[k] * 100) + '%';
      row.lastElementChild.textContent = fmt(probs[k], 2);
      row.style.opacity = k === cls ? 1 : 0.62;
    });
    if (window.gsap) gsap.fromTo('.hud-icon', { scale: 0.75, rotate: -8 }, { scale: 1, rotate: 0, duration: 0.5, ease: 'back.out(3)' });
  }
  if (window.Scene3D) Scene3D.onScan = updateHud;
  updateHud('verre');

  // Baseline 1 : 12 images, le modèle répond toujours « verre »
  const majSeq = ['verre', 'papier', 'carton', 'verre', 'plastique', 'metal', 'autre', 'papier', 'verre', 'carton', 'autre', 'plastique'];
  const majTiles = document.getElementById('majTiles');
  majSeq.forEach(k => {
    const t = document.createElement('div');
    t.className = 'tile';
    t.dataset.ok = k === 'verre' ? '1' : '0';
    t.innerHTML = `${ICON[k]}<small>→ verre</small><span class="badge">${k === 'verre' ? '✓' : '✕'}</span>`;
    majTiles.appendChild(t);
  });

  // Baseline 2 : 138 nombres = 128 HSV + 1 contours + 9 directions
  const strip = document.getElementById('featStrip');
  for (let i = 0; i < 128; i++) {
    const c = document.createElement('i');
    const h = Math.floor(i / 128 * 360);
    const v = 0.15 + Math.abs(Math.sin(i * 0.37) * Math.cos(i * 0.11)) * 0.85;
    c.style.cssText = `width:3px;height:${Math.round(v * 70)}px;background:hsl(${h},82%,46%)`;
    strip.appendChild(c);
  }
  const sp = document.createElement('i'); sp.style.cssText = 'width:10px;height:1px'; strip.appendChild(sp);
  const edge = document.createElement('i'); edge.style.cssText = 'width:24px;height:52px;background:#0f172a'; strip.appendChild(edge);
  const sp2 = document.createElement('i'); sp2.style.cssText = 'width:10px;height:1px'; strip.appendChild(sp2);
  [30, 55, 22, 64, 40, 28, 50, 35, 45].forEach(h => {
    const d = document.createElement('i'); d.style.cssText = `width:14px;height:${h}px;background:#64748b`; strip.appendChild(d);
  });

  // YOLO : couches (9 figées + 2 réentraînées)
  const layers = document.getElementById('layers');
  for (let i = 0; i < 11; i++) {
    const l = document.createElement('div');
    l.className = 'layer ' + (i < 9 ? 'frozen' : 'train');
    l.style.height = (i < 9 ? 50 + i * 4 : (i === 9 ? 86 : 96)) + 'px';
    l.textContent = i < 9 ? (i + 1) : (i === 9 ? '' : '6');
    layers.appendChild(l);
  }

  // experiments.csv (slide démarche)
  const csvLines = [
    'id,modele,img,epochs,seed,f1_val',
    'b1,majoritaire,-,-,42,0.066',
    'b2,hsv+contours,-,-,42,0.582',
    'y1,yolo26n-cls,128,15,42,0.912',
    'y2,yolo26n-cls+aug,128,15,42,0.916'
  ];

  /* ---------- graphiques de courbes (lus sur image-5-1.png du PPTX) ---------- */
  const E = Array.from({ length: 15 }, (_, i) => i + 1);
  const LOSS = {
    sansTrain: [0.85, 0.33, 0.19, 0.11, 0.065, 0.035, 0.022, 0.012, 0.010, 0.006, 0.004, 0.003, 0.003, 0.002, 0.002],
    sansVal:   [0.365, 0.367, 0.385, 0.335, 0.378, 0.397, 0.377, 0.393, 0.391, 0.405, 0.401, 0.408, 0.388, 0.401, 0.399],
    avecTrain: [0.905, 0.42, 0.34, 0.27, 0.22, 0.178, 0.152, 0.12, 0.108, 0.097, 0.084, 0.073, 0.069, 0.06, 0.05],
    avecVal:   [0.403, 0.37, 0.393, 0.33, 0.35, 0.351, 0.328, 0.337, 0.349, 0.343, 0.358, 0.363, 0.344, 0.354, 0.362]
  };
  const ACC = {
    sans: [0.8818, 0.8808, 0.8832, 0.911, 0.9092, 0.9099, 0.913, 0.9107, 0.9149, 0.9157, 0.9179, 0.9179, 0.9182, 0.9157, 0.9187],
    avec: [0.8668, 0.882, 0.8755, 0.9027, 0.8981, 0.9045, 0.911, 0.9168, 0.9179, 0.9146, 0.9122, 0.915, 0.9209, 0.919, 0.9194]
  };

  function lineChart(el, o) {
    const W = o.w, H = o.h, L = 60, R = 156, T = 14, B = 34, pw = W - L - R, ph = H - T - B;
    const X = x => L + (x - 1) / 14 * pw;
    const Y = y => T + (1 - (y - o.yMin) / (o.yMax - o.yMin)) * ph;
    const id = 'clip' + Math.random().toString(36).slice(2, 7);
    let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
    s += `<defs><clipPath id="${id}"><rect class="clip-rect" x="${L - 4}" y="0" width="0" height="${H}" data-full="${pw + 8}"/></clipPath></defs>`;
    s += '<g class="grid">' + o.yTicks.map(v => `<line x1="${L}" x2="${L + pw}" y1="${Y(v)}" y2="${Y(v)}"/>`).join('') + '</g>';
    s += '<g class="axis">' + o.yTicks.map(v => `<text x="${L - 10}" y="${Y(v) + 5}" text-anchor="end">${o.fmt(v)}</text>`).join('');
    s += [1, 3, 5, 7, 9, 11, 13, 15].map(e => `<text x="${X(e)}" y="${H - 8}" text-anchor="middle">${e}</text>`).join('');
    s += `<text x="${L + pw + 18}" y="${H - 8}">époque</text></g>`;
    s += `<g clip-path="url(#${id})">`;
    o.series.forEach(se => {
      const d = se.data.map((v, i) => (i ? 'L' : 'M') + X(E[i]).toFixed(1) + ',' + Y(v).toFixed(1)).join('');
      s += `<path class="s${se.dash ? ' dash' : ''}" d="${d}" stroke="${se.color}"/>`;
    });
    s += '</g>';
    if (o.annot) s += o.annot(X, Y, L, pw);
    s += '</svg>';
    el.innerHTML = s;
  }
  const RED = '#dc2626', GREEN = '#059669';
  lineChart(document.getElementById('lossChart'), {
    w: 840, h: 330, yMin: 0, yMax: 0.95, yTicks: [0, 0.2, 0.4, 0.6, 0.8], fmt: v => fmt(v, 1),
    series: [
      { data: LOSS.sansTrain, color: RED, dash: true }, { data: LOSS.sansVal, color: RED },
      { data: LOSS.avecTrain, color: GREEN, dash: true }, { data: LOSS.avecVal, color: GREEN }
    ],
    annot: (X, Y) => {
      const x = X(15) + 18, x2 = X(15) + 74;
      return `<g class="annot a1"><line x1="${x}" x2="${x}" y1="${Y(0.399)}" y2="${Y(0.002)}" stroke="${RED}" stroke-width="3"/>
        <line x1="${x - 6}" x2="${x + 6}" y1="${Y(0.399)}" y2="${Y(0.399)}" stroke="${RED}" stroke-width="3"/><line x1="${x - 6}" x2="${x + 6}" y1="${Y(0.002)}" y2="${Y(0.002)}" stroke="${RED}" stroke-width="3"/>
        <text x="${x - 6}" y="${Y(0.62)}" fill="${RED}">sans aug :</text><text x="${x - 6}" y="${Y(0.55)}" fill="${RED}">mémorise</text></g>
        <g class="annot a2"><line x1="${x2}" x2="${x2}" y1="${Y(0.362)}" y2="${Y(0.05)}" stroke="${GREEN}" stroke-width="3"/>
        <line x1="${x2 - 6}" x2="${x2 + 6}" y1="${Y(0.362)}" y2="${Y(0.362)}" stroke="${GREEN}" stroke-width="3"/><line x1="${x2 - 6}" x2="${x2 + 6}" y1="${Y(0.05)}" y2="${Y(0.05)}" stroke="${GREEN}" stroke-width="3"/>
        <text x="${x - 6}" y="${Y(0.9)}" fill="${GREEN}">avec aug :</text><text x="${x - 6}" y="${Y(0.83)}" fill="${GREEN}">écart réduit</text></g>`;
    }
  });
  lineChart(document.getElementById('accChart'), {
    w: 840, h: 200, yMin: 0.86, yMax: 0.925, yTicks: [0.87, 0.89, 0.91], fmt: v => fmt(v, 2),
    series: [{ data: ACC.sans, color: RED }, { data: ACC.avec, color: GREEN }],
    annot: (X, Y) => `<g class="annot a3"><text x="${X(15) + 18}" y="${Y(0.919) + 6}" fill="#b45309">≈ 0,92</text><text x="${X(15) + 18}" y="${Y(0.919) + 28}" fill="#4b665b" style="font-size:14px">les deux</text></g>`
  });

  /* =====================================================
     Animations d'entrée
     ===================================================== */
  const hooks = {
    question(s, tl) {
      const nodes = s.querySelectorAll('.pnode');
      nodes.forEach(n => n.classList.remove('lit'));
      nodes.forEach((n, i) => tl.add(() => n.classList.add('lit'), 0.8 + i * 0.45));
      tl.fromTo(s.querySelectorAll('.chip'), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.07, duration: 0.45, ease: 'back.out(2.5)' }, 1.4);
      tl.fromTo(s.querySelectorAll('.crit'), { x: 40, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.2, duration: 0.6 }, 1.8);
    },
    steps(s, tl) {
      const st = s.querySelectorAll('.step');
      st.forEach(x => x.classList.remove('on'));
      tl.fromTo(st, { y: 50, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12, duration: 0.6, ease: 'power3.out' }, 0.3);
      tl.fromTo(s.querySelector('.track-fill'), { width: '0%' }, { width: '100%', duration: 2.2, ease: 'none' }, 0.7);
      st.forEach((x, i) => tl.add(() => x.classList.add('on'), 0.7 + i * 0.55));
      const csv = document.getElementById('csvLog'); csv.innerHTML = '';
      csvLines.forEach((line, i) => tl.add(() => {
        const d = document.createElement('div'); d.textContent = line; csv.appendChild(d);
        while (csv.children.length > 4) csv.removeChild(csv.firstChild);
        gsap.from(d, { x: -20, opacity: 0, duration: 0.3 });
      }, 2.2 + i * 0.45));
    },
    baselines(s, tl) {
      const tiles = s.querySelectorAll('.tile');
      tiles.forEach(t => t.classList.remove('ok', 'ko'));
      tl.fromTo(tiles, { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.04, duration: 0.35, ease: 'back.out(2)' }, 0.6);
      tiles.forEach((t, i) => tl.add(() => {
        t.classList.add(t.dataset.ok === '1' ? 'ok' : 'ko');
        gsap.to(t.querySelector('.badge'), { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(3)' });
      }, 1.1 + i * 0.07));
      tl.fromTo(s.querySelectorAll('.badge'), { opacity: 0, scale: 0 }, { opacity: 0, scale: 0, duration: 0.01 }, 0);
      tl.fromTo(s.querySelectorAll('#featStrip i'), { scaleY: 0, transformOrigin: 'bottom' }, { scaleY: 1, stagger: 0.006, duration: 0.3, ease: 'power2.out' }, 0.7);
      tl.fromTo(s.querySelectorAll('.feat-flow > *'), { opacity: 0, x: -20 }, { opacity: 1, x: 0, stagger: 0.15, duration: 0.4 }, 1.6);
      tl.fromTo(s.querySelectorAll('.rm'), { scale: 0 }, { scale: 1, stagger: 0.35, duration: 0.5, ease: 'back.out(3)' }, 2.4);
    },
    yolo(s, tl) {
      tl.fromTo(s.querySelectorAll('.layer'), { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: 1, stagger: 0.06, duration: 0.4, ease: 'back.out(2)' }, 0.5);
      const aug = [...s.querySelectorAll('.aug-img')];
      aug.forEach(a => a.classList.remove('on'));
      tl.fromTo(s.querySelectorAll('.aug figure'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.15, duration: 0.5 }, 1.0);
      aug.forEach((a, i) => tl.add(() => { aug.forEach(x => x.classList.remove('on')); a.classList.add('on'); }, 1.6 + i * 0.6));
      tl.add(() => aug.forEach(x => x.classList.remove('on')), 1.6 + aug.length * 0.6);
      tl.fromTo(s.querySelectorAll('.annot'), { opacity: 0 }, { opacity: 1, stagger: 0.5, duration: 0.6 }, 3.2);
    },
    params(s, tl) {
      tl.fromTo(s.querySelectorAll('.param-row'), { x: -30, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.09, duration: 0.45, ease: 'power2.out' }, 0.35);
      tl.fromTo(s.querySelector('.param-footer'), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(2)' }, 0.95);
    },
    results(s, tl) {
      const d = s.querySelectorAll('.delta *');
      tl.fromTo(d, { opacity: 0 }, { opacity: 1, stagger: 0.25, duration: 0.5 }, 2.4);
      tl.fromTo(s.querySelector('.goal-line'), { scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: 0.8, ease: 'power2.out' }, 0.4);
    },
    demo(s, tl) {
      tl.fromTo(s.querySelectorAll('.demo-img img'), { scale: 1.15, filter: 'blur(8px)' }, { scale: 1, filter: 'blur(0px)', stagger: 0.25, duration: 0.9 }, 0.4);
      tl.fromTo(s.querySelectorAll('.dr'), { x: 30, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.04, duration: 0.35 }, 1.2);
    },
    persp(s, tl) {
      tl.fromTo(s.querySelectorAll('.pcol li'), { x: -20, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.08, duration: 0.4 }, 0.9);
      tl.fromTo(s.querySelector('.motto'), { scale: 0.85 }, { scale: 1, duration: 1, ease: 'elastic.out(1,0.5)' }, 2.6);
    }
  };

  function enter(s, delay) {
    if (s._tl) s._tl.kill();
    const tl = gsap.timeline({ delay });
    tl.fromTo(s.querySelectorAll('[data-rv]'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out', stagger: 0.1 }, 0);

    s.querySelectorAll('[data-count]').forEach(el => {
      const end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '';
      const o = { v: 0 };
      el.textContent = fmt(0, dec) + suf;
      tl.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = fmt(o.v, dec) + suf; } }, +(el.dataset.at || 0.7));
    });
    s.querySelectorAll('[data-w]').forEach(el => {
      tl.fromTo(el, { width: '0%' }, { width: (parseFloat(el.dataset.w) * 100) + '%', duration: 1.3, ease: 'power3.out' }, +(el.dataset.at || 0.7));
    });
    s.querySelectorAll('[data-h]').forEach(el => {
      tl.fromTo(el, { height: '0%' }, { height: (parseFloat(el.dataset.h) * 100) + '%', duration: 1.4, ease: 'power3.out' }, +(el.dataset.at || 0.7));
    });
    s.querySelectorAll('[data-ring]').forEach(el => {
      const C = 2 * Math.PI * 50;
      el.style.strokeDasharray = C;
      tl.fromTo(el, { strokeDashoffset: C }, { strokeDashoffset: C * (1 - parseFloat(el.dataset.ring)), duration: 1.5, ease: 'power3.out' }, +(el.dataset.at || 0.8));
    });
    s.querySelectorAll('.clip-rect').forEach(r => {
      tl.fromTo(r, { attr: { width: 0 } }, { attr: { width: +r.dataset.full }, duration: 2.4, ease: 'power1.inOut' }, 0.9);
    });
    const h = hooks[s.dataset.hook];
    if (h) h(s, tl);
    s._tl = tl;
  }

  /* ---------- changement de slide ---------- */
  function go(n) {
    n = Math.max(0, Math.min(slides.length - 1, n));
    if (n === cur) return;
    const prev = slides[cur], next = slides[n], dir = n > cur ? 1 : -1;

    if (prev) {
      gsap.killTweensOf(prev);
      gsap.to(prev, {
        opacity: 0, x: -90 * dir, filter: 'blur(8px)', duration: 0.5, ease: 'power2.in',
        onComplete: () => { if (slides[cur] !== prev) { prev.classList.remove('active'); gsap.set(prev, { x: 0, filter: 'none' }); if (prev._tl) prev._tl.pause(); } }
      });
    }
    gsap.killTweensOf(next);
    next.classList.add('active');
    gsap.fromTo(next, { opacity: 0, x: 90 * dir, filter: 'blur(8px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.8, delay: prev ? 0.3 : 0.1, ease: 'power3.out', onComplete: () => gsap.set(next, { clearProps: 'filter' }) });
    enter(next, prev ? 0.4 : 0.2);

    cur = n;
    [...progress.children].forEach((b, i) => { b.classList.toggle('on', i === n); b.classList.toggle('done', i < n); });
    curNum.textContent = pad(n + 1);
    sectionName.textContent = next.dataset.name || '';
    notesText.textContent = next.dataset.notes || '';
    const v = next.dataset.veil || 'full';
    veilLeft.style.opacity = v === 'left' ? 1 : 0;
    veilFull.style.opacity = v === 'full' ? 1 : 0;
    document.body.classList.toggle('dim', v === 'full');
    if (window.Scene3D) Scene3D.setPreset(next.dataset.cam);
    history.replaceState(null, '', '#' + (n + 1));
  }

  /* ---------- clavier / souris ---------- */
  addEventListener('keydown', e => {
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); go(cur + 1); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'f' || k === 'F') toggleFS();
    else if (k === 'n' || k === 'N') notes.classList.toggle('show');
    else if (k === 'r' || k === 'R') { const s = slides[cur]; enter(s, 0); }
  });
  function toggleFS() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen();
  }
  let hideT;
  addEventListener('mousemove', () => {
    document.body.classList.remove('hide-cursor');
    clearTimeout(hideT); hideT = setTimeout(() => document.body.classList.add('hide-cursor'), 2500);
  });

  // ?snap : accélère toutes les animations (utile pour vérifier la mise en page)
  if (/snap/.test(location.search)) { gsap.globalTimeline.timeScale(40); document.documentElement.classList.add('snap'); }

  const start = parseInt((location.hash || '#1').slice(1), 10) - 1;
  go(isNaN(start) ? 0 : start);
})();
