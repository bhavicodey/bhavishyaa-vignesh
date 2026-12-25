/* Bhavishyaa Vignesh, personal site. No dependencies. */
{
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
document.documentElement.classList.add('js');

/* Run a callback only while an element is on screen. */
const whileVisible = (el, fn) => {
  let on = false, raf = 0, last = 0;
  const loop = t => { if (!on) return; fn(Math.min(50, t - last)); last = t; raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => {
    on = e.isIntersecting; cancelAnimationFrame(raf);
    if (on) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }).observe(el);
};

/* ---------- Images arriving in swaths ---------- */
{
  const show = im => { im.classList.add('in'); setTimeout(() => im.classList.add('done'), 1500); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.swath').forEach(im => im.classList.contains('now') ? requestAnimationFrame(() => requestAnimationFrame(() => show(im))) : io.observe(im));
}

/* ---------- Pages: the menu swaps one view at a time, named by the hash ---------- */
const views = Object.fromEntries($$('.view').map(v => [v.dataset.view, v]));
const parent = { watchtower: 'projects', 'sulfur-scout': 'projects', mars: 'projects', peacemaker: 'projects', 'tasty-toolbox': 'projects' };
let page = 'home';
{
  const nav = $('#track'), box = $('.orbit'), svg = $('svg', box), base = $('.base', svg), done = $('.done', svg), sat = $('.sat', box);
  const items = $$('li', box), links = $$('a', box), btn = $('#menuBtn'), wipe = $('#wipe'), n = items.length;
  let W = 1, H = 1, len = 1, u = 0, goal = 0, raf = 0;
  const at = q => ({ x: q * W, y: H / 2 - Math.cos(q * n * Math.PI) * H * .2 }), stop = i => (i + .75) / n;
  const place = () => {
    const p = at(u), p2 = at(Math.min(1, u + .004));
    sat.style.transform = `translate(${p.x}px,${p.y}px) rotate(${Math.atan2(p2.y - p.y, p2.x - p.x + .01)}rad)`;
    done.style.strokeDashoffset = len * (1 - u);
  };
  const fly = () => { u += (goal - u) * .14; if (Math.abs(goal - u) < .0006) u = goal; place(); raf = u === goal ? 0 : requestAnimationFrame(fly); };
  const move = () => {
    const k = links.findIndex(l => l.hash.slice(1) === (parent[page] || page)), span = document.documentElement.scrollHeight - innerHeight, f = span > 40 ? clamp(scrollY / span, 0, 1) : 0;
    goal = k < 0 ? f * .3 / n : stop(k) + f * (k === n - 1 ? .2 : .62) / n;
    links.forEach((l, i) => i === k ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'));
    if (still) { u = goal; place(); } else if (!raf) raf = requestAnimationFrame(fly);
  };
  const layout = () => {
    W = box.clientWidth; H = box.clientHeight; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    let d = ''; for (let i = 0; i <= 160; i++) { const p = at(i / 160); d += (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }
    base.setAttribute('d', d); done.setAttribute('d', d); len = done.getTotalLength(); done.style.strokeDasharray = len;
    items.forEach((li, i) => {
      const q = at(stop(i)), c = H / 2 + (q.y < H / 2 ? 15 : -15);
      li.style.left = q.x + 'px'; li.style.top = c + 'px';
      links[i].style.setProperty('--dot', (q.y - c + links[i].offsetHeight / 2 - 4.5) + 'px');
    });
    place(); move();
  };
  let busy = 0;
  addEventListener('scroll', () => { if (!busy) busy = requestAnimationFrame(() => { busy = 0; move(); }); }, { passive: true });
  const roNav = new ResizeObserver(layout); roNav.observe(document.body); roNav.observe(box); document.fonts?.ready.then(layout);

  const named = () => { const h = location.hash.slice(1); return views[h] ? h : 'home'; };
  const show = (name, focus) => {
    page = name; Object.entries(views).forEach(([k, v]) => v.classList.toggle('on', k === name));
    document.title = (views[name].dataset.title ? views[name].dataset.title + ', ' : '') + 'Bhavishyaa Vignesh';
    scrollTo({ top: 0, behavior: 'instant' }); move();
    if (focus) { const h = $('h1,h2', views[name]); h.tabIndex = -1; h.focus({ preventScroll: true }); }
  };
  let t1 = 0, t2 = 0;
  addEventListener('hashchange', () => {
    const to = named(); if (to === page) { scrollTo({ top: 0 }); return; }
    if (still) { show(to, true); return; }
    clearTimeout(t1); clearTimeout(t2); wipe.classList.add('go'); wipe.offsetWidth; wipe.classList.add('full');
    t1 = setTimeout(() => { show(named(), true); wipe.classList.remove('full'); t2 = setTimeout(() => wipe.classList.remove('go'), 320); }, 320);
  });
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash && named() === page) { e.preventDefault(); scrollTo({ top: 0 }); } });
  show(named(), false);

  const toggle = open => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu'; document.body.style.overflow = open ? 'hidden' : ''; if (!open) layout(); };
  btn.onclick = () => toggle(!nav.classList.contains('open'));
  nav.addEventListener('click', e => { if (e.target.closest('a') && nav.classList.contains('open')) toggle(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); btn.focus(); } });
}

