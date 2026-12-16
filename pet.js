// PetPeek: one big cat and several head-only kittens, plus furniture they can sit on.
// Mouse input comes from the main process (global polling + a low-level hook), not from DOM events.

// Art comes from assets.js; the chosen set and sizes come from the saved settings.
let CFG = window.pet.config();
let T = window.I18N.make(CFG.locale);
let SET = window.ASSETS.findSet(CFG.set);

// Dizzy sparkles: small yellow ticks that twinkle above the head.
const SPARK = (x, y, d) => `<svg class="spark" style="left:${x}px;top:${y}px;animation-delay:${d}s" viewBox="0 0 20 20"><path d="M10 1L12 8L19 10L12 12L10 19L8 12L1 10L8 8Z" fill="#F5C542" stroke="#9A7400" stroke-width="1"/></svg>`;

// Furniture: each top surface is a one-way platform. plats = [[top, x0, x1], ...] in SVG units.
const PROPS = window.ASSETS.props;

// eye: [left x, right x, y] in SVG units; reach: how far the pupil can travel inside the white;
// lid: eyelid centre y when open / fully closed.
const BIG = { s: 2, head: false, im: 0.25, w: 116, h: 146, ox: 6, oy: 12, vw: 128, vh: 160, ex: [35, 85, 62], reach: [7, 11.5], lid: [-12, 52] };
const HEAD = { s: 1, head: true, im: 1, w: 56, h: 44, ox: 4, oy: 8, vw: 64, vh: 53.3, ex: [36, 84, 58], reach: [6.5, 6.5], lid: [-9, 41] };

// Overall size of the cats (1 = original artboard size); furniture is drawn a bit larger.
const K = CFG.size || 0.6, FK = K * 1.3;
for (const t of [BIG, HEAD]) for (const k of ['w', 'h', 'ox', 'oy', 'vw', 'vh']) t[k] *= K;
const G = 2200 * K, VMAX = 650 * K, VMAXY = 900 * K;
const DIZZY_SECONDS = 1.3, IDLE_AFTER = 1.5;
const HOP_G = G * 0.8; // softer gravity during a hop (longer, floatier arc)
let W = 1920, F = 1040;
let cats = [], platforms = [], drag = null, ptr = null, vel = [0, 0], last = null, zTop = 100, lastMove = -1e9;
const stage = document.getElementById('stage');
const rnd = (a, b) => a + Math.random() * (b - a);

// Furniture can be dragged anywhere and stays where it is dropped (saved between runs).
let props = [];
function syncPlatforms() {
  platforms = props.flatMap((p) => PROPS[p.kind].plats.map(([top, x0, x1]) => ({ x0: p.x + x0 * FK, x1: p.x + x1 * FK, y: p.y + top * FK, prop: p })));
}
function placeProp(p) {
  p.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
}
function saveProps() {
  const list = props.map((p) => ({ kind: p.kind, x: Math.round(p.x), y: Math.round(p.y) }));
  CFG = { ...CFG, props: list };
  window.pet.propsMoved(list);
}
function makeProps() {
  for (const p of props) p.el.remove();
  const bx = W - Math.round(360 * K);
  const tableX = bx - 360 * K - PROPS.table.vw * FK, cabX = tableX - 60 * K - PROPS.cabinet.vw * FK;
  const saved = CFG.props;
  const layout = Array.isArray(saved) ? saved : [
    { kind: 'cabinet', x: cabX, y: F - PROPS.cabinet.vh * FK },
    { kind: 'table', x: tableX, y: F - PROPS.table.vh * FK },
  ];
  props = layout.filter((l) => PROPS[l.kind]).map((l) => {
    const d = PROPS[l.kind], w = d.vw * FK, h = d.vh * FK;
    const el = document.createElement('div');
    el.className = 'prop';
    el.style.cssText = 'position:absolute;left:0;top:0;z-index:1;will-change:transform';
    el.innerHTML = `<svg viewBox="0 0 ${d.vw} ${d.vh}" width="${w}" height="${h}">${d.svg}</svg>`;
    stage.prepend(el);
    const p = { kind: l.kind, x: Math.max(0, Math.min(W - w, l.x)), y: Math.max(0, Math.min(F - h, l.y)), w, h, el };
    placeProp(p);
    return p;
  });
  syncPlatforms();
  if (!Array.isArray(saved)) saveProps();   // tell settings where the default layout went
}
function propAt(x, y) {
  for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) return p; }
  return null;
}
// move a prop, carrying whatever is sitting on it
function moveProp(p, nx, ny) {
  nx = Math.max(0, Math.min(W - p.w, nx)); ny = Math.max(0, Math.min(F - p.h, ny));
  const dx = nx - p.x, dy = ny - p.y;
  const riders = new Set();
  for (const plat of platforms.filter((q) => q.prop === p)) {
    for (const c of cats) if (!c.dragged && c.x + c.w > plat.x0 && c.x < plat.x1 && Math.abs(c.y + c.h - plat.y) < 4) riders.add(c);
  }
  {
    let grew = true;   // things stacked on the riders come along too
    while (grew) { grew = false; for (const c of cats) if (!riders.has(c) && !c.dragged && [...riders].some((r) => restingOn(c, r))) { riders.add(c); grew = true; } }
  }
  p.x = nx; p.y = ny;
  for (const c of riders) { c.x += dx; c.y += dy; c.py = c.y; c.vx = 0; c.vy = 0; }
  placeProp(p);
  syncPlatforms();
}

