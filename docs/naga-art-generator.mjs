// Generates client/public/art/naga-stepwell.svg (the loading-screen art): a five-hooded naga
// rising out of a firelit stepwell under a cusped temple arch, four adventurers facing it.
// Original artwork. To change it, edit this file, then run:
//   node docs/naga-art-generator.mjs client/public/art/naga-stepwell.svg
import { writeFileSync } from 'node:fs';

const W = 1400, H = 1400;
const f = (n) => Math.round(n * 10) / 10;
let seed = 7;
const rnd = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- geometry helpers -------------------------------------------------------
const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};
/** Sample a chain of cubic segments [[p0,p1,p2,p3], ...] into points. */
function sampleChain(chain, perSeg = 50) {
  const pts = [];
  chain.forEach((seg, si) => {
    for (let i = si === 0 ? 0 : 1; i <= perSeg; i++) pts.push(bez(...seg, i / perSeg));
  });
  return pts;
}
function frames(pts) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    return { p, t: [tx, ty], n: [-ty, tx] };
  });
}
const poly = (pts) => 'M' + pts.map((p) => `${f(p[0])},${f(p[1])}`).join('L') + 'Z';
/** A tube along a spine with a varying width; returns the outline and frames. */
function tube(chain, width) {
  const fr = frames(sampleChain(chain));
  const L = fr.map((q, i) => { const w = width(i / (fr.length - 1)) / 2; return [q.p[0] + q.n[0] * w, q.p[1] + q.n[1] * w]; });
  const R = fr.map((q, i) => { const w = width(i / (fr.length - 1)) / 2; return [q.p[0] - q.n[0] * w, q.p[1] - q.n[1] * w]; });
  return { d: poly([...L, ...R.reverse()]), fr, width };
}
/** Scales along a tube: rows of small arcs following the body. */
function scales(tb, from = -0.42, to = 0.18, step = 3) {
  let d = '';
  const n = tb.fr.length;
  for (let i = 2; i < n - 2; i += step) {
    const q = tb.fr[i];
    const w = tb.width(i / (n - 1));
    const off = (i / step) % 2 ? 0.5 : 0;
    const cols = Math.max(3, Math.round(w / 17));
    for (let c = 0; c < cols; c++) {
      const u = from + ((c + off) / cols) * (to - from);
      const cx = q.p[0] + q.n[0] * u * w, cy = q.p[1] + q.n[1] * u * w;
      const r = Math.min(9, w / cols / 1.6);
      const ax = cx + q.n[0] * r, ay = cy + q.n[1] * r;
      const bx = cx - q.n[0] * r, by = cy - q.n[1] * r;
      const kx = cx - q.t[0] * r * 1.3, ky = cy - q.t[1] * r * 1.3;
      d += `M${f(ax)},${f(ay)}Q${f(kx)},${f(ky)} ${f(bx)},${f(by)}`;
    }
  }
  return d;
}
/** The pale belly band on one side of a tube, with plates across it. */
function belly(tb, side = -1, frac = 0.3) {
  const n = tb.fr.length;
  const outer = [], inner = [];
  let plates = '';
  tb.fr.forEach((q, i) => {
    const w = tb.width(i / (n - 1)) / 2;
    const o = [q.p[0] + side * q.n[0] * w * 0.96, q.p[1] + side * q.n[1] * w * 0.96];
    const m = [q.p[0] + side * q.n[0] * w * (0.96 - frac * 2), q.p[1] + side * q.n[1] * w * (0.96 - frac * 2)];
    outer.push(o); inner.push(m);
    if (i % 4 === 0 && i > 0 && i < n - 1) plates += `M${f(o[0])},${f(o[1])}L${f(m[0])},${f(m[1])}`;
  });
  return { d: poly([...outer, ...inner.reverse()]), plates };
}