/* ---------- Geostationary ring: workers hold still, abandoned ones drift ---------- */
{
  const c = $('#geo'), x = c.getContext('2d'); let W = 0, H = 0, t = 0;
  const live = Array.from({ length: 46 }, (_, i) => -1.02 + i * 2.04 / 45 + Math.sin(i * 7.3) * .012);
  const lost = [[-.62, .16, .21, 0], [-.18, .24, .13, 2], [.3, .2, .17, 4], [.68, .13, .24, 1], [.05, .1, .29, 5]];
  const grave = Array.from({ length: 13 }, (_, i) => [-1 + i * .165 + Math.sin(i * 5) * .04, .015 + .006 * Math.sin(i * 3)]);
  const draw = () => {
    if (!W) return; const m = W < 950, R = W * (m ? .94 : .8), cx = W / 2, top = H * (m ? .3 : .3), cy = top + R, R2 = R + H * (m ? .13 : .14);
    const pt = (a, r) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r], ring = (r, col, w, dash) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); };
    x.clearRect(0, 0, W, H);
    const er = R * (m ? .56 : .7), g = x.createLinearGradient(0, cy - er, 0, cy - er + H * .5); g.addColorStop(0, '#e30a17'); g.addColorStop(1, '#5a0611'); x.beginPath(); x.arc(cx, cy, er, 0, 7); x.fillStyle = g; x.fill();
    ring(R, '#5a4b4c', 1.5); ring(R2, '#5a4b4c', 1, [2, 8]);
    grave.forEach(([a, s]) => { const [px, py] = pt(a + t * s, R2); x.fillStyle = '#857b7a'; x.fillRect(px - 3, py - 3, 6, 6); });
    const s = m ? .8 : 1.15;
    live.forEach(a => { const [px, py] = pt(a, R); x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = '#fff'; x.fillRect(-3 * s, -3 * s, 6 * s, 6 * s); x.fillRect(-11 * s, -2 * s, 6.5 * s, 4 * s); x.fillRect(4.5 * s, -2 * s, 6.5 * s, 4 * s); x.restore(); });
    lost.forEach(([a, amp, w, ph]) => {
      const pos = q => a + amp * Math.sin(q * w + ph); x.beginPath(); for (let i = 0; i <= 40; i++) { const [px, py] = pt(pos(t - i * .14), R); x[i ? 'lineTo' : 'moveTo'](px, py); } x.strokeStyle = '#ff3b45'; x.lineWidth = 5 * s; x.stroke();
      const [px, py] = pt(pos(t), R); x.save(); x.translate(px, py); x.rotate(t * .9 + ph); x.fillStyle = '#ff3b45'; x.fillRect(-6 * s, -6 * s, 12 * s, 12 * s); x.fillRect(-21 * s, -4 * s, 12 * s, 8 * s); x.fillRect(9 * s, -4 * s, 12 * s, 8 * s); x.restore();
    });
    x.font = `${m ? 15 : 18}px News, Georgia, serif`; x.textAlign = 'center'; const [, gy] = pt(0, R2);
    x.fillStyle = '#b5adac'; x.fillText('Graveyard orbit, where retired satellites should go', cx, gy - 12);
    x.fillStyle = '#fff'; x.fillText(m ? 'White holds its slot. Red was abandoned.' : 'Working satellites hold their slot. Abandoned ones, in red, drift.', cx, top + (m ? W * .1 + 18 : 50));
  };
  const size = () => { const r = c.getBoundingClientRect(); if (!r.width) return; const k = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; c.width = W * k; c.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); draw(); };
  const roGeo = new ResizeObserver(size); roGeo.observe(c); document.fonts?.ready.then(draw);
  if (!still) whileVisible(c, dt => { t += dt / 1000; draw(); });
}

