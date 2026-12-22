/* Scenen: det som gör varje sida till en scen i stället för en lista.

   - Rubrikens bokstäver är en equalizer. De slår i en gång när sidan
     laddas, och sträcker sig sedan mot musen eller fingret.
   - De vita strålkastarna i toppen, och hur de och genreriggens lampor
     riktar sig mot det man pekar på.
   - Ljuset som följer musen över rutor man kan trycka på.
   - Gnistorna när något går bra. rorelse.js bestämmer när.

   Laddas i head utan defer, så att rubriken hinner delas upp innan den
   ritas första gången. Annars syntes den först stilla och hoppade sedan.
   Allt ligger i en funktion och bara window.hardlistScen blir globalt,
   eftersom rader.js och sidornas skript delar namnrymd.

   Bara transform och opacity ändras, och med prefers-reduced-motion står
   allt still. */
(function(){
  const stilla = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return true; } };
  const RO = stilla();

  /* ---------- Rubriken ---------- */

  /* Bokstäverna syns bara för ögat. Skärmläsare får hela texten i en dold
     kopia, annars läses rubriken upp bokstav för bokstav. Ord hålls ihop
     så att raden aldrig bryts mitt i ett ord. */
  function dela(h){
    if (RO || h.dataset.delad || h.classList.contains('dold') || h.querySelector('span,a')) return;
    h.dataset.delad = '1';
    const rader = h.innerHTML.split(/<br\s*\/?>/i).map(r => {
      const t = document.createElement('i'); t.innerHTML = r; return t.textContent.trim().replace(/\s+/g, ' ');
    });
    const hel = document.createElement('span');
    hel.className = 'dold';
    hel.textContent = rader.join(' ');
    const syns = document.createElement('span');
    syns.className = 'eq';
    syns.setAttribute('aria-hidden', 'true');
    let n = 0;
    rader.forEach((r, i) => {
      if (i) syns.appendChild(document.createElement('br'));
      r.split(' ').forEach((ord, j) => {
        if (j) syns.appendChild(document.createTextNode(' '));
        const o = document.createElement('span');
        o.className = 'eq-ord';
        [...ord].forEach(b => {
          const s = document.createElement('i');
          s.className = 'eq-b';
          s.style.setProperty('--i', n++);
          s.textContent = b;
          o.appendChild(s);
        });
        syns.appendChild(o);
      });
    });
    h.textContent = '';
    h.append(hel, syns);
    /* Vågen tar högst 400 ms oavsett hur lång rubriken är. */
    h.style.setProperty('--eq-steg', Math.min(26, 200 / Math.max(1, n)).toFixed(1) + 'ms');
  }

  /* Bokstäverna nära pekaren blir högre. Allt läses innan något skrivs, så
     att webbläsaren inte räknar om sidan för varje bokstav. */
  function equalizer(rot){
    if (RO) return;
    const b = [...rot.querySelectorAll('.eq-b')];
    if (!b.length) return;
    let ram = 0, x = 0, matt = null, slapp = 0;
    const mat = () => { matt = b.map(e => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }); };
    const rita = () => {
      ram = 0;
      const vidd = Math.max(70, rot.getBoundingClientRect().height * .9);
      b.forEach((e, i) => {
        const d = (matt[i] - x) / vidd;
        e.style.transform = 'scaleY(' + (1 + .34 * Math.exp(-d * d * 2)).toFixed(3) + ')';
      });
    };
    const till = e => { x = e.clientX; clearTimeout(slapp); if (!matt) mat(); if (!ram) ram = requestAnimationFrame(rita); };
    const fran = () => { matt = null; if (ram) cancelAnimationFrame(ram); ram = 0; b.forEach(e => { e.style.transform = ''; }); };
    rot.addEventListener('pointerenter', mat);
    rot.addEventListener('pointermove', till);
    rot.addEventListener('pointerleave', fran);
    rot.addEventListener('pointerdown', e => { till(e); if (e.pointerType !== 'mouse') slapp = setTimeout(fran, 420); });
  }

  /* ---------- Strålkastarna ---------- */

  /* Fyra vita strålkastare från toppen, på olika långa varv, så att mönstret
     aldrig går igen på samma sätt. Svepet är CSS (stil.css, .ljus). Den yttre
     delen riktas härifrån mot det man pekar på. */
  function ljus(){
    if (document.querySelector('.ljus')) return;
    const l = document.createElement('div');
    l.className = 'ljus';
    l.setAttribute('aria-hidden', 'true');
    l.innerHTML = '<span data-arm><i></i></span>'.repeat(4);
    document.body.prepend(l);
  }

  /* Varje arm har en viloläge (--vila, grader). Medan musen rör sig i sidans
     topp vrider sig alla mot den och möts där, som när en ljustekniker
     samlar riggen i en punkt. Efter en stund utan rörelse går de tillbaka.
     Vinkeln sparas per arm, så att riggen kan ritas om utan att hoppa. */
  const lage = new Map();
  let armar = [], mal = null, ram = 0, vila = 0;
  function samla(){
    armar = [...document.querySelectorAll('[data-arm]')].map((el, i) => {
      const nyckel = el.dataset.arm || 'v' + i;
      const v0 = parseFloat(getComputedStyle(el).getPropertyValue('--vila')) || 0;
      const nu = lage.has(nyckel) ? lage.get(nyckel) : v0;
      if (!RO && lage.has(nyckel)) el.style.transform = 'rotate(' + nu.toFixed(2) + 'deg)';
      return { el, nyckel, v0, nu, till: v0, trog: .1 + (i % 5) * .018 };
    });
    if (mal) rikta(mal.x, mal.y);
  }
  function rikta(x, y){
    mal = { x, y };
    /* Mätpunkten är armens eget fäste, som inte flyttas av vridningen. */
    armar.forEach(a => {
      const p = a.el.parentElement.getBoundingClientRect();
      const ox = p.left + a.el.offsetLeft + a.el.offsetWidth / 2, oy = p.top + a.el.offsetTop;
      const v = -Math.atan2(x - ox, Math.max(90, y - oy)) * 180 / Math.PI;
      a.till = Math.max(-62, Math.min(62, v));
    });
    starta();
  }
  function slapp(){ mal = null; armar.forEach(a => { a.till = a.v0; }); starta(); }
  function starta(){ if (!ram && !RO) ram = requestAnimationFrame(steg); }
  function steg(){
    let ror = false;
    armar.forEach(a => {
      const d = a.till - a.nu;
      if (Math.abs(d) < .05){ a.nu = a.till; }
      else { a.nu += d * a.trog; ror = true; }
      lage.set(a.nyckel, a.nu);
      a.el.style.transform = 'rotate(' + a.nu.toFixed(2) + 'deg)';
    });
    ram = ror ? requestAnimationFrame(steg) : 0;
  }
  function pekare(){
    if (RO) return;
    /* En del mobiler skickar en påhittad musrörelse i hörnet när sidan ritas. */
    const harMus = matchMedia('(hover:hover)').matches;
    const omrade = () => { const r = document.querySelector('.rigg'); return r ? r.getBoundingClientRect().bottom : 640 - scrollY; };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || !harMus) return;
      if (e.clientY > omrade()){ if (mal) slapp(); return; }
      rikta(e.clientX, e.clientY);
      clearTimeout(vila);
      vila = setTimeout(slapp, 2600);
    }, { passive: true });
    addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || e.clientY > omrade()) return;
      rikta(e.clientX, e.clientY);
      clearTimeout(vila);
      vila = setTimeout(slapp, 1100);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { if (mal) slapp(); });
  }

  /* ---------- Ljuset över rutorna ---------- */

  /* Bara med mus. Rutan får pekarens plats som variabler och stil.css
     flyttar ljuset dit med transform. */
  function rutljus(){
    if (RO || !matchMedia('(hover:hover)').matches) return;
    document.addEventListener('pointermove', e => {
      const r = e.target instanceof Element && e.target.closest('.lyser');
      if (!r) return;
      const b = r.getBoundingClientRect();
      r.style.setProperty('--mx', (e.clientX - b.left).toFixed(0) + 'px');
      r.style.setProperty('--my', (e.clientY - b.top).toFixed(0) + 'px');
    }, { passive: true });
  }

  /* ---------- Motiven i spelens banor ---------- */

  const MOTIV = {
    /* En sekund per streck, trettio stycken. */
    klocka: () => [...Array(30)].map((_, i) =>
      '<g transform="rotate(' + i * 12 + ' 100 100)"><rect style="--i:' + i + '" x="96" y="2" width="8" height="26"/></g>').join('') +
      '<text x="100" y="130" font-size="86" text-anchor="middle">30</text>',
    /* En hardstylekick: ett hårt anslag och en lång svans. */
    kick: () => [...Array(23)].map((_, i) => {
      const h = i < 3 ? [70, 190, 164][i] : 14 + 138 * Math.exp(-i / 9) * (.62 + .38 * Math.abs(Math.cos(i * 1.25)));
      return '<rect style="--i:' + i + '" x="' + (i * 8.8).toFixed(1) + '" y="' + (100 - h / 2).toFixed(1) + '" width="5.4" height="' + h.toFixed(1) + '"/>';
    }).join(''),
    /* De sex klippen, vart och ett längre än det förra. */
    trappa: () => [14, 26, 48, 80, 128, 200].map((b, i) =>
      '<rect style="--i:' + i + '" x="0" y="' + (4 + i * 34) + '" width="' + b + '" height="22"/>').join('')
  };
  function motiv(){
    const alla = [...document.querySelectorAll('[data-motiv]')];
    alla.forEach(m => {
      const f = MOTIV[m.dataset.motiv];
      if (!f) return;
      m.classList.add('motiv', 'm-' + m.dataset.motiv);
      m.innerHTML = '<svg viewBox="0 0 200 200">' + f() + '</svg>';
    });
    /* Varje motiv spelas en gång, när man rullat fram till det. */
    if (RO || !alla.length || !('IntersectionObserver' in window)) return;
    const o = new IntersectionObserver(lista => lista.forEach(e => {
      if (!e.isIntersecting) return;
      o.unobserve(e.target);
      const b = e.target.parentElement;
      b.classList.add('spelas');
      setTimeout(() => b.classList.remove('spelas'), 2600);
    }), { threshold: .9 });
    alla.forEach(m => o.observe(m));
  }

  /* Lasrarnas solfjädrar: sju strålar var, i genrernas ordning. Båda
     ändarna är lika, så att solfjädern ser hel ut. */
  function lasrar(){
    const G = ['hardcore', 'hardstyle', 'raw', 'uptempo', 'raw', 'hardstyle', 'hardcore'];
    document.querySelectorAll('.lasrar').forEach(l => {
      const bank = '<span>' + G.map((g, i) => '<i style="--g:var(--' + g + ');--j:' + (i - 3) + '"></i>').join('') + '</span>';
      l.innerHTML = bank + bank;
    });
  }

  /* Namnet i sidfoten är samma equalizer som rubriken. Länken har redan
     hela namnet som aria-label. */
  function sidfot(){
    const l = document.querySelector('.sidfot-om .logga');
    if (!l || RO) return;
    const byt = (nod) => [...nod.childNodes].forEach(n => {
      if (n.nodeType !== 3) return byt(n);
      const f = document.createDocumentFragment();
      [...n.textContent].forEach(b => { const s = document.createElement('i'); s.className = 'eq-b'; s.textContent = b; f.appendChild(s); });
      n.replaceWith(f);
    });
    byt(l);
    equalizer(l);
  }

  /* ---------- Gnistor ---------- */

  /* Som pyron på scenkanten: två fontäner som skjuter upp från elementets
     nederkant, en gång. Allt städas bort när den sista gnistan slocknat. */
  function gnistor(el, farg, antal){
    if (!el || RO || !el.animate) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const lager = document.createElement('div');
    lager.className = 'gnistor';
    lager.setAttribute('aria-hidden', 'true');
    const golv = Math.min(innerHeight - 20, r.bottom);
    let sist = 0;
    for (let i = 0; i < (antal || 44); i++){
      const g = document.createElement('i');
      const vanster = i % 2 === 0;
      const x = r.left + r.width * (vanster ? .12 : .88);
      const hojd = 130 + Math.random() * 230, sida = (vanster ? 1 : -1) * (Math.random() * 130 - 34);
      const vinkel = Math.atan2(sida, hojd) * 180 / Math.PI;
      g.style.cssText = 'left:' + x.toFixed(0) + 'px;top:' + golv.toFixed(0) + 'px;height:' + (10 + Math.random() * 18).toFixed(0) + 'px;background:' + (i % 4 ? farg : '#fff');
      const tid = 620 + Math.random() * 520, vanta = Math.random() * 160;
      sist = Math.max(sist, tid + vanta);
      g.animate([
        { transform: 'translate(0,0) rotate(' + vinkel + 'deg) scaleY(1.4)', opacity: 1, easing: 'cubic-bezier(.12,.7,.3,1)' },
        { transform: 'translate(' + sida * .8 + 'px,' + -hojd + 'px) rotate(' + vinkel + 'deg)', opacity: 1, offset: .55, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: 'translate(' + sida * 1.15 + 'px,' + (-hojd * .55) + 'px) rotate(' + (180 - vinkel) + 'deg) scaleY(.4)', opacity: 0 }
      ], { duration: tid, delay: vanta, fill: 'both' });
      lager.appendChild(g);
    }
    document.body.appendChild(lager);
    setTimeout(() => lager.remove(), sist + 60);
  }

  window.hardlistScen = { samla, gnistor };

  /* Rubriken delas så fort den är läst, innan sidan ritas. */
  const forsok = () => {
    const h = document.querySelector('main h1');
    if (!h || !(h.nextElementSibling || document.readyState !== 'loading')) return false;
    dela(h);
    equalizer(h);
    return true;
  };
  if (!RO){
    const vakt = new MutationObserver(() => {
      if (document.body && !document.querySelector('.ljus')) ljus();
      if (forsok()) vakt.disconnect();
    });
    vakt.observe(document, { childList: true, subtree: true });
  }
  document.addEventListener('DOMContentLoaded', () => {
    ljus();
    if (!RO) forsok();
    samla();
    pekare();
    rutljus();
    motiv();
    lasrar();
    sidfot();
    addEventListener('resize', () => { if (!mal) samla(); });
  });
})();
