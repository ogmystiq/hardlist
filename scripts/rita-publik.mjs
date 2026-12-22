/* Ritar publiken i sidornas toppar och sparar den som tre bilder:
   bilder/publik-bak.svg, publik-mitt.svg och publik-fram.svg.

   Bilderna används bara som mask i stil.css, så färgen kommer från fältet
   publiken står på. De ligger som filer och inte i varje sida, så att de
   hämtas en gång och sedan finns i webbläsaren.

   Slumpen har ett fast frö. Samma publik ritas varje gång, så en ny körning
   utan ändringar här ger exakt samma filer.

   node scripts/rita-publik.mjs */

import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/* Figurerna står i de översta 320 punkterna. Resten är golv, så att ingen
   springa syns under publiken när den hoppar eller växer. */
const BREDD = 2400, HOJD = 640;

let fro = 11;
const slump = (a = 0, b = 1) => { fro = (fro * 16807) % 2147483647; return a + (b - a) * fro / 2147483647; };
const t = n => Number(n.toFixed(1));

/* En person sedd bakifrån: huvud, axlar och ibland armar i luften. Formerna
   är kantiga med flit, som något utskuret med kniv till en screentryckt
   affisch. */
function person(x, y, s){
  const ut = [];
  const luta = slump(-5, 5) * s;
  const hr = slump(12.5, 14.5) * s;
  const hx = x + luta, hy = y;
  ut.push(`M${t(hx - hr * .86)} ${t(hy - hr * .3)}l${t(hr * .3)} ${t(-hr * .75)}l${t(hr * .6)} ${t(-hr * .22)}l${t(hr * .58)} ${t(hr * .26)}l${t(hr * .26)} ${t(hr * .72)}l${t(-hr * .12)} ${t(hr * .82)}l${t(-hr * .42)} ${t(hr * .52)}h${t(-hr * .72)}l${t(-hr * .4)} ${t(-hr * .54)}z`);
  const frisyr = slump();
  /* Keps, tofs eller rakat. */
  if (frisyr < .16) ut.push(`M${t(hx)} ${t(hy - hr * .42)}h${t((slump() < .5 ? -1 : 1) * hr * 1.6)}v${t(hr * .26)}H${t(hx)}z`);
  else if (frisyr < .3) ut.push(`M${t(hx - 4 * s)} ${t(hy - hr * 1.1)}l${t(-8 * s)} ${t(-9 * s)}l${t(9 * s)} ${t(-6 * s)}l${t(8 * s)} ${t(7 * s)}l${t(-3 * s)} ${t(10 * s)}z`);
  const ax = 30 * s, ay = y + hr * 1.55;
  ut.push(`M${t(x - ax)} ${HOJD}V${t(ay + 9 * s)}l${t(8 * s)} ${t(-9 * s)}l${t(12 * s)} ${t(-5 * s)}V${t(hy + hr * .5)}h${t(14 * s)}V${t(ay - 5 * s)}l${t(12 * s)} ${t(5 * s)}l${t(8 * s)} ${t(9 * s)}V${HOJD}z`);

  const arm = (sida, hog) => {
    const x0 = x + sida * 21 * s, y0 = ay + 11 * s;
    const x1 = x0 + sida * slump(4, 15) * s, y1 = y0 - slump(20, 30) * s;
    const x2 = x1 - sida * slump(-6, 11) * s, y2 = y1 - hog * s;
    const b0 = 6.6 * s, b1 = 5.6 * s, b2 = 4.4 * s;
    ut.push(`M${t(x0 - b0)} ${t(y0 + 8 * s)}L${t(x1 - b1)} ${t(y1)}L${t(x2 - b2)} ${t(y2)}H${t(x2 + b2)}L${t(x1 + b1)} ${t(y1)}L${t(x0 + b0)} ${t(y0 + 8 * s)}z`);
    const hand = slump();
    if (hand < .62){
      /* Knytnäve. */
      ut.push(`M${t(x2 - 7 * s)} ${t(y2 + 2 * s)}v${t(-11 * s)}l${t(3 * s)} ${t(-3 * s)}h${t(9 * s)}l${t(3 * s)} ${t(4 * s)}v${t(10 * s)}z`);
    } else if (hand < .86){
      /* Öppen hand med fingrar. */
      ut.push(`M${t(x2 - 6 * s)} ${t(y2 + 2 * s)}l${t(-4 * s)} ${t(-10 * s)}l${t(3 * s)} ${t(-1 * s)}l${t(2 * s)} ${t(4 * s)}v${t(-13 * s)}h${t(3.4 * s)}v${t(10 * s)}h${t(1.4 * s)}v${t(-12 * s)}h${t(3.4 * s)}v${t(12 * s)}h${t(1.4 * s)}v${t(-10 * s)}h${t(3.2 * s)}v${t(20 * s)}z`);
    } else {
      /* Telefonen som filmar. */
      ut.push(`M${t(x2 - 5 * s)} ${t(y2 + 2 * s)}h${t(11 * s)}v${t(-9 * s)}h${t(5 * s)}v${t(-15 * s)}h${t(-22 * s)}v${t(15 * s)}h${t(6 * s)}z`);
    }
  };
  const v = slump();
  if (v < .24) arm(1, slump(26, 44));
  else if (v < .46) arm(-1, slump(26, 44));
  else if (v < .68){ arm(-1, slump(24, 42)); arm(1, slump(24, 42)); }
  return ut.join('');
}