/* ---------- Slow drift on three images ---------- */
if (!still) {
  const drift = [[$('.hero-pic img'), .07, 0], [$('.probe'), -.12, 3], [$('.mars-pic img'), .06, 0]];
  let q = 0;
  const go = () => { q = 0; drift.forEach(([el, k, r]) => { const b = el.parentElement.getBoundingClientRect(); if (b.bottom < -200 || b.top > innerHeight + 200) return; const t = -b.top; el.style.transform = `translateY(${k > 0 ? -Math.max(0, t) * k : t * k}px) rotate(${r * t / 700}deg)`; }); };
  addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(go); }, { passive: true }); go();
}

/* ---------- Silent clips play only on screen ---------- */
$$('video').forEach(v => {
  if (still) { v.controls = true; return; }
  new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => { v.controls = true; }) : v.pause(), { threshold: .2 }).observe(v);
  v.addEventListener('click', () => v.paused ? v.play() : v.pause());
});

/* ---------- Edge vs ground: numbers from the paper, fire drawn here ---------- */
{
  const S = [
    { k: 'One ignition', t: [9, 10], e: [1, 1], a: [30600, 8500], cut: 72, f: [.50, .81], seeds: 1, extra: 0, wind: 1, patch: 0 },
    { k: 'Patchy land, light wind', t: [8, 8], e: [5, 6], a: [60800, 29200], cut: 52, f: [.53, .51], seeds: 1, extra: 5, wind: .1, patch: 1 },
    { k: 'Three ignitions', t: [9, 10], e: [1, 2], a: [5105700, 34700], cut: 99, f: [.44, .65], seeds: 3, extra: 6, wind: 1.2, patch: 0 },
    { k: 'Four ignitions, shifting wind', t: [9, 10], e: [3, 4], a: [808700, 469600], cut: 42, f: [.45, .53], seeds: 4, extra: 6, wind: .7, patch: 1, shift: 1 }
  ];
  const mid = r => (r[0] + r[1]) / 2, hrs = r => r[0] === r[1] ? r[0] + (r[0] === 1 ? ' hour' : ' hours') : `${r[0]} to ${r[1]} hours`, num = v => v.toLocaleString('en-US');
  const tabs = $('.tabs'), bars = $('#bars'), W = 150, H = 96, END = 13;
  const views = [[$('#fireT'), $('#stT')], [$('#fireE'), $('#stE')]].map(([c, s]) => ({ c, s, x: c.getContext('2d'), im: c.getContext('2d').createImageData(W, H) }));
  let cur = 2, sims = [], clock = 0;
  const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const make = (s, seed, stop) => {
    const r = rng(seed), veg = new Float32Array(W * H), st = new Uint8Array(W * H), blobs = [];
    if (s.patch) for (let i = 0; i < 26; i++) blobs.push([r() * W, r() * H, 9 + r() * 15, .55 + r() * .5]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = s.patch ? .3 : .95; blobs.forEach(b => { if ((x - b[0]) ** 2 + (y - b[1]) ** 2 < b[2] ** 2) v = Math.max(v, b[3]); });
      veg[y * W + x] = v * (.72 + r() * .4);
    }
    const seeds = []; for (let i = 0; i < s.seeds; i++) seeds.push(s.patch && blobs[i] ? [blobs[i][0], blobs[i][1]] : [W * (.22 + .28 * i + (s.seeds === 1 ? .1 : 0)), H * (.34 + .26 * ((i * 2) % 3) / 2 + .1 * r())]);
    seeds.forEach(([x, y]) => { st[clamp(y | 0, 1, H - 2) * W + clamp(x | 0, 1, W - 2)] = 1; });
    const later = Array.from({ length: s.extra }, () => [1.5 + r() * 9, (2 + r() * (H - 4) | 0) * W + (2 + r() * (W - 4) | 0)]);
    return { r, veg, st, age: new Uint8Array(W * H), stop, later, s };
  };
  const step = (m, t) => {
    const { r, veg, st, age, s } = m, hit = t > m.stop, ang = s.shift ? t * .9 : .35, wx = Math.cos(ang) * s.wind, wy = Math.sin(ang) * s.wind, born = [];
    m.later = m.later.filter(([when, i]) => { if (t < when) return true; if (!hit && !st[i]) st[i] = 1; return false; });
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (st[i] !== 1) continue;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
        const j = i + dy * W + dx; if (st[j]) continue;
        const p = .062 * veg[j] * Math.exp(.75 * (dx * wx + dy * wy)) * (hit ? .12 : 1);
        if (r() < p) born.push(j);
      }
      if (++age[i] > (hit ? 5 : 13) && r() < .3) st[i] = 2;
    }
    born.forEach(j => { st[j] = 1; });
  };
  const paint = (v, m) => {
    const d = v.im.data;
    for (let i = 0; i < W * H; i++) {
      const o = i * 4, k = m.st[i], g = 14 + m.veg[i] * 40;
      if (k === 1) { const h = Math.random(); d[o] = 255; d[o + 1] = 40 + h * 170; d[o + 2] = 20 + h * 70; }
      else if (k === 2) { d[o] = 122; d[o + 1] = 8; d[o + 2] = 20; } else { d[o] = g; d[o + 1] = g * .93; d[o + 2] = g * .93; }
      d[o + 3] = 255;
    }
    v.x.putImageData(v.im, 0, 0);
  };
  const say = t => views.forEach((v, i) => { const m = sims[i]; v.s.textContent = t > m.stop ? `Crews alerted at hour ${m.stop.toFixed(m.stop % 1 ? 1 : 0)}` : `Hour ${Math.floor(t)}, no alert yet`; });
  const run = () => {
    const s = S[cur], seed = 77 + cur * 13 ; sims = [make(s, seed, mid(s.t)), make(s, seed, mid(s.e))]; clock = 0;
    if (still) { for (; clock < END; clock += .1) sims.forEach(m => step(m, clock)); }
    views.forEach((v, i) => paint(v, sims[i])); say(clock);
  };
  const row = (cls, w, label) => `<dd class="${cls}"><i style="--w:${Math.max(.4, w)}"></i><span>${label}</span></dd>`;
  const pick = i => {
    cur = i; const s = S[i], edge = s.f[1] > s.f[0];
    $$('button', tabs).forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    bars.innerHTML = `<div><dt>Time from detection to action</dt>${row('', mid(s.t) * 10, 'Ground, ' + hrs(s.t))}${row('e', mid(s.e) * 10, 'Orbit, ' + hrs(s.e))}</div>
      <div><dt>Final burned area</dt>${row('', 100, 'Ground, ' + num(s.a[0]) + ' ha')}${row('e', s.a[1] / s.a[0] * 100, 'Orbit, ' + num(s.a[1]) + ' ha')}</div>`;
    $('#verdict').textContent = edge ? `Orbit wins this one: ${s.cut}% less land burned, and an overall score of ${s.f[1].toFixed(2)} against ${s.f[0].toFixed(2)}.`
      : `Ground processing edges this one, ${s.f[0].toFixed(2)} to ${s.f[1].toFixed(2)}. The fire is slow and its sharper maps count for more. Orbit won the other three.`;
    run();
  };
  tabs.innerHTML = S.map(s => `<button type="button">${s.k}</button>`).join('');
  $$('button', tabs).forEach((b, i) => { b.onclick = () => pick(i); }); $('#again').onclick = run;
  let acc = 0;
  pick(2);
  if (!still) whileVisible($('.fires'), dt => {
    if (clock >= END) return; acc += dt;
    while (acc > 62) { acc -= 62; clock += .1; sims.forEach(m => step(m, clock)); views.forEach((v, i) => paint(v, sims[i])); say(clock); }
  });
}