function makeCats() {
  for (const c of cats) { c.el.remove(); c.stars.remove(); }
  const bx = W - Math.round(360 * K);
  const n = Math.max(0, Math.min(12, CFG.kittens ?? 7));
  const spots = [[BIG, bx, F - BIG.h]];
  const onHead = Math.min(2, n);
  for (let i = 0; i < onHead; i++) spots.push([HEAD, bx + 30 * K, F - BIG.h - (i + 1) * HEAD.h]);
  const tops = platforms.filter((q) => q.x1 - q.x0 >= HEAD.w && q.y > HEAD.h);
  let left = n - onHead;
  for (const q of tops) { if (!left) break; spots.push([HEAD, (q.x0 + q.x1) / 2 - HEAD.w / 2, q.y - HEAD.h]); left--; }
  for (let i = 0; i < left; i++) spots.push([HEAD, Math.max(0, bx - 120 * K - (i + 1) * 90 * K), F - HEAD.h]);
  const now = performance.now() / 1000;
  cats = spots.map((p, i) => {
    const t = p[0], id = 'eyeclip' + i;
    const el = document.createElement('div');
    el.className = 'cat';
    el.innerHTML = `<div class="rot" style="width:${t.vw}px;height:${t.vh}px"><div class="sq" style="width:${t.vw}px;height:${t.vh}px;transform-origin:50% 100%">`
      + `<svg style="overflow:visible" viewBox="${t.head ? '0 0 120 100' : '0 0 120 150'}" width="${t.vw}" height="${t.vh}">${t.head ? window.ASSETS.smallHead(SET, id) : window.ASSETS.body(SET) + window.ASSETS.bigHead(SET, id)}</svg></div></div>`;
    const stars = document.createElement('div');
    stars.className = 'stars';
    stars.innerHTML = SPARK(18, 10, 0) + SPARK(34, 0, -0.25) + SPARK(50, 12, -0.5);
    stage.append(el, stars);
    return Object.assign({}, t, {
      // sets with their own eye shapes can limit how far the pupils travel (SVG units)
      reach: (t.head ? SET.reachSmall : SET.reachBig) || t.reach,
      id: i, x: p[1], y: p[2], py: p[2], vx: 0, vy: 0, rot: 0, spin: 0, target: 0, hit: false, dizzy: false, dizzyT: 0, dragged: false,
      support: false, onFloor: false, onProp: false, wasSupported: true, still: 0, z: i + 10,
      gaze: [0, 0], gazeTarget: [0, 0], gazeNext: 0, mode: '', blinkAt: now + rnd(1, 5), blinkT: -1, blinkLen: 0.13, squint: 0,
      hop: 'rest', hopT: 0, hopAt: now + rnd(1, 8), hopDir: Math.random() < 0.5 ? -1 : 1, burst: 1 + Math.floor(Math.random() * 2),
      hopping: false, landed: false, landVy: 0, lookUntil: 0, peekT: 0,
      pose: 'center', poseUntil: 0, script: [], scriptT: 0, onHead: 0, closeAt: now + rnd(15, 30),
      el, stars, rotEl: el.querySelector('.rot'), sqEl: el.querySelector('.sq'), pl: el.querySelector('.pl'), pr: el.querySelector('.pr'),
      eyes: el.querySelector('.eyes'), dz: el.querySelector('.dz'), lidEl: el.querySelector('.lid'), face: el.querySelector('.face'), arcs: el.querySelector('.arcs'),
      earL: el.querySelector('.earL'), earR: el.querySelector('.earR'), hb: [...el.querySelectorAll('.hb')], hbW: -1, earW: [0, 0, 0], earV: [0, 0, 0], wholeW: 0, wholeV: 0, earIn: [...el.querySelectorAll('.ein')], ...earRig(SET), turn: 0, headEl: el.querySelector('.head'), tilt: 0,
    });
  });
}

function knock(c, dir, strong) {
  if (c.dragged || c.homing || c.slung) return;
  if (c.dizzy) {
    if (!strong) return;
    c.dizzy = false; c.rot = 0; c.vx += dir * 80 * K;
  }
  if (c.hit && !strong) return;
  c.hit = true; c.still = 0;
  c.spin = dir * (strong ? 140 + Math.random() * 140 : 60 + Math.random() * 60) / c.s;
  if (strong) {
    for (const o of cats) {
      if (o === c || o.dragged || o.hit) continue;
      const ox = Math.min(o.x + o.w, c.x + c.w) - Math.max(o.x, c.x);
      if (ox > 0 && Math.abs(o.y + o.h - c.y) < 8) {
        o.vx += dir * (150 + Math.random() * 60) * K;
        o.vy = Math.min(o.vy, -40 * K);
        knock(o, dir, true);
      }
    }
    c.vy = Math.min(c.vy, (-50 - Math.random() * 50) * K);
  }
}

function collide(a, b) {
  const fa = a.dragged || a.dizzy || a.slung, fb = b.dragged || b.dizzy || b.slung;
  if (fa && fb) return;
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (ox <= 0 || oy <= 0) return;
  const ia = fa ? 0 : a.im, ib = fb ? 0 : b.im, sum = ia + ib;
  if (!sum) return;
  const tipOff = oy < 10 && ox < Math.min(a.w, b.w) * 0.3;
  if (ox < oy || tipOff) {
    const dir = (a.x + a.w / 2) < (b.x + b.w / 2) ? -1 : 1;
    const px = tipOff ? Math.min(ox, 4) : Math.min(ox, 6);
    a.x += dir * px * ia / sum;
    b.x -= dir * px * ib / sum;
    const vrel = (a.vx - b.vx) * -dir;
    if (vrel > 0) {
      const j = 1.05 * vrel / sum;
      a.vx += dir * j * ia;
      b.vx -= dir * j * ib;
      if (vrel > 300 * K && !a.homing && !b.homing && (a.launched || a.thrown || b.launched || b.thrown)) {
        if (a.launched || b.launched) puff((Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2, Math.max(a.y, b.y) + Math.min(a.h, b.h) / 2);
        knock(b, -dir, true); knock(a, dir, true);
      }
    }
  } else {
    const top = a.y < b.y ? a : b, bot = top === a ? b : a;
    const it = top === a ? ia : ib, ibt = top === a ? ib : ia;
    const py = Math.min(oy, 8);
    top.y -= py * it / sum;
    bot.y += py * ibt / sum;
    const vrel = top.vy - bot.vy;
    if (vrel > 0) {
      const j = 1.1 * vrel / sum;
      top.vy -= j * it;
      bot.vy += j * ibt;
    }
    if (it) { top.support = true; top.vx += (bot.vx - top.vx) * (top.hit ? 0.01 : 0.3); }
  }
}

function step(dt) {
  if (drag && last && performance.now() - last.t > 50) { vel[0] *= 0.8; vel[1] *= 0.8; }
  for (const c of cats) {
    c.support = false; c.onFloor = false; c.onProp = false;
    c.py = c.y;
    if (c.slung) { c.vx = 0; c.vy = 0; continue; }
    if (c.dragged) {
      c.x = Math.max(0, Math.min(W - c.w, ptr[0] - drag.ox));
      c.y = Math.max(0, Math.min(F - c.h, ptr[1] - drag.oy));
      c.vx = vel[0]; c.vy = vel[1];
      continue;
    }
    if (c.dizzy) continue;
    c.lastVy = c.vy;
    c.vy += (c.hopping ? HOP_G : G) * dt;
    c.vx *= 0.996;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.hit) { c.spin *= 0.992; c.rot += c.spin * dt; }
    if (c.trick) c.rot += c.trickSpin * dt;
  }
  for (const c of cats) {
    if (c.launched) continue;
    c.vx = Math.max(-VMAX, Math.min(VMAX, c.vx));
    c.vy = Math.max(-VMAXY, Math.min(VMAXY, c.vy));
  }
  for (let it = 0; it < 4; it++) {
    for (const c of cats) {
      if (c.dragged || c.dizzy) continue;
      // furniture tops are one-way platforms: land on them from above, pass in front otherwise
      for (const p of platforms) {
        if (c.x + c.w > p.x0 + 4 && c.x < p.x1 - 4 && c.vy >= 0 && c.py + c.h <= p.y + 2 && c.y + c.h > p.y) {
          c.y = p.y - c.h;
          c.vy = c.vy > 150 * K ? -c.vy * 0.15 : 0;
          c.support = true; c.onProp = true;
        }
      }
      if (c.y + c.h > F) {
        c.y = F - c.h;
        if (c.vy > 0) {
          if (c.head && !c.hopping && !c.homing && c.y - (c.groundY ?? c.y) > 3 * c.h) knock(c, Math.sign(c.vx) || 1, false);
          c.vy = c.vy > 150 * K ? -c.vy * 0.15 : 0;
        }
        c.support = true; c.onFloor = true;
      }
      if (c.y < 0) { c.y = 0; c.vy = Math.abs(c.vy) * 0.2; }
      if (c.x < 0) { c.x = 0; c.vx = Math.abs(c.vx) * 0.3; }
      if (c.x + c.w > W) { c.x = W - c.w; c.vx = -Math.abs(c.vx) * 0.3; }
    }
    for (let i = 0; i < cats.length; i++) for (let j = i + 1; j < cats.length; j++) collide(cats[i], cats[j]);
  }
  for (const c of cats) {
    if (c.dragged) continue;
    if (c.dizzy) {
      c.rot += (c.target - c.rot) * Math.min(1, dt * 10);
      c.dizzyT += dt;
      if (c.dizzyT > DIZZY_SECONDS) { c.dizzy = false; c.hit = false; c.spin = 0; c.still = 0; }
      continue;
    }
    if (c.support && !c.wasSupported) { c.landed = true; c.landVy = c.lastVy || 0; if (c.trick) { c.trick = false; c.rot = 0; } }
    if (c.support) { c.launched = false; c.homing = false; c.thrown = false; c.groundY = c.y; }
    c.wasSupported = c.support;
    c.lastVy = c.vy;
    if (c.support) c.vx *= (c.hit && !c.onFloor) ? 0.995 : 0.94;
    if (c.hit && c.support) {
      c.spin *= 0.7;
      const r = ((c.rot % 360) + 540) % 360 - 180;
      const t = (!c.head || !c.onFloor || Math.abs(r) < 45) ? 0 : (r > 0 ? 90 : -90);
      c.rot = r + (t - r) * Math.min(1, dt * 9);
    }
    if (!c.hit && c.rot !== 0) { c.rot += (0 - c.rot) * Math.min(1, dt * 6); if (Math.abs(c.rot) < 0.5) c.rot = 0; }
    if (Math.abs(c.vx) < 4) c.vx = 0;
    const moving = Math.abs(c.vx) > 25 * K || Math.abs(c.vy) > 25 * K;
    c.still = (!moving && c.support) ? c.still + dt : 0;
    if (c.hit && !c.head && c.still > 0.3 && Math.abs(c.rot) < 2) { c.hit = false; c.rot = 0; c.spin = 0; }
    if (c.hit && c.head && c.onFloor && c.still > 0.3 && !cats.some((o) => o !== c
      && Math.min(o.x + o.w, c.x + c.w) - Math.max(o.x, c.x) > 1 && Math.min(o.y + o.h, c.y + c.h) - Math.max(o.y, c.y) > 1)) {
      c.dizzy = true; c.dizzyT = 0; c.vx = 0; c.vy = 0;
      const r = ((c.rot % 360) + 540) % 360 - 180;
      c.rot = r;
      c.target = Math.abs(r) < 45 ? 0 : (r > 0 ? 90 : -90);
    }
  }
}

