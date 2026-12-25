/* Test för genreriggen i rigg.js. Riggen är startsidans blickfång och visar
   riktiga siffror, så räkningen får aldrig glida isär från releasesidans
   "Senaste sju dagarna", och den får aldrig visa nollor när hämtningen
   misslyckats.

   node scripts/test-rigg.mjs

   Laddar rader.js och rigg.js som webbläsaren gör, i en sandlåda med ett
   fast datum, och avslutar med kod 1 om något test fallerar. Skriver aldrig
   någon fil. */

import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const IDAG = '2026-10-25T10:00:00+01:00';

/* Ett Date där "nu" alltid är IDAG, så att testet ger samma svar varje dag. */
const FAST = Date.parse(IDAG);
class FastDatum extends Date {
  constructor(...a){ super(...(a.length ? a : [FAST])); }
  static now(){ return FAST; }
}

async function ladda(){
  const window = {};
  const document = { addEventListener(){}, getElementById(){ return null; } };
  const ctx = vm.createContext({ window, document, Date: FastDatum, Intl, console, HTMLImageElement: class {} });
  for (const fil of ['rader.js', 'rigg.js']){
    vm.runInContext(await readFile(resolve(ROOT, fil), 'utf8'), ctx, { filename: fil });
  }
  return window.hardlistRigg;
}

let fel = 0, ok = 0;
function lika(namn, fick, vantat){
  const a = JSON.stringify(fick), b = JSON.stringify(vantat);
  if (a === b){ ok++; return; }
  fel++; console.log('FEL  ' + namn + '\n     fick   ' + a + '\n     väntat ' + b);
}
function sant(namn, varde){
  if (varde){ ok++; return; }
  fel++; console.log('FEL  ' + namn);
}

const R = await ladda();

/* En påhittad vecka till och med IDAG. Testet läste förut data/releases.json,
   men den byts varje morgon, så testet slutade stämma dagen efter. */
const VECKANS = { hardstyle: 4, raw: 11, uptempo: 1, hardcore: 3, frenchcore: 2 };
const releaser = [{ title: 'Quiet Children', artist: 'Radical Redemption × Bössels', genre: 'raw', date: '2026-10-25' }];
for (const [genre, antal] of Object.entries(VECKANS)){
  for (let i = genre === 'raw' ? 1 : 0; i < antal; i++) releaser.push({ title: genre + ' ' + i, artist: 'Test', genre, date: '2026-10-' + (19 + i % 6) });
}
releaser.push({ title: 'För gammal', artist: 'Test', genre: 'raw', date: '2026-10-11' });

const r = R.rakna(releaser);
lika('rakna en vecka, summan', r.summa, 21);
lika('rakna en vecka, per genre', r.antal, VECKANS);
lika('ett släpp i morgon räknas inte', R.rakna([{ genre: 'raw', date: '2026-10-26' }]).summa, 0);
const NYTT = { genre: 'raw', date: '2026-10-25' }, GAMMALT = { genre: 'raw', date: '2026-10-18' };
lika('ett släpp för sju dagar sedan räknas inte när något kommit idag', R.rakna([NYTT, GAMMALT]).summa, 1);
lika('ett släpp för sju dagar sedan räknas så länge inget kommit idag', R.rakna([GAMMALT]).summa, 1);
lika('ett släpp för åtta dagar sedan räknas aldrig', R.rakna([{ genre: 'raw', date: '2026-10-17' }]).summa, 0);
lika('ett släpp i morgon håller inte kvar något gammalt', R.rakna([NYTT, GAMMALT, { genre: 'raw', date: '2026-10-26' }]).summa, 1);
lika('releasesidan får samma släpp som räkningen', R.veckan([NYTT, GAMMALT]), [NYTT]);
lika('ett släpp för sex dagar sedan räknas', R.rakna([{ genre: 'raw', date: '2026-10-19' }]).summa, 1);
lika('ett album räknas som en singel', R.rakna([{ genre: 'raw', date: '2026-10-25', typ: 'album' }]).summa, 1);
lika('euphoric räknas som hardstyle', R.rakna([{ genre: 'euphoric', date: '2026-10-24' }]).antal.hardstyle, 1);
lika('ett släpp utan datum räknas inte', R.rakna([{ genre: 'raw' }, { genre: 'raw', date: 'okänt' }]).summa, 0);
lika('tom lista', R.rakna([]), { summa: 0, antal: { hardstyle: 0, raw: 0, uptempo: 0, hardcore: 0, frenchcore: 0 } });

