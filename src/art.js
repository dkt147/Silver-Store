// Drawn placeholder images (SVG) for products until real photos exist. One drawing per jewelry type,
// tinted by finish. Served at /art/<kind>-<finish>.svg.
const METALS = {
  silver: ['#f7f8fa', '#c9ced5', '#8c939c', '#5f666f'],
  gold: ['#fff4d1', '#e8c46d', '#b8892f', '#7d5a17'],
  rose: ['#ffe6dd', '#e9b2a2', '#b97765', '#86503f'],
};

const defs = (m) => `<defs>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${m[0]}"/><stop offset=".45" stop-color="${m[1]}"/><stop offset=".7" stop-color="${m[2]}"/><stop offset="1" stop-color="${m[1]}"/></linearGradient>
<linearGradient id="m2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m[0]}"/><stop offset=".5" stop-color="${m[2]}"/><stop offset="1" stop-color="${m[3]}"/></linearGradient>
<radialGradient id="g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#eef3f8"/><stop offset=".75" stop-color="#c3ccd6"/><stop offset="1" stop-color="#9aa6b3"/></radialGradient>
<radialGradient id="p" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f3ece4"/><stop offset="1" stop-color="#d2c3b3"/></radialGradient>
<radialGradient id="bg" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fbf8f6"/><stop offset="1" stop-color="#ece5e0"/></radialGradient>
<filter id="s" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#5a4a40" flood-opacity=".18"/></filter>
</defs>`;

const gem = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g)" stroke="url(#m2)" stroke-width="${Math.max(1, r / 4)}"/><path d="M${x - r * 0.45} ${y - r * 0.1} L${x} ${y - r * 0.55} L${x + r * 0.45} ${y - r * 0.1}" fill="none" stroke="#fff" stroke-width="${r / 6}" opacity=".8"/>`;
const pearl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#p)" stroke="#cdbba8" stroke-width="1"/>`;

// Thin chain drawn as a row of small links along a quadratic curve.
function chain(x1, y1, cx, cy, x2, y2, n = 34, r = 2.2) {
  let out = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * cx + t * t * x2;
    const y = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * cy + t * t * y2;
    out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${r * 1.3}" ry="${r}" fill="none" stroke="url(#m2)" stroke-width="1.3"/>`;
  }
  return out;
}

const ring = (stones) => `<g filter="url(#s)"><ellipse cx="200" cy="215" rx="98" ry="70" fill="none" stroke="url(#m)" stroke-width="20"/><ellipse cx="200" cy="215" rx="98" ry="70" fill="none" stroke="#fff" stroke-width="2" opacity=".55" transform="translate(0 -7)"/>${stones}</g>`;

const DRAW = {
  ring: () => ring(''),
  band: () => `<g filter="url(#s)"><ellipse cx="200" cy="225" rx="104" ry="64" fill="none" stroke="url(#m)" stroke-width="34"/><ellipse cx="200" cy="208" rx="104" ry="62" fill="none" stroke="url(#m2)" stroke-width="3" opacity=".7"/></g>`,
  'ring-stones': () => ring(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.12 + i * 0.095); return gem(200 + 98 * Math.cos(a), 215 + 70 * Math.sin(a), 8.5); }).join('')),
  'ring-solitaire': () => ring(`<path d="M182 160 L200 132 L218 160" fill="none" stroke="url(#m2)" stroke-width="5"/>${gem(200, 136, 24)}`),
  'ring-pearl': () => ring(pearl(200, 136, 26)),
  necklace: () => `${chain(70, 40, 200, 330, 330, 40, 46)}<g filter="url(#s)"><path d="M200 262 v14" stroke="url(#m2)" stroke-width="4"/>${gem(200, 296, 22)}</g>`,
  'necklace-pearl': () => `${chain(70, 40, 200, 330, 330, 40, 46)}<g filter="url(#s)">${pearl(200, 290, 22)}</g>`,
  'necklace-bar': () => `${chain(70, 40, 200, 300, 330, 40, 44)}<g filter="url(#s)"><rect x="150" y="256" width="100" height="16" rx="8" fill="url(#m)"/></g>`,
  chain: () => `<g filter="url(#s)">${chain(60, 120, 200, 420, 340, 120, 40, 5)}</g>`,
  tennis: () => `<g filter="url(#s)"><ellipse cx="200" cy="220" rx="140" ry="62" fill="none" stroke="url(#m2)" stroke-width="16"/>${Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2; return gem(200 + 140 * Math.cos(a), 220 + 62 * Math.sin(a), 7.5); }).join('')}</g>`,
  bracelet: () => `<g filter="url(#s)">${Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; const x = 200 + 135 * Math.cos(a); const y = 220 + 62 * Math.sin(a); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="13" ry="8" transform="rotate(${((a * 180) / Math.PI + 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="none" stroke="url(#m)" stroke-width="4.5"/>`; }).join('')}</g>`,
  cuff: () => `<g filter="url(#s)"><path d="M96 250 C 80 150, 320 150, 304 250" fill="none" stroke="url(#m)" stroke-width="30" stroke-linecap="round"/><path d="M104 236 C 96 168, 304 168, 296 236" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/></g>`,
  hoops: () => `<g filter="url(#s)"><ellipse cx="140" cy="215" rx="58" ry="80" fill="none" stroke="url(#m)" stroke-width="18"/><ellipse cx="262" cy="215" rx="58" ry="80" fill="none" stroke="url(#m)" stroke-width="18"/></g>`,
  studs: () => `<g filter="url(#s)">${gem(150, 200, 34)}${gem(255, 200, 34)}<path d="M150 236 v40 M255 236 v40" stroke="url(#m2)" stroke-width="4"/></g>`,
  drops: () => `<g filter="url(#s)"><circle cx="150" cy="120" r="10" fill="url(#m)"/><circle cx="255" cy="120" r="10" fill="url(#m)"/><path d="M150 130 v70 M255 130 v70" stroke="url(#m2)" stroke-width="4"/>${pearl(150, 230, 30)}${pearl(255, 230, 30)}</g>`,
  anklet: () => `<g filter="url(#s)">${chain(60, 160, 200, 330, 340, 160, 52, 2.6)}${[0.25, 0.5, 0.75].map((t) => { const x = (1 - t) ** 2 * 60 + 2 * (1 - t) * t * 200 + t * t * 340; const y = (1 - t) ** 2 * 160 + 2 * (1 - t) * t * 330 + t * t * 160; return gem(x, y + 4, 7); }).join('')}</g>`,
  set: () => `${chain(80, 40, 200, 280, 320, 40, 40)}<g filter="url(#s)">${gem(200, 250, 18)}${gem(140, 330, 15)}${gem(260, 330, 15)}</g>`,
};

export function artSvg(kind, finish = 'silver') {
  const draw = DRAW[kind] || DRAW.ring;
  const m = METALS[finish] || METALS.silver;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${defs(m)}<rect width="400" height="400" fill="url(#bg)"/>${draw()}</svg>`;
}

export const ART_KINDS = Object.keys(DRAW);