// --- behaviour per frame: kitten hops, eyes, blinks, big-cat poses ---
const overlapX = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
const restingOn = (top, bot) => overlapX(top, bot) > 2 && Math.abs(top.y + top.h - bot.y) < 5;

// Big cat gaze poses: pupils pressed to the edge of the whites, swapped almost instantly.
const POSES = {
  center: { g: [0, 0.25] }, up: { g: [0, -1] }, left: { g: [-1, 0] }, right: { g: [1, 0] },
  downleft: { g: [-0.72, 0.7] }, downright: { g: [0.72, 0.7] },
  turnL: { g: [-1, 0.15], face: -13 }, turnR: { g: [1, 0.15], face: 13 },
  // head turned fully sideways: face pushed to the edge, far ear sticks out as a fin at eye level
  fullL: { g: [-1, 0.1], face: -20 }, fullR: { g: [1, 0.1], face: 20 }, wide: { g: [0, 0], scale: 1.07 },
};
const IDLE_POSES = ['center', 'center', 'left', 'right', 'up', 'turnL', 'turnR', 'fullL', 'fullR', 'downleft', 'downright'];

function poseToward(dx, dy, near) {
  if (Math.hypot(dx, dy) < near) return 'center';
  if (dy < 0 && Math.abs(dx) < -dy) return 'up';
  if (Math.abs(dx) > Math.abs(dy) * 1.2) {
    const roll = Math.random();
    return dx < 0 ? (roll < 0.15 ? 'fullL' : roll < 0.45 ? 'turnL' : 'left') : (roll < 0.15 ? 'fullR' : roll < 0.45 ? 'turnR' : 'right');
  }
  return dx < 0 ? 'downleft' : 'downright';
}

function setPose(c, name, now, hold) {
  c.pose = name;
  c.poseUntil = now + hold;
  const p = POSES[name];
  c.gazeTarget = p.g.slice();
}