/* Väggens rader: så stora högtalare som möjligt på ytan. */
const VECKA_27 = { hardstyle: 5, raw: 12, uptempo: 2, hardcore: 7, frenchcore: 1 };
lika('kolumner med tre rader', R.kolumner(VECKA_27, 3), 11);
lika('kolumner när inget släppts', R.kolumner({}, 3), 0);
lika('rader på dator', R.rader(VECKA_27, 690, 205), 3);
lika('en lugn vecka får en rad', R.rader({ raw: 2 }, 690, 205), 1);
lika('en stor vecka får fler rader', R.rader({ hardstyle: 20, raw: 40, uptempo: 10, hardcore: 20, frenchcore: 10 }, 690, 205) > 3, true);

/* Ritningen. */
const vanlig = R.markup({ releaser, status: { uppdaterad: '2026-10-25T05:14:13.682Z' } });
lika('fem genreknappar', (vanlig.match(/class="rigg-lampa/g) || []).length, 5);
lika('en högtalare per släpp', (vanlig.match(/<b><\/b>/g) || []).length, 21);
sant('genrerna står i fast ordning', /hardstyle[\s\S]*raw[\s\S]*uptempo[\s\S]*hardcore[\s\S]*frenchcore/.test(vanlig.replace(/--g:var\(--[a-z]+\)/g, '')));
sant('summan står stort', vanlig.includes('<span class="rigg-antal" data-tal="21">21</span>'));
sant('ingen show utan intro', !/class="rigg[^"]*intro/.test(vanlig));
sant('showen med intro', /class="rigg[^"]*intro/.test(R.markup({ releaser, intro: true })));
sant('uppdaterad idag med svensk tid', vanlig.includes('Uppdaterad idag 06:14'));
sant('senast in är det nyaste släppet', /Senast in: Quiet Children, Radical Redemption, Bössels/.test(vanlig));
sant('ingen genre vald från början', !vanlig.includes('aria-pressed="true"'));
sant('Visa alla syns inte utan val', /rigg-alla"[^>]*hidden/.test(vanlig));

const vald = R.markup({ releaser, vald: 'raw' });
sant('vald genre är tryckt', /data-genre="raw"[^>]*aria-pressed="true"/.test(vald));
sant('Visa alla syns med val', !/rigg-alla"[^>]*hidden/.test(vald));

const tom = R.markup({ releaser: [] });
lika('en tom vecka har fem tomma knappar', (tom.match(/data-av/g) || []).length, 5);
sant('en tom vecka säger det', tom.includes('Inga släpp de senaste sju dagarna.'));

const trasig = R.markup({ fel: true });
sant('fel: ingen genreknapp', !trasig.includes('rigg-lampa'));
sant('fel: ingen siffra', !trasig.includes('rigg-antal'));
sant('fel: säger vad som hänt', trasig.includes('Releaserna gick inte att hämta.'));
sant('fel: knappen Försök igen', /<button[^>]*data-genre="forsok"[^>]*>Försök igen<\/button>/.test(trasig));

const laddar = R.markup({ laddar: true });
sant('laddar: säger att den hämtar', laddar.includes('Hämtar releaserna.'));
sant('laddar: ingen genreknapp och ingen siffra', !laddar.includes('rigg-lampa') && !laddar.includes('rigg-antal'));

lika('igår', R.uppdateradText({ uppdaterad: '2026-10-24T05:14:00Z' }), 'Uppdaterad igår 07:14');
lika('äldre', R.uppdateradText({ uppdaterad: '2026-10-20T05:14:00Z' }), 'Uppdaterad den 20 oktober 07:14');
lika('utan status', R.uppdateradText(null), '');

console.log(ok + ' rätt, ' + fel + ' fel.');
process.exit(fel ? 1 : 0);
