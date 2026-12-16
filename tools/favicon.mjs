/**
 * FAVICON — the cover's flower, drawn from the same rules as css/cover.css,
 * in the same order of depth. Lengths in units of h (the heart's radius).
 *
 * Lens (.lens): two circles of radius r = L / (2·sin(α/2)), centres
 * d = 2r·cos(α/2) apart, across the chord of length L along the angle a.
 * The ink band lies inside: the fill is the same lens with r − edge.
 *
 *   1. Planes (.rose__plane), base at the centre, edge = paint-thick:
 *        yellow  a = −90°  α = 60°   L = φ²
 *        red     a = −18°  α = 90°   L = √5
 *        violet  a = 198°  α = 90°   L = √5
 *        blue    a = 54°   α = 150°  L = 2
 *        cyan    a = 126°  α = 150°  L = 2
 *   2. Crown circles (.crown__circle): ten, at −72° + i·36°, centre at
 *      c1 = √5 / (2·cos 18°), outer radius ρ1 = 1/φ, ink paint-thin.
 *   3. Crown lenses (.crown__lens): the overlap of two neighbouring crown
 *      circles, a = −90° + i·36°, L = 1 from 1/φ out; white on the voices,
 *      green in the gaps; edge = paint-thin.
 *   4. The heart (.rose__heart): outer radius 1, ink paint-thick, linen.
 *
 * Ink widths keep the cover's ratio to h (8 and 4 px at h = 164 px, the
 * 1920 × 1080 cover). Colours are the tokens' (css/tokens.css). The flower
 * is fitted to a 64-unit square by its own bounding box.
 * Run: node tools/favicon.mjs  → public/favicon.svg
 */
import { writeFileSync } from 'node:fs';

const PHI = (1 + Math.sqrt(5)) / 2;
const rad = (d) => (d * Math.PI) / 180;
const dir = (a) => [Math.cos(rad(a)), Math.sin(rad(a))];

const INK = '#17150f';
const LINEN = '#f3ead6';
const WHITE = '#ffffff';
const SPROUT = '#4e7c3a';
const THICK = 8 / 164.15625; // --paint-thick / --h
const THIN = 4 / 164.15625; // --paint-thin / --h
const RHO1 = 1 / PHI;
const C1 = Math.sqrt(5) / (2 * Math.cos(rad(18)));

// A lens from its chord midpoint, its direction a, arc radius r, centre gap d
const lens = (mid, a, r, d, edge, fill) => ({ kind: 'lens', mid, a, r, d, edge, fill });
const planes = [
  { a: -90, alpha: 60, len: PHI * PHI, fill: '#f2b705' },
  { a: -18, alpha: 90, len: Math.sqrt(5), fill: '#d81e3f' },
  { a: 54, alpha: 150, len: 2, fill: '#0047ab' },
  { a: 126, alpha: 150, len: 2, fill: '#0f7f8c' },
  { a: 198, alpha: 90, len: Math.sqrt(5), fill: '#4b2e83' },
].map(({ a, alpha, len, fill }) => {
  const r = len / (2 * Math.sin(rad(alpha) / 2));
  const [ux, uy] = dir(a);
  return lens([ux * len / 2, uy * len / 2], a, r, 2 * r * Math.cos(rad(alpha) / 2), THICK, fill);
});
const crownCircles = Array.from({ length: 10 }, (_, i) => {
  const [ux, uy] = dir(-72 + i * 36);
  return { kind: 'circle', c: [C1 * ux, C1 * uy], r: RHO1 - THIN / 2, stroke: THIN, fill: 'none' };
});
const crownLenses = Array.from({ length: 10 }, (_, i) => {
  const a = -90 + i * 36;
  const [ux, uy] = dir(a);
  const base = 1 / PHI;
  return lens([ux * (base + 0.5), uy * (base + 0.5)], a, RHO1, 2 * C1 * Math.sin(rad(18)), THIN, i % 2 ? SPROUT : WHITE);
});
const heart = { kind: 'circle', c: [0, 0], r: 1 - THICK / 2, stroke: THICK, fill: LINEN };
const shapes = [...planes, ...crownCircles, ...crownLenses, heart];

// The two tips of a lens of arc radius R (centres ±d/2 across the chord)
const tips = ({ mid, a, d }, R) => {
  const half = Math.sqrt(R * R - (d / 2) ** 2);
  const [ux, uy] = dir(a);
  return [[mid[0] - ux * half, mid[1] - uy * half], [mid[0] + ux * half, mid[1] + uy * half]];
};

// Bounding box: every lens arc and every circle, sampled
const pts = [];
for (const s of shapes) {
  if (s.kind === 'circle') {
    const R = s.r + s.stroke / 2;
    for (let t = 0; t < 360; t += 2) pts.push([s.c[0] + R * Math.cos(rad(t)), s.c[1] + R * Math.sin(rad(t))]);
  } else {
    const [px, py] = dir(s.a + 90);
    for (const side of [1, -1]) {
      const c = [s.mid[0] + side * px * s.d / 2, s.mid[1] + side * py * s.d / 2];
      const o = [s.mid[0] - side * px * s.d / 2, s.mid[1] - side * py * s.d / 2];
      for (let t = 0; t < 360; t += 1) {
        const p = [c[0] + s.r * Math.cos(rad(t)), c[1] + s.r * Math.sin(rad(t))];
        if (Math.hypot(p[0] - o[0], p[1] - o[1]) <= s.r + 1e-9) pts.push(p);
      }
    }
  }
}
const minX = Math.min(...pts.map((p) => p[0]));
const maxX = Math.max(...pts.map((p) => p[0]));
const minY = Math.min(...pts.map((p) => p[1]));
const maxY = Math.max(...pts.map((p) => p[1]));
const SIZE = 64;
const MARGIN = 1;
const k = (SIZE - 2 * MARGIN) / Math.max(maxX - minX, maxY - minY);
const ox = SIZE / 2 - ((minX + maxX) / 2) * k;
const oy = SIZE / 2 - ((minY + maxY) / 2) * k;
const f = (v) => +v.toFixed(2);
const X = (x) => f(ox + x * k);
const Y = (y) => f(oy + y * k);

const lensPath = (s, R, fill) => {
  const [p, q] = tips(s, R);
  const r = f(R * k);
  return `<path d="M${X(p[0])} ${Y(p[1])}A${r} ${r} 0 0 1 ${X(q[0])} ${Y(q[1])}A${r} ${r} 0 0 1 ${X(p[0])} ${Y(p[1])}Z" fill="${fill}"/>`;
};
const body = shapes.map((s) => s.kind === 'circle'
  ? `<circle cx="${X(s.c[0])}" cy="${Y(s.c[1])}" r="${f(s.r * k)}" fill="${s.fill}" stroke="${INK}" stroke-width="${f(s.stroke * k)}"/>`
  : lensPath(s, s.r, INK) + lensPath(s, s.r - s.edge, s.fill)).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">${body}</svg>\n`;
writeFileSync(new URL('../public/favicon.svg', import.meta.url), svg);
console.log(`${svg.length} bytes, h = ${f(k)} units`);