function bigCat(c, now, dt) {
  const sc = c.vw / 120, left = c.x - c.ox, top = c.y - c.oy;
  const cx = left + 60 * sc, cy = top + 62 * sc;
  const onHead = cats.filter((k) => k.head && !k.dragged && k.support && overlapX(k, c) > 0 && k.y + k.h <= c.y + 5).length;
  const knockedOff = cats.find((k) => k.head && k.hit && k.wasOnHead);
  for (const k of cats) if (k.head) k.wasOnHead = !k.hit && overlapX(k, c) > 0 && k.y + k.h <= c.y + 5 && k.support;
  // events: a kitten lands on the head -> wide eyes; kittens knocked off -> flinch, then look at them
  // a kitten landing on the head gets a quick wide-eyed look up (1.5 s), then the big cat goes back to normal
  if (onHead > c.onHead) { c.headLookUntil = now + 1.5; if (!c.script.length) c.script = [['wide', 0.12]]; }
  if (knockedOff && !c.flinched) {
    c.flinched = true;
    c.script = [['closed', 0.2], ['half', 0.05], ['wide', 0.1], ['closed', 0.13], ['look', 2.0, knockedOff]];
    c.scriptT = 0;
  }
  if (!knockedOff) c.flinched = false;
  c.onHead = onHead;

  let lidAmount = 0;
  if (c.script.length) {
    const [what, dur, who] = c.script[0];
    c.scriptT += dt;
    if (what === 'closed') lidAmount = 1;
    else if (what === 'half') lidAmount = 0.5;
    else if (what === 'wide') setPose(c, 'wide', now, 0.2);
    else if (what === 'look' && who) setPose(c, poseToward(who.x - cx, who.y - cy, 30 * K), now, 0.4);
    if (c.scriptT >= dur) { c.script.shift(); c.scriptT = 0; c.poseUntil = 0; }
  } else {
    const held = drag && cats[drag.id].head ? cats[drag.id] : null;
    if (held) {
      // eyes (and a little of the face) follow the kitten the user is carrying, smoothly
      const dx = held.x + held.w / 2 - cx, dy = held.y + held.h / 2 - cy, len = Math.hypot(dx, dy) || 1;
      const near = Math.min(1, len / (60 * K));
      c.pose = 'follow'; c.poseUntil = now + 0.3;
      c.gazeTarget = [dx / len * near, dy / len * near];
      c.followFace = Math.max(-1, Math.min(1, dx / (160 * K))) * 9;
    } else if (now < (c.headLookUntil || 0)) { if (c.pose !== 'up') setPose(c, 'up', now, 0.4); }
    else if (now > c.poseUntil) {
      const active = now - lastMove < IDLE_AFTER && ptr;
      const name = active ? poseToward(ptr[0] - cx, ptr[1] - cy, 40 * K) : IDLE_POSES[Math.floor(Math.random() * IDLE_POSES.length)];
      setPose(c, name, now, Math.random() < 0.1 ? 3.5 : rnd(0.5, 1.5));
    }
  }
  // near-instant swap between poses (~40 ms)
  const k = Math.min(1, dt * 28);
  c.gaze[0] += (c.gazeTarget[0] - c.gaze[0]) * k;
  c.gaze[1] += (c.gazeTarget[1] - c.gaze[1]) * k;
  const p = POSES[c.pose] || POSES.center;
  const faceTo = c.pose === 'follow' ? (c.followFace || 0) : (p.face || 0);
  c.faceX = (c.faceX || 0) + (faceTo - (c.faceX || 0)) * k;
  c.faceS = (c.faceS || 1) + ((p.scale || 1) - (c.faceS || 1)) * k;
  // a turned face is also squeezed sideways, like features on a sphere seen at an angle
  c.turn = c.faceX / 13;
  // looking up lifts the face toward the top of the head, like the reference
  c.faceY = (c.faceY || 0) + (-8 * Math.max(0, -c.gaze[1]) - (c.faceY || 0)) * k;
  c.face.setAttribute('transform', `translate(${(60 + c.faceX).toFixed(2)} ${(62 + c.faceY).toFixed(2)}) scale(${(c.faceS * (1 - 0.12 * Math.abs(c.turn))).toFixed(3)} ${c.faceS.toFixed(3)}) translate(-60 -62)`);

  // quick blink (1 frame shut, 0.13 s hold), and now and then a contented 1.4 s close
  if (c.blinkT < 0 && !c.script.length) {
    if (now > c.closeAt) { c.blinkT = 0; c.blinkLen = 1.4; c.closeAt = now + rnd(15, 30); }
    else if (now > c.blinkAt) { c.blinkT = 0; c.blinkLen = 0.13; }
  }
  if (c.blinkT >= 0) {
    c.blinkT += dt;
    lidAmount = 1;
    if (c.blinkT >= c.blinkLen) { c.blinkT = -1; c.blinkAt = now + (Math.random() < 0.15 ? 0.2 : rnd(2.5, 6)); }
  }
  return lidAmount;
}