/* ---------- Watchtower's seven stages ---------- */
{
  const T = [['Fusion', 'Combines the satellite hotspots, and a photo if you add one, into one picture.'], ['Orchestrate', 'Breaks the event into the questions a responder needs answered.'], ['Weather', 'Reads the wind and humidity, and what they mean for spread.'], ['Risk', 'Judges how severe it is and how fast it could get worse.'], ['Jurisdiction', 'Works out who is probably responsible, and says to check.'], ['Plan', 'Drafts a response plan for a person to review.'], ['Brief', 'Writes the 20-second version for a duty officer.']];
  const box = $('#relay'), ol = $('ol', box), out = $('.relay-say', box); let i = 0, t = 0, held = still;
  ol.innerHTML = T.map(x => `<li><button type="button">${x[0]}</button></li>`).join('');
  const bs = $$('button', ol), set = k => { i = k; bs.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); out.textContent = T[k][1]; };
  bs.forEach((b, k) => { b.onclick = () => { held = true; set(k); }; b.onmouseenter = () => { held = true; set(k); }; });
  out.setAttribute('aria-live', 'off'); set(0);
  whileVisible(box, dt => { if (!held && (t += dt) > 2600) { t = 0; set((i + 1) % T.length); } });
}

/* ---------- Tasty Toolbox ---------- */
{
  const D = { Vegetarian: 'm', Vegan: 'mda', 'No nuts': 'n', 'No gluten': 'g', 'No dairy': 'd' };
  const I = [['tomatoes', ''], ['paneer', 'd'], ['basmati rice', ''], ['cashews', 'n'], ['chicken thighs', 'm'], ['coconut milk', ''], ['eggs', 'a'], ['naan', 'gd'], ['chickpeas', ''], ['honey', 'a'], ['almond butter', 'n'], ['soba', 'g'], ['spinach', ''], ['yogurt', 'd'], ['prawns', 'm'], ['mangoes', '']];
  const box = $('#diets'), pan = $('#pantry');
  box.insertAdjacentHTML('beforeend', Object.keys(D).map((d, i) => `<label for="diet${i}"><input type="checkbox" id="diet${i}" value="${d}"${i === 1 || i === 2 ? ' checked' : ''}>${d}</label>`).join(''));
  pan.innerHTML = I.map(x => `<span>${x[0]}</span>`).join(' ');
  const sp = $$('span', pan), upd = () => {
    const bad = $$('input:checked', box).map(c => D[c.value]).join(''); let n = 0;
    I.forEach((x, i) => { const no = [...x[1]].some(c => bad.includes(c)); sp[i].classList.toggle('no', no); n += !no; });
    $('#pantrySay').textContent = n === I.length ? 'Everything in the pantry is fair game.' : `${n} of ${I.length} ingredients still work for everyone.`;
  };
  box.addEventListener('change', upd); upd();
}

