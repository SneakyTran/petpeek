// Non-cat species for the pet rig. Loaded after assets.js.
// Every species draws its head/front/body once, parameterised by colour fields on the set,
// and the colour variants are generated from a small table per species.
// Rig reminders (see assets.js): big head eyes at (35,62)/(85,62) rx23 ry30, body feet on y~146,
// `front` is drawn over the eyes, small heads are drawn shifted by (0,-4) and must stay in y 4..104.
(function () {
  const A = window.ASSETS;

  // ---- tiny SVG helpers ----
  const n = (v) => +(+v).toFixed(1);
  const st = (s) => (s.stroke ? ` stroke="${s.stroke}" stroke-width="2.5" stroke-linejoin="round"` : '');
  // Compound silhouettes (overlapping shapes) get their outline by drawing them once fattened in the
  // outline colour and then once filled, so the inner overlaps do not show seams.
  const outlined = (s, draw) => (s.stroke ? draw(() => s.stroke, ` stroke="${s.stroke}" stroke-width="2.5" stroke-linejoin="round"`) : '') + draw((c) => c, '');
  const P = (d, fill, x = '') => `<path d="${d}" fill="${fill}"${x}/>`;
  const E = (cx, cy, rx, ry, fill, x = '') => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${x}/>`;
  const C = (cx, cy, r, fill, x = '') => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}"${x}/>`;
  const line = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
  const poly = (pts) => 'M' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L') + 'Z';
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const mir = (pts) => pts.map(([x, y]) => [120 - x, y]);
  // a pointed leaf / feather from (x0,y0) to (x1,y1), w = bulge
  const leaf = (x0, y0, x1, y1, w, fill, x = '') => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L * w, ny = dx / L * w, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    return P(`M${n(x0)} ${n(y0)}Q${n(mx + nx)} ${n(my + ny)} ${n(x1)} ${n(y1)}Q${n(mx - nx)} ${n(my - ny)} ${n(x0)} ${n(y0)}Z`, fill, x);
  };
  // Ear rig (see tiltEars/finMorph in pet.js): each ear is a .earL/.earR group with its pivot in data-px/py,
  // the light inner ear (if any) carries class "ein", and paths that change shape on a full sideways turn carry
  // data-fin, their side-profile shape in head units with the same path commands. A species' `rig` holds its
  // ear keyframes (merged over the cat's EAR_KF) and flags.
  const earG = (i, px, py, body) => `<g class="${i ? 'earR' : 'earL'}" data-px="${n(px)}" data-py="${n(py)}">${body}</g>`;
  const fin = (d) => (d ? ` data-fin="${d}"` : '');
  const mirD = (d) => { let k = 0; return d.replace(/-?\d+(\.\d+)?/g, (v) => (k++ % 2 ? v : String(n(120 - v)))); };
  // ellipse as a 4-curve path (rotated by rot degrees), so round ears can morph
  const ell = (cx, cy, rx, ry, rot = 0) => {
    const c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180), k = 0.5523;
    const p = (x, y) => `${n(cx + x * c - y * s)} ${n(cy + x * s + y * c)}`;
    return `M${p(-rx, 0)}C${p(-rx, -k * ry)} ${p(-k * rx, -ry)} ${p(0, -ry)}C${p(k * rx, -ry)} ${p(rx, -k * ry)} ${p(rx, 0)}`
      + `C${p(rx, k * ry)} ${p(k * rx, ry)} ${p(0, ry)}C${p(-k * rx, ry)} ${p(-rx, k * ry)} ${p(-rx, 0)}Z`;
  };
  const PEAR = 'M60 84C41 84 32 102 30 120C28 137 35 146 47 146H73C85 146 92 137 90 120C88 102 79 84 60 84Z';
  const BARREL = 'M60 86C36 86 23 104 23 122C23 140 31 146 45 146H75C89 146 97 140 97 122C97 104 84 86 60 86Z';
  const feet = (s, c, rx = 9) => E(48, 144, rx, 4.5, c, st(s)) + E(72, 144, rx, 4.5, c, st(s));
  const legLine = (s) => line('M60 120V144', s.legLine || 'rgba(0,0,0,.18)', 1.5);

  // ---- capybara: kawaii doodle style with a warm brown outline (the only outlined species) ----
  // Wide rounded loaf head, half-circle ears, long rose-brown snout patch down the middle, tiny sleepy
  // bead eyes set wide (custom-eye hook, beads travel only a little), hatched blush, yuzu on the adult.
  const CAPY_EYE = [[27, 58], [93, 58]];
  const capyOl = (s, w = 3.5) => ` stroke="${s.ol}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  // snout: short, wide, slightly darker rounded muzzle in the lower third of the face with a very thin
  // soft edge, two small nostril dots near its top and a tiny w mouth (light muzzles read as a teddy bear)
  const capySnout = (s) => P('M36 86C36 76 46 72 60 72C74 72 84 76 84 86C84 96 74 100 60 100C46 100 36 96 36 86Z', s.muzzle, ` stroke="${s.ol}" stroke-opacity=".35" stroke-width="1.2"`)
    + E(53.5, 79, 2.6, 2, s.ol) + E(66.5, 79, 2.6, 2, s.ol)
    + line('M60 85V88M55 88.5Q57.5 91.5 60 88Q62.5 91.5 65 88.5', s.ol, 1.7);
  const capybara = {
    reachBig: [2.5, 1.5], reachSmall: [2, 1.2],
    // tiny round ears: they wiggle and tuck (no side-profile morph)
    rig: { kf: { up: [0, 3, -6, 1, 0.9], far: [0, 1, -14, 1, 1], near: [2, 1, 4, 0.8, 1], droop: [0, 3, -22, 1, 1],
      full: [-1, 2, -20, 0.95, 1], hide: [3, 3, 0, 0.4, 0.4] } },
    head: (s, small) => {
      const ear = (x, i) => earG(i, x, 31, C(x, 25, 9, s.fur, capyOl(s)) + C(x, 24, 4.5, s.earIn, ' class="ein"'));
      const blush = (x, k) => E(x, 77, 7, 4, s.blush) + line(`M${x - 4 * k} 79.5l${2.5 * k} -5M${x} 79.5l${2.5 * k} -5M${x + 4 * k} 79.5l${2.5 * k} -5`, s.hatch, 1.3);
      return ear(25, 0) + ear(95, 1)
        + P('M60 20C88 20 108 24 112 44C116 62 114 82 102 93C92 101 76 102 60 102C44 102 28 101 18 93C6 82 4 62 8 44C12 24 32 20 60 20Z', s.fur, capyOl(s))
        + capySnout(s)
        + blush(17, 1) + blush(103, -1)
        + (small ? '' : C(60, 12, 7.5, s.yuzu, capyOl(s, 2.5)) + E(57, 9.5, 2.2, 1.5, '#FBD873') + P('M60 4.5q4.5-3.5 9 0q-4.5 3-9 0z', '#6DAA48', capyOl(s, 1.6)));
    },
    // chill "lazy half-lid" eyes: dark round eye under a flat resting lid, only the lower half shows
    eyes: (s) => {
      const EYES = [[30, 57], [90, 57]], DARK = '#3A2420';
      const eye = ([x, y]) => C(x, y, 8, DARK) + C(x + 3, y + 3.2, 1.8, '#FFFFFF');
      const lidCap = ([x, y]) => P(`M${x - 10.5} ${y - 0.5}Q${x} ${y - 2} ${x + 10.5} ${y - 0.5}L${x + 10.5} ${y - 14}L${x - 10.5} ${y - 14}Z`, s.fur)
        + line(`M${x - 9} ${y}Q${x} ${y - 1.7} ${x + 9} ${y}`, s.ol, 2.4);
      return {
        left: eye(EYES[0]), right: eye(EYES[1]),
        clip: EYES.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="11"/>`).join(''),
        over: lidCap(EYES[0]) + lidCap(EYES[1]),
        arcs: EYES.map(([x, y]) => line(`M${x - 7} ${y}Q${x} ${y + 5} ${x + 7} ${y}`, s.ol, 2.4)).join(''),
      };
    },
    bodyFn: (s) => {
      const paw = (x, y, rx, ry) => E(x, y, rx, ry, s.fur, capyOl(s, 3)) + line(`M${x - rx / 3} ${y + ry * 0.1}v${ry * 0.8}M${x + rx / 3} ${y + ry * 0.1}v${ry * 0.8}`, s.ol, 1.5);
      return P('M60 86C36 86 22 106 22 126C22 142 36 147 60 147C84 147 98 142 98 126C98 106 84 86 60 86Z', s.fur, capyOl(s))
        + line('M30 114q3 3 6 0q3 3 6 0M29 128q3 3 6 0M78 114q3 3 6 0q3 3 6 0M85 128q3 3 6 0', s.tick, 1.6)
        + E(60, 129, 14, 12, s.belly)
        + paw(31, 137, 6, 4.5) + paw(89, 137, 6, 4.5) + paw(45, 143, 9.5, 4.5) + paw(75, 143, 9.5, 4.5);
    },
  };

  // ---- hippo: round head, tiny ears, very wide muzzle with big nostrils ----
  const hippo = {
    // tiny ears that wiggle and tuck (no side-profile morph)
    rig: { kf: { up: [0, 3, -8, 1, 0.9], far: [0, 1, -16, 1, 1], near: [2, 1, 4, 0.8, 1], droop: [0, 3, -25, 1, 1],
      full: [-1, 2, -22, 0.95, 1], hide: [3, 3, 0, 0.4, 0.4] } },
    head: (s) => earG(0, 29, 25, C(29, 20, 7, s.dark) + C(29, 21, 3.5, s.pink, ' class="ein"'))
      + earG(1, 91, 25, C(91, 20, 7, s.dark) + C(91, 21, 3.5, s.pink, ' class="ein"'))
      + P('M60 14C26 14 9 30 9 56C9 82 20 98 60 98C100 98 111 82 111 56C111 30 94 14 60 14Z', s.fur, st(s)),
    front: (s, small) => {
      const b = small ? 103 : 106;
      return P(`M10 97C10 88 23 87 36 90C46 92 49 81 60 81C71 81 74 92 84 90C97 87 110 88 110 97C110 ${b - 1} 92 ${b} 60 ${b}C28 ${b} 10 ${b - 1} 10 97Z`, s.muzzle)
        + E(53, 88, 3, 4, s.nostril) + E(67, 88, 3, 4, s.nostril)
        + E(20, 96, 5.5, 3, s.pink, ' opacity=".8"') + E(100, 96, 5.5, 3, s.pink, ' opacity=".8"')
        + line(`M48 ${b - 7}Q60 ${b - 3} 72 ${b - 7}`, s.nostril, 1.6);
    },
    bodyFn: (s) => line('M92 134Q102 134 103 125', s.dark, 4) + P(BARREL, s.fur, st(s))
      + E(60, 126, 19, 15, s.muzzle) + feet(s, s.dark, 10) + legLine(s),
  };

  // ---- fox: tall pointed ears with dark tips, white cheek ruff, bushy white-tipped tail ----
  // tall pointed ears: on a full sideways turn the far ear narrows into its side profile and leans back
  const foxTri = (tip, a, b) => {
    const c = [(tip[0] + a[0] + b[0]) / 3, (tip[1] + a[1] + b[1]) / 3];
    return { ear: [tip, a, b], inner: [tip, a, b].map((p) => lerp(c, p, 0.58)).map(([x, y]) => [x, y + 3]), dark: [tip, lerp(tip, a, 0.34), lerp(tip, b, 0.34)] };
  };
  const foxEar = (s, small) => {
    const ty = small ? 6 : 1, big = s.bigEars;
    const rest = foxTri(big ? [3, ty] : [9, ty], big ? [12, 60] : [10, 50], big ? [54, 26] : [45, 22]);
    const side = small ? null : foxTri(big ? [0, -1] : [5, 0], big ? [12, 58] : [10, 48], big ? [48, 25] : [40, 22]);
    const one = (m, i) => {
      const f = (k) => fin(side && poly(m(side[k]))), pv = m([lerp(rest.ear[1], rest.ear[2], 0.5)])[0];
      return earG(i, pv[0], pv[1], P(poly(m(rest.ear)), s.fur, st(s) + f('ear')) + P(poly(m(rest.inner)), s.earIn, ' class="ein"' + f('inner'))
        + (s.tip ? P(poly(m(rest.dark)), s.tip, f('dark')) : ''));
    };
    return one((p) => p, 0) + one(mir, 1);
  };
  const fox = {
    rig: { kf: { up: [-2, 6, -8, 0.9, 1], far: [0, 2, -14, 1, 1], near: [3, 1, 4, 0.7, 1], droop: [-2, 8, -28, 1, 1],
      full: [0, 0, -10, 1, 1], hide: [4, 6, 0, 0.3, 0.3] } },
    head: (s, small) => foxEar(s, small)
      + P('M60 20C30 20 16 28 12 44L4 78L20 84C32 98 46 102 60 102C74 102 88 98 100 84L116 78L108 44C104 28 90 20 60 20Z', s.fur, st(s))
      + P('M5.5 77L10 54C16 80 34 92 60 92C86 92 104 80 110 54L114.5 77L99 83.5C88 97 74 101 60 101C46 101 32 97 21 83.5Z', s.belly),
    front: (s) => E(60, 88, 6, 4.2, s.nose) + E(58.3, 86.8, 1.8, 1.1, 'rgba(255,255,255,.45)')
      + line('M60 92V95M55.5 96Q60 98.5 64.5 96', s.nose, 1.6),
    bodyFn: (s) => outlined(s, (col, x) => P('M80 142C104 149 120 131 116.5 108C115 100 110 94 103 90C106 104 103 118 84 127Z', col(s.fur), x)
      + P('M103 90C110 94 115 100 116.5 108L105.5 107C105.5 101 105 95.5 103 90Z', col(s.belly), x))
      + P(PEAR, s.fur, st(s)) + P('M47 92C49 112 54 124 60 127C66 124 71 112 73 92Z', s.belly)
      + feet(s, s.sock) + legLine(s),
  };

  // ---- lion: big two-tone mane on the adult, round ears, muzzle puffs; the cub has no mane ----
  const maneRing = (dist, r, base, k, fill, x) => {
    let o = C(60, 60, base, fill, x);
    for (let i = 0; i < 16; i++) { const a = (i + k) / 16 * Math.PI * 2; o += C(60 + Math.cos(a) * dist, 60 + Math.sin(a) * dist, r, fill, x); }
    return o;
  };
  // round ears inside the mane: on a full sideways turn the far ear narrows into an upright oval at the back
  const lionEar = (s, small, i) => {
    const m = i ? mirD : (d) => d, [x, y, R] = small ? [22, 25, 12] : [25, 30, 11];
    const f = (d) => fin(!small && m(d));
    return earG(i, i ? 120 - x : x, y + 8, P(m(ell(x, y, R, R)), s.fur, st(s) + f(ell(19, 30, 7, 11.5, -12)))
      + P(m(ell(x, y + 1, R / 2, R / 2)), s.ear, ' class="ein"' + f(ell(20.5, 31.5, 3, 6, -12))));
  };
  const lion = {
    rig: { kf: { up: [-1, 5, -8, 0.95, 1], far: [0, 2, -15, 1, 1], near: [2, 1, 4, 0.75, 1], droop: [-1, 6, -30, 1, 1],
      full: [-2, 3, -18, 1, 1], hide: [4, 5, 0, 0.3, 0.3] } },
    head: (s, small) => (small ? '' : outlined(s, (col, x) => maneRing(47, 11, 48, 0, col(s.mane), x)) + maneRing(40, 9, 42, 0.5, s.mane2, ''))
      + lionEar(s, small, 0) + lionEar(s, small, 1)
      + (small ? E(60, 62, 53, 40, s.fur, st(s)) + P('M54 26h12M56 31h8', 'none', ` stroke="${s.spot}" stroke-width="3" stroke-linecap="round"`)
        : E(60, 64, 51, 38, s.fur)),
    front: (s) => C(52.5, 93, 8, s.belly) + C(67.5, 93, 8, s.belly)
      + P('M53 85H67Q67 89 60 92.5Q53 89 53 85Z', s.nose),
    bodyFn: (s) => outlined(s, (col, x) => line('M86 140C102 144 110 134 107 116', col(s.fur), x ? 8 : 5)
      + E(107, 111, 5, 7.5, col(s.mane), x))
      + P(PEAR, s.fur, st(s)) + E(60, 127, 13, 15, s.belly) + feet(s, s.paw) + legLine(s),
  };

  // ---- dog: round face, long floppy ears, light muzzle with a tongue; marks per breed ----
  // long floppy ears hanging in front of the head: they swing like pendulums from the top (never fold);
  // on a full sideways turn the far ear swings out and hangs as a narrower, longer lobe
  const DOG_EAR = 'M28 15C11 9 0 22 2 45C3 63 9 73 17 70C23 66 23 44 32 21Z', DOG_FIN = 'M28 16C16 11 6 24 7 48C8 68 12 78 18 75C22 71 22 47 31 22Z';
  const dogEar = (s, small) => earG(0, 27, 17, P(DOG_EAR, s.ear, st(s) + fin(!small && DOG_FIN)))
    + earG(1, 93, 17, P(mirD(DOG_EAR), s.ear, st(s) + fin(!small && mirD(DOG_FIN))));
  const dog = {
    // the ears hang below their pivot, so swinging out is a positive (clockwise for the left ear) rotation
    rig: { kf: { up: [0, -1, 10, 1, 0.95], far: [-2, 0, 12, 1, 1], near: [3, 0, -6, 0.85, 1], droop: [-2, 2, 25, 1, 1],
      full: [-4, 2, 10, 1, 1], hide: [4, 4, 0, 0.3, 0.3] } },
    head: (s, small) => P('M60 12C24 12 10 26 10 54C10 84 26 100 60 100C94 100 110 84 110 54C110 26 96 12 60 12Z', s.fur, st(s))
      + (s.cheeks ? P('M12 66C18 90 38 99 60 99C82 99 102 90 108 66C98 86 80 92 60 92C40 92 22 86 12 66Z', s.cheeks) : '')
      + (s.blaze ? P('M56 13H64L67 36H53Z', s.blaze) : '')
      + (s.brows ? E(32, 26, 6, 3.8, s.brows) + E(88, 26, 6, 3.8, s.brows) : '')
      + (s.spots ? C(47, 21, 4.5, s.spots) + C(76, 18, 3.5, s.spots) + C(95, 30, 3, s.spots) + C(62, 24, 2.5, s.spots) : '')
      + dogEar(s, small),
    front: (s) => E(60, 94, 16, 9, s.muzzle) + E(60, 100, 3.6, 3.4, '#E8737A')
      + P('M52.5 86Q60 82 67.5 86Q66.5 92 60 93Q53.5 92 52.5 86Z', s.nose)
      + line('M60 93V96.5M54 97Q57 99 60 96.5Q63 99 66 97', s.nose, 1.5),
    bodyFn: (s) => (s.tail === 'curl'
      ? outlined(s, (col, x) => line('M86 126C102 126 106 110 97 105C89 101 87 113 95 114', col(s.fur), x ? 10.5 : 7))
      : outlined(s, (col, x) => line('M86 128C98 125 105 115 101 101', col(s.fur), x ? 10.5 : 7)))
      + P(PEAR, s.fur, st(s)) + (s.chest ? P('M48 94C50 112 54 122 60 124C66 122 70 112 72 94Z', s.chest) : '')
      + (s.spots ? C(40, 112, 3.5, s.spots) + C(80, 118, 4, s.spots) + C(70, 104, 2.5, s.spots) + C(38, 130, 3, s.spots) + C(83, 134, 2.5, s.spots) : '')
      + feet(s, s.paws || s.fur) + legLine(s),
  };

  // ---- parrot: round head, feather crest, hooked beak, wings and long tail feathers ----
  const crest = (s, small) => {
    const top = small ? 5 : 0;
    // no ears: the two outer crest feathers ride the ear weights (earL/earR), the middle one stays put
    if (s.tallCrest) return earG(0, 66, 22, leaf(66, 22, 34, top + 4, 9, s.crest)) + leaf(63, 21, 46, top, 9, s.crest2 || s.crest) + earG(1, 60, 21, leaf(60, 21, 60, top + 4, 8, s.crest));
    return earG(0, 57, 22, leaf(57, 22, 40, top + 7, 10, s.crest)) + earG(1, 63, 22, leaf(63, 22, 80, top + 7, 10, s.crest)) + leaf(60, 22, 59, top, 11, s.crest2 || s.crest);
  };
  const parrot = {
    // crest feathers lean back on a look up, fan out on a turn and flop on dizzy; the near one never hides
    rig: { keepNear: true, kf: { up: [0, 2, -12, 1, 1], far: [0, 0, -10, 1, 1], near: [0, 0, 6, 1, 1], droop: [0, 2, -25, 1, 1],
      full: [0, 0, -18, 1, 1], hide: [0, 0, 8, 1, 1] } },
    head: (s, small) => crest(s, small) + E(60, 60, 54, 44, s.fur, st(s))
      + (s.mask ? E(34, 65, 28, 34, s.mask) + E(86, 65, 28, 34, s.mask) : '')
      + (s.cheek ? C(14, 84, 7.5, s.cheek) + C(106, 84, 7.5, s.cheek) : '')
      + (s.throat ? E(60, 100, 15, 4, s.throat) : ''),
    front: (s) => E(60, 95, 7, 5.5, s.beakLow)
      + P('M49 85C49 78 71 78 71 85C71 94 66 100.5 60 104C61 98 60 94.5 55.5 92.5C51.5 91 49 88.5 49 85Z', s.beak),
    bodyFn: (s) => leaf(66, 118, 106, 148, 9, s.tail1) + leaf(62, 122, 92, 149, 8, s.tail2)
      + P('M60 86C40 86 30 104 30 122C30 138 40 146 60 146C80 146 90 138 90 122C90 104 80 86 60 86Z', s.body, st(s))
      + E(60, 124, 17, 20, s.belly)
      + P('M33 102C25 116 28 134 44 141C40 128 40 114 40 100Z', s.wing) + P('M87 102C95 116 92 134 76 141C80 128 80 114 80 100Z', s.wing)
      + P('M29.5 124C30 132 35 138 44 141C41 134 40 128 40 122Z', s.wingTip) + P('M90.5 124C90 132 85 138 76 141C79 134 80 128 80 122Z', s.wingTip)
      + E(50, 145, 6.5, 3.5, s.feet) + E(70, 145, 6.5, 3.5, s.feet),
  };

  // ---- variants ----
  const W = '#ECEDE4';
  const make = (species, drawing, list) => list.map((v) => Object.assign({ species, white: W }, drawing, v));

  A.species.push(
    { id: 'capybara', name: 'Capybara' }, { id: 'hippo', name: 'Hippo' }, { id: 'fox', name: 'Fox' },
    { id: 'lion', name: 'Lion' }, { id: 'dog', name: 'Dog' }, { id: 'parrot', name: 'Parrot' },
  );
  A.sets.push(
    ...make('capybara', capybara, [
      { id: 'capybara', name: 'Capybara', note: 'Unbothered capybara with a yuzu on its head.',
        fur: '#DCAA7A', ear: '#C48A6C', earIn: '#C48A6C', muzzle: '#C99A70', belly: '#E6BC92', ol: '#5A3A30', blush: '#F4A3A0', hatch: '#E0605E', tick: '#B98459', yuzu: '#F4B428' },
    ]),
    ...make('hippo', hippo, [
      { id: 'hippo', name: 'Hippo', note: 'Round little hippo with a big soft muzzle.',
        fur: '#9A90B6', ear: '#776D96', dark: '#776D96', pink: '#EFA7B8', muzzle: '#BBB1D2', nostril: '#5E5578' },
    ]),
    ...make('fox', fox, [
      { id: 'fox', name: 'Red Fox', note: 'Orange fox with dark ear tips and socks.',
        fur: '#E0762B', ear: '#2A1F1B', earIn: '#FFF3E3', belly: '#FFF6EA', tip: '#2A1F1B', sock: '#2A1F1B', nose: '#241B16' },
      { id: 'fox-arctic', name: 'Arctic Fox', note: 'Snow-white winter coat, soft grey outline.',
        fur: '#F6F4EE', stroke: '#BDB8AC', white: '#FFFFFF', ear: '#D9D5CC', earIn: '#E7E2D8', belly: '#FFFFFF', tip: '', sock: '#E7E2D8', nose: '#2B2626' },
      { id: 'fox-silver', name: 'Silver Fox', note: 'Smoky black fox with a white tail tip.',
        fur: '#34343B', ear: '#17171B', earIn: '#8E8F98', belly: '#D9DAE0', tip: '#17171B', sock: '#17171B', nose: '#101013' },
      { id: 'fox-fennec', name: 'Fennec', note: 'Sandy desert fox with giant ears.',
        fur: '#E8C48C', ear: '#F2BFA8', earIn: '#F2BFA8', belly: '#FFF5E4', tip: '', sock: '#D6AC6E', nose: '#3A2A20', bigEars: true },
    ]),
    ...make('lion', lion, [
      { id: 'lion', name: 'Golden Lion', note: 'Big lion with a mane; the little ones are cubs.',
        fur: '#E3A949', ear: '#B8642C', mane: '#B8642C', mane2: '#CB7A36', belly: '#F7E0AE', nose: '#7A3E2A', paw: '#D3963A', spot: '#CF9640' },
      { id: 'lion-dark', name: 'Black-maned Lion', note: 'Kalahari lion with a dark chocolate mane.',
        fur: '#D8A660', ear: '#4A3226', mane: '#3A2820', mane2: '#55392A', belly: '#F4E0B6', nose: '#5A3326', paw: '#C69350', spot: '#C39252' },
      { id: 'lion-white', name: 'White Lion', note: 'Rare cream-white lion with a pale mane.',
        fur: '#F4EBD8', stroke: '#C8B99A', ear: '#E6CFA8', mane: '#E9D9B8', mane2: '#F0E3C8', belly: '#FFFAF0', nose: '#D99A94', paw: '#EADFC8', spot: '#E6D7B8' },
    ]),
    ...make('dog', dog, [
      { id: 'dog', name: 'Golden Pup', note: 'Golden retriever pup with soft floppy ears.',
        fur: '#DDA85F', ear: '#BE843F', muzzle: '#F3DDB4', nose: '#2A201B', chest: '#EBC88E' },
      { id: 'dog-shiba', name: 'Shiba Red', note: 'Red shiba with cream cheeks and a curly tail.',
        fur: '#D9823B', ear: '#B9652A', muzzle: '#FAEEDD', cheeks: '#FAEEDD', chest: '#FAEEDD', paws: '#FAEEDD', nose: '#2A201B', tail: 'curl' },
      { id: 'dog-blacktan', name: 'Black and Tan', note: 'Black pup with tan brows, muzzle and paws.',
        fur: '#26232A', ear: '#16141A', muzzle: '#B9773C', brows: '#B9773C', chest: '#B9773C', paws: '#B9773C', nose: '#121014', legLine: 'rgba(255,255,255,.12)' },
      { id: 'dog-dalmatian', name: 'Dalmatian', note: 'White pup with black spots and ears.',
        fur: '#F7F5F0', stroke: '#BDB8AC', white: '#FFFFFF', ear: '#26232A', muzzle: '#FFFFFF', nose: '#26232A', spots: '#26232A' },
      { id: 'dog-beagle', name: 'Beagle', note: 'Tan beagle with a white blaze and brown ears.',
        fur: '#C98A45', ear: '#7A4826', muzzle: '#FAF4EA', blaze: '#FAF4EA', chest: '#FAF4EA', paws: '#FAF4EA', nose: '#2A201B' },
    ]),
    ...make('parrot', parrot, [
      { id: 'parrot', name: 'Green Amazon', note: 'Green parrot with a red crest and a yellow beak.',
        fur: '#4CAF50', body: '#45A349', belly: '#7FC56A', ear: '#E5483B', crest: '#E5483B', crest2: '#F2D24B', beak: '#F2B233', beakLow: '#3A3A3A',
        wing: '#2E8540', wingTip: '#3F7CAC', tail1: '#2E8540', tail2: '#F2D24B', feet: '#8A8F98' },
      { id: 'parrot-scarlet', name: 'Scarlet Macaw', note: 'Red macaw with yellow and blue wings.',
        fur: '#D8312B', body: '#D8312B', belly: '#C42925', ear: '#E8473E', crest: '#E8473E', beak: '#F1E6D2', beakLow: '#2A2522', mask: '#F7F3EC',
        wing: '#F4C430', wingTip: '#2E6FC4', tail1: '#2E6FC4', tail2: '#E8473E', feet: '#7E8088' },
      { id: 'parrot-bluegold', name: 'Blue and Gold', note: 'Blue macaw with a golden belly and green brow.',
        fur: '#2C86CE', body: '#2C86CE', belly: '#F6C333', ear: '#6DBE45', crest: '#6DBE45', beak: '#2A2622', beakLow: '#141211', mask: '#F7F3EC', throat: '#1E2228',
        wing: '#2373B8', wingTip: '#1A4F8A', tail1: '#2C86CE', tail2: '#F6C333', feet: '#5E6068' },
      { id: 'parrot-cockatiel', name: 'Cockatiel', note: 'Grey cockatiel with a yellow face and orange cheeks.',
        fur: '#F3D86B', body: '#A3A6AC', belly: '#B7BABF', ear: '#EE8A3C', crest: '#F3D86B', crest2: '#E2C14E', tallCrest: true, cheek: '#EE8A3C',
        beak: '#BFB5A8', beakLow: '#9A9186', wing: '#8D9096', wingTip: '#F2EFE6', tail1: '#8D9096', tail2: '#7A7D83', feet: '#C9A9A0' },
    ]),
  );
})();
