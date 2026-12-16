// Settings window: pick a character set, kitten count and size, and lay out furniture on a mini map.
const A = window.ASSETS;
const FK_OF = (size) => size * 1.3;        // furniture scale used by the pet window
const BIG_W = 116, BIG_H = 146;             // big cat box at size 1 (pet window units)
let cfg = null, scr = null, scale = 1, T = (k) => k, langs = null;

const $ = (id) => document.getElementById(id);
const svgOf = (vw, vh, inner, attrs = '') => `<svg viewBox="0 0 ${vw} ${vh}" ${attrs}>${inner}</svg>`;

// ---------- characters: species list on the left, its colour variants on the right ----------
let viewSpecies = null;   // species being browsed (may differ from the active one until a variant is picked)
const setsOf = (sp) => A.sets.filter((s) => s.species === sp);
const preview = (s, key, w, h) => svgOf(120, 150, A.body(s) + A.bigHead(s, key), `width="${w}" height="${h}"`);
function renderSets() {
  const active = A.findSet(cfg.set);
  if (!viewSpecies) viewSpecies = active.species;
  $('species').innerHTML = A.species.map((sp) => {
    const list = setsOf(sp.id), shown = list.find((s) => s.id === cfg.set) || list[0];
    return `<div class="sp${sp.id === viewSpecies ? ' on' : ''}" data-sp="${sp.id}">${preview(shown, 'sp-' + sp.id, 34, 34)}
      <span class="n">${T('sp.' + sp.id)}</span><span class="c">${list.length > 1 ? list.length : ''}</span></div>`;
  }).join('');
  const list = setsOf(viewSpecies);
  $('vhead').innerHTML = `${T('set.colours')}<small>${list.length > 1 ? '' : T('set.oneColour')}</small>`;
  $('sets').innerHTML = list.map((s, i) => `<div class="set${s.id === cfg.set ? ' on' : ''}" data-id="${s.id}" title="${s.note}">
    <div class="pv">${preview(s, 'pb' + i, 50, 62)}${svgOf(120, 100, A.smallHead(s, 'ps' + i), 'width="34" height="28"')}</div>
    <div class="name">${s.name}</div></div>`).join('');
}
$('species').addEventListener('click', (e) => {
  const el = e.target.closest('.sp');
  if (!el) return;
  viewSpecies = el.dataset.sp;
  const list = setsOf(viewSpecies);
  // a species with a single colour is picked right away
  if (list.length === 1 && list[0].id !== cfg.set) window.settings.set({ set: list[0].id });
  else renderSets();
});
$('sets').addEventListener('click', (e) => {
  const el = e.target.closest('.set');
  if (!el || el.dataset.id === cfg.set) return;
  window.settings.set({ set: el.dataset.id });
});

// ---------- sliders ----------
function renderSliders() {
  $('layerCtl').hidden = !cfg.overlay;   // only macOS/Linux have a choice
  $('layer').value = cfg.layer || 'top';
  $('kittens').value = cfg.kittens; $('kittensV').textContent = cfg.kittens;
  $('size').value = cfg.size; $('sizeV').textContent = Math.round(cfg.size * 100) + '%';
}
$('layer').addEventListener('change', (e) => window.settings.set({ layer: e.target.value }));   // restarts the app
$('kittens').addEventListener('input', (e) => { $('kittensV').textContent = e.target.value; });
$('kittens').addEventListener('change', (e) => window.settings.set({ kittens: Number(e.target.value) }));
$('size').addEventListener('input', (e) => { $('sizeV').textContent = Math.round(e.target.value * 100) + '%'; });
// changing the size reloads the pet window; furniture positions are kept
$('size').addEventListener('change', (e) => window.settings.set({ size: Number(e.target.value) }));