/* Någon på någon annans axlar, med båda armarna uppe. */
function paAxlar(x, y, s){
  return person(x, y, s) +
    `M${t(x - 22 * s)} ${t(y + 34 * s)}L${t(x - 17 * s)} ${t(y - 30 * s)}L${t(x - 20 * s)} ${t(y - 58 * s)}h${t(40 * s)}L${t(x + 17 * s)} ${t(y - 30 * s)}L${t(x + 22 * s)} ${t(y + 34 * s)}z` +
    kropp(x, y - 84 * s, s * .94);
}
function kropp(x, y, s){
  const hr = 13 * s;
  return `M${t(x - hr * .86)} ${t(y - hr * .3)}l${t(hr * .3)} ${t(-hr * .75)}l${t(hr * .6)} ${t(-hr * .22)}l${t(hr * .58)} ${t(hr * .26)}l${t(hr * .26)} ${t(hr * .72)}l${t(-hr * .54)} ${t(hr * 1.34)}h${t(-hr * .72)}z` +
    `M${t(x - 24 * s)} ${t(y + 40 * s)}l${t(3 * s)} ${t(-21 * s)}l${t(13 * s)} ${t(-6 * s)}h${t(16 * s)}l${t(13 * s)} ${t(6 * s)}l${t(3 * s)} ${t(21 * s)}z` +
    [-1, 1].map(d => {
      const x0 = x + d * 20 * s, y0 = y + 24 * s, x1 = x + d * 34 * s, y1 = y - 4 * s, x2 = x + d * 27 * s, y2 = y - 40 * s;
      return `M${t(x0 - 6 * s)} ${t(y0)}L${t(x1 - 5 * s)} ${t(y1)}L${t(x2 - 4 * s)} ${t(y2)}h${t(8 * s)}L${t(x1 + 5 * s)} ${t(y1)}L${t(x0 + 6 * s)} ${t(y0 + 4 * s)}z` +
        `M${t(x2 - 7 * s)} ${t(y2 + 2 * s)}v${t(-11 * s)}l${t(3 * s)} ${t(-3 * s)}h${t(9 * s)}l${t(3 * s)} ${t(4 * s)}v${t(10 * s)}z`;
    }).join('');
}

function flagga(x, y, s){
  return `M${t(x)} ${HOJD}V${t(y)}h${t(4 * s)}V${HOJD}z` +
    `M${t(x + 4 * s)} ${t(y + 2 * s)}l${t(34 * s)} ${t(9 * s)}l${t(30 * s)} ${t(-7 * s)}l${t(26 * s)} ${t(6 * s)}l${t(-9 * s)} ${t(21 * s)}l${t(8 * s)} ${t(20 * s)}l${t(-28 * s)} ${t(-5 * s)}l${t(-30 * s)} ${t(8 * s)}l${t(-31 * s)} ${t(-8 * s)}z`;
}

function lager({ steg, skala, golv, ojamn, axlar = [], flaggor = [] }){
  let d = `M0 ${t(golv + 34 * skala)}H${BREDD}V${HOJD}H0z`;
  /* Den som står i kanten ritas en gång till på andra sidan, så att bilden
     går att upprepa i sidled utan en synlig skarv. */
  const kant = 70 * skala;
  const antal = Math.round(BREDD / steg);
  for (let i = 0; i < antal; i++){
    const x = (i + slump(.32, .68)) * BREDD / antal, y = golv + slump(-ojamn, ojamn), s = skala * slump(.92, 1.1);
    const har = fro;
    d += person(x, y, s);
    const efter = fro;
    if (x < kant || x > BREDD - kant){ fro = har; d += person(x < kant ? x + BREDD : x - BREDD, y, s); fro = efter; }
  }
  axlar.forEach(x => { d += paAxlar(x, golv - 4, skala); });
  flaggor.forEach(([x, y]) => { d += flagga(x, y, skala); });
  return d;
}

const LAGER = {
  'publik-bak': { steg: 38, skala: .74, golv: 176, ojamn: 9, axlar: [420, 1490, 2130], flaggor: [[930, 44], [1850, 62]] },
  'publik-mitt': { steg: 56, skala: 1.06, golv: 186, ojamn: 11, axlar: [760, 1960], flaggor: [[300, 26]] },
  'publik-fram': { steg: 84, skala: 1.58, golv: 226, ojamn: 15 }
};

for (const [namn, l] of Object.entries(LAGER)){
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BREDD} ${HOJD}"><path d="${lager(l)}"/></svg>\n`;
  await writeFile(resolve(ROOT, 'bilder', namn + '.svg'), svg);
  console.log(namn + '.svg', (svg.length / 1024).toFixed(1) + ' kB');
}
