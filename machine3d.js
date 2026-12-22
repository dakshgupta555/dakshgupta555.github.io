// The ORIPACK machine in 3D: parts from the CAD (oripack-model.js), moved through one packing cycle.
(() => {
  const cv = document.getElementById('gl'), still = document.getElementById('still'), scrub = document.getElementById('scrub');
  const step = document.getElementById('step'), play = document.getElementById('play');
  if (!window.THREE || !window.ORIPACK_PARTS) return;                    // the still picture stays
  const T3 = THREE, INK = 0x17120e, D = Math.PI / 180;
  let r;
  try { r = new T3.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: /[?&]shot/.test(location.search) }); } catch (e) { return; }
  r.outputEncoding = T3.sRGBEncoding; r.setClearColor(0, 0);
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(28, 1, 5, 4000); cam.up.set(0, 0, 1);
  scene.add(new T3.HemisphereLight(0xffffff, 0xffc4ae, .8));
  const sun = new T3.DirectionalLight(0xffffff, .85); sun.position.set(-200, -300, 520); scene.add(sun);

  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  const edges = (g, o, a = 28) => new T3.LineSegments(new T3.EdgesGeometry(g, a), new T3.LineBasicMaterial({ color: INK, transparent: true, opacity: o }));
  const solid = c => new T3.MeshLambertMaterial({ color: c });
  const clear = o => new T3.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false, side: T3.DoubleSide });
  const pivot = (x, y, z) => { const o = new T3.Object3D(); o.position.set(x, y, z); scene.add(o); return o; };
  const plunger = pivot(0, 0, 0), pinion = pivot(0, 107.875, 80), paddle = pivot(0, 100.35, 12), rest = pivot(0, 0, 0), ir = pivot(0, 0, 0);
  const owner = {}; [[plunger, 'P1 P2 R1 R2 R3'], [pinion, 'N1 N2 X_horn'], [paddle, 'A1 A2 X_LS3'], [ir, 'Z_IR']].forEach(([o, ids]) => ids.split(' ').forEach(i => { owner[i] = o; }));
  const kinds = { dark: [() => solid(0x120d0a), 1, 0], plate: [() => clear(.17), 3, .75], clear: [() => clear(.42), 2, .55], white: [() => solid(0xffffff), 2, .55] }, bins = new Map();
  for (const [id, group, , v, f] of window.ORIPACK_PARTS) {
    const g = new T3.BufferGeometry(), q = new Int16Array(bytes(v)), p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) p[i] = q[i] / 100;
    g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setIndex(new T3.BufferAttribute(new Uint16Array(bytes(f)), 1));
    const o = owner[id] || rest, kind = /^X_(MG|LS)|^Z_IR/.test(id) ? 'dark' : group === 'frame' ? 'plate' : /^(die|chute|head)$/.test(group) ? 'clear' : 'white';
    const flat = g.toNonIndexed(); flat.translate(-o.position.x, -o.position.y, -o.position.z);
    const key = o.id + kind; if (!bins.has(key)) bins.set(key, { o, kind, tri: [], line: [] });
    const bin = bins.get(key); bin.tri.push(flat.attributes.position.array); if (kinds[kind][2]) bin.line.push(new T3.EdgesGeometry(flat, 28).attributes.position.array);
  }
  const join = list => { const out = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let at = 0; list.forEach(a => { out.set(a, at); at += a.length; }); const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(out, 3)); return g; };
  let lamp = null;
  bins.forEach(({ o, kind, tri, line }) => {
    const [make, order, ink] = kinds[kind], g = join(tri); g.computeVertexNormals();
    const mesh = new T3.Mesh(g, make()); mesh.renderOrder = order; o.add(mesh); if (o === ir) lamp = mesh.material;
    if (line.length) o.add(new T3.LineSegments(join(line), new T3.LineBasicMaterial({ color: INK, transparent: true, opacity: ink })));
  });

  // carton: flat base, four walls, lid with tuck
  const card = new T3.MeshLambertMaterial({ color: 0xf0c078, side: T3.DoubleSide });
  const sheet = (w, l) => { const g = new T3.BoxGeometry(w, l, .6), m = new T3.Mesh(g, card); m.add(edges(g, .8)); return m; };
  const base = new T3.Object3D(); scene.add(base); base.add(sheet(40.5, 30.5));
  const wall = (x, y, w, l, dx, dy) => { const o = new T3.Object3D(), m = sheet(w, l); o.position.set(x, y, 0); m.position.set(dx, dy, 0); o.add(m); base.add(o); return o; };
  const wF = wall(0, -15.25, 40.5, 11.5, 0, -5.75), wB = wall(0, 15.25, 40.5, 11.5, 0, 5.75), wL = wall(-20.25, 0, 11.5, 30.5, -5.75, 0), wR = wall(20.25, 0, 11.5, 30.5, 5.75, 0);
  const lid = new T3.Object3D(); scene.add(lid); { const m = sheet(39.5, 31); m.position.y = 15.5; lid.add(m); }
  const tuck = new T3.Object3D(); tuck.position.y = 31; lid.add(tuck); { const m = sheet(37, 9); m.position.y = 4.5; tuck.add(m); }

  // M5 nuts
  const nutG = new T3.CylinderGeometry(4.62, 4.62, 4, 6), holeG = new T3.CylinderGeometry(2.6, 2.6, 4.2, 18), nuts = [], land = [[112, 80], [126, 90], [118, 91], [128, 79]];
  for (let i = 0; i < 4; i++) { const n = new T3.Mesh(nutG, solid(0x8f8a86)); n.add(edges(nutG, .9), new T3.Mesh(holeG, solid(INK))); scene.add(n); nuts.push(n); }
  const V = (x, y, z) => new T3.Vector3(x, y, z), qs = new T3.Quaternion().setFromUnitVectors(V(0, 1, 0), V(.5, 0, .866)), qf = new T3.Quaternion().setFromUnitVectors(V(0, 1, 0), V(0, 0, 1));
  const ramp = x => 28 + (95 - x) * Math.tan(Math.PI / 6), cl = (x, a, b) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => { const x = cl((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  function pose(t) {
    let zp = 54 - 53.5 * seg(t, 2.5, 5); if (t >= 6) zp = .5 + 32.5 * seg(t, 6, 7.4); if (t >= 12.3) zp = 33 + 21 * seg(t, 12.3, 13.2);
    plunger.position.z = zp - 33; pinion.rotation.x = (33 - zp) / 18;
    let th = 178 - 170 * seg(t, 13.3, 15.6); if (t >= 15.6) th = 8 - 3 * seg(t, 15.6, 15.9); if (t >= 16.2) th = 5 + 100 * seg(t, 16.2, 17.2);
    paddle.rotation.x = (105 - th) * D;
    const d = t >= 5 ? 11.75 : cl(12.5 - zp, 0, 11.75), a = 90 * seg(d, 0, 3.5) * D, zb = 12.3 - d;
    base.position.set(120, 85, zb); wF.rotation.x = -a; wB.rotation.x = a; wL.rotation.y = a; wR.rotation.y = -a; wL.rotation.y = a; wR.rotation.y = -a;
    const lt = t < 16.2 ? Math.max(th, 8) : 8;
    lid.position.set(120, 85 + 15.25 + 11.5 * Math.cos(a), zb + 11.5 * Math.sin(a)); lid.rotation.x = (180 - lt) * D; tuck.rotation.x = 90 * cl((70 - lt) / 55, 0, 1) * D;
    let n = 0, beam = false;
    nuts.forEach((m, i) => {
      const u = t - 7.9 - i; m.visible = u >= 0 && t < 16; if (u < 0) return;
      if (u < .75) { const s = u / .75, x = 46 + 49 * (s * s * .6 + s * .4); m.position.set(x + 1.1, 81, ramp(x) + 1.9); m.quaternion.copy(qs); if (x > 74) n++; if (Math.abs(x - 74) < 7) beam = true; }
      else { n++; const f = cl((u - .75) / .32, 0, 1), sz = ramp(95) + 1.9, tz = i > 1 ? 3.1 : 2.9; m.position.set(96.1 + (land[i][0] - 96.1) * f, 81 + (land[i][1] - 81) * f, sz + (tz - sz) * f); m.quaternion.copy(qs).slerp(qf, f); }
    });
    if (lamp) lamp.color.set(beam ? 0x3dff7a : 0x120d0a);
    return n;
  }
  const names = [[0, 'Flat card in place'], [2.5, 'Plunger folds the box'], [7.3, 'Parts slide in, sensor counts'], [12.3, 'Paddle folds the lid'], [16.2, 'Box ready to lift out']];
  const sharp = [1.5, 1, .7]; let level = 0, slow = 0, frames = 0;
  let t = +scrub.value, az = -122, el = 26, on = !matchMedia('(prefers-reduced-motion:reduce)').matches, seen = true, drag = null, held = 0, said = '';
  const icon = () => { play.innerHTML = on ? '<svg viewBox="0 0 20 20"><path d="M4 2h4v16H4zM12 2h4v16h-4z"/></svg>' : '<svg viewBox="0 0 20 20"><path d="M4 2l14 8-14 8z"/></svg>'; play.setAttribute('aria-label', on ? 'Pause the machine' : 'Run the machine'); };
  function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(sharp[level], devicePixelRatio || 1)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  function render() {
    const n = pose(t), nm = names.filter(x => t >= x[0]).pop()[1], text = nm + (t > 7.3 && t < 17.6 ? '|' + n + ' of 4' : '|');
    if (text !== said) { said = text; const [a, b] = text.split('|'); step.textContent = a; if (b) { const s = document.createElement('span'); s.textContent = b; step.append(s); } }
    const R = 540 * Math.max(1, .95 / cam.aspect), c = V(98, 96, 40);
    cam.position.set(c.x + R * Math.cos(el * D) * Math.cos(az * D), c.y + R * Math.cos(el * D) * Math.sin(az * D), c.z + R * Math.sin(el * D)); cam.lookAt(c.x, c.y, c.z - (cam.aspect < 1 ? 26 : 8)); r.render(scene, cam);
  }
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, az, el]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; az = drag[2] - (e.clientX - drag[0]) * .4; el = cl(drag[3] + (e.clientY - drag[1]) * .25, 6, 78); held = performance.now(); if (!on) render(); });
  ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { drag = null; }));
  scrub.addEventListener('input', () => { t = +scrub.value; on = false; icon(); render(); });
  play.addEventListener('click', () => { on = !on; icon(); });
  new ResizeObserver(() => { size(); render(); }).observe(cv);
  new IntersectionObserver(e => { seen = e[e.length - 1].intersectionRatio > .3; frames = slow = 0; }, { threshold: [0, .3, .31] }).observe(cv);
  let last = 0;
  // if frames come too slowly, draw fewer pixels; if that isn't enough, stop on a still view
  const watch = ms => { if (ms > 250) return; slow += ms; if (++frames < 45) return; const avg = slow / frames; frames = slow = 0; if (avg < 26) return; if (level < 2) { level++; size(); } else { on = false; icon(); } };
  (function loop(now) { if (seen && on) watch(now - last); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (seen && on) { t += dt; if (t > 18.6) t = 0; scrub.value = t; if (!drag && now - held > 2500) az += dt * 5; render(); } requestAnimationFrame(loop); })(0);
  icon(); size(); render(); still.style.visibility = 'hidden';
  window.__pose = (x, a, e) => { on = false; t = x; az = a; el = e; scrub.value = x; size(); render(); };
})();
