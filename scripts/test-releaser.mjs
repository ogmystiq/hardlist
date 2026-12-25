/* Test för hämtningen av releaser. Kör hamta-releaser.mjs på riktigt, men i en
   tillfällig mapp och mot påhittade svar från Deezer och Spotify. Nycklarna finns
   bara hos GitHub, så det här är enda sättet att prova en ändring innan nästa
   morgon.

   node scripts/test-releaser.mjs

   Klockan är också påhittad, så att väntetider går direkt och en kvot kan ta slut
   och öppna igen. Skriver aldrig i repot. */

import { mkdtemp, mkdir, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HAR = dirname(fileURLToPath(import.meta.url));

/* Laddas före skriptet i den tillfälliga mappen och tar över nätet och klockan. */
const LATSAS = `
import { readFileSync, appendFileSync } from 'node:fs';
const v = JSON.parse(readFileSync(process.env.VARLD, 'utf8'));
let nu = Date.parse(v.nu);
const Riktig = Date;
globalThis.Date = class extends Riktig {
  constructor(...a){ super(...(a.length ? a : [nu])); }
  static now(){ return nu; }
};
const somna = globalThis.setTimeout;
globalThis.setTimeout = (f, ms, ...a) => { nu += ms || 0; return somna(f, 0, ...a); };
const norm = t => String(t).normalize('NFKD').replace(/\\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const anrop = { sok: 0, diskografi: 0 };
const svar = (d, status = 200, h = {}) => new Response(JSON.stringify(d), { status, headers: h });
globalThis.fetch = async (url, o = {}) => {
  nu += 60;
  const u = new URL(url), p = u.pathname, q = u.searchParams.get('q') || '';
  if (u.host === 'accounts.spotify.com') return svar({ access_token: 'x' });
  if (u.host === 'api.deezer.com') {
    const skivor = v.skivor.filter(s => s.deezer !== false);
    if (p === '/search/artist') return svar({ data: skivor.some(s => s.artister.some(a => norm(a) === norm(q))) ? [{ id: norm(q), name: q }] : [] });
    let m = p.match(/^\\/artist\\/(.+)\\/albums$/);
    if (m) return svar({ data: skivor.filter(s => s.artister.some(a => norm(a) === m[1])).map(s => ({ id: s.upc, title: s.titel, record_type: s.typ || 'single', release_date: s.datum })) });
    m = p.match(/^\\/album\\/(.+)$/);
    const s = skivor.find(x => x.upc === m[1]);
    return svar({ upc: s.upc, artist: { name: s.artister[0] }, contributors: s.artister.map(name => ({ name })) });
  }
  if (u.host !== 'api.spotify.com') throw new Error('oväntad adress: ' + url);
  const hink = p === '/v1/search' ? 'sok' : 'diskografi';
  appendFileSync(process.env.LOGG, hink + ' ' + decodeURIComponent(p + u.search) + '\\n');
  if (v.stangd?.[hink]) return svar({ error: { status: 429, reason: 'QUOTA_EXCEEDED' } }, 429, { 'retry-after': String(v.stangd[hink]) });
  if (v.kortBroms && anrop.sok === 5 && hink === 'sok') { v.kortBroms = false; return svar({ error: { status: 429 } }, 429, { 'retry-after': '20' }); }
  if (anrop[hink] >= (v.grans?.[hink] ?? Infinity)) return svar({ error: { status: 429, reason: 'QUOTA_EXCEEDED' } }, 429, { 'retry-after': '86000' });
  if (v.trasig === hink) return svar({}, 500);
  anrop[hink]++;
  const album = s => ({ id: s.upc, name: s.titel, album_type: s.typ || 'single', release_date: s.datum,
    artists: s.artister.map((name, i) => ({ name, id: s.id?.[i] || 'id-' + norm(name) })),
    external_urls: { spotify: 'https://open.spotify.com/album/' + s.upc },
    images: [{ url: 'https://i.scdn.co/image/' + s.upc, width: 300 }] });
  const finns = v.skivor.filter(s => s.spotify !== false);
  if (hink === 'diskografi') {
    const id = p.split('/')[3], typ = u.searchParams.get('include_groups');
    return svar({ items: finns.map(album).filter(a => a.album_type === typ && a.artists.some(x => x.id === id)).slice(0, 10) });
  }
  if (u.searchParams.get('type') === 'artist') return svar({ artists: { items: (v.okanda || []).includes(q.replace(/ hardstyle$/, '')) ? [] : [{ name: q, id: 'id-' + norm(q) }] } });
  if (q.startsWith('upc:')) return svar({ albums: { items: finns.filter(s => s.upc === q.slice(4)).map(album) } });
  const namn = q.match(/^artist:"(.+)" (.+)$/);
  if (!namn) throw new Error('oväntad sökning: ' + q);
  if (namn[2] === 'tag:new' && v.taggenTrasig) return svar({ albums: { items: [] } });
  return svar({ albums: { items: finns.filter(s => s.sok !== false && s.artister.some(a => norm(a) === norm(namn[1]))).map(album).slice(0, 10) } });
};
`;

async function mapp() {
  const rot = await mkdtemp(join(tmpdir(), 'hardlist-test-'));
  await mkdir(join(rot, 'scripts')); await mkdir(join(rot, 'data'));
  for (const f of ['hamta-releaser.mjs', 'deezer-radar.mjs', 'korschema.mjs']) await copyFile(join(HAR, f), join(rot, 'scripts', f));
  await writeFile(join(rot, 'latsas.mjs'), LATSAS);
  return rot;
}
const las = async (rot, f) => JSON.parse(await readFile(join(rot, 'data', f), 'utf8').catch(() => 'null'));
const skriv = (rot, f, d) => writeFile(join(rot, 'data', f), JSON.stringify(d));

async function kor(rot, varld, env = {}) {
  await writeFile(join(rot, 'varld.json'), JSON.stringify(varld));
  await writeFile(join(rot, 'logg'), ''); await writeFile(join(rot, 'ut'), '');
  const r = spawnSync(process.execPath, ['--import', join(rot, 'latsas.mjs'), join(rot, 'scripts/hamta-releaser.mjs')], {
    encoding: 'utf8', env: { PATH: process.env.PATH, SPOTIFY_ID: 'x', SPOTIFY_SECRET: 'x', TZ: 'UTC',
      VARLD: join(rot, 'varld.json'), LOGG: join(rot, 'logg'), GITHUB_OUTPUT: join(rot, 'ut'), ...env }
  });
  const logg = (await readFile(join(rot, 'logg'), 'utf8')).split('\n').filter(Boolean);
  return {
    kod: r.status, text: r.stdout + r.stderr, logg,
    sok: logg.filter(x => x.startsWith('sok')).length, diskografi: logg.filter(x => x.startsWith('diskografi')).length,
    skrev: (await readFile(join(rot, 'ut'), 'utf8')).includes('skrev=ja'),
    titlar: ((await las(rot, 'releases.json')) || []).map(x => x.title).sort(),
    releaser: await las(rot, 'releases.json'), status: await las(rot, 'status.json'), state: await las(rot, 'artist-ids.json')
  };
}

let fel = 0, ok = 0;
function lika(namn, fick, vantat) {
  if (JSON.stringify(fick) === JSON.stringify(vantat)) { ok++; return; }
  fel++; console.log(`FEL  ${namn}\n     fick   ${JSON.stringify(fick)}\n     väntat ${JSON.stringify(vantat)}`);
}
const sant = (namn, v) => lika(namn, !!v, true);

/* Artistlistan läses ur skriptet, så att testet följer med när den ändras. */
const kalla = await readFile(join(HAR, 'hamta-releaser.mjs'), 'utf8');
const borjan = kalla.indexOf('const ARTISTS = [') + 16;
const ARTISTS = new Function('return ' + kalla.slice(borjan, kalla.indexOf('\n];', borjan) + 2))();
const utanId = ARTISTS.filter(a => !a.id && !a.larsIn).map(a => a.name);
const larsIn = ARTISTS.filter(a => a.larsIn).map(a => a.name);

const MORGON = '2027-02-05T05:12:00Z', MIDDAG = '2027-02-05T11:00:00Z', NASTA = '2027-02-06T05:12:00Z';
const norm = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
const kanda = () => ({ version: 3, ids: Object.fromEntries(utanId.map(n => [n, 'id-' + norm(n)])), nextIndex: 0, albumIndex: 0 });
const SKIVOR = [
  { titel: 'Bada', artister: ['Headhunterz'], datum: '2027-02-05', upc: '1' },
  { titel: 'Bara Spotify', artister: ['Wildstylez'], datum: '2027-02-04', upc: '2', deezer: false },
  { titel: 'Bara rotationen', artister: ['Brennan Heart'], datum: '2027-02-04', upc: '3', deezer: false, sok: false },
  { titel: 'Tio dagar', artister: ['Coone'], datum: '2027-01-26', upc: '4' },
  { titel: 'Tjugo dagar', artister: ['Coone'], datum: '2027-01-15', upc: '5' },
  { titel: 'Album tjugo dagar', artister: ['Coone'], datum: '2027-01-15', upc: '6', typ: 'album' },
  { titel: 'Samling', artister: ['Da Tweekaz'], datum: '2027-02-04', upc: '7', typ: 'compilation', deezer: false },
  { titel: 'Fel person', artister: ['Rooler'], id: ['nagon-annan'], datum: '2027-02-04', upc: '8' },
  { titel: 'Twice', artister: ['Warface'], datum: '2027-02-04', upc: '9', deezer: false },
  { titel: 'Twice (Extended Mix)', artister: ['Warface'], datum: '2027-02-04', upc: '10', deezer: false }
];
const ALLT = ['Album tjugo dagar', 'Bada', 'Bara Spotify', 'Bara rotationen', 'Tio dagar', 'Twice'];

const mappar = [];
async function ny(state = kanda(), extra = {}) {
  const rot = await mapp(); mappar.push(rot);
  await skriv(rot, 'artist-ids.json', state);
  for (const [f, d] of Object.entries(extra)) await skriv(rot, f, d);
  return rot;
}

/* --- En vanlig dag --- */
{
  const rot = await ny();
  const a = await kor(rot, { nu: MORGON, skivor: SKIVOR });
  lika('huvudkörningen avslutas utan fel', a.kod, 0);
  lika('huvudkörningen hittar allt rätt och inget fel', a.titlar, ALLT);
  lika('hela listan söks', a.status.sokvarv.artister, ARTISTS.length);
  lika('rotationen sparar sex diskografier', a.diskografi, 94);
  lika('albumrotationen får köra', a.status.rotation.album, 20);
  sant('rotationens fynd räknas som missat av sökningen', a.status.rotation.nya === 1);
  lika('kvoten sparas', [a.status.kvot.sok.anrop, a.status.kvot.diskografi.anrop], [a.sok, 94]);
  lika('huvudkörningens dag sparas', a.status.huvudkorning, '2027-02-05');
  lika('inget avbrott', a.status.avbrott, null);

  const b = await kor(rot, { nu: MIDDAG, skivor: SKIVOR });
  lika('en lätt körning utan nytt skriver inget', [b.kod, b.skrev, b.status.uppdaterad], [0, false, a.status.uppdaterad]);
  lika('den söker inte och roterar inte', [b.sok, b.diskografi], [0, 0]);

  const nytt = [...SKIVOR, { titel: 'Eftermiddag', artister: ['Zany'], datum: '2027-02-05', upc: '20' }];
  const c = await kor(rot, { nu: MIDDAG, skivor: nytt });
  lika('en lätt körning tar det Deezer hittat', [c.skrev, c.titlar.includes('Eftermiddag'), c.sok], [true, true, 1]);
  lika('morgonens siffror står kvar', [c.status.huvudkorning, c.status.sokvarv.artister], ['2027-02-05', ARTISTS.length]);
  lika('dygnets räkning fortsätter', c.status.kvot.sok.anrop, a.sok + 1);

  const d = await kor(rot, { nu: NASTA, skivor: nytt });
  lika('nästa morgon går hela listan igen', [d.status.sokvarv.artister, d.diskografi], [ARTISTS.length, 94]);
  lika('nästa dygn räknas från noll', d.status.kvot.sok.anrop, d.sok);
  sant('rotationen fortsätter där den slutade', d.state.nextIndex === 148 % ARTISTS.length);
}

/* --- Spotify byter artistnamnen på en skiva som redan finns i listan --- */
{
  const skiva = artister => [{ titel: 'Omskriven', artister, datum: '2027-02-04', upc: '50', deezer: false }];
  const rot = await ny();
  await kor(rot, { nu: MORGON, skivor: skiva(['Zatox', 'Lucas']) });
  const a = await kor(rot, { nu: NASTA, skivor: skiva(['Zatox', 'Flinke']) });
  lika('samma skiva ligger en gång, med Spotifys nya namn', a.releaser.map(r => r.artist), ['Zatox × Flinke']);

  const dubbel = artist => ({ artist, title: 'Omskriven', genre: 'hardstyle', bpm: 150, date: '2027-02-04', url: 'https://open.spotify.com/album/50', typ: 'single' });
  const rot2 = await ny(kanda(), {
    'releases.json': [dubbel('Zatox × Flinke'), dubbel('Zatox × Lucas')],
    'status.json': { uppdaterad: '2027-02-05T05:13:00Z', huvudkorning: '2027-02-05' }
  });
  const b = await kor(rot2, { nu: MIDDAG, skivor: [] });
  lika('en dubblett som redan ligger där städas bort i nästa körning', [b.skrev, b.releaser.map(r => r.artist)], [true, ['Zatox × Flinke']]);
}

/* --- Kvoter som tar slut --- */
{
  const rot = await ny();
  const a = await kor(rot, { nu: MORGON, skivor: SKIVOR, grans: { sok: 150 } });
  lika('sökningarna tar slut, rotationen går ändå', [a.kod, a.diskografi], [0, 94]);
  lika('Spotifys gräns lärs in', a.status.kvot.sok.grans, 150);
  sant('resten av varvet sparas', a.state.sokKvar > 0 && a.state.sokKvar === ARTISTS.length - a.status.sokvarv.artister);
  const b = await kor(rot, { nu: MIDDAG, skivor: SKIVOR });
  lika('inga sökningar medan Spotify har stängt', b.sok, 0);
  const c = await kor(rot, { nu: NASTA, skivor: SKIVOR, grans: { sok: 150 } });
  lika('nästa dag stannar varvet före gränsen', [c.sok, c.status.kvot.sok.oppnar], [90, null]);
  sant('och börjar där det stannade', c.logg.some(x => x.includes(`artist:"${ARTISTS[a.state.sokIndex].name}"`)));
}
{
  const rot = await ny();
  const a = await kor(rot, { nu: MORGON, skivor: SKIVOR, stangd: { diskografi: 40000 } });
  lika('stängda diskografier stoppar inte sökvarvet', [a.kod, a.status.sokvarv.artister, a.diskografi], [0, ARTISTS.length, 1]);
  sant('det fångar allt utom det bara rotationen ser', ALLT.filter(t => t !== 'Bara rotationen').every(t => a.titlar.includes(t)));
  sant('ingen gräns lärs in av ett stängt första anrop', a.status.kvot.diskografi.grans === null);
}
{
  const rot = await ny();
  const a = await kor(rot, { nu: MORGON, skivor: SKIVOR, kortBroms: true });
  lika('en kort broms väntas ut', [a.kod, a.titlar], [0, ALLT]);
}

/* --- Saker som går sönder --- */
{
  const rot = await ny();
  const a = await kor(rot, { nu: MORGON, skivor: SKIVOR, taggenTrasig: true });
  lika('utan tag:new söks på år', a.status.sokvarv.filter, 'year:2027');
  sant('och det mesta hittas ändå', a.titlar.includes('Twice') && a.titlar.includes('Bada'));
}
{
  const gamla = [{ artist: 'Zatox', title: 'Kvar', genre: 'hardstyle', bpm: 150, date: '2027-02-03', url: 'https://open.spotify.com/album/kvar', typ: 'single' }];
  const rot = await ny(kanda(), { 'releases.json': gamla });
  const a = await kor(rot, { nu: MORGON, skivor: SKIVOR, trasig: 'sok' });
  lika('en trasig sökning raderar inget och stoppar inget', [a.kod, a.titlar.includes('Kvar'), a.titlar.includes('Bara rotationen')], [0, true, true]);
}

/* --- Fönstret, midnatt och nya artister --- */
{
  const rot = await ny(kanda(), {
    'streckkoder.json': { godkanda: { 4: { titel: 'Tio dagar', datum: '2027-01-26' } }, avvisade: {} },
    'status.json': { uppdaterad: '2027-02-05T05:13:00Z' }
  });
  const a = await kor(rot, { nu: MIDDAG, skivor: SKIVOR });
  sant('ett släpp som åldrats ut ur det gamla fönstret kommer tillbaka', a.titlar.includes('Tio dagar'));
  lika('en gammal status.json räknas som dagens huvudkörning', a.diskografi, 0);
}
{
  const rot = await ny(kanda(), { 'status.json': { uppdaterad: '2027-02-04T15:00:00Z', huvudkorning: '2027-02-04' } });
  const a = await kor(rot, { nu: '2027-02-04T23:15:00Z', skivor: SKIVOR });
  sant('fredagens släpp kommer strax efter svensk midnatt', a.titlar.includes('Bada'));
}
{
  const state = kanda(); delete state.ids.Zany;
  const rot = await ny(state, { 'status.json': { uppdaterad: '2027-02-05T05:13:00Z' } });
  const a = await kor(rot, { nu: MIDDAG, skivor: [{ titel: 'Forsta', artister: ['Zany'], datum: '2027-02-05', upc: '30' }] });
  lika('en ny artist får sitt ID och sitt släpp samma dag', a.titlar, ['Forsta']);
}
{
  const state = kanda(); delete state.ids.Zany;
  const rot = await ny(state);
  const varld = { nu: MORGON, skivor: [{ titel: 'Forsta', artister: ['Zany'], datum: '2027-02-05', upc: '30', id: ['x'] }], okanda: ['Zany'] };
  const a = await kor(rot, varld);
  sant('en artist som inte finns på Spotify minns vi', a.state.saknas.Zany);
  const b = await kor(rot, { ...varld, nu: NASTA });
  lika('och söker inte efter dagen därpå', b.logg.filter(x => x.includes('Zany')).length, 0);
}
if (larsIn.length) {
  const n = larsIn[0], rot = await ny();
  const a = await kor(rot, { nu: MORGON, skivor: [
    { titel: 'Namne', artister: [n], id: ['nagon-annan'], datum: '2027-02-05', upc: '40' },
    { titel: 'Ihop', artister: ['Zatox', n], id: ['id-zatox', 'ratt-id'], datum: '2027-02-05', upc: '41' }] });
  lika('larsIn tar bara ID från en skiva med en känd artist', [a.titlar, a.state.ids[n]], [['Ihop'], 'ratt-id']);
}

for (const m of mappar) await rm(m, { recursive: true, force: true });
console.log(`${ok} test gick igenom, ${fel} fel.`);
process.exit(fel ? 1 : 0);