// ---- the arch: a cusped (scalloped) pointed arch ---------------------------
function cuspedArch(cx, spring, half, apex, lobes = 9) {
  // A pointed arch as two arcs; points along it, then a lobe between each pair.
  const pts = [];
  const N = lobes * 2;
  for (let i = 0; i <= N; i++) {
    const t = i / N; // 0 left springing → 1 right springing
    const s = t < 0.5 ? t * 2 : (1 - t) * 2; // 0 at springing → 1 at apex
    const ang = (s * Math.PI) / 2;
    const x = t < 0.5 ? cx - half * Math.cos(ang) : cx + half * Math.cos(ang);
    const y = spring - (spring - apex) * Math.pow(Math.sin(ang), 0.85);
    pts.push([x, y]);
  }
  let d = `M${cx - half},${H + 10}L${cx - half},${spring}`;
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[i + 1];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    // bulge each lobe inward (towards the opening's centre)
    const vx = cx - mx, vy = (spring + 80) - my;
    const vl = Math.hypot(vx, vy);
    const k = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.45;
    d += `Q${f(mx + (vx / vl) * k)},${f(my + (vy / vl) * k)} ${f(b[0])},${f(b[1])}`;
  }
  d += `L${cx + half},${H + 10}Z`;
  return d;
}

// ---- the naga ---------------------------------------------------------------
const neck = [745, 610];
const bodyChain = [
  [neck, [760, 700], [990, 720], [980, 860]],
  [[980, 860], [970, 1000], [700, 980], [760, 1120]],
  [[760, 1120], [800, 1230], [1060, 1250], [1180, 1420]],
];
const body = tube(bodyChain, (t) => 92 + t * 120);
const coilChain = [
  [[1430, 900], [1240, 940], [1050, 1050], [1110, 1170]],
  [[1110, 1170], [1160, 1270], [1330, 1260], [1430, 1330]],
];
const coil = tube(coilChain, (t) => 150 - t * 20);
const bodyBelly = belly(body, -1, 0.17);
const coilBelly = belly(coil, 1, 0.15);