function kitten(c, now, dt) {
  const hasTop = cats.some((o) => o !== c && !o.dragged && restingOn(o, c));
  const grounded = (c.onFloor || c.onProp) && c.support;
  const free = !c.dragged && !c.hit && !c.dizzy && !c.slung && !c.menuHold && !c.homing;

  // landing: pancake squash, eyes open looking where it was going, maybe set a neighbour off
  if (c.landed) {
    c.landed = false;
    if (c.hopping || c.landVy > 150 * K) {
      const wasHop = c.hopping;
      c.hopping = false;
      c.hop = 'land'; c.hopT = 0;
      if (wasHop) {
        c.gazeTarget = [c.hopDir, 0.2]; c.gaze = [c.hopDir, 0.2]; c.lookUntil = now + rnd(0.4, 0.9);
        c.burst -= 1;
        if (c.burst > 0) { c.hopAt = now + rnd(1.2, 2.2); if (Math.random() < 0.3) c.hopDir *= -1; }
        else { c.burst = 1 + Math.floor(Math.random() * 2); c.hopAt = now + rnd(5, 10); c.hopDir = Math.random() < 0.5 ? -1 : 1; }
        for (const o of cats) {
          if (o === c || !o.head || o.hop !== 'rest' || o.dragged || o.hit || o.dizzy) continue;
          if (Math.abs(o.x - c.x) < c.w * 1.6 && Math.abs(o.y - c.y) < c.h && Math.random() < 0.15) o.hopAt = Math.min(o.hopAt, now + rnd(0.25, 0.45));
        }
      }
    }
  }

  // hop loop for kittens standing on the floor or furniture (not under another kitten)
  if (c.hop === 'land') { c.hopT += dt; if (c.hopT > 0.2) c.hop = 'rest'; }
  else if (c.hop === 'prep') {
    c.hopT += dt;
    if (!free || !grounded) c.hop = 'rest';
    else if (c.hopT > 0.08) {
      const reach = 1.4 * c.w;
      if (c.x + c.hopDir * reach < 0 || c.x + c.w + c.hopDir * reach > W) c.hopDir *= -1;
      if (c.onProp) {
        const p = platforms.find((q) => Math.abs(q.y - (c.y + c.h)) < 3);
        if (p && (c.x + c.hopDir * reach < p.x0 || c.x + c.w + c.hopDir * reach > p.x1) && Math.random() < 0.7) c.hopDir *= -1;
      }
      const vy = Math.sqrt(2 * HOP_G * 0.7 * c.h);
      c.vy = -vy;
      c.vx = c.hopDir * reach / (2 * vy / HOP_G);
      c.hopping = true; c.hop = 'air';
    }
  } else if (c.hop === 'air') { if (!c.hopping) c.hop = 'rest'; }
  else if (free && grounded && !c.onProp && !hasTop && c.still > 0.03 && now > c.hopAt) { c.hop = 'prep'; c.hopT = 0; }
  if (!free) { c.hopping = c.hopping && !c.dragged; if (c.hop === 'prep') c.hop = 'rest'; }

  // squash & stretch (origin at the bottom)
  let sx = 1, sy = 1;
  if (c.hop === 'prep') { sx = 1.2; sy = 0.8; }
  else if (c.hopping) { sx = 0.9; sy = 1.1; }
  else if (c.hop === 'land') {
    const t = c.hopT;
    const a = t < 0.04 ? t / 0.04 : t < 0.12 ? 1 : Math.max(0, 1 - (t - 0.12) / 0.08);
    sx = 1 + 0.7 * a; sy = 1 - 0.62 * a;
  }
  c.sqEl.style.transform = `scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

  // gaze: follow the cursor when it moves, otherwise dart around; side-eye on furniture
  const idle = now - lastMove > IDLE_AFTER;
  let speed = 26;
  if (now < c.lookUntil) { /* keep looking where it hopped */ }
  else if (!idle && ptr) {
    const sc = c.vw / 120, ex = c.x - c.ox + 60 * sc, ey = c.y - c.oy + 58 * sc;
    const dx = ptr[0] - ex, dy = ptr[1] - ey, d = Math.hypot(dx, dy) || 1;
    c.gazeTarget = [dx / d, dy / d];
  } else if (c.onProp && c.hop === 'rest') {
    if (c.mode !== 'sus' || now > c.gazeNext) {
      const side = c.mode === 'sus' && c.gazeTarget[0] < 0 ? 1 : -1;
      c.gazeTarget = [side, rnd(-0.1, 0.15)]; c.gazeNext = now + rnd(0.9, 1.6); c.mode = 'sus';
    }
    speed = 3.5;
  } else if (now > c.gazeNext || c.mode !== 'dart') {
    const a = rnd(0, Math.PI * 2);
    c.gazeTarget = Math.random() < 0.25 ? [rnd(-0.6, 0.6), -1] : [Math.cos(a), Math.sin(a)];
    c.gazeNext = now + rnd(0.18, 0.55); c.mode = 'dart';
  }
  if (c.mode === 'sus' && (!c.onProp || !idle)) c.mode = '';
  const k = Math.min(1, dt * speed);
  c.gaze[0] += (c.gazeTarget[0] - c.gaze[0]) * k;
  c.gaze[1] += (c.gazeTarget[1] - c.gaze[1]) * k;

  // eyes shut while held, hopping, or squashed under another kitten (sometimes it peeks)
  if (hasTop && c.peekT <= 0 && Math.random() < dt / 5) c.peekT = 0.12;
  c.peekT -= dt;
  let lidAmount = (c.dragged || c.hopping || c.hop === 'prep' || (hasTop && c.peekT <= 0)) ? 1 : 0;
  if (c.blinkT < 0 && now > c.blinkAt) c.blinkT = 0;
  if (c.blinkT >= 0) { c.blinkT += dt; lidAmount = 1; if (c.blinkT >= 0.13) { c.blinkT = -1; c.blinkAt = now + rnd(2.5, 6); } }
  c.squint += ((c.mode === 'sus' ? 0.42 : 0) - c.squint) * Math.min(1, dt * 6);
  return Math.max(lidAmount, c.squint);
}

function behave(c, now, dt) {
  const lidAmount = c.head ? kitten(c, now, dt) : bigCat(c, now, dt);
  let [gx, gy] = c.gaze;
  const len = Math.hypot(gx, gy);
  if (len > 1) { gx /= len; gy /= len; }
  // looking up makes the pupils drift toward each other (toward the nose), like the reference
  const [ax, ay] = c.reach;
  const conv = Math.max(0, -gy) * 0.5 * ax;
  const fit = (x, y) => { const e = (x / ax) ** 2 + (y / ay) ** 2; const f = e > 1 ? 1 / Math.sqrt(e) : 1; return `translate(${(x * f).toFixed(2)} ${(y * f).toFixed(2)})`; };
  c.pl.setAttribute('transform', fit(gx * ax + conv, gy * ay));
  c.pr.setAttribute('transform', fit(gx * ax - conv, gy * ay));
  c.lidEl.setAttribute('cy', (c.lid[0] + (c.lid[1] - c.lid[0]) * lidAmount).toFixed(2));
  if (c.arcs) c.arcs.style.display = lidAmount >= 0.99 && !c.dizzy ? '' : 'none';
  if (c.head) {
    // kittens turn their face a little toward where they look
    c.turn = gx * 0.5;
    c.face.setAttribute('transform', `translate(${(60 + gx * 4).toFixed(2)} ${(58 - 5 * Math.max(0, -gy)).toFixed(2)}) scale(${(1 - 0.1 * Math.abs(c.turn)).toFixed(3)} 1) translate(-60 -58)`);
  }
  tiltEars(c, gy, dt);
  tiltHead(c, gx, gy, dt);
}

// Looking diagonally tilts the whole head toward that side: down-left dips the left cheek,
// up-left lifts it, like the head rolling on the neck.
function tiltHead(c, gx, gy, dt) {
  if (!c.headEl) return;
  const target = Math.max(-10, Math.min(10, gx * gy * 18 + c.turn * 2));
  c.tilt += (target - c.tilt) * Math.min(1, dt * 12);
  // fully turned sideways (seen from the front) the head reads narrower; its height stays
  const k = c.head ? 0 : ease(Math.max(0, Math.min(1, c.wholeW || 0)));
  const py = c.head ? 84 : 92, sc = k ? ` translate(60 ${py}) scale(${(1 - 0.06 * k).toFixed(3)} 1) translate(-60 -${py})` : '';
  c.headEl.setAttribute('transform', `rotate(${c.tilt.toFixed(2)} 60 ${py})${sc}`);
}

// Ear keyframes for the LEFT ear (the right ear is mirrored), in big-head units, matched to the
// reference video: [dx, dy, rotate, scaleX, scaleY] about the ear's pivot (low in its deep base, see
// CAT_HEAD in assets.js), so the base always stays hidden behind the head.
// Looking up: both ears stay upright, slide down the sides and lean out a little, tips near the eye tops.
// Turn: the far ear tilts out about 30 degrees at the upper side (a proper ear, not a flat spike); the
// near ear narrows and shows its back (inner colour fades). Dizzy: the ears droop out.
// Weights are blended, so the rest pose (all weights 0) is unchanged.
// full: far ear on a fully turned head, down at eye level pointing straight out; hide: the near ear tucks away
// The full-turn blend has its own softer spring (it lags the head a little and overshoots slightly), its
// rotation leads its slide so the ear travels on a curve, and the inner ear shrinks toward its base so a
// broad dark rim shows around it, like the reference fin.
const WHOLE_SPRING = [70, 10], INNER_FULL = [[22, 34], [98, 34], 0];
const ease = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const EAR_KF = { up: [-3, 14, -10, 0.8, 1], far: [0, 6, -30, 1.05, 1.05], near: [3, 2, 6, 0.6, 1], droop: [-1, 8, -28, 0.95, 1],
  full: [-4, 11, -100, 1, 1], hide: [4, 6, 0, 0.3, 0.3] };
// Other species bring their own ear rig (species.js `rig`): keyframes merged over EAR_KF, keepNear (the near
// "ear" never hides, e.g. parrot crest feathers), and full-turn shapes on their paths' data-fin attributes.
function earRig(set) {
  const r = set && set.rig;
  return r ? { kf: Object.assign({}, EAR_KF, r.kf), rigged: true, keepNear: !!r.keepNear } : { kf: EAR_KF, rigged: false, keepNear: false };
}
function tiltEars(c, gy, dt) {
  if (!c.earL) return;
  const KF = c.kf || EAR_KF;
  // a soft spring (slightly underdamped) so the ears settle with a small bounce instead of snapping
  const w = c.earW, v = c.earV, target = [Math.max(0, -gy), Math.max(-1.7, Math.min(1.7, c.turn)), c.dizzy ? 1 : 0];
  const h = Math.min(dt, 0.05);
  for (let j = 0; j < 3; j++) {
    v[j] += (120 * (target[j] - w[j]) - 13 * v[j]) * h;
    w[j] += v[j] * h;
  }
  const [up, turn, droop] = w, ky = c.head ? 0.6 : 1; // kitten ears are short: slide them less
  // past a normal turn (|turn| > 1, the fullL/fullR poses) the ears blend into the full-turn keyframes
  const wTarget = Math.max(0, Math.min(1, (Math.abs(turn) - 1) / 0.53));
  c.wholeV = (c.wholeV || 0) + (WHOLE_SPRING[0] * (wTarget - (c.wholeW || 0)) - WHOLE_SPRING[1] * (c.wholeV || 0)) * h;
  c.wholeW = (c.wholeW || 0) + c.wholeV * h;
  const whole = Math.max(0, Math.min(1, c.wholeW)), spin = Math.max(0, c.wholeW); // spin keeps the overshoot
  const slide = ease(whole), lead = Math.min(1.15, spin * (2 - Math.min(1, spin))); // rotation leads, slide eases in/out
  // the head keeps its shape on a full turn (the round morph read as a deformed head); roundHead stays unused
  [c.earL, c.earR].forEach((e, i) => {
    const side = i ? 1 : -1, t = Math.min(1, Math.abs(turn));
    const isFar = (i ? -turn : turn) > 0, far = isFar ? t : 0, near = isFar ? 0 : t;
    const q = { up: up * (1 - t), far: far * (1 - slide), near: near * (1 - whole), droop, full: isFar ? slide : 0, hide: isFar ? 0 : Math.min(1, whole * 3) };
    const qr = { far: far * (1 - Math.min(1, lead)), full: isFar ? lead : 0 }; // rotation/scale weights where they differ
    let dx = 0, dy = 0, r = 0, sx = 1, sy = 1;
    for (const key in KF) {
      const [x, y, rr, kx, kyy] = KF[key], a = q[key], b = key in qr ? qr[key] : a;
      dx += x * a; dy += y * a; r += rr * b; sx *= 1 + (kx - 1) * b; sy *= 1 + (kyy - 1) * b;
    }
    const px = e.dataset.px, py = e.dataset.py;
    e.setAttribute('transform', `translate(${(-side * dx).toFixed(2)} ${(dy * ky).toFixed(2)}) rotate(${(-side * r).toFixed(2)} ${px} ${py}) `
      + `translate(${px} ${py}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-px} ${-py})`);
    if (c.earIn[i]) {
      c.earIn[i].setAttribute('opacity', (1 - near).toFixed(2));
      // fully turned, the far ear's light inner shrinks toward its base: a broad dark rim around it
      const k = isFar ? 1 - INNER_FULL[2] * whole : 1, [ix, iy] = INNER_FULL[i];
      c.earIn[i].setAttribute('transform', k === 1 ? '' : `translate(${ix} ${iy}) scale(${k.toFixed(3)}) translate(${-ix} ${-iy})`);
    }
    if (!c.head) finMorph(c, e, i, isFar ? slide : 0);
    e.style.opacity = isFar || c.keepNear ? '' : Math.max(0, 1 - whole * 3).toFixed(2); // the near ear is gone early: no sliver over the rounding head
  });
}

// Fully turned, the far ear rotates (EAR_KF.full) and its petal morphs into the fin (CAT_HEAD.big.fin): ear,
// its clip, the light inner and the outline edge all share their path commands, so their numbers interpolate.
// The fin is drawn in head units, so it is first mapped back through the inverse of the full-turn transform
// into the ear's own frame; at a full turn the transformed ear then lands exactly on the drawn fin.
const NUMS = /-?\d+(\.\d+)?/g;
function finMorph(c, e, i, k) {
  k = Math.round(k * 50) / 50;
  if (k === e._finK) return;
  e._finK = k;
  if (!e._fin) {
    const H = window.ASSETS.CAT_HEAD.big, parts = [], side = i ? 1 : -1, px = +e.dataset.px, py = +e.dataset.py;
    const [dx, dy, rr] = (c.kf || EAR_KF).full, th = side * rr * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th);
    // inverse of translate(-side*dx, dy) rotate(-side*rr, px, py), applied to each x y pair
    const local = (d) => {
      const v = d.match(NUMS).map(Number), o = [];
      for (let k = 0; k < v.length; k += 2) {
        const ux = v[k] + side * dx - px, uy = v[k + 1] - dy - py;
        o.push(ux * cs - uy * sn + px, ux * sn + uy * cs + py);
      }
      let n = 0;
      return d.replace(NUMS, () => o[n++].toFixed(2));
    };
    const add = (el, from, to) => { if (el) parts.push({ el, from, a: from.match(NUMS).map(Number), b: to.match(NUMS).map(Number) }); };
    // rigged species: every path with a data-fin target morphs (none: the ear only moves)
    if (c.rigged) for (const el of e.querySelectorAll('[data-fin]')) add(el, el.getAttribute('d'), local(el.dataset.fin));
    else {
      add(e.querySelector('.ep'), H.ear[i], local(H.fin.ear[i]));
      add(e.parentNode.querySelector('.ep' + i), H.ear[i], local(H.fin.ear[i]));
      add(e.querySelector('.ein'), H.inner[i], local(H.fin.inner[i]));
      add(e.querySelector('.eg'), H.edge[i], local(H.fin.edge[i]));
    }
    e._fin = parts;
  }
  for (const p of e._fin) { let n = 0; p.el.setAttribute('d', p.from.replace(NUMS, () => { const v = p.a[n] + (p.b[n] - p.a[n]) * k; n++; return v.toFixed(2); })); }
}

// Fully turned, the big cat's head (and the clip its patches use) morphs into a rounder shape.
const HEAD_NUMS = (d) => d.match(/-?\d+(\.\d+)?/g).map(Number);
const HEAD_A = HEAD_NUMS(window.ASSETS.CAT_HEAD.big.body), HEAD_B = HEAD_NUMS(window.ASSETS.CAT_HEAD.big.round);
function roundHead(c, k) {
  if (c.head || !c.hb.length) return;
  k = Math.round(k * 50) / 50;
  if (k === c.hbW) return;
  c.hbW = k;
  let n = 0;
  const d = window.ASSETS.CAT_HEAD.big.body.replace(/-?\d+(\.\d+)?/g, () => { const v = HEAD_A[n] + (HEAD_B[n] - HEAD_A[n]) * k; n++; return v.toFixed(2); });
  for (const p of c.hb) p.setAttribute('d', d);
}

function render(now, dt) {
  for (const c of cats) {
    const left = c.x - c.ox, top = c.y - c.oy;
    const th = c.rot * Math.PI / 180;
    const side = Math.min(1, Math.abs(Math.sin(th)));
    const dy = (c.dizzy || c.rot) ? (c.vh - c.vw) / 2 * side : 0;
    c.el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    c.el.style.zIndex = c.z;
    c.rotEl.style.transform = `translateY(${dy.toFixed(1)}px) rotate(${c.rot.toFixed(1)}deg)`;
    c.eyes.style.display = c.dizzy ? 'none' : '';
    c.dz.style.display = c.dizzy ? '' : 'none';
    behave(c, now, dt);
    c.stars.style.display = c.dizzy ? 'block' : 'none';
    if (c.dizzy) {
      const sx = left + c.vw / 2 + 9 * K * c.s * Math.sin(th) - 36;
      const sy = top + dy * 2 - 24;
      c.stars.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) scale(${Math.max(0.6, K).toFixed(2)})`;
      c.stars.style.zIndex = 9000;
    }
  }
}

