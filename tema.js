/* Jul- och nyårstemat, som slår på och stänger av sig självt efter svensk tid.

   - Den 24 december: en gran mellan dansarna på startsidan, luvor på alla
     dansare och lite snö i hallarna. Luvorna och snön ritas av dans.js, som
     läser data-tema på html. Snön var först egna element, men då räknade
     webbläsaren om stilen för varje bild.
   - Från den 25 december till tolvslaget: nedräkningen till 2027 på
     startsidan. Årtalet är 41 högtalare. En tänds var fjärde timme, den första
     klockan 8 på juldagen och den sista precis på tolvslaget.
   - Från den 1 januari: ingenting. Bara den som har sidan öppen när klockan
     slår tolv får se väggen gå igång.

   Hela temat ligger i den här filen, stilen också, så att det går att ta bort
   genom att ta bort filen och raderna som laddar den. Utanför dagarna gör den
   ingenting alls. Prova i förväg med ?tema=jul, ?tema=nyar eller ?tema=av
   efter adressen.

   Laddas i head utan defer, så att allt är på plats när sidan ritas första
   gången. Bara window.hardlistTema blir globalt. */
(function(){
  const TIM = 36e5;
  /* Midnatt i Sverige är 23 UTC på vintern. */
  const JULAFTON = Date.UTC(2026, 11, 23, 23), NEDRAKNING = Date.UTC(2026, 11, 24, 23), TOLVSLAGET = Date.UTC(2026, 11, 31, 23);
  const enligtKlockan = () => {
    const nu = Date.now();
    return nu >= JULAFTON && nu < NEDRAKNING ? 'jul' : nu >= NEDRAKNING && nu < TOLVSLAGET ? 'nyar' : '';
  };
  const prov = (/[?&]tema=(jul|nyar|av)\b/.exec(location.search) || [])[1];
  const tema = prov === 'av' ? '' : prov || enligtKlockan();
  if (!tema) return;
  const RO = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return true; } })();
  const html = document.documentElement;
  html.dataset.tema = tema;

  /* Skylten är scenens framkant och lika bred som väggen. Dansarna blir lite
     lägre, så att hallen har samma höjd som annars. */
  const STIL = `
.rigg:not(.rigg-kompakt) .rigg-hall{--dansare:calc(min(76vw,330px) - 34px)}
.tema-skylt{
  position:relative;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:.5em;
  width:calc(var(--sida) * var(--km));min-width:min(calc(100vw - 28px),362px);height:40px;border-top:6px solid var(--mint);
  background:var(--mork);color:var(--ljus);
  font-family:var(--rubrik);font-stretch:100%;font-weight:850;font-size:min(4.3vw,18px);line-height:1;white-space:nowrap;
}
.tema-skylt + .rigg-vagg{border-top:0}
.har-val .tema-skylt{border-color:var(--vald)}
.rigg.intro .tema-skylt{animation:res-vagg 520ms var(--ease-ut) backwards}
.tema-tid{font-variant-numeric:tabular-nums;color:var(--eld-ljus);contain:layout}
[data-tema="jul"] .tema-skylt{background:#7E352D;color:#F3EEDC}
.tema-gran{position:absolute;z-index:-1;left:50%;top:0;height:var(--dansare);aspect-ratio:300/400;transform:translateX(-50%)}
.tema-gran svg{position:absolute;inset:0;width:100%;height:100%}
.tema-ljus{animation:tema-ljus 3.2s step-end infinite}
.tema-ljus + .tema-ljus{animation-delay:-1.6s}
@keyframes tema-ljus{0%{opacity:1}50%{opacity:.12}}
.tema-vilar .tema-ljus,.tema-vilar .tema-vagg .laddar b{animation-play-state:paused}
.tema-nyar{padding-block:56px 60px}
.tema-nyar h2{max-width:none;margin:0;font-stretch:108%;font-size:clamp(34px,10.4vw,96px);line-height:.98}
.tema-kvar{display:grid;gap:2px;max-width:none;margin:18px 0 0;font-size:18px;font-weight:650;color:var(--text-2)}
.tema-kvar .tema-tid{font-family:var(--rubrik);font-stretch:112%;font-weight:900;font-size:min(9vw,56px);line-height:1.05;white-space:nowrap}
.tema-vagg{--s:min(calc((100vw - 2 * var(--marginal)) / 13.2),82px);display:flex;gap:calc(var(--s) * .4);margin-top:28px}
.tema-siffra{display:grid;grid-template-columns:repeat(3,var(--s));grid-auto-rows:var(--s)}
.tema-siffra i{position:relative;background:#22372F;box-shadow:inset -1.5px -1.5px 0 var(--mork)}
.tema-siffra b{position:absolute;inset:7%;border-radius:50%;background:radial-gradient(circle closest-side,#6F9680 0 25%,var(--mork) 27% 39%,#3F6151 41% 84%,var(--mork) 87%)}
.tema-siffra .pa{background:#7A472F}
.tema-siffra .pa b{background:radial-gradient(circle closest-side,var(--eld-ljus) 0 25%,var(--mork) 27% 39%,var(--eld) 41% 84%,var(--mork) 87%)}
.tema-siffra .laddar{background:#4F4230}
.tema-siffra .laddar b{animation:tema-kick 1s var(--ease-ut) infinite}
@keyframes tema-kick{0%{transform:scale(1.1)}45%,100%{transform:scale(.96)}}
.framme .tema-siffra b{animation:tema-kick var(--takt) var(--ease-ut) 16}
/* Är väggen låg står publiken annars framför nedräkningen. */
[data-tema="nyar"] .rigg:not(.rigg-kompakt) .rigg-scen{padding-bottom:calc(34px + max(0,2 - var(--rm)) * 40px)}
[data-tema="nyar"] .rigg-vagg:empty{min-height:44px}
.tema-hur{max-width:34ch;margin:26px 0 0;font-size:18px}
.tema-val{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}
@media (min-width:860px){
  .rigg:not(.rigg-kompakt) .rigg-hall{--dansare:calc(clamp(330px,56svh,560px) - 44px)}
  .tema-skylt{width:calc(var(--sida) * var(--kd));min-width:min(48vw,560px);height:54px;border-top-width:9px;font-size:min(2vw,25px)}
  [data-tema="nyar"] .rigg:not(.rigg-kompakt) .rigg-scen{padding-bottom:calc(26px + max(0,2 - var(--rd)) * 80px)}
  .tema-nyar{display:grid;grid-template-columns:auto minmax(300px,1fr);grid-template-rows:auto auto auto 1fr;column-gap:clamp(36px,5vw,80px);padding-block:84px 88px}
  .tema-nyar h2{grid-column:1 / -1}
  .tema-vagg{--s:min(4.1vw,60px);grid-area:2 / 1 / 5 / 2;margin-top:40px}
  .tema-kvar{grid-column:2;margin-top:36px}
  .tema-kvar .tema-tid{font-size:min(3.3vw,48px)}
  .tema-hur{grid-column:2;margin-top:20px}
  .tema-val{grid-column:2;align-self:end;align-content:end}
}
@media (prefers-reduced-motion:reduce){.tema-ljus,.tema-siffra b{animation:none!important}}`;
  const blad = document.createElement('style');
  blad.textContent = STIL;
  document.head.appendChild(blad);

  /* ---------- Granen ---------- */

  /* Platta ytor i samma stil som dansarna: mörk söm, skugga åt höger och en
     ljus kant åt vänster. Kulorna är högtalare. De två ljusslingorna är egna
     bilder ovanpå, så att bara de rör sig och inte hela granen. */
  function gran(){
    const V = [[196, 366, 140], [142, 296, 112], [94, 226, 86], [52, 160, 62], [16, 98, 40]];
    const vaning = ([topp, bot, br], i) => {
      const n = 7 - (i > 1) - (i > 3), p = [];
      for (let j = 0; j <= n * 2; j++){
        const u = j / (n * 2) * 2 - 1;
        p.push((150 - u * br).toFixed(1) + ' ' + (bot + (j % 2 ? -9 : 3) + 10 * (1 - u * u)).toFixed(1));
      }
      const d = 'M150 ' + topp + 'Q' + (150 + br * .42) + ' ' + (topp + (bot - topp) * .55) + ' ' + p.join('L') + 'Q' + (150 - br * .42) + ' ' + (topp + (bot - topp) * .55) + ' 150 ' + topp + 'Z';
      const f = i % 2 ? '#3B6B53' : '#33604A';
      return '<path d="' + d + '" fill="#22402F" stroke="#14211C" stroke-width="7" stroke-linejoin="round"/>' +
        '<path d="' + d + '" fill="' + f + '" transform="translate(' + (-br * .10).toFixed(1) + ' -4) translate(150 0) scale(.88 1) translate(-150 0)"/>';
    };
    const slinga = ([, bot, br]) => '<path d="M' + (150 - br * .80) + ' ' + (bot - 24) + 'Q150 ' + (bot + 6) + ' ' + (150 + br * .80) + ' ' + (bot - 24) + '" fill="none" stroke="#14211C" stroke-width="6"/><path d="M' + (150 - br * .80) + ' ' + (bot - 24) + 'Q150 ' + (bot + 6) + ' ' + (150 + br * .80) + ' ' + (bot - 24) + '" fill="none" stroke="#D9D3AE" stroke-width="3"/>';
    const kula = (x, y, r, f) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r + 3) + '" fill="#14211C"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"/><circle cx="' + x + '" cy="' + y + '" r="' + r * .5 + '" fill="#14211C"/><circle cx="' + x + '" cy="' + y + '" r="' + r * .26 + '" fill="#E5EBDC"/>';
    const punkter = V.flatMap(([, bot, br], i) => [...Array(7 - i)].map((_, j, a) => {
      const u = (j + .5) / a.length * 2 - 1;
      return [150 + u * br * .78, bot - 24 + 15 * (1 - u * u), (i + j) % 2];
    }));
    const lampor = h => '<svg class="tema-ljus" viewBox="0 0 300 400">' + punkter.filter(p => p[2] === h).map(p =>
      '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.6" fill="#F6DFA0"/>').join('') + '</svg>';
    let stjarna = '';
    for (let i = 0; i < 10; i++){ const v = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9.5 : 21; stjarna += (i ? 'L' : 'M') + (150 + Math.cos(v) * r).toFixed(1) + ' ' + (22 + Math.sin(v) * r).toFixed(1); }
    return '<div class="tema-gran"><svg viewBox="0 0 300 400"><path d="M136 350h28v34h-28z" fill="#5E3F2C" stroke="#14211C" stroke-width="6"/><path d="M108 372h84l-8 28h-68z" fill="#A8453A" stroke="#14211C" stroke-width="6" stroke-linejoin="round"/>' +
      V.map((v, i) => vaning(v, i) + slinga(v)).join('') +
      punkter.map(p => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5.6" fill="#14211C"/><circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.2" fill="#7C7350"/>').join('') +
      kula(98, 326, 11, '#A8453A') + kula(206, 322, 11, '#D08046') + kula(152, 300, 12, '#BFE3C4') + kula(184, 250, 10, '#A8453A') + kula(108, 246, 10, '#D9A441') + kula(166, 188, 9, '#D08046') + kula(128, 178, 8.5, '#A8453A') + kula(156, 122, 8, '#BFE3C4') +
      '<path d="' + stjarna + 'Z" fill="#F0C484" stroke="#14211C" stroke-width="6" stroke-linejoin="round" paint-order="stroke"/></svg>' + lampor(0) + lampor(1) + '</div>';
  }

  /* ---------- Nedräkningen ---------- */

  let framme = false;
  const kvar = () => Math.max(0, TOLVSLAGET - Date.now());
  const tid = () => {
    const s = Math.ceil(kvar() / 1000), p = v => String(v).padStart(2, '0'), d = Math.floor(s / 86400);
    return (d ? d + ' d ' : '') + p(Math.floor(s / 3600) % 24) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
  };
  const SIFFROR = { 2: '111001111100111', 0: '111101101101111', 7: '111001001001001' };
  const tanda = () => framme ? 41 : Math.max(0, Math.min(41, Math.floor((Date.now() - NEDRAKNING) / (4 * TIM)) - 1));
  function vagg(){
    let n = 0;
    const pa = tanda();
    return [...'2027'].map(t => '<div class="tema-siffra">' + [...SIFFROR[t]].map(q => {
      if (q === '0') return '<span></span>';
      const i = n++;
      return '<i class="' + (i < pa ? 'pa' : i === pa ? 'laddar' : '') + '"><b></b></i>';
    }).join('') + '</div>').join('');
  }
  const texter = () => framme
    ? { rubrik: 'Gott nytt år önskar HARDLIST', kvar: '', hur: 'Nu kör vi 2027.' }
    : { rubrik: 'Vi kickar igång 2027', kvar: '<span>Droppet kommer om</span><b class="tema-tid">' + tid() + '</b>', hur: 'En högtalare tänds var fjärde timme. Vid tolvslaget går hela väggen igång.' };
  function rita(){
    const el = document.getElementById('nyar');
    if (!el) return;
    const t = texter();
    el.classList.toggle('framme', framme);
    el.querySelector('h2').textContent = t.rubrik;
    el.querySelector('.tema-kvar').innerHTML = t.kvar;
    el.querySelector('.tema-kvar').hidden = !t.kvar;
    el.querySelector('.tema-vagg').innerHTML = vagg();
    el.querySelector('.tema-hur').textContent = t.hur;
  }
  /* Fältet under hallen på startsidan. Körs där fältet ska stå medan sidan
     läses in, så att inget hoppar. */
  function falt(rot){
    if (tema !== 'nyar' || !rot) return;
    rot.innerHTML = '<section class="tema-nyar falt-mossa fullt" id="nyar" aria-labelledby="nyarRubrik"><h2 id="nyarRubrik"></h2><p class="tema-kvar"></p>' +
      '<div class="tema-vagg" aria-hidden="true"></div><p class="tema-hur"></p>' +
      '<div class="tema-val"><a class="knapp" href="/dansa/">Öva hakken till tolvslaget</a><a class="knapp knapp-sek" href="/events/">Hitta rave 2027</a></div></section>';
    rita();
  }

  /* Klockan. Klockslaget räknas om varje sekund i stället för att räknas ner,
     annars hade den gått fel när telefonen sovit. */
  let tand = 0;
  function tick(){
    if (!document.hidden){
      if (!framme && !kvar()) slaTolv();
      else if (!framme){
        const t = tid();
        document.querySelectorAll('.tema-tid').forEach(e => { e.textContent = t; });
        if (tanda() !== tand){ tand = tanda(); rita(); }
      }
    }
    if (!framme) setTimeout(tick, 1000 - Date.now() % 1000 + 8);
  }
  function slaTolv(){
    framme = true;
    rita();
    document.querySelectorAll('.tema-skylt').forEach(e => { e.outerHTML = skylt(); });
    const hall = document.querySelector('.rigg-hall'), S = window.hardlistScen, nyar = document.getElementById('nyar');
    const knapp = nyar && nyar.querySelector('.knapp');
    if (knapp) knapp.textContent = 'Kör årets första hakken';
    if (window.hardlistDans && window.hardlistDans.eld) window.hardlistDans.eld(1.2);
    if (S) [0, 900, 1900].forEach((ms, i) => setTimeout(() => {
      const r = nyar && nyar.getBoundingClientRect(), syns = r && r.top < innerHeight * .6 && r.bottom > 0 ? nyar : hall;
      S.gnistor(syns, ['var(--eld)', 'var(--mint)', 'var(--eld-ljus)'][i], 70);
      if (hall) S.hoppa(hall.parentElement);
    }, ms));
  }

  /* ---------- Det riggen hämtar ---------- */

  const skylt = () => '<div class="tema-skylt">' + (tema === 'jul' ? 'God jul önskar HARDLIST'
    : framme ? 'Gott nytt 2027' : '2027 droppar om <b class="tema-tid">' + tid() + '</b>') + '</div>';
  window.hardlistTema = {
    namn: tema,
    falt,
    /* Bakom och under dansarna. Riggen är dold för skärmläsare där. */
    scen: () => (tema === 'jul' ? gran() : '') + skylt(),
    hall: () => tema === 'jul' ? '<p class="dold">God jul önskar HARDLIST</p>' : ''
  };

  /* ---------- Igång ---------- */

  const pausad = () => { try { return localStorage.getItem('hardlist_dans') === 'av'; } catch(e){ return false; } };
  document.addEventListener('DOMContentLoaded', () => {
    /* Allt vilar när hallen inte syns och när man pausat rörelserna. */
    let syns = true;
    const vila = () => html.classList.toggle('tema-vilar', pausad() || document.hidden || !syns);
    const hall = document.querySelector('#rigg, .sidhuvud');
    if (hall && 'IntersectionObserver' in window) new IntersectionObserver(l => { syns = l[l.length - 1].isIntersecting || !!document.getElementById('nyar'); vila(); }).observe(hall);
    document.addEventListener('click', () => setTimeout(vila, 0));
    document.addEventListener('visibilitychange', () => {
      vila();
      /* En flik som legat öppen över midnatt får den nya dagens utseende. Bara
         startsidan, ingen annanstans kan man vara mitt i något. */
      if (!document.hidden && !prov && document.getElementById('rigg') && enligtKlockan() !== tema) location.reload();
    });
    vila();
    if (tema === 'nyar'){ tand = tanda(); tick(); }
  });
})();