// ---------- language ----------
function renderText() {
  T = window.I18N.make(cfg.locale);
  document.documentElement.lang = cfg.locale;
  document.title = 'PetPeek – ' + T('set.title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = T(el.dataset.i18n);
  $('floor').dataset.label = T('set.taskbar');
  if (langs && !$('lang').options.length) {
    $('lang').innerHTML = `<option value="auto"></option>` + Object.entries(langs).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  }
  if ($('lang').options.length) { $('lang').options[0].textContent = T('set.auto'); $('lang').value = cfg.lang || 'auto'; }
  $('palette').innerHTML = Object.entries(A.props).map(([k, p]) =>
    `<div class="item" draggable="true" data-kind="${k}">${svgOf(p.vw, p.vh, p.svg)}<span>${T('prop.' + k)}</span></div>`).join('');
}
$('lang').addEventListener('change', (e) => window.settings.set({ lang: e.target.value }));

// ---------- furniture palette ----------
$('palette').addEventListener('dragstart', (e) => {
  const it = e.target.closest('.item');
  if (it) e.dataTransfer.setData('text/kind', it.dataset.kind);
});

// ---------- mini map ----------
const map = $('map');
function layoutMap() {
  const w = map.parentElement.clientWidth;
  scale = w / scr.width;
  map.style.width = w + 'px';
  map.style.height = scr.height * scale + 'px';
  $('floor').style.height = (scr.height - scr.floor) * scale + 'px';
}
const propSize = (kind) => { const p = A.props[kind], fk = FK_OF(cfg.size); return [p.vw * fk, p.vh * fk]; };
const clampProp = (kind, x, y) => { const [w, h] = propSize(kind); return [Math.max(0, Math.min(scr.width - w, x)), Math.max(0, Math.min(scr.floor - h, y))]; };

function renderMap() {
  layoutMap();
  for (const el of map.querySelectorAll('.p, .bigcat')) el.remove();
  // where the big cat stands, for reference
  const s = A.findSet(cfg.set), k = cfg.size;
  const big = document.createElement('div');
  big.className = 'bigcat';
  const bx = scr.width - Math.round(360 * k);
  big.style.cssText = `left:${bx * scale}px;top:${(scr.floor - BIG_H * k) * scale}px;width:${BIG_W * k * scale}px;height:${BIG_H * k * scale}px`;
  big.innerHTML = svgOf(120, 150, A.body(s) + A.bigHead(s, 'mapcat'), 'width="100%" height="100%" preserveAspectRatio="none"');
  map.append(big);
  (cfg.props || []).forEach((p, i) => {
    const d = A.props[p.kind];
    if (!d) return;
    const [w, h] = propSize(p.kind);
    const el = document.createElement('div');
    el.className = 'p';
    el.dataset.i = i;
    el.title = T('prop.' + p.kind);
    el.style.cssText = `left:${p.x * scale}px;top:${p.y * scale}px;width:${w * scale}px;height:${h * scale}px`;
    el.innerHTML = svgOf(d.vw, d.vh, d.svg) + `<div class="x" title="${T('set.remove')}">×</div>`;
    map.append(el);
  });
}

function commitProps(list) {
  cfg.props = list;
  renderMap();
  window.settings.set({ props: list });
}

// move or delete placed furniture
let moving = null;
map.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.p');
  if (!el) return;
  const i = Number(el.dataset.i);
  if (e.target.classList.contains('x')) { commitProps(cfg.props.filter((_, j) => j !== i)); return; }
  const r = map.getBoundingClientRect(), p = cfg.props[i];
  moving = { i, el, dx: (e.clientX - r.left) / scale - p.x, dy: (e.clientY - r.top) / scale - p.y };
  el.setPointerCapture(e.pointerId);
});
map.addEventListener('pointermove', (e) => {
  if (!moving) return;
  const r = map.getBoundingClientRect(), p = cfg.props[moving.i];
  [p.x, p.y] = clampProp(p.kind, (e.clientX - r.left) / scale - moving.dx, (e.clientY - r.top) / scale - moving.dy).map(Math.round);
  moving.el.style.left = p.x * scale + 'px';
  moving.el.style.top = p.y * scale + 'px';
});
map.addEventListener('pointerup', () => {
  if (!moving) return;
  moving = null;
  commitProps([...cfg.props]);
});

// drop new furniture from the palette: it lands on the taskbar unless dropped higher up
map.addEventListener('dragover', (e) => { e.preventDefault(); map.classList.add('drop'); });
map.addEventListener('dragleave', () => map.classList.remove('drop'));
map.addEventListener('drop', (e) => {
  e.preventDefault();
  map.classList.remove('drop');
  const kind = e.dataTransfer.getData('text/kind');
  if (!A.props[kind]) return;
  const r = map.getBoundingClientRect(), [w, h] = propSize(kind);
  const cx = (e.clientX - r.left) / scale, cy = (e.clientY - r.top) / scale;
  const [x, y] = clampProp(kind, cx - w / 2, cy - h / 2);
  commitProps([...(cfg.props || []), { kind, x: Math.round(x), y: Math.round(y) }]);
});

$('clear').addEventListener('click', () => commitProps([]));
$('defaults').addEventListener('click', () => window.settings.set({ props: null }));
window.addEventListener('resize', () => cfg && renderMap());

function apply(state) {
  cfg = state.config; scr = state.screen; if (state.langs) langs = state.langs;
  renderText(); renderSets(); renderSliders(); if (!moving) renderMap();
}
window.settings.onConfig(apply);
window.settings.get().then(apply);
