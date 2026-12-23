/* Kicklabbet: sju kickar som går att trycka på, höra och se.

   Ljuden räknas fram här, rad för rad, ur sinusvågor, sågtandsvågor och
   distorsion. De är förenklade skolexempel på hur varje stil låter, inte
   samplingar och inte tagna ur någon låt. Därför behövs inga ljudfiler och
   inga tillstånd, och vågen på skärmen är exakt det man hör.

     <div data-kicklabb data-kickar="euphoric,raw,zaag"></div>

   Utan data-kickar visas alla. data-start väljer vilken som står framme.
   En ensam knapp går också bra: <button data-spela-kick="raw">.

   Inget låter förrän man trycker, och inget loopar: åtta slag och sedan
   tyst. Allt ligger i en funktion och bara window.hardlistKick blir globalt,
   eftersom rader.js och sidornas skript delar namnrymd. */
(function(){
  const SR = 44100;

  /* genre är färgen, bpm en vanlig takt för stilen och delar vad som syns i
     vågen, i andelar av slaget. Takten är aldrig en viss låts. */
  const KICKAR = {
    euphoric: { namn: 'Euphoric', genre: 'hardstyle', bpm: 150, dans: 'hakken', delar: [[0, .12, 'Klicket'], [.14, .95, 'Svansen, i tonart']],
      text: 'Kort klick, sedan en rund svans som byter ton. Kicken spelar med i melodin.' },
    reverse: { namn: 'Reverse bass', genre: 'hardstyle', bpm: 145, dans: 'reverse', delar: [[0, .4, 'Kicken'], [.48, 1, 'Basen, på offbeaten']],
      text: 'Kick på slaget, bas mellan slagen. Basen växer in i nästa kick och suger en framåt.' },
    raw: { namn: 'Raw', genre: 'raw', bpm: 155, dans: 'hakken', delar: [[0, .12, 'Klicket'], [.16, .95, 'Svansen, distad']],
      text: 'Samma uppbyggnad, mycket mer distorsion. Svansen skär i stället för att sjunga.' },
    uptempo: { namn: 'Uptempo', genre: 'uptempo', bpm: 200, dans: 'hakken', delar: [[0, .16, 'Klicket'], [.18, .95, 'Rasslet']],
      text: 'Snabbt, ljust och studsigt. Svansen hackas upp så att den rasslar.' },
    zaag: { namn: 'Zaag', genre: 'uptempo', bpm: 200, dans: 'reverse', delar: [[0, 1, 'Sågen, hela slaget']],
      text: 'Knappt något klick alls. En sågtandsvåg, hårt distad, som maler från slag till slag.' },
    hardcore: { namn: 'Hardcore', genre: 'hardcore', bpm: 175, dans: 'hakken', delar: [[0, .14, 'Klicket'], [.16, .9, 'Svansen, en spräckt trumma']],
      text: 'Gabberns kick: en trummaskin som körts så hårt att den spricker.' },
    frenchcore: { namn: 'Frenchcore', genre: 'frenchcore', bpm: 200, dans: 'reverse', delar: [[0, .46, 'Kicken'], [.5, .96, 'Basen, som en kick till']],
      text: 'Kick på slaget och en distad bas mitt emellan, lika hård som kicken. Det rullar i stället för att stampa.' }
  };
  const SLAG = 8;

  /* ---------- Ljudet ---------- */

  const tanh = Math.tanh, exp = Math.exp, TAU = Math.PI * 2;
  /* Ett filter av andra ordningen, de vanliga formlerna (RBJ). */
  function filter(sort, f, q){
    let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    const satt = fr => {
      const w = TAU * Math.min(fr, SR * .45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
      if (sort === 'lp'){ b0 = b2 = (1 - c) / 2 / a0; b1 = (1 - c) / a0; }
      else if (sort === 'hp'){ b0 = b2 = (1 + c) / 2 / a0; b1 = -(1 + c) / a0; }
      else { b0 = al / a0; b1 = 0; b2 = -al / a0; }
      a1 = -2 * c / a0; a2 = (1 - al) / a0;
    };
    satt(f);
    const kor = x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
    kor.satt = satt;
    return kor;
  }
  const sag = fas => 2 * (fas - Math.floor(fas + .5));
  /* Mjuk övergång från 0 till 1 mellan a och b. */
  const mjuk = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* Varje stil får ett eget sätt att räkna ut ett slag. t är tiden i slaget,
     b slagets längd och n vilket slag i ordningen det är. */
  const STIL = {
    euphoric(){
      const TON = [0, 0, 3, -2, 0, 0, 5, 3], lp = filter('lp', 4200, .8), hp = filter('hp', 38, .7);
      let fas = 0;
      return (t, b, n) => {
        if (t === 0) fas = 0;
        const ton = 58 * Math.pow(2, TON[n % 8] / 12);
        fas += (ton + 1500 * exp(-t / .005) + 150 * exp(-t / .022)) / SR;
        const s = Math.sin(TAU * fas), dist = 9 * exp(-t / .03) + 4;
        const luft = 1 - .75 * mjuk(.03, .045, t) * (1 - mjuk(.05, .085, t));
        return hp(lp(tanh(dist * (s + .16)))) * luft * (1 - mjuk(b * .84, b * .97, t));
      };
    },
    reverse(){
      const lp = filter('lp', 900, 1.6), klp = filter('lp', 5200, .8);
      let fas = 0, bas = 0;
      return (t, b, n) => {
        if (t === 0) fas = 0;
        fas += (50 + 1300 * exp(-t / .005) + 130 * exp(-t / .02)) / SR;
        const kick = klp(tanh(5 * Math.sin(TAU * fas) * exp(-t / .1))) * (1 - mjuk(b * .32, b * .42, t));
        const u = Math.max(0, (t - b * .46) / (b * .54));
        bas += 55 * Math.pow(2, [0, 0, 0, 3, 0, 0, -2, -4][n % 8] / 12) / SR;
        lp.satt(260 + 1500 * u * u);
        return kick + .95 * tanh(2.6 * lp(sag(bas) + .5 * sag(bas * 2.005))) * Math.pow(u, 1.25) * (1 - mjuk(b * .975, b, t));
      };
    },
    raw(){
      const bp = filter('bp', 700, 2.2), lp = filter('lp', 6500, .8), hp = filter('hp', 42, .7);
      let fas = 0;
      return (t, b) => {
        if (t === 0) fas = 0;
        fas += (49 + 2200 * exp(-t / .004) + 170 * exp(-t / .02)) / SR;
        const s = Math.sin(TAU * fas);
        const a = tanh(14 * s + 2);
        bp.satt(420 + 1300 * mjuk(.06, b * .5, t) - 700 * mjuk(b * .5, b * .9, t));
        /* Vågen viks tillbaka på sig själv där den blir för hög. Det är det
           som ger den metalliska skärpan. Grunden under hålls kvar. */
        const vik = Math.sin(4.4 * tanh(1.5 * s + .25) + .8 * a);
        const svans = .62 * tanh(5 * s) + .72 * vik;
        const klick = 1 - mjuk(.035, .05, t), in2 = mjuk(.055, .075, t);
        return hp(lp(tanh(1.7 * (a * klick + (svans * .8 + bp(svans) * 1.7) * in2)))) * (1 - mjuk(b * .86, b * .96, t));
      };
    },
    uptempo(){
      const bp = filter('bp', 1100, 1.4), lp = filter('lp', 8000, .8), hp = filter('hp', 60, .7);
      let fas = 0;
      return (t, b) => {
        if (t === 0) fas = 0;
        fas += (92 + 2600 * exp(-t / .0035) + 320 * exp(-t / .03)) / SR;
        const s = tanh(12 * Math.sin(TAU * fas));
        const hack = t < .045 ? 1 : .18 + .82 * Math.pow(Math.max(0, Math.cos(TAU * (t - .045) / (b * .155))), .6);
        return hp(lp(tanh(2.2 * (s * .7 + bp(s) * 1.7)))) * hack * (1 - mjuk(b * .88, b * .97, t));
      };
    },
    zaag(){
      const bp = filter('bp', 1500, .9), bp2 = filter('bp', 620, 2.4), lp = filter('lp', 8500, .7), hp = filter('hp', 75, .7);
      let f1 = 0, f2 = 0;
      return (t, b, n) => {
        const u = t / b, ton = [1, 1, 1.12, 1, 1, .89, 1.12, 1.19][n % 8];
        const f = ton * (104 + 34 * exp(-t / .03) + 26 * Math.sin(Math.PI * u)) * (1 + .035 * Math.sin(TAU * 27 * t));
        f1 += f / SR; f2 += f * 1.507 / SR;
        /* Tre distar på rad med filter emellan, så att det skär i mellanregistret. */
        const a = tanh(5 * (sag(f1) + .55 * sag(f2)));
        bp2.satt(500 + 900 * Math.abs(Math.sin(TAU * 1.5 * u)));
        const c = tanh(3.4 * (bp(a) * 1.5 + bp2(a) * 1.7 + a * .25));
        return hp(lp(tanh(2 * c))) * (.84 + .16 * exp(-t / .02)) * mjuk(0, .003, t) * (1 - .75 * mjuk(b * .955, b * .995, t));
      };
    },
    hardcore(){
      const lp = filter('lp', 5200, .8), hp = filter('hp', 40, .7);
      let fas = 0;
      return (t, b) => {
        if (t === 0) fas = 0;
        fas += (51 + 420 * exp(-t / .012) + 60 * exp(-t / .06)) / SR;
        const trumma = Math.sin(TAU * fas) * exp(-t / .16);
        return hp(lp(tanh(24 * trumma + .5 * exp(-t / .01)))) * (1 - mjuk(b * .74, b * .93, t));
      };
    },
    frenchcore(){
      const lp = filter('lp', 5600, .8), hp = filter('hp', 48, .7);
      let fas = 0;
      return (t, b, n) => {
        const h = b / 2, andra = t >= h, u = andra ? t - h : t;
        if (u < 1 / SR) fas = 0;
        const ton = (andra ? 124 : 62) * Math.pow(2, [0, 0, 3, 3, -2, -2, 0, 5][n % 8] / 12);
        fas += (ton + 1600 * exp(-u / .004) + 160 * exp(-u / .016)) / SR;
        return hp(lp(tanh((andra ? 6 : 9) * Math.sin(TAU * fas) + .4))) * (andra ? .82 : 1) * (1 - mjuk(h * .8, h * .97, u));
      };
    }
  };

  const klara = {}, paborjade = {};
  /* Räknar ut nästa slag i frasen. Åtta slag på en gång låste sidan i en halv
     sekund på en långsam telefon, så de tas ett i taget. */
  function nasta(id){
    const k = KICKAR[id], b = 60 / k.bpm, per = Math.round(b * SR);
    const p = paborjade[id] || (paborjade[id] = { d: new Float32Array(per * SLAG), per, b, f: STIL[id](), n: 0, kvadrat: 0, topp: 0 });
    for (let i = 0; i < per; i++){
      const y = p.f(i / SR, b, p.n); p.d[p.n * per + i] = y;
      p.kvadrat += y * y; p.topp = Math.max(p.topp, Math.abs(y));
    }
    if (++p.n < SLAG) return;
    const d = p.d;
    /* Lika starka för örat, annars vinner den hårdaste alltid. */
    const niva = Math.min(.92 / p.topp, .4 / Math.sqrt(p.kvadrat / d.length));
    for (let i = 0; i < d.length; i++) d[i] *= niva;
    /* Sista slaget tonas ut så att det inte klickar när ljudet slutar. */
    for (let i = 0; i < 600; i++) d[d.length - 1 - i] *= i / 600;
    klara[id] = { d, per, sek: d.length / SR, b };
  }
  /* Hela frasen nu, för den som tryckt. */
  function gor(id){
    while (!klara[id]) nasta(id);
    return klara[id];
  }
  /* Ett enda slag, för den som bygger en egen takt av det, som /dansa/. Det
     andra slaget, så att filtren hunnit svänga in. */
  function slag(id){
    while (!klara[id] && !(paborjade[id] && paborjade[id].n > 1)) nasta(id);
    const g = klara[id] || paborjade[id], d = g.d.slice(g.per, g.per * 2);
    const niva = .9 / d.reduce((m, y) => Math.max(m, Math.abs(y)), .01);
    for (let i = 0; i < d.length; i++) d[i] *= niva * Math.min(1, (d.length - i) / 600);
    return d;
  }
  /* Vågen ritas ur det andra slaget och behöver inte vänta på resten. */
  const tillVagen = id => klara[id] || (paborjade[id] && paborjade[id].n > 1 ? paborjade[id] : null);

  /* Kicken som står framme görs klar i förväg, när sidan inte har annat för
     sig, så att den spelar direkt vid ett tryck. */
  const lugnt = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 50);
  const vantar = [];
  function forbered(id){
    if (klara[id] || vantar.includes(id)) return;
    vantar.push(id);
    if (vantar.length === 1) lugnt(steg);
  }
  function steg(){
    const id = vantar[0];
    if (!klara[id]) nasta(id);
    if (!klara[id] && paborjade[id].n === 2) meddela();
    if (klara[id]) vantar.shift();
    if (vantar.length) lugnt(steg);
  }

  /* av är labbet eller knappen som startade ljudet, så att bara den visar
     Stoppa. Alla andra får veta när något ändras. */
  let ctx = null, kalla = null, styrka = null, startad = 0, spelar = null;
  const lyssnare = [];
  const meddela = () => lyssnare.forEach(f => f());
  function tysta(){
    if (kalla){ const k = kalla; kalla = null; k.onended = null; try { k.stop(); } catch(e){} }
    if (spelar){ spelar = null; meddela(); }
  }
  /* Måste köras direkt i trycket, annars vägrar telefonen spela. */
  function spela(id, av){
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return false;
    tysta();
    if (!ctx){ ctx = new A(); styrka = ctx.createGain(); styrka.gain.value = .55; styrka.connect(ctx.destination); }
    if (ctx.state !== 'running') ctx.resume();
    const g = gor(id), buf = ctx.createBuffer(1, g.d.length, SR);
    buf.getChannelData(0).set(g.d);
    kalla = ctx.createBufferSource();
    kalla.buffer = buf;
    kalla.connect(styrka);
    startad = ctx.currentTime + .03;
    kalla.start(startad);
    spelar = { id, av };
    kalla.onended = () => { kalla = null; spelar = null; meddela(); };
    meddela();
    return true;
  }

  /* ---------- Vågen ---------- */

  /* Ett slag, uppritat som det ser ut i ett ljudprogram. Bara det andra
     slaget, så att filtren hunnit svänga in. */
  function vag(c, g, fram, farg, dov){
    const b = c.canvas.width, h = c.canvas.height, s = b / c.canvas.clientWidth || 1, mitt = h / 2;
    const steg = Math.max(2, Math.round(3 * s)), lucka = Math.max(1, Math.round(1 * s));
    c.clearRect(0, 0, b, h);
    let topp = 0;
    for (let i = g.per; i < g.per * 2; i++) topp = Math.max(topp, Math.abs(g.d[i]));
    for (let x = 0; x < b; x += steg + lucka){
      const a = g.per + Math.floor(x / b * g.per), e = Math.min(g.per * 2, g.per + Math.ceil((x + steg) / b * g.per));
      let lo = 0, hi = 0;
      for (let i = a; i < e; i++){ const y = g.d[i]; if (y < lo) lo = y; if (y > hi) hi = y; }
      const y0 = mitt - hi / topp * mitt * .96, y1 = mitt - lo / topp * mitt * .96;
      c.fillStyle = fram == null || x / b <= fram ? farg : dov;
      c.fillRect(x, y0, steg, Math.max(2 * s, y1 - y0));
    }
  }

  /* ---------- Labbet ---------- */

  const RO = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return true; } })();
  const IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
  const STOPP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h12v14H6z"/></svg>';
  let nr = 0;

  function labb(rot){
    const val = (rot.dataset.kickar || Object.keys(KICKAR).join(',')).split(',').filter(k => KICKAR[k]);
    let nu = KICKAR[rot.dataset.start] ? rot.dataset.start : val[0], ram = 0;
    const id = 'kl' + (++nr);
    rot.classList.add('labb');
    rot.innerHTML =
      '<div class="labb-val" role="group" aria-label="Välj kick">' + val.map(k =>
        '<button class="chip g-' + KICKAR[k].genre + '" type="button" data-kick="' + k + '" aria-pressed="false"><span class="prick"></span>' + KICKAR[k].namn + '</button>').join('') + '</div>' +
      '<div class="labb-scen">' +
        '<canvas class="dans labb-dans" aria-hidden="true" data-dans="hakken" data-klader="A" data-hojd="1.13"></canvas>' +
        '<div class="labb-vag"><canvas aria-hidden="true"></canvas><div class="labb-delar" aria-hidden="true"></div></div>' +
      '</div>' +
      '<div class="labb-fot">' +
        '<button class="knapp labb-spela" type="button" aria-describedby="' + id + '"></button>' +
        '<p class="labb-text" id="' + id + '" aria-live="polite"></p>' +
      '</div>';
    const $ = q => rot.querySelector(q), tavla = $('.labb-vag canvas'), c = tavla.getContext('2d'), knapp = $('.labb-spela'), dans = $('.labb-dans');

    const later = () => !!spelar && spelar.av === rot;
    const farg = n => getComputedStyle(rot).getPropertyValue(n).trim();
    function rita(fram){
      const s = Math.min(2, devicePixelRatio || 1), b = Math.round(tavla.clientWidth * s), h = Math.round(tavla.clientHeight * s);
      if (!b || !h) return;
      const g = tillVagen(nu);
      if (!g){ forbered(nu); return; }
      if (tavla.width !== b || tavla.height !== h){ tavla.width = b; tavla.height = h; }
      vag(c, g, fram, farg('--g'), farg('--dis'));
    }
    function knappen(){
      const pa = later();
      knapp.innerHTML = (pa ? STOPP : IKON) + (pa ? 'Stoppa' : 'Hör kicken');
      rot.classList.toggle('later', pa);
    }
    function visa(k){
      nu = k;
      const o = KICKAR[k];
      rot.style.setProperty('--g', 'var(--' + o.genre + ')');
      rot.style.setProperty('--takt', (60 / o.bpm).toFixed(3) + 's');
      rot.querySelectorAll('[data-kick]').forEach(e => e.setAttribute('aria-pressed', String(e.dataset.kick === k)));
      $('.labb-text').innerHTML = '<b>' + o.namn + '</b> ' + o.text;
      $('.labb-delar').innerHTML = o.delar.map(([a, e, n]) => '<span style="left:' + a * 100 + '%;width:' + (e - a) * 100 + '%">' + n + '</span>').join('');
      if (window.hardlistDans) window.hardlistDans.byt(dans, { dans: o.dans, genre: o.genre, bpm: o.bpm });
      rita();
      knappen();
    }
    /* Vågen fylls slag för slag i takt med ljudet. */
    function folj(){
      ram = 0;
      if (!later()) return rita();
      const t = (ctx.currentTime - startad) / gor(nu).b;
      rita(RO || t < 0 ? null : t % 1);
      ram = requestAnimationFrame(folj);
    }
    function pa(k){
      if (k !== nu) visa(k);
      if (spela(nu, rot) && !ram) folj();
    }
    rot.addEventListener('click', e => {
      const b = e.target.closest('[data-kick]');
      if (b) return pa(b.dataset.kick);
      if (e.target.closest('.labb-spela')){
        if (later()) tysta(); else pa(nu);
      }
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => rita()).observe(tavla);
    if (window.hardlistDans) window.hardlistDans.satt(rot);
    lyssnare.push(() => { knappen(); if (!later()) rita(); });
    visa(nu);
  }

  /* De ensamma knapparna. */
  function ensam(b){
    const text = b.textContent;
    const visa = () => { const pa = !!spelar && spelar.av === b; b.innerHTML = (pa ? STOPP : IKON) + (pa ? 'Stoppa' : text); };
    b.addEventListener('click', () => { if (spelar && spelar.av === b) tysta(); else spela(b.dataset.spelaKick, b); });
    lyssnare.push(visa);
    visa();
  }

  /* Stannar när man lämnar fliken, så att inget låter i bakgrunden. */
  if (typeof document !== 'undefined' && document.addEventListener){
    document.addEventListener('visibilitychange', () => { if (document.hidden) tysta(); });
    document.addEventListener('DOMContentLoaded', () => {
      document.querySelectorAll('[data-kicklabb]').forEach(labb);
      document.querySelectorAll('[data-spela-kick]').forEach(ensam);
    });
  }
  window.hardlistKick = { KICKAR, gor, slag, SR };
})();