const HOOD = 'M0,-170C95,-172 132,-80 128,8C124,86 60,128 34,182L-34,182C-60,128 -124,86 -128,8C-132,-80 -95,-172 0,-170Z';
const HOOD_FRONT = 'M0,-120C56,-120 78,-60 76,4C74,66 34,104 20,150L-20,150C-34,104 -74,66 -76,4C-78,-60 -56,-120 0,-120Z';
const HEAD = 'M0,-232C40,-232 56,-206 52,-182C48,-160 26,-150 0,-150C-26,-150 -48,-160 -52,-182C-56,-206 -40,-232 0,-232Z';
const hoodCentre = [745, 430];
const pivot = [745, 640];
function hood(angle, scale, tone, main = false) {
  const [hx, hy] = hoodCentre;
  const t = `rotate(${angle} ${pivot[0]} ${pivot[1]}) translate(${hx} ${hy}) scale(${scale})`;
  let g = `<g transform="${t}">`;
  g += `<path d="${HOOD}" transform="translate(-7 4)" fill="#ff8a3d" opacity=".55" filter="url(#soft)"/>`;
  g += `<path d="${HOOD}" fill="url(#${tone})" stroke="#07140f" stroke-width="3"/>`;
  g += `<path d="${HOOD_FRONT}" fill="url(#hoodFront)" opacity="${main ? 0.95 : 0.7}"/>`;
  // ventral bands on the hood front
  let bands = '';
  for (let y = -100; y < 150; y += 17) bands += `M-90,${y}L90,${y + 6}`;
  g += `<path d="${bands}" stroke="#2b3a1c" stroke-width="2.2" opacity=".45" clip-path="url(#hoodFrontClip)"/>`;
  // the spectacle marking of a cobra's hood, in bronze
  g += `<g fill="none" stroke="#0f2a20" stroke-width="5" opacity="${main ? 0.75 : 0.5}"><ellipse cx="-34" cy="-46" rx="20" ry="14"/><ellipse cx="34" cy="-46" rx="20" ry="14"/></g><g fill="#d9a650" opacity="${main ? 0.8 : 0.5}"><circle cx="-34" cy="-46" r="5"/><circle cx="34" cy="-46" r="5"/></g>`;
  g += `<path d="${HEAD}" fill="url(#${tone})" stroke="#07140f" stroke-width="3"/>`;
  g += `<path d="M-40,-200Q0,-222 40,-200" stroke="#9fd6bf" stroke-width="3" fill="none" opacity=".35"/>`;
  // eyes glow ember-orange
  g += `<g filter="url(#glow)"><ellipse cx="-24" cy="-190" rx="9" ry="6" fill="#ffb347"/><ellipse cx="24" cy="-190" rx="9" ry="6" fill="#ffb347"/></g>`;
  g += `<path d="M-27,-195L-21,-185M27,-195L21,-185" stroke="#3a1206" stroke-width="2.5"/>`;
  if (main) {
    // open jaw, fangs and a forked tongue
    g += `<path d="M-40,-166C-30,-120 30,-120 40,-166C20,-150 -20,-150 -40,-166Z" fill="#2a0806" stroke="#07140f" stroke-width="2"/>`;
    g += `<path d="M-24,-158L-19,-134L-14,-156ZM24,-158L19,-134L14,-156Z" fill="#f3e6c8"/>`;
    g += `<path d="M0,-140C-6,-110 -30,-96 -52,-90M-52,-90L-66,-96M-52,-90L-62,-78" stroke="#c4482b" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  }
  return g + '</g>';
}

// ---- an adventurer silhouette (feet at 0,0; ~190 tall; facing right) --------
function figure(kind, x, y, s = 1) {
  const parts = [];
  const body = [];
  // head with a turban, torso, legs in a braced stance
  body.push(`<circle cx="2" cy="-168" r="14"/>`);
  body.push(`<path d="M-12,-182C-6,-196 14,-196 18,-180C10,-186 -2,-186 -12,-182Z"/>`);
  body.push(`<path d="M-15,-152L17,-152L22,-96L-20,-96Z"/>`);
  body.push(`<path d="M-20,-98L22,-98L34,-60L58,0L40,0L18,-52L2,-74L-12,-44L-34,0L-52,0L-30,-56Z"/>`);
  let arms = '', gear = '', glow = '';
  if (kind === 'warrior') {
    // talwar raised high, a dhal (shield) on the off arm
    arms = 'M10,-146L36,-178L52,-206M-8,-144L-30,-118L-18,-96';
    gear = '<path d="M50,-206C78,-250 104,-276 138,-292C112,-268 88,-244 58,-200Z"/><path d="M44,-208L60,-200" stroke-width="6"/><circle cx="-30" cy="-110" r="27"/>';
    body.push('<path d="M-22,-96L24,-96L36,-40L-30,-40Z"/>');
  } else if (kind === 'archer') {
    // drawing a bow up towards the naga
    arms = 'M12,-148L46,-170L70,-190M8,-146L20,-150L34,-160';
    gear = '<path d="M60,-250C112,-226 112,-150 74,-128" fill="none" stroke-width="5"/><path d="M60,-250L34,-160L74,-128" fill="none" stroke-width="1.6" opacity=".9"/><path d="M34,-160L96,-206" stroke-width="2.4"/>';
  } else if (kind === 'mystic') {
    // lifting a diya; robe flares to the ground
    arms = 'M8,-146L28,-176L36,-208M-10,-146L-26,-112L-12,-92';
    gear = '<path d="M-24,-98L26,-98L44,0L-46,0Z"/><path d="M22,-214Q36,-206 50,-214L46,-220L26,-220Z"/>';
    glow = '<circle cx="36" cy="-226" r="7" fill="#ffd98a" filter="url(#glow)"/>';
  } else {
    // guardian: a trishul (trident) planted, braced behind
    arms = 'M12,-148L40,-130L58,-118M-10,-146L-20,-112';
    gear = '<path d="M64,8L64,-250" stroke-width="5"/><path d="M44,-236C44,-262 50,-270 64,-282C78,-270 84,-262 84,-236M64,-282L64,-250" fill="none" stroke-width="5"/>';
    body.push('<path d="M-22,-96L24,-96L30,-48L-26,-48Z"/>');
  }
  const ink = `<g>${body.join('')}${gear}<path d="${arms}" fill="none" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  parts.push(`<g transform="translate(${x - 4} ${y}) scale(${s})" fill="#ff7a2e" stroke="#ff7a2e" opacity=".75" filter="url(#soft)">${ink}</g>`);
  parts.push(`<g transform="translate(${x} ${y}) scale(${s})" fill="#0c0503" stroke="#0c0503">${ink}</g>`);
  if (glow) parts.push(`<g transform="translate(${x} ${y}) scale(${s})">${glow}</g>`);
  return parts.join('');
}

// ---- stone: back wall, stepwell stairs, rubble ------------------------------
function wallBlocks() {
  let d = '';
  for (let row = 0; row < 18; row++) {
    const y = 180 + row * 52;
    d += `M0,${y}L${W},${y}`;
    const off = row % 2 ? 60 : 0;
    for (let x = off; x < W; x += 120) d += `M${x},${y}L${x},${y + 52}`;
  }
  return d;
}
function stairs() {
  // Two flights of a stepwell descending towards the centre from each side.
  let lit = '', dark = '';
  for (let i = 0; i < 9; i++) {
    const y = 760 + i * 38;
    const xL = 140 + i * 46;
    lit += `M0,${y}L${xL},${y}L${xL},${y + 7}L0,${y + 7}Z`;
    dark += `M0,${y + 7}L${xL},${y + 7}L${xL},${y + 38}L0,${y + 38}Z`;
    const xR = W - 150 - i * 40;
    lit += `M${W},${y - 60}L${xR},${y - 60}L${xR},${y - 53}L${W},${y - 53}Z`;
    dark += `M${W},${y - 53}L${xR},${y - 53}L${xR},${y - 22}L${W},${y - 22}Z`;
  }
  return { lit, dark };
}
function rubble() {
  let out = '';
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = 1260 + rnd() * 150, s = 40 + rnd() * 90, a = rnd() * 60 - 30;
    const k = Array.from({ length: 5 }, (_, j) => {
      const ang = (j / 5) * Math.PI * 2 + rnd() * 0.5;
      const r = s * (0.6 + rnd() * 0.4);
      return [Math.cos(ang) * r, Math.sin(ang) * r * 0.6];
    });
    out += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="${poly(k)}" fill="#120705"/><path d="${poly(k)}" fill="none" stroke="#e0763a" stroke-width="2" opacity="${f(0.25 + rnd() * 0.35)}" stroke-dasharray="${f(s)} ${f(s * 3)}"/></g>`;
  }
  return out;
}
function embers() {
  let out = '';
  for (let i = 0; i < 46; i++) {
    const x = 200 + rnd() * 1000, y = 900 + rnd() * 450, r = 1.2 + rnd() * 2.6;
    const dur = 5 + rnd() * 7, delay = -rnd() * 12;
    out += `<circle class="em" cx="${f(x)}" cy="${f(y)}" r="${f(r)}" style="animation-duration:${f(dur)}s;animation-delay:${f(delay)}s"/>`;
  }
  return out;
}
function brazier(x, y) {
  return `<g transform="translate(${x} ${y})">
  <circle r="160" fill="url(#fireGlow)"/>
  <path d="M-46,0L46,0L30,30L-30,30Z" fill="#1a0a05" stroke="#5c3a1c" stroke-width="3"/>
  <path d="M-6,30L-14,140M6,30L14,140M-26,140L26,140" stroke="#1a0a05" stroke-width="8"/>
  <g class="flame"><path d="M-40,2C-44,-40 -14,-60 -8,-110C10,-70 44,-52 38,2Z" fill="#d2481c"/>
  <path d="M-24,2C-26,-28 -6,-44 0,-82C12,-50 30,-30 24,2Z" fill="#ff9a3d"/>
  <path d="M-10,2C-12,-16 -2,-26 2,-50C10,-30 16,-16 12,2Z" fill="#ffe0a0"/></g></g>`;
}

const st = stairs();
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<!-- The Unwritten Realms: a naga rises from the drowned stepwell. Original artwork, generated. -->
<style>
.em{fill:#ffb35c;animation:rise linear infinite;transform-box:fill-box}
@keyframes rise{0%{transform:translate(0,0);opacity:0}10%{opacity:.9}100%{transform:translate(-40px,-520px);opacity:0}}
.flame{transform-origin:0 2px;animation:flick 1.6s ease-in-out infinite alternate}
@keyframes flick{0%{transform:scale(1,1)}50%{transform:scale(1.06,.94)}100%{transform:scale(.96,1.08)}}
.breathe{transform-origin:745px 640px;animation:breathe 6s ease-in-out infinite}
@keyframes breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px) rotate(-.6deg)}}
@media (prefers-reduced-motion:reduce){.em,.flame,.breathe{animation:none}.em{opacity:.6}}
</style>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0503"/><stop offset=".38" stop-color="#2a0d06"/><stop offset=".72" stop-color="#8a2c12"/><stop offset="1" stop-color="#3c1308"/></linearGradient>
<radialGradient id="pit" cx="430" cy="1060" r="760" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb05a" stop-opacity=".95"/><stop offset=".25" stop-color="#f0702e" stop-opacity=".75"/><stop offset=".6" stop-color="#b8361a" stop-opacity=".35"/><stop offset="1" stop-color="#b8361a" stop-opacity="0"/></radialGradient>
<radialGradient id="halo" cx="745" cy="380" r="420" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5e9c86" stop-opacity=".28"/><stop offset="1" stop-color="#5e9c86" stop-opacity="0"/></radialGradient>
<radialGradient id="fireGlow"><stop offset="0" stop-color="#ffb05a" stop-opacity=".7"/><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"/></radialGradient>
<radialGradient id="vignette" cx=".5" cy=".55" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></radialGradient>
<linearGradient id="skin" x1="480" y1="0" x2="1150" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6e8a3a"/><stop offset=".35" stop-color="#2f6a4e"/><stop offset=".75" stop-color="#173d30"/><stop offset="1" stop-color="#0b1f19"/></linearGradient>
<linearGradient id="skinMain" x1="-130" y1="0" x2="130" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7a9a40"/><stop offset=".45" stop-color="#2f6a4e"/><stop offset="1" stop-color="#11302a"/></linearGradient>
<linearGradient id="skinBack" x1="-130" y1="0" x2="130" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4f6c30"/><stop offset=".5" stop-color="#1f4a3a"/><stop offset="1" stop-color="#0b1f19"/></linearGradient>
<linearGradient id="hoodFront" x1="0" y1="-120" x2="0" y2="150" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#c9b46a"/><stop offset=".6" stop-color="#8a8a48"/><stop offset="1" stop-color="#4a5a2e"/></linearGradient>
<linearGradient id="bellyG" x1="0" y1="600" x2="0" y2="1400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d8c27a"/><stop offset="1" stop-color="#8a6a3a"/></linearGradient>
<linearGradient id="floor" x1="0" y1="1150" x2="0" y2="1400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1a0805" stop-opacity="0"/><stop offset=".35" stop-color="#1a0805" stop-opacity=".8"/><stop offset="1" stop-color="#080302"/></linearGradient>
<clipPath id="hoodFrontClip"><path d="${HOOD_FRONT}"/></clipPath>
<clipPath id="bodyClip"><path d="${body.d}"/></clipPath>
<clipPath id="coilClip"><path d="${coil.d}"/></clipPath>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .35 0"/></filter>
</defs>

<rect width="${W}" height="${H}" fill="url(#sky)"/>
<path d="${wallBlocks()}" stroke="#0d0503" stroke-width="3" opacity=".55"/>
<rect width="${W}" height="${H}" fill="url(#pit)"/>
<rect width="${W}" height="${H}" fill="url(#halo)"/>
<path d="${st.dark}" fill="#1a0805" opacity=".9"/>
<path d="${st.lit}" fill="#e07a3c" opacity=".55"/>
${brazier(250, 760)}
${brazier(1215, 690)}

<g class="breathe">
<!-- body: rim light first, then skin, belly and scales -->
<path d="${body.d}" transform="translate(-8 3)" fill="#ff8a3d" opacity=".6" filter="url(#soft)"/>
<path d="${body.d}" fill="url(#skin)" stroke="#06120d" stroke-width="3"/>
<path d="${bodyBelly.d}" fill="url(#bellyG)" opacity=".85" clip-path="url(#bodyClip)"/>
<path d="${bodyBelly.plates}" stroke="#4a3418" stroke-width="2" opacity=".7"/>
<path d="${scales(body, -0.1, 0.46)}" fill="none" stroke="#07150f" stroke-width="1.6" opacity=".55" clip-path="url(#bodyClip)"/>
<g transform="rotate(-7 745 640)">${hood(-48, 0.78, 'skinBack')}${hood(48, 0.78, 'skinBack')}${hood(-24, 0.9, 'skinBack')}${hood(24, 0.9, 'skinBack')}${hood(0, 1, 'skinMain', true)}</g>
</g>

<!-- a second coil breaking through the floor -->
<path d="${coil.d}" transform="translate(-8 3)" fill="#ff8a3d" opacity=".5" filter="url(#soft)"/>
<path d="${coil.d}" fill="url(#skin)" stroke="#06120d" stroke-width="3"/>
<path d="${coilBelly.d}" fill="url(#bellyG)" opacity=".8" clip-path="url(#coilClip)"/>
<path d="${coilBelly.plates}" stroke="#4a3418" stroke-width="2" opacity=".7"/>
<path d="${scales(coil, -0.45, 0.1)}" fill="none" stroke="#07150f" stroke-width="1.6" opacity=".55" clip-path="url(#coilClip)"/>

<path d="M0,1150L1400,1150L1400,1400L0,1400Z" fill="url(#floor)"/>
${figure('archer', 500, 1125, 1.05)}
${figure('mystic', 420, 1170, 1.15)}
${figure('guardian', 590, 1185, 1.2)}
${figure('warrior', 700, 1215, 1.3)}

${rubble()}
<g>${embers()}</g>

<!-- the temple arch frames the scene -->
<path d="M-10,-10L${W + 10},-10L${W + 10},${H + 10}L-10,${H + 10}Z ${cuspedArch(700, 560, 560, 120, 11)}" fill="#0a0403" fill-rule="evenodd"/>
<path d="${cuspedArch(700, 560, 560, 120, 11)}" fill="none" stroke="#7a5226" stroke-width="5" opacity=".8"/>
<path d="${cuspedArch(700, 560, 590, 90, 11)}" fill="none" stroke="#3c2a16" stroke-width="3" opacity=".9"/>
<!-- pillar capitals shaped like a kalash, where the arch springs -->
<g fill="#2a1a0c" stroke="#7a5226" stroke-width="3"><path d="M110,560L170,560L182,590L98,590Z"/><path d="M1230,560L1290,560L1302,590L1218,590Z"/><ellipse cx="140" cy="540" rx="34" ry="22"/><ellipse cx="1260" cy="540" rx="34" ry="22"/></g>

<rect width="${W}" height="${H}" fill="url(#vignette)"/>
<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".5"/>
</svg>
`;
writeFileSync(process.argv[2], svg);
console.log('wrote', process.argv[2], (svg.length / 1024).toFixed(1) + ' KB');
