/* Gör om motion capture-filer (BVH) till dans.json, som dans.js spelar upp.

   Rörelserna är riktiga människor, inspelade av CMU Graphics Lab. Databasen
   är fri att använda, också kommersiellt, och källan står i sidfoten på
   /stilar/. BVH-filerna är stora och ligger därför inte i repot. Kör så här
   när ett klipp ska läggas till eller bytas:

     git clone --depth 1 --filter=blob:none https://github.com/una-dinosauria/cmu-mocap <mapp utanför repot>
     node scripts/bygg-dans.mjs <mappen>/data
     node scripts/bygg-dans.mjs <mappen>/data --sok 93_03     visar möjliga loopar

   Varje klipp klipps till en loop som börjar och slutar i samma läge, vrids
   så att personen tittar rakt fram och räknas om till 20 punkter i kroppen.
   Resten av skelettet, som tummar och mellankotor, syns inte i en siluett. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [mapp, ...flaggor] = process.argv.slice(2);
if (!mapp){ console.error('Ange mappen med BVH-filerna.'); process.exit(1); }

/* fran och langd i sekunder i originalet. slag är hur många taktslag loopen
   räcker, så att dans.js kan spela den i valfri takt. */
const KLIPP = [
  /* Charleston. Framåtlutningen och sparkarna är nästan de i hakken, och
     personen dansar i 194 slag i minuten på riktigt. */
  { namn: 'hakk',  fil: '93_05', fran: .30, langd: 2.47, slag: 8 },
  { namn: 'spark', fil: '93_03', fran: .93, langd: 1.33, slag: 4 },
  { namn: 'steg',  fil: '93_08', fran: 1.07, langd: 2.30, slag: 8 },
  /* Marsch på stället med höga knän, det närmaste shufflens running man. */
  { namn: 'marsch', fil: '138_01', fran: 4.20, langd: 2.40, slag: 4 },
  /* Hopp med händerna i luften, som publiken i ett drop. */
  { namn: 'hopp',  fil: '22_16', fran: 1.00, langd: 1.07, slag: 2 },
  { namn: 'twist', fil: '141_12', fran: 2.07, langd: 1.37, slag: 4 },
  { namn: 'enben', fil: '49_02', fran: 8.80, langd: 3.13, slag: 8 },
  { namn: 'vagg',  fil: '55_01', fran: 12.10, langd: 2.43, slag: 6 },
];
/* Rutor per sekund i den sparade filen. dans.js räknar fram lägena emellan. */
const TAKT = 24;

const PUNKTER = ['Hips', 'Spine1', 'Neck1', 'Head_slut',
  'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftHandIndex1_slut', 'RightArm', 'RightForeArm', 'RightHand', 'RightHandIndex1_slut',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase_slut', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase_slut'];

const mult = (A, B) => { const C = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return C; };
const vrid = (g, a) => { const r = g * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return a === 'X' ? [1, 0, 0, 0, c, -s, 0, s, c] : a === 'Y' ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1]; };

export function las(fil){
  const [huvud, rorelse] = readFileSync(join(mapp, fil.split('_')[0].padStart(3, '0'), fil + '.bvh'), 'utf8').split('MOTION');
  const led = []; const stack = []; let cur = -1, ny = -1;
  for (const rad of huvud.split('\n')){
    const o = rad.trim().split(/\s+/);
    if (o[0] === 'ROOT' || o[0] === 'JOINT'){ led.push({ namn: o[1], far: cur, off: [0, 0, 0], kan: [] }); ny = led.length - 1; }
    else if (o[0] === 'End'){ led.push({ namn: led[cur].namn + '_slut', far: cur, off: [0, 0, 0], kan: [] }); ny = led.length - 1; }
    else if (o[0] === '{'){ stack.push(cur); cur = ny; }
    else if (o[0] === '}') cur = stack.pop();
    else if (o[0] === 'OFFSET') led[cur].off = o.slice(1, 4).map(Number);
    else if (o[0] === 'CHANNELS') led[cur].kan = o.slice(2);
  }
  const rader = rorelse.trim().split('\n');
  const tid = Number(rader[1].split(':')[1]);
  /* Första rutan är en T-pose som konverteringen lagt till. */
  const index = PUNKTER.map(p => led.findIndex(l => l.namn === p));
  if (index.includes(-1)) throw new Error('Saknar ' + PUNKTER[index.indexOf(-1)] + ' i ' + fil);
  const rutor = rader.slice(3).map(r => {
    const v = r.trim().split(/\s+/).map(Number); let c = 0;
    const lage = [], rot = [];
    for (const l of led){
      let R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; const pos = [...l.off];
      for (const k of l.kan){ const t = v[c++]; if (k.endsWith('position')){ if (l.far < 0) pos['XYZ'.indexOf(k[0])] = t; } else R = mult(R, vrid(t, k[0])); }
      if (l.far < 0){ lage.push(pos); rot.push(R); }
      else { const F = rot[l.far], P = lage[l.far]; lage.push([0, 1, 2].map(i => P[i] + F[i * 3] * pos[0] + F[i * 3 + 1] * pos[1] + F[i * 3 + 2] * pos[2])); rot.push(mult(F, R)); }
    }
    return index.map(i => lage[i]);
  });
  return { rutor, tid };
}