/* ---------- Project menus with a preview ---------- */
$$('.bench').forEach(list => {
  const li = $$('li', list), open = k => li.forEach((l, i) => { l.classList.toggle('on', i === k); const b = $('button', l); if (b) b.setAttribute('aria-expanded', i === k); });
  li.forEach((l, i) => {
    const b = $('a,button', l); if (b.tagName === 'BUTTON') b.onclick = () => open(i);
    b.onfocus = () => { if (b.matches(':focus-visible')) open(i); }; b.onmouseenter = () => { if (innerWidth > 900) open(i); };
  });
  open(0);
});

/* ---------- Rover: bicycle model, pure pursuit, and a path that bends around the sand ---------- */
{
  const c = $('#rover'), x = c.getContext('2d'); let W = 1, H = 1, k = 1;
  const sand = { x: .52, y: .5, r: .15 }, rov = { x: .02, y: .5, a: 0, d: 0 }; let trail = [], path = [];
  const wave = u => .5 + Math.sin(u * 7.2) * .15;
  const asp = () => H / W;
  const plan = () => {
    path = []; const R = sand.r * 1.32, sy = sand.y * asp(), side = wave(sand.x) * asp() >= sy ? 1 : -1;
    for (let i = 0; i <= 140; i++) {
      const u = i / 140 * 1.1 - .03; let y = wave(u) * asp(); const dx = u - sand.x;
      const w = Math.exp(-((dx / (R * 1.05)) ** 4));
      const edge = sy + side * R * Math.sqrt(Math.max(0, 1 - Math.min(1, (dx / (R * 1.25)) ** 2)));
      if (side > 0) y = y + Math.max(0, edge + .02 - y) * w; else y = y - Math.max(0, y - edge + .02) * w;
      path.push([u, clamp(y, .03, asp() - .03)]);
    }
    for (let n = 0; n < 10; n++) for (let i = 1; i < path.length - 1; i++) path[i][1] = (path[i - 1][1] + path[i][1] + path[i + 1][1]) / 3;
  };
  const reset = () => { rov.x = path[2][0]; rov.y = path[2][1]; rov.a = 0; trail = []; };
  const size = () => { const r = c.getBoundingClientRect(); if (!r.width) return; const first = !path.length; k = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; c.width = W * k; c.height = H * k; plan(); if (first) { reset(); if (still) finish(); else for (let i = 0; i < 90; i++) drive(33); } draw(); };
  let aim = [0, 0];
  const drive = dt => {
    const L = .03, look = .06, v = .115 * dt / 1000;
    let best = 0, bd = 9; path.forEach((p, i) => { const d = (p[0] - rov.x) ** 2 + (p[1] - rov.y) ** 2; if (d < bd) { bd = d; best = i; } });
    let j = best; while (j < path.length - 1 && Math.hypot(path[j][0] - rov.x, path[j][1] - rov.y) < look) j++;
    aim = path[j]; const al = Math.atan2(aim[1] - rov.y, aim[0] - rov.x) - rov.a;
    rov.d = clamp(Math.atan2(2 * L * Math.sin(al), look), -.7, .7);
    rov.x += v * Math.cos(rov.a); rov.y += v * Math.sin(rov.a); rov.a += v / L * Math.tan(rov.d);
    trail.push([rov.x, rov.y]); if (rov.x > 1.03) reset();
  };
  const line = (pts, st, w, dash = []) => { x.beginPath(); pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * W, p[1] * W)); x.strokeStyle = st; x.lineWidth = w; x.setLineDash(dash); x.stroke(); x.setLineDash([]); };
  const hill = (u, v) => Math.sin(u * 5 + 1) * Math.cos(v * 6) + .6 * Math.sin(u * 11 - v * 7) + .3 * Math.cos(v * 17 + u * 4);
  const draw = () => {
    x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#5a0611'; x.fillRect(0, 0, W, H);
    /* ground texture: ridge lines displaced by a small height field */
    x.lineWidth = 1; for (let r = 0; r < 34; r++) { x.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, v = (r + .5) / 34; x[i ? 'lineTo' : 'moveTo'](u * W, v * H - hill(u, v) * H * .022); } x.strokeStyle = r % 4 ? '#7a1420' : '#96202d'; x.stroke(); }
    /* soft sand */
    const sx = sand.x * W, sy = sand.y * H, sr = sand.r * W; x.save(); x.beginPath(); x.arc(sx, sy, sr, 0, 7); x.fillStyle = '#e30a17'; x.fill(); x.clip();
    x.strokeStyle = '#ff6a62'; x.lineWidth = 2; for (let r = -8; r < 9; r++) { x.beginPath(); for (let i = 0; i <= 24; i++) { const u = sx - sr + i / 24 * sr * 2; x[i ? 'lineTo' : 'moveTo'](u, sy + r * sr / 7 + Math.sin(i * .8 + r) * sr * .035); } x.stroke(); } x.restore();
    x.fillStyle = '#fff'; x.font = `900 ${Math.max(20, W * .03)}px "Sofia XC","Arial Narrow",sans-serif`; x.textAlign = 'center'; x.fillText('Soft sand', sx, sy + 8);
    if (document.activeElement === c) { x.beginPath(); x.arc(sx, sy, sr + 6, 0, 7); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); }
    line(path, 'rgba(255,255,255,.75)', 1.5, [3, 7]); if (trail.length > 1) line(trail, '#fff', Math.max(3, W * .006));
    line([[rov.x, rov.y], aim], 'rgba(255,255,255,.45)', 1);
    x.save(); x.translate(rov.x * W, rov.y * W); x.rotate(rov.a); const s = W * .034; x.fillStyle = '#000';
    [[-.62, 0], [0, 0], [.62, rov.d]].forEach(([wx, st]) => [-.62, .62].forEach(wy => { x.save(); x.translate(wx * s, wy * s); x.rotate(st); x.fillRect(-.22 * s, -.13 * s, .44 * s, .26 * s); x.restore(); }));
    x.fillStyle = '#fff'; x.fillRect(-.72 * s, -.42 * s, 1.36 * s, .84 * s); x.fillStyle = '#000'; x.fillRect(-.6 * s, -.3 * s, .72 * s, .6 * s); x.fillStyle = '#e30a17'; x.fillRect(.32 * s, -.14 * s, .26 * s, .28 * s); x.restore();
  };
  let drag = false; const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const put = (u, v) => { sand.x = clamp(u, .24, .84); sand.y = clamp(v, .2, .8); plan(); if (still) finish(); draw(); };
  c.addEventListener('pointerdown', e => { const [u, v] = pos(e); if (Math.hypot(u - sand.x, (v - sand.y) * asp()) < sand.r * 1.2) { drag = true; c.setPointerCapture(e.pointerId); c.classList.add('held'); c.style.touchAction = 'none'; } });
  c.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  c.addEventListener('pointermove', e => { if (drag) put(...pos(e)); });
  ['pointerup', 'pointercancel'].forEach(t => c.addEventListener(t, () => { drag = false; c.classList.remove('held'); c.style.touchAction = ''; }));
  c.addEventListener('keydown', e => { const m = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, -.04], ArrowDown: [0, .04] }[e.key]; if (m) { e.preventDefault(); put(sand.x + m[0], sand.y + m[1]); } });
  c.addEventListener('focus', draw); c.addEventListener('blur', draw);
  const finish = () => { reset(); for (let i = 0; i < 260 && rov.x < .97; i++) drive(33); };
  const roRover = new ResizeObserver(size); roRover.observe(c); document.fonts?.ready.then(() => { if (path.length) draw(); });
  if (!still) whileVisible(c, dt => { if (path.length) { drive(dt); draw(); } });
}