// --- input from the main process (global mouse), click menu, slingshot ---
function hitTest(x, y) {
  let best = null;
  for (const c of cats) {
    const left = c.x - c.ox, top = c.y - c.oy;
    if (x >= left && x <= left + c.vw && y >= top && y <= top + c.vh && (!best || c.z > best.z)) best = c;
  }
  return best;
}
const inRect = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
let press = null, lastClick = null, menu = null, sling = null, propPress = null, propDrag = null;

// ---- click menu (pill buttons around a kitten) ----
const MENU_ITEMS = [
  { id: 'sling', color: '#E8892F' },
  { id: 'trick', color: '#4E9A43' },
  { id: 'team', color: '#3F7CAC' },
  { id: 'home', color: '#D9577E' },
];
function openMenu(c) {
  closeMenu();
  const el = document.createElement('div');
  el.className = 'menu';
  el.innerHTML = MENU_ITEMS.map((m) => `<div class="pill" data-id="${m.id}" style="background:${m.color}">${T('menu.' + m.id)}</div>`).join('');
  stage.append(el);
  menu = { cat: c, el, until: performance.now() / 1000 + 5 };
  c.menuHold = true;
}
function closeMenu() {
  if (!menu) return;
  menu.cat.menuHold = false;
  menu.el.remove();
  menu = null;
}
function placeMenu() {
  if (!menu) return;
  if (performance.now() / 1000 > menu.until || menu.cat.dragged || menu.cat.hit) { closeMenu(); return; }
  const c = menu.cat;
  menu.el.style.transform = `translate(${(c.x + c.w / 2 - 92).toFixed(1)}px, ${(c.y - c.oy - 58).toFixed(1)}px)`;
}
function menuAction(id, c) {
  closeMenu();
  if (id === 'sling') startSling(c);
  else if (id === 'trick') doTrick(c);
  else if (id === 'team') lineUp(c);
  else if (id === 'home') callHome(c);
}

