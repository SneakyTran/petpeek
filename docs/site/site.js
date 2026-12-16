// Desktop cats landing page. Renders the real pet art from assets.js / species.js as paper stickers,
// makes their eyes follow the pointer, blinks them, and lets you hop the hero kittens.
(() => {
  'use strict';
  const A = window.ASSETS;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // tiny seeded random so torn edges look the same on every visit
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---------- paper edges ----------
  $$('.tear').forEach((svg, i) => {
    const r = rng(11 + i * 7), W = 1440, H = 24;
    let d = `M0 ${H}L0 ${(9 + r() * 6).toFixed(1)}`;
    for (let x = 0; x < W;) {
      x = Math.min(W, x + 3 + r() * 11);
      const y = 7 + r() * 7 + Math.sin(x / 70 + i) * 2.5 + (r() < 0.06 ? -4 : 0);
      d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.innerHTML = `<path d="${d}L${W} ${H}Z" fill="currentColor"/>`;
  });

  // deckled edges: a jittered polygon in px along every side of the paper
  function deckle(el, seed, amp = 2.6) {
    const r = rng(seed), N = 26, j = () => (r() * amp).toFixed(1), p = (i) => (i / N * 100).toFixed(2);
    const pts = [];
    for (let i = 0; i < N; i++) pts.push(`${p(i)}% ${j()}px`);
    for (let i = 0; i < N; i++) pts.push(`calc(100% - ${j()}px) ${p(i)}%`);
    for (let i = 0; i < N; i++) pts.push(`${(100 - p(i)).toFixed(2)}% calc(100% - ${j()}px)`);
    for (let i = 0; i < N; i++) pts.push(`${j()}px ${(100 - p(i)).toFixed(2)}%`);
    el.style.clipPath = `polygon(${pts.join(',')})`;
  }
  $$('.paper').forEach((el, i) => deckle(el, 101 + i * 13, el.classList.contains('screen') ? 3.2 : 2.6));

  if (!A || !A.sets || !A.sets.length) return; // art failed to load: the page still reads fine

  // ---------- data helpers (work with whatever sets species.js defines) ----------
  const sets = A.sets;
  for (const s of sets) s.species = s.species || 'cat';
  const speciesList = (A.species && A.species.length ? A.species : [{ id: 'cat', name: 'Cat' }])
    .filter((sp) => sets.some((s) => s.species === sp.id));
  const setsOf = (sp) => sets.filter((s) => s.species === sp);
  const pick = (id, sp) => sets.find((s) => s.id === id) || (sp && setsOf(sp)[0]) || sets[0];
  $$('[data-count-sets]').forEach((el) => { if (sets.length >= 14) el.textContent = sets.length; });

  // ---------- pet rig ----------
  const RIG = {
    big: { vb: '0 0 120 150', ar: 1.25, eye: [60, 62], vh: 150, reach: [9.5, 14.5], open: -40, shut: 52 },
    small: { vb: '0 0 120 100', ar: 100 / 120, eye: [60, 58], vh: 100, reach: [9, 9], open: -40, shut: 41 },
  };
  let uid = 0;
  const pets = [];
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => es.forEach((e) => { e.target._pet.visible = e.isIntersecting; }), { rootMargin: '80px' })
    : null;

  function makePet(parent, set, kind, w, style = '', cls = '') {
    const id = 'eye' + (++uid) + '-' + kind;
    const inner = kind === 'big' ? A.body(set) + A.bigHead(set, id) : A.smallHead(set, id);
    const el = document.createElement('div');
    el.className = ('pet ' + cls).trim();
    el.style.cssText = `width:${w}px;height:${(w * RIG[kind].ar).toFixed(1)}px;${style}`;
    el.innerHTML = `<div class="sq"><svg viewBox="${RIG[kind].vb}" aria-hidden="true" focusable="false"><g filter="url(#sticker)">${inner}</g></svg></div>`;
    parent.append(el);
    const now = performance.now();
    const p = {
      el, kind, set, w, sq: el.firstChild, svg: $('svg', el), pl: $('.pl', el), pr: $('.pr', el), lid: $('.lid', el),
      eyes: $('.eyes', el), dz: $('.dz', el), tx: 0, ty: 0, lidY: RIG[kind].open, squint: 0,
      blinkAt: now + 800 + Math.random() * 4000, blinkT: -1, visible: true,
    };
    el._pet = p;
    pets.push(p);
    if (io) io.observe(el);
    return p;
  }

  // pointer → eyes; blinking. One rAF loop for every pet on the page.
  let mx = innerWidth * 0.62, my = innerHeight * 0.35;
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  addEventListener('pointerdown', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });

  function frame(t) {
    for (const p of pets) {
      if (!p.visible || !p.pl) continue;
      const g = RIG[p.kind], r = p.svg.getBoundingClientRect();
      if (!r.width) continue;
      const ex = r.left + g.eye[0] / 120 * r.width, ey = r.top + g.eye[1] / g.vh * r.height;
      const dx = mx - ex, dy = my - ey, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / Math.max(90, r.width * 1.4));
      const tx = dx / d * f * g.reach[0], ty = dy / d * f * g.reach[1];
      if (Math.abs(tx - p.tx) > 0.02 || Math.abs(ty - p.ty) > 0.02) {
        p.tx += (tx - p.tx) * 0.22; p.ty += (ty - p.ty) * 0.22;
        const tr = `translate(${p.tx.toFixed(2)} ${p.ty.toFixed(2)})`;
        p.pl.setAttribute('transform', tr); p.pr.setAttribute('transform', tr);
      }
      if (t > p.blinkAt) {
        p.blinkT = t;
        p.blinkAt = t + (Math.random() < 0.2 ? 260 : 2200 + Math.random() * 4800); // sometimes a double blink
      }
      let a = 0;
      if (p.blinkT >= 0) { const k = (t - p.blinkT) / 170; if (k < 1) a = Math.sin(Math.PI * k); else p.blinkT = -1; }
      a = Math.max(a, p.squint);
      const ly = g.open + (g.shut - g.open) * a;
      if (Math.abs(ly - p.lidY) > 0.05 && p.lid) { p.lidY = ly; p.lid.setAttribute('cy', ly.toFixed(1)); }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- props ----------
  function makeProp(parent, kind, x, floor, scale) {
    const d = A.props && A.props[kind];
    if (!d) return null;
    const w = d.vw * scale, h = d.vh * scale, top = floor - h;
    const el = document.createElement('div');
    el.className = 'prop';
    el.style.cssText = `left:${x}px;top:${top}px;width:${w}px;height:${h}px`;
    el.innerHTML = `<svg viewBox="0 0 ${d.vw} ${d.vh}" aria-hidden="true" focusable="false"><g filter="url(#sticker)">${d.svg}</g></svg>`;
    parent.append(el);
    const pl = (d.plats && d.plats[0]) || [0, 0, d.vw];
    return { el, x, top, w, h, surface: top + pl[0] * scale, cx: x + (pl[1] + pl[2]) / 2 * scale };
  }

  const SPARK = (x, y, delay) => `<svg class="spark" style="left:${x}px;top:${y}px;animation-delay:${delay}s" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1L12 8L19 10L12 12L10 19L8 12L1 10L8 8Z" fill="#F5C542" stroke="#9A7400" stroke-width="1"/></svg>`;

  // ---------- hero scene (720 x 460 scene units, scaled to fit) ----------
  const scene = $('#scene'), screen = $('#screen');
  if (scene) {
    const K = 1.1, FK = K * 1.3, FLOOR = 420;
    const BW = 128 * K, KW = 64 * K;           // big / kitten svg widths (same ratios as the app)
    const kitTop = (surface) => surface - 52 * K; // kitten's feet line → svg top

    scene.insertAdjacentHTML('beforeend', `
      <svg class="layer wall" viewBox="0 0 720 460" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <g filter="url(#layer)">
          <circle cx="610" cy="78" r="40" fill="#F4C46A"/>
          <path d="M470 92q0-22 24-22q8-18 30-12q18-8 30 8q22 0 22 26z" fill="#FFFDF7"/>
          <path d="M210 60q0-18 20-18q8-14 26-8q16-4 22 10q18 2 18 16z" fill="#FFFDF7" opacity=".9"/>
          <path d="M0 250C90 196 170 214 250 236S420 170 520 190S660 150 720 176V460H0Z" fill="#A9C6B4"/>
          <path d="M0 300C120 262 200 290 300 280S470 232 560 262S680 250 720 258V460H0Z" fill="#88B092"/>
          <path d="M0 352C140 336 260 350 380 342S600 326 720 338V460H0Z" fill="#E9D6B5"/>
        </g>
      </svg>
      <div class="dicon" style="left:14px;top:14px"><i style="background:linear-gradient(#C9CED6,#9EA5B1)"></i><b>Recycle Bin</b></div>
      <div class="dicon" style="left:14px;top:88px"><i style="background:linear-gradient(135deg,#FCE39A 80%,#E8C66A 80%)"></i><b>todo.txt</b></div>
      <div class="dicon" style="left:14px;top:162px"><i style="background:linear-gradient(#7FB2D8,#3F7CAC)"></i><b>Photos</b></div>
      <div class="taskbar" aria-hidden="true">
        <i class="start"></i><i class="search"></i>
        <i style="background:#E8B04B"></i><i style="background:#3F7CAC"></i><i style="background:#5E9B3C"></i><i style="background:#D9473F"></i>
        <span class="tray"><svg viewBox="-4 4 128 100"><path d="M12 22L16 11L31 19Q60 15 89 19L104 11L108 22C116 34 116 70 108 84C100 96 80 98 60 98C40 98 20 96 12 84C4 70 4 34 12 22Z" fill="#1B1B20"/><circle cx="36" cy="58" r="20" fill="#ECEDE4"/><circle cx="84" cy="58" r="20" fill="#ECEDE4"/></svg>9:41</span>
      </div>`);

    const cab = makeProp(scene, 'cabinet', 24, FLOOR, FK);
    const table = makeProp(scene, 'table', 530, FLOOR, FK);

    const bigSet = pick('ginger', 'cat');
    const bx = 352, by = FLOOR - 158 * K;
    makePet(scene, bigSet, 'big', BW, `left:${bx}px;top:${by.toFixed(1)}px`);

    const kittens = [];
    const addKit = (set, x, y, label) => {
      const p = makePet(scene, set, 'small', KW, `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`, 'kit');
      p.x = x; p.y = y;
      p.el.tabIndex = 0;
      p.el.setAttribute('role', 'button');
      p.el.setAttribute('aria-label', `${label || set.name}: make it hop`);
      kittens.push(p);
      return p;
    };
    // the stack on the big cat's head, bottom to top (same maths as pet.js)
    const stack = [];
    ['snow', 'tabby', 'calico'].forEach((id, i) => {
      const s = pick(id, 'cat');
      stack.push(addKit(s, bx + 32 * K, by + 12 * K - (i + 1) * 44 * K - 8 * K, `${s.name} kitten on the stack`));
    });
    stack.forEach((p) => { p.stack = stack; });
    if (cab) addKit(pick('fox', 'fox'), cab.cx - KW / 2, kitTop(cab.surface), 'Fox on the cabinet');
    if (table) addKit(pick('siamese', 'cat'), table.cx - KW / 2, kitTop(table.surface), 'Siamese kitten on the table');
    addKit(pick('capybara', 'capybara'), 268, kitTop(FLOOR), 'Capybara on the floor');

    const fit = () => { scene.style.transform = `scale(${screen.clientWidth / 720})`; };
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(screen); else addEventListener('resize', fit);

    // hop: squash, stretch up, land, squash, settle. Kittens riding on top come along.
    const HOP = 680;
    function hop(p) {
      if (p.hopping) return;
      const riders = p.stack ? p.stack.slice(p.stack.indexOf(p) + 1) : [];
      const H = reduce ? -12 : -64;
      const body = [
        { transform: 'translateY(0) scale(1,1)' },
        { transform: 'translateY(0) scale(1.2,.78)', offset: 0.16, easing: 'cubic-bezier(.2,.75,.4,1)' },
        { transform: `translateY(${H}px) scale(.88,1.14)`, offset: 0.46, easing: 'cubic-bezier(.6,0,.85,.45)' },
        { transform: 'translateY(0) scale(.94,1.06)', offset: 0.72 },
        { transform: 'translateY(0) scale(1.16,.84)', offset: 0.82 },
        { transform: 'translateY(0) scale(1,1)' },
      ];
      const ride = (n) => [
        { transform: 'translateY(0)' },
        { transform: `translateY(${10 * n}px)`, offset: 0.16, easing: 'cubic-bezier(.2,.75,.4,1)' },
        { transform: `translateY(${H - 4 * n}px)`, offset: 0.48, easing: 'cubic-bezier(.6,0,.85,.45)' },
        { transform: `translateY(${7 * n}px)`, offset: 0.8 },
        { transform: 'translateY(0)' },
      ];
      const all = [p, ...riders];
      all.forEach((q) => { q.hopping = true; q.squint = 0.75; });
      if (p.sq.animate) {
        p.sq.animate(body, { duration: HOP });
        riders.forEach((q, i) => q.sq.animate(ride(i + 1), { duration: HOP + 40 * (i + 1) }));
      }
      setTimeout(() => {
        all.forEach((q) => { q.hopping = false; q.squint = 0; });
        const now = performance.now();
        p.hops = (p.hops || []).filter((t) => now - t < 2600).concat(now);
        if (p.hops.length >= 3) { p.hops = []; dizzy(p); }
      }, HOP);
    }
    function dizzy(p) {
      if (!p.dz || !p.eyes) return;
      p.eyes.style.display = 'none'; p.dz.style.display = '';
      const st = document.createElement('div');
      st.style.cssText = `position:absolute;left:${(p.x + KW / 2 - 28).toFixed(1)}px;top:${(p.y - 4).toFixed(1)}px;width:60px;height:30px;z-index:5;pointer-events:none`;
      st.innerHTML = SPARK(4, 10, 0) + SPARK(22, 0, -0.25) + SPARK(40, 12, -0.5);
      scene.append(st);
      setTimeout(() => { p.eyes.style.display = ''; p.dz.style.display = 'none'; st.remove(); }, 1300);
    }
    for (const p of kittens) {
      p.el.addEventListener('click', () => hop(p));
      p.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hop(p); } });
    }
  }

  // ---------- feature illustrations (each drawn in a 200 x 150 box) ----------
  const box = (ill) => {
    const b = document.createElement('div');
    b.style.cssText = 'left:50%;top:0;width:200px;height:150px;margin-left:-100px';
    ill.append(b);
    return b;
  };
  const html = (b, s) => b.insertAdjacentHTML('beforeend', s);
  const first = (sp) => setsOf(sp)[0];
  const ILL = {
    icons(b) {
      makePet(b, pick('midnight', 'cat'), 'small', 92, 'left:54px;top:58px');
      html(b, `<div class="icon-tile" style="left:22px;top:16px"><i style="background:linear-gradient(#C9CED6,#9EA5B1)"></i>Bin</div>
        <div class="icon-tile" style="left:78px;top:30px;z-index:2"><i style="background:linear-gradient(135deg,#FCE39A 80%,#E8C66A 80%)"></i>notes</div>
        <div class="icon-tile" style="left:136px;top:62px;z-index:2"><i style="background:linear-gradient(#7FB2D8,#3F7CAC)"></i>Photos</div>`);
    },
    stack(b) {
      const k = 0.5, bx = 46, by = 150 - 6 - 158 * k;
      makePet(b, pick('tuxedo', 'cat'), 'big', 128 * k, `left:${bx}px;top:${by}px`);
      ['ginger', 'snow'].forEach((id, i) => makePet(b, pick(id, 'cat'), 'small', 64 * k, `left:${bx + 32 * k}px;top:${by + 12 * k - (i + 1) * 44 * k - 8 * k}px`));
      makePet(b, pick('tabby', 'cat'), 'small', 40, 'left:132px;top:30px;transform:rotate(24deg)');
      html(b, `<svg style="left:104px;top:40px" width="34" height="40" viewBox="0 0 34 40" aria-hidden="true"><path d="M30 6C20 10 10 18 4 30M30 16C22 20 16 26 12 34" fill="none" stroke="#8C7A66" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 6"/></svg>`);
    },
    sling(b) {
      html(b, `<svg style="left:0;top:0" width="200" height="150" viewBox="0 0 200 150" aria-hidden="true">
        <path d="M44 86C70 20 130 6 186 36" fill="none" stroke="#8C7A66" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/>
        <g filter="url(#layer)"><path d="M126 146V112L112 82M126 112L140 82" fill="none" stroke="#9A6A3E" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>
        <path d="M112 82L66 104M140 82L66 112" stroke="#D9473F" stroke-width="2.5" stroke-linecap="round"/></svg>`);
      makePet(b, pick('ginger', 'cat'), 'small', 58, 'left:26px;top:80px;transform:rotate(-14deg)');
      html(b, `<span class="key" style="left:14px;top:14px">Ctrl</span><span class="key" style="left:62px;top:14px">+ drag</span>`);
    },
    hop(b) {
      html(b, `<div class="shadow-dot" style="left:77px;top:136px"></div>`);
      const p = makePet(b, pick('snow', 'cat'), 'small', 70, 'left:65px;top:80px');
      if (!reduce) p.sq.classList.add('hopper');
      html(b, `<div style="left:56px;top:28px;width:90px;height:40px">${SPARK(6, 12, 0)}${SPARK(36, 0, -0.2)}${SPARK(66, 14, -0.4)}</div>`);
    },
    furniture(b) {
      const t = makeProp(b, 'cattree', 22, 146, 0.68);
      if (t) makePet(b, pick('calico', 'cat'), 'small', 40, `left:${t.cx - 20}px;top:${t.surface - 32.5}px`);
      const bx = makeProp(b, 'box', 120, 146, 0.56);
      if (bx) makePet(b, pick('ribbon', 'cat'), 'small', 40, `left:${bx.cx - 20}px;top:${bx.surface - 26}px;z-index:-1`);
      if (bx) b.append(bx.el); // box front goes over the kitten sitting in it
      html(b, `<svg style="left:150px;top:22px" width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V10m0-.5a1.5 1.5 0 0 1 3 0v5.5c0 3.5-2.5 6-6 6s-4.5-1.5-6.5-4L3.5 14a1.6 1.6 0 0 1 2.3-2.1L9 14" fill="#FFFDF7" stroke="#2B211A" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`);
    },
    chars(b) {
      const list = speciesList.map((sp) => first(sp.id)).filter(Boolean);
      const extra = sets.filter((s) => !list.includes(s)).slice(0, Math.max(0, 7 - list.length));
      const show = list.concat(extra).slice(0, 7);
      show.forEach((s, i) => {
        const row = i < 4 ? 0 : 1, col = row ? i - 4 : i;
        const x = row ? 25 + col * 50 : col * 50, y = row ? 76 : 16;
        makePet(b, s, 'small', 50, `left:${x}px;top:${y}px`);
      });
    },
    lang(b) {
      html(b, `<span class="bubble" style="left:4px;top:12px;transform:rotate(-5deg)">Meow!</span>
        <span class="bubble" style="left:110px;top:6px;transform:rotate(4deg)">Miau</span>
        <span class="bubble" style="left:118px;top:62px;transform:rotate(-3deg)">ニャー</span>
        <span class="bubble" style="left:8px;top:66px;transform:rotate(3deg)">Mèo</span>`);
      makePet(b, pick('siamese', 'cat'), 'small', 64, 'left:68px;top:92px');
    },
    oss(b) {
      html(b, `<div class="stamp" style="left:8px;top:22px">MIT<br>free<br>forever</div>`);
      makePet(b, pick('midnight', 'cat'), 'big', 84, 'left:108px;top:40px');
      html(b, `<svg style="left:104px;top:14px" width="28" height="26" viewBox="0 0 24 22" aria-hidden="true"><g filter="url(#sticker)"><path d="M12 21S2 14.5 2 7.6A5 5 0 0 1 12 5a5 5 0 0 1 10 2.6C22 14.5 12 21 12 21z" fill="#E26A5E"/></g></svg>`);
    },
  };
  $$('.ill[data-ill]').forEach((ill) => { const f = ILL[ill.dataset.ill]; if (f) try { f(box(ill)); } catch (e) { console.warn('illustration', e); } });

  // ---------- character gallery ----------
  const tabs = $('#species-tabs'), gallery = $('#gallery');
  if (tabs && gallery) {
    function show(spId) {
      $$('.tab', tabs).forEach((t) => {
        const on = t.dataset.sp === spId;
        t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      });
      gallery.setAttribute('aria-labelledby', 'tab-' + spId);
      // drop the old pets from the eye loop
      for (let i = pets.length - 1; i >= 0; i--) if (gallery.contains(pets[i].el)) { if (io) io.unobserve(pets[i].el); pets.splice(i, 1); }
      gallery.innerHTML = '';
      for (const s of setsOf(spId)) {
        const card = document.createElement('figure');
        card.className = 'sticker';
        card.style.margin = '0';
        card.innerHTML = `<div class="art"><div class="ib"></div></div><figcaption><h3><span class="swatch" style="background:${s.fur || '#999'}"></span>${s.name}</h3>${s.note ? `<p>${s.note}</p>` : ''}</figcaption>`;
        gallery.append(card);
        const ib = $('.ib', card);
        makePet(ib, s, 'big', 128, 'left:34px;top:26px');
        makePet(ib, s, 'small', 62, 'left:142px;top:132px');
      }
    }
    speciesList.forEach((sp) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tab'; b.id = 'tab-' + sp.id; b.dataset.sp = sp.id;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'gallery');
      const n = setsOf(sp.id).length;
      b.innerHTML = `${sp.name}${n > 1 ? `<span class="count">${n}</span>` : ''}`;
      b.addEventListener('click', () => show(sp.id));
      tabs.append(b);
    });
    tabs.addEventListener('keydown', (e) => {
      const all = $$('.tab', tabs), i = all.indexOf(document.activeElement);
      if (i < 0) return;
      let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % all.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + all.length) % all.length;
      else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = all.length - 1;
      if (j >= 0) { e.preventDefault(); all[j].focus(); show(all[j].dataset.sp); }
    });
    if (speciesList.length) show(speciesList[0].id);
  }

  // ---------- kittens peeking over the dark band ----------
  const peek = $('#peekers');
  if (peek) {
    [['ginger', '9%'], ['snow', '74%'], ['tabby', '88%']].forEach(([id, left], i) => {
      makePet(peek, pick(id, 'cat'), 'small', 84, `left:${left};top:4px;${i === 2 ? 'display:var(--peek3,block)' : ''}`);
    });
  }
})();