/* ---------- PeaceMaker: a view that settles ---------- */
{
  const c = $('#calm'), x = c.getContext('2d'), P = ['Home', 'Forest', 'Ocean'], box = $('.places'); let W = 1, H = 1, on = 0, stress = 1, fade = 1, was = 0, t = 0;
  box.innerHTML = P.map(p => `<button type="button">${p}</button>`).join(''); const bs = $$('button', box);
  const set = i => { was = on; on = i; fade = still ? 1 : 0; stress = still ? .06 : 1; bs.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); if (still) draw(); };
  bs.forEach((b, i) => { b.onclick = () => set(i); });
  const ridge = (y, a, f, o, col) => { x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 80; i++) x.lineTo(i / 80 * W, y * H - (Math.sin(i / 80 * f + o) + Math.sin(i / 80 * f * 2.3 + o * 2) * .4) * a * H); x.lineTo(W, H); x.fillStyle = col; x.fill(); };
  const sky = (a, b) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  const sun = (u, v, r, col) => { x.beginPath(); x.arc(u * W, v * H, r * H, 0, 7); x.fillStyle = col; x.fill(); };
  const pine = (u, base, h, col) => { x.fillStyle = col; const X = u * W, B = base * H, S = h * H; x.fillRect(X - S * .02, B - S * .1, S * .04, S * .12); for (let i = 0; i < 4; i++) { const y = B - S * .08 - i * S * .2, w = S * (.21 - i * .042); x.beginPath(); x.moveTo(X - w, y); x.quadraticCurveTo(X - w * .2, y - S * .1, X, y - S * .34); x.quadraticCurveTo(X + w * .2, y - S * .1, X + w, y); x.fill(); } };
  const scene = [
    () => { /* a lit window at dusk */ sky('#2a0309', '#b5121f'); sun(.78, .3, .1, '#ffd9cf'); ridge(.74, .03, 7, 1, '#4a0610'); const w = Math.min(W * .4, H * .95), X = W * .3 - w / 2, Y = H * .44, h = H * .42; x.fillStyle = '#17060a'; x.fillRect(X, Y, w, h); x.beginPath(); x.moveTo(X - w * .08, Y); x.lineTo(X + w / 2, Y - h * .55); x.lineTo(X + w * 1.08, Y); x.fill(); x.fillRect(X + w * .74, Y - h * .5, w * .09, h * .4);
      [[.12, .22], [.58, .22]].forEach(([a, b]) => { x.fillStyle = '#ffe9dc'; x.fillRect(X + w * a, Y + h * b, w * .28, h * .32); x.fillStyle = '#17060a'; x.fillRect(X + w * (a + .135), Y + h * b, w * .012, h * .32); x.fillRect(X + w * a, Y + h * (b + .15), w * .28, h * .012); }); x.fillStyle = '#e30a17'; x.fillRect(X + w * .435, Y + h * .4, w * .12, h * .6); ridge(.88, .012, 9, 0, '#0c0204'); },
    () => { sky('#3d050d', '#ff7a6b'); sun(.62, .42, .17, '#fff0ea'); ridge(.6, .05, 6, 2, '#c4222e'); for (let i = 0; i < 22; i++) pine((i + .5) / 22 + Math.sin(i * 9) * .012, .72, .34 + .1 * Math.sin(i * 4), '#8d1220'); ridge(.74, .02, 5, 1, '#8d1220'); for (let i = 0; i < 9; i++) pine((i + .2) / 8 + Math.sin(i * 5) * .03, .98, .72 + .16 * Math.sin(i * 3 + 1), '#1c0408'); ridge(.95, .015, 5, 0, '#1c0408'); },
    () => { sky('#5a0611', '#ffb3a6'); sun(.5, .5, .2, '#fff3ee'); x.fillStyle = '#d8323b'; x.fillRect(0, H * .52, W, H); for (let r = 0; r < 9; r++) { const y = H * (.54 + r * r * .0065 + r * .012), a = 1.5 + r * 1.4; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 70; i++) x.lineTo(i / 70 * W, y + Math.sin(i * (.9 - r * .06) + t * (.6 + r * .08) + r * 2) * a); x.lineTo(W, H); x.fillStyle = `rgb(${200 - r * 20},${34 - r * 3},${44 - r * 3})`; x.fill(); } x.fillStyle = 'rgba(255,240,234,.75)'; for (let r = 0; r < 9; r++) { const w = H * (.17 - r * .012); x.fillRect(W / 2 - w + Math.sin(t + r) * 6, H * (.55 + r * .035), w * 2, 2); } }
  ];
  const draw = () => {
    x.save(); scene[fade < 1 ? was : on](); if (fade < 1) { const n = 12, w = W / n; x.beginPath(); for (let i = 0; i < n; i++) x.rect(i * w, 0, w * fade + .5, H); x.clip(); scene[on](); } x.restore();
    const y0 = H * .15; x.beginPath(); for (let i = 0; i <= 260; i++) { const u = i / 260, q = Math.sin(u * 14 + t * 1.6) * .35 + stress * (Math.sin(u * 97 + t * 13) * .7 + Math.sin(u * 171 - t * 21) * .6 + Math.sin(u * 43 + t * 7) * .5); x[i ? 'lineTo' : 'moveTo'](W * (.14 + u * .72), y0 + q * H * .05); } x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.stroke();
  };
  const size = () => { const r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (!r.width) return; W = r.width; H = r.height; c.width = W * k; c.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); draw(); };
  const roCalm = new ResizeObserver(size); roCalm.observe(c); set(1); size();
  if (!still) whileVisible(c, dt => { t += dt / 1000; fade = Math.min(1, fade + dt / 900); stress += (.03 - stress) * dt / 1700; draw(); });
}
}

