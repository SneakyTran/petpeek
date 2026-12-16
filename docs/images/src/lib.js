// Shared helpers for the README image pages. Art comes from ../../../assets.js + species.js.
(function () {
  const A = window.ASSETS;
  let n = 0;
  const look = (dx, dy) => (dx || dy) ? `<style>#pp${n} .pl,#pp${n} .pr{transform:translate(${dx}px,${dy}px)}</style>` : '';
  // big pet: 120x150 viewBox; kitten head: 120x100 viewBox. h = rendered height in px.
  window.PET = {
    sets: A.sets, species: A.species, props: A.props,
    setsOf: (sp) => A.sets.filter((s) => s.species === sp),
    big(id, h, o = {}) {
      const s = A.findSet(id); n++;
      return `<svg id="pp${n}" class="pet" viewBox="0 0 120 150" width="${h * 0.8}" height="${h}">${look(o.dx || 0, o.dy || 0)}${A.body(s)}${A.bigHead(s, 'b' + n)}</svg>`;
    },
    kit(id, h, o = {}) {
      const s = A.findSet(id); n++;
      return `<svg id="pp${n}" class="pet" viewBox="0 0 120 100" width="${h * 1.2}" height="${h}">${look(o.dx || 0, o.dy || 0)}${A.smallHead(s, 'k' + n)}</svg>`;
    },
    prop(kind, scale) {
      const p = A.props[kind];
      return `<svg class="prop" viewBox="0 0 ${p.vw} ${p.vh}" width="${p.vw * scale}" height="${p.vh * scale}">${p.svg}</svg>`;
    },
  };
})();
// Torn-paper strip: a polygon whose top edge is jagged. Returns an absolutely positioned svg.
window.PET.tear = function (w, h, fill, seed = 1, amp = 7, step = 14, style = '') {
  let s = seed * 9301 + 49297;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  let d = `M0 ${h} L0 ${amp + r() * amp}`;
  for (let x = step; x < w + step; x += step * (0.6 + r() * 0.8)) d += ` L${Math.min(x, w).toFixed(1)} ${(amp + (r() - 0.5) * amp * 1.6).toFixed(1)}`;
  d += ` L${w} ${h} Z`;
  return `<svg class="tear" style="${style}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="${fill}"/><path d="${d}" fill="url(#grain)" opacity=".5"/></svg>`;
};