/* Allt i meter ungefär: en ben-längd ska bli 0,9 oavsett vem som dansar. */
export function normera({ rutor, tid }){
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const ben = rutor.reduce((s, r) => s + d(r[12], r[13]) + d(r[13], r[14]), 0) / rutor.length;
  const k = .86 / ben;
  return { rutor: rutor.map(r => r.map(p => p.map(x => x * k))), tid };
}
const kring = r => r.map(p => [p[0] - r[0][0], p[1], p[2] - r[0][2]]);
const skillnad = (a, b) => Math.sqrt(a.reduce((s, p, i) => s + (p[0] - b[i][0]) ** 2 + (p[1] - b[i][1]) ** 2 + (p[2] - b[i][2]) ** 2, 0) / a.length);

/* Bästa looparna: läget och farten ska vara nästan lika i början och slutet. */
export function sok(k, minst = .7, mest = 4.2){
  const s = Math.max(1, Math.round(1 / 30 / k.tid)), r = k.rutor.filter((_, i) => i % s === 0).map(kring), t = k.tid * s;
  const ut = [];
  for (let a = 1; a < r.length - 2; a++) for (let L = Math.round(minst / t); L <= mest / t && a + L < r.length - 1; L++){
    const c = skillnad(r[a], r[a + L]) + .5 * skillnad(r[a + 1].map((p, i) => p.map((x, q) => x - r[a - 1][i][q])), r[a + L + 1].map((p, i) => p.map((x, q) => x - r[a + L - 1][i][q])));
    let rorelse = 0; for (let i = a; i < a + L; i++) rorelse += skillnad(r[i], r[i + 1]);
    ut.push({ fran: a * t, langd: L * t, c, liv: rorelse / (L * t) });
  }
  return ut;
}

if (flaggor[0] === '--sok'){
  for (const f of flaggor.slice(1)){
    const k = normera(las(f)); const alla = sok(k).filter(x => x.liv > .35).sort((a, b) => a.c - b.c); const val = [];
    for (const x of alla){ if (val.length >= 7) break; if (val.every(v => Math.abs(v.langd - x.langd) > .12 || Math.abs(v.fran - x.fran) > .5)) val.push(x); }
    console.log(f, (k.rutor.length * k.tid).toFixed(1) + ' s');
    for (const v of val) console.log('   fran', v.fran.toFixed(2), 'langd', v.langd.toFixed(2), 'glapp', v.c.toFixed(3), 'liv', v.liv.toFixed(2));
  }
  process.exit(0);
}

/* Glappet mellan sista och första rutan sprids ut över hela loopen. Då
   försvinner också förflyttningen, så att den som går framåt i originalet
   dansar på stället. */
function klipp({ rutor, tid }, { fran, langd }){
  const vid = t => { const x = t / tid, i = Math.min(rutor.length - 2, Math.floor(x)), f = x - i; return rutor[i].map((p, j) => p.map((v, q) => v + (rutor[i + 1][j][q] - v) * f)); };
  const n = Math.round(langd * TAKT), A = vid(fran), B = vid(fran + langd);
  let r = [...Array(n)].map((_, i) => vid(fran + langd * i / n).map((p, j) => p.map((v, q) => v - (B[j][q] - A[j][q]) * i / n)));
  /* Riktningen: tvärs över höfterna, i snitt över loopen. */
  let hx = 0, hz = 0; r.forEach(q => { hx += q[12][0] - q[16][0]; hz += q[12][2] - q[16][2]; });
  const v = Math.atan2(hz, hx), c = Math.cos(v), s = Math.sin(v);
  const mx = r.reduce((a, q) => a + q[0][0], 0) / n, mz = r.reduce((a, q) => a + q[0][2], 0) / n;
  const golv = Math.min(...r.flat().map(p => p[1]));
  return r.map(q => q.map(p => { const x = p[0] - mx, z = p[2] - mz; return [x * c + z * s, p[1] - golv, z * c - x * s]; }));
}

const ut = { kalla: 'CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu', skala: 8000, klipp: {} };
for (const k of KLIPP){
  const r = klipp(normera(las(k.fil)), k);
  const b = new Int16Array(r.flat(2).map(v => Math.round(v * ut.skala)));
  ut.klipp[k.namn] = { n: r.length, slag: k.slag, d: Buffer.from(b.buffer).toString('base64') };
  const hojd = Math.max(...r.flat().map(p => p[1])), bredd = Math.max(...r.flat().map(p => Math.hypot(p[0], p[2])));
  console.log(k.namn.padEnd(8), r.length, 'rutor', 'höjd', hojd.toFixed(2), 'ut till', bredd.toFixed(2));
}
writeFileSync(join(ROT, 'dans.json'), JSON.stringify(ut));
console.log('dans.json', (JSON.stringify(ut).length / 1024).toFixed(0) + ' kB');