/* ---------- About: clear the smoke, see the sky ---------- */
(() => {
  const c = document.getElementById('smoke'); if (!c) return;
  const x = c.getContext('2d'), fog = document.createElement('canvas'), f = fog.getContext('2d'), sky = document.createElement('canvas'), k = sky.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, on = false, raf = 0, last = null, wander = 0, touched = 0;
  const amber = a => { const g = f.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#e8821a'); g.addColorStop(.42, '#c23a0d'); g.addColorStop(1, '#3d0705'); f.globalAlpha = a; f.fillStyle = g; f.fillRect(0, 0, W, H); f.globalAlpha = 1; };
  const size = () => {
    const r = c.getBoundingClientRect(); if (!r.width) return;
    W = Math.round(r.width / 1.5); H = Math.round(r.height / 1.5);
    [c, fog, sky].forEach(e => { e.width = W; e.height = H; });
    k.fillStyle = '#000'; k.fillRect(0, 0, W, H);
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < W * H / 900; i++) { const b = rnd(); k.fillStyle = `rgba(255,255,255,${.25 + b * .75})`; const z = b > .97 ? 2.2 : b > .8 ? 1.4 : .9; k.fillRect(rnd() * W, rnd() * H, z, z); }
    amber(1); if (still) { wipe(W * .72, H * .3, H * .34, 1); }
    draw();
  };
  const wipe = (px, py, r, a) => { const g = f.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); f.globalCompositeOperation = 'destination-out'; f.fillStyle = g; f.fillRect(px - r, py - r, r * 2, r * 2); f.globalCompositeOperation = 'source-over'; };
  const draw = () => { x.drawImage(sky, 0, 0); x.drawImage(fog, 0, 0); };
  const tick = t => {
    if (!on) return;
    if (t - touched > 2500) { wander += .008; wipe(W * (.62 + .26 * Math.cos(wander)), H * (.3 + .16 * Math.sin(wander * 1.7)), Math.min(W, H) * .22, .09); }
    amber(.006); draw(); raf = requestAnimationFrame(tick);
  };
  const move = e => {
    if (!W || still) return; const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H, R = Math.min(W, H) * .2;
    const n = last ? Math.min(12, Math.ceil(Math.hypot(px - last[0], py - last[1]) / (R * .3))) || 1 : 1;
    for (let i = 1; i <= n; i++) wipe(last ? last[0] + (px - last[0]) * i / n : px, last ? last[1] + (py - last[1]) * i / n : py, R, .32);
    last = [px, py]; touched = performance.now();
  };
  c.parentElement.addEventListener('pointermove', move); c.parentElement.addEventListener('pointerleave', () => { last = null; });
  new ResizeObserver(size).observe(c);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); on = e.isIntersecting && !still; if (on) raf = requestAnimationFrame(tick); }).observe(c);
})();