// ---- tricks: a high hop with a full flip ----
function doTrick(c) {
  if (c.dragged || c.dizzy) return;
  const vy = Math.sqrt(2 * HOP_G * 3.2 * c.h);
  const air = 2 * vy / HOP_G;
  c.vy = -vy; c.vx = 0;
  c.trick = true; c.trickSpin = (Math.random() < 0.5 ? -1 : 1) * 360 / air;
  c.hopping = true; c.hop = 'air'; c.hit = false;
}

// ---- line up: every kitten on the floor hops toward this one ----
function lineUp(t) {
  const now = performance.now() / 1000;
  const others = cats.filter((o) => o.head && o !== t && o.onFloor && !o.dragged && !o.dizzy && !o.hit)
    .sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x));
  others.forEach((o, i) => {
    o.hopDir = Math.sign(t.x - o.x) || 1;
    o.burst = Math.min(8, Math.max(1, Math.ceil(Math.abs(t.x - o.x) / (1.4 * o.w)) - i));
    o.hopAt = now + 0.15 + i * 0.15;
    o.hop = 'rest';
  });
}

// ---- call back: fly home onto the top of the big cat's stack ----
function callHome(k) {
  const big = cats.find((c) => !c.head);
  if (!big || k === big) return;
  let colTop = big.y;
  for (const o of cats) if (o !== k && o !== big && overlapX(o, big) > 0 && o.y < colTop && o.support) colTop = o.y;
  const tx = big.x + big.w / 2 - k.w / 2 + rnd(-4, 4) * K, ty = colTop - k.h;
  const T = 0.75;
  k.vx = (tx - k.x) / T;
  k.vy = (ty - k.y - 0.5 * G * T * T) / T;
  k.homing = true; k.launched = true; k.hit = false; k.dizzy = false; k.rot = 0; k.hop = 'rest'; k.hopping = false;
}

// ---- slingshot ----
const SLING_R = 110;
function startSling(c) {
  cancelSling();
  const bx = c.x + c.w / 2;
  const fy = (c.onProp ? c.y + c.h : F);
  const el = document.createElement('div');
  el.className = 'sling';
  el.innerHTML = `<svg width="${W}" height="${F + 40}" style="position:absolute;left:0;top:0;overflow:visible">
<path class="wood" d="M${bx} ${fy}V${fy - 34}M${bx} ${fy - 34}L${bx - 18} ${fy - 62}M${bx} ${fy - 34}L${bx + 18} ${fy - 62}" stroke="#8C5C34" stroke-width="7" stroke-linecap="round" fill="none"/>
<line class="bandL" stroke="#6B3E25" stroke-width="3"/><line class="bandR" stroke="#6B3E25" stroke-width="3"/></svg>
<div class="tip" style="left:${bx - 110}px;top:${fy - 112}px">${T('sling.tip')}</div>`;
  stage.append(el);
  sling = { cat: c, el, tips: [[bx - 18, fy - 62], [bx + 18, fy - 62]], rest: [bx, fy - 60], pull: [0, 0], aiming: false };
  c.slung = true; c.hop = 'rest'; c.hopping = false; c.vx = 0; c.vy = 0;
}
function cancelSling() {
  if (!sling) return;
  sling.cat.slung = false;
  sling.el.remove();
  sling = null;
}
function fireSling() {
  const s = sling, c = s.cat;
  const [px, py] = s.pull, len = Math.hypot(px, py);
  cancelSling();
  if (len < 8) return;
  const power = Math.min(1, len / SLING_R) * 2600 * K;
  c.vx = -px / len * power; c.vy = -py / len * power;
  c.launched = true; c.groundY = c.y;
  c.spin = (px > 0 ? -1 : 1) * 300; c.hit = true;   // tumble like a ball while flying
}
function updateSling() {
  if (!sling) return;
  const s = sling, c = s.cat;
  const pos = [s.rest[0] + s.pull[0], s.rest[1] + s.pull[1]];
  c.x = pos[0] - c.w / 2; c.y = pos[1] - c.h / 2;
  const [L, R] = [s.el.querySelector('.bandL'), s.el.querySelector('.bandR')];
  for (const [ln, tip] of [[L, s.tips[0]], [R, s.tips[1]]]) {
    ln.setAttribute('x1', tip[0]); ln.setAttribute('y1', tip[1]);
    ln.setAttribute('x2', pos[0]); ln.setAttribute('y2', pos[1]);
  }
}

// ---- dust puff on a hard slingshot hit ----
function puff(x, y) {
  const el = document.createElement('div');
  el.className = 'puff';
  el.style.left = `${x - 20}px`; el.style.top = `${y - 20}px`;
  el.innerHTML = '<i></i><i></i><i></i><i></i>';
  stage.append(el);
  setTimeout(() => el.remove(), 600);
}

function startDrag(c, gx, gy, q) {
  last = { p: q, t: performance.now() }; vel = [0, 0];
  drag = { id: c.id, ox: gx - c.x, oy: gy - c.y };
  c.dragged = true; c.hit = false; c.dizzy = false; c.rot = 0; c.spin = 0; c.still = 0; c.homing = false; c.launched = false;
  c.z = ++zTop;
}

function onMouse(m) {
  const q = [m.x, m.y];
  const nowS = performance.now() / 1000;
  if (!ptr || Math.abs(q[0] - ptr[0]) + Math.abs(q[1] - ptr[1]) > 1) lastMove = nowS;
  ptr = q;
  if (m.right) { if (sling) cancelSling(); closeMenu(); }
  if (m.outside) closeMenu();

  if (m.grab) {
    const { x, y } = m.grab;
    // a pill in the menu?
    if (menu) {
      const pill = [...menu.el.querySelectorAll('.pill')].find((p) => inRect(p.getBoundingClientRect(), x, y));
      if (pill) { menuAction(pill.dataset.id, menu.cat); return; }
      closeMenu();
    }
    // the kitten sitting in the slingshot pouch?
    if (sling && Math.hypot(x - sling.rest[0] - sling.pull[0], y - sling.rest[1] - sling.pull[1]) < 40) {
      sling.aiming = true; sling.grab = [x - sling.pull[0], y - sling.pull[1]];
      return;
    }
    const c = hitTest(x, y);
    if (c) {
      if (m.grab.ctrl && c.head) { startSling(c); sling.aiming = true; sling.grab = [x, y]; return; }
      press = { cat: c, x, y, t: nowS };
      return;
    }
    const p = propAt(x, y);
    if (p) propPress = { prop: p, x, y };
    return;
  }

  if (m.down) {
    if (sling && sling.aiming) {
      let px = q[0] - sling.grab[0], py = q[1] - sling.grab[1];
      const len = Math.hypot(px, py);
      if (len > SLING_R) { px *= SLING_R / len; py *= SLING_R / len; }
      sling.pull = [px, py];
      return;
    }
    if (propPress && !propDrag && Math.hypot(q[0] - propPress.x, q[1] - propPress.y) > 4) {
      const p = propPress.prop;
      propDrag = { prop: p, ox: propPress.x - p.x, oy: propPress.y - p.y };
      props.splice(props.indexOf(p), 1); props.push(p); stage.insertBefore(p.el, stage.querySelector('.cat'));
    }
    if (propDrag) { moveProp(propDrag.prop, q[0] - propDrag.ox, q[1] - propDrag.oy); return; }
    if (press && !drag && Math.hypot(q[0] - press.x, q[1] - press.y) > 5) {
      if (press.cat.slung) cancelSling();
      startDrag(press.cat, press.x, press.y, q);
      press = null;
    }
    if (drag && last) {
      const now = performance.now();
      const dt = Math.max(8, now - last.t) / 1000;
      const v = [(q[0] - last.p[0]) / dt, (q[1] - last.p[1]) / dt];
      vel = [vel[0] * 0.75 + v[0] * 0.25, vel[1] * 0.75 + v[1] * 0.25];
      last = { p: q, t: now };
    }
    return;
  }

  // button released
  if (propDrag || propPress) { if (propDrag) saveProps(); propDrag = null; propPress = null; return; }
  if (sling && sling.aiming) { fireSling(); return; }
  if (drag) {
    const c = cats[drag.id];
    const stale = last && performance.now() - last.t > 80;
    const cap = (v) => Math.max(-VMAX, Math.min(VMAX, v));
    c.vx = stale ? 0 : cap(vel[0]);
    c.vy = stale ? 0 : cap(vel[1]);
    c.dragged = false; c.groundY = c.y;
    c.thrown = Math.hypot(c.vx, c.vy) > 150 * K;
    drag = null;
  } else if (press) {
    const c = press.cat;
    if (lastClick && lastClick.cat === c && nowS - lastClick.t < 0.35) { closeMenu(); callHome(c); lastClick = null; }
    else { lastClick = { cat: c, t: nowS }; if (c.head && !c.slung) openMenu(c); }
  }
  press = null;
}

function interactiveRects() {
  const r = cats.map((c) => [c.x - c.ox, c.y - c.oy, c.vw, c.vh]);
  for (const p of props) r.push([p.x, p.y, p.w, p.h]);
  if (menu) for (const p of menu.el.querySelectorAll('.pill')) { const b = p.getBoundingClientRect(); r.push([b.left, b.top, b.width, b.height]); }
  if (sling) r.push([sling.rest[0] + sling.pull[0] - 40, sling.rest[1] + sling.pull[1] - 40, 80, 80]);
  return { rects: r, right: !!sling, menu: !!menu };
}

function setWallpaper(w) {
  const wall = document.getElementById('wall');
  wall.style.backgroundColor = w.color;
  wall.style.backgroundImage = w.url ? `url("${encodeURI(w.url)}")` : 'none';
  wall.style.backgroundSize = w.size;
  wall.style.backgroundRepeat = w.repeat;
}

(async () => {
  const g = await window.pet.geometry();
  W = g.width; F = g.floor;
  setWallpaper(g.wallpaper);
  makeProps();
  makeCats();
  window.pet.onMouse(onMouse);
  // overlay input (macOS/Linux): the window only catches the mouse over pets/furniture/menus,
  // so DOM button events are reliable there; on macOS Option/Cmd stand in for Ctrl (Ctrl+click = right click)
  if (CFG.overlay) {
    addEventListener('mousedown', (e) => {
      if (e.button === 0 && !(CFG.platform === 'darwin' && e.ctrlKey)) window.pet.domMouse({ type: 'down', x: e.clientX, y: e.clientY, ctrl: e.ctrlKey || e.altKey || e.metaKey });
      else window.pet.domMouse({ type: 'right' });
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) window.pet.domMouse({ type: 'up' }); });
    addEventListener('contextmenu', (e) => e.preventDefault());
  }
  window.pet.onReset(() => { drag = null; press = null; propDrag = null; closeMenu(); cancelSling(); makeCats(); });
  window.pet.onConfig((cfg) => {
    const old = CFG;
    CFG = cfg;
    T = window.I18N.make(cfg.locale);
    SET = window.ASSETS.findSet(cfg.set);
    const propsChanged = JSON.stringify(old.props) !== JSON.stringify(cfg.props);
    if (propsChanged) { propDrag = null; propPress = null; makeProps(); }
    if (old.set !== cfg.set || old.kittens !== cfg.kittens || !Array.isArray(cfg.props)) {
      drag = null; press = null; closeMenu(); cancelSling(); makeCats();
    }
  });
  window.pet.onWallpaper(setWallpaper);
  let prev = performance.now(), acc = 0;
  const tick = (nowMs) => {
    const dt = Math.min(0.05, Math.max(0, (nowMs - prev) / 1000));
    acc += dt;
    prev = nowMs;
    while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; }
    render(nowMs / 1000, dt);
    updateSling();
    placeMenu();
    window.pet.sendRects(interactiveRects());
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
