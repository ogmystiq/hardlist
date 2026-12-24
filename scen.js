/* Scenen: det som rör sig i hallen på varje sida.

   - Rubrikens bokstäver är en equalizer. De slår i en gång när sidan
     laddas, och sträcker sig sedan mot musen eller fingret.
   - Publiken i sidans topp och i sidfoten. Den hoppar i takten när sidan
     laddas och när man trycker i hallen.
   - Motiven på spelens plattor.
   - Konfettin när något går bra. rorelse.js bestämmer när.

   Allt som följer rullningen ligger i stil.css (animation-timeline) och finns
   bara på dator. På mobil rör sig saker en gång, när man kommer fram (INTAG).

   Laddas i head utan defer, så att rubriken hinner delas upp och publiken
   hinner komma på plats innan sidan ritas första gången. Allt ligger i en
   funktion och bara window.hardlistScen blir globalt, eftersom rader.js och
   sidornas skript delar namnrymd.

   Bara transform, translate och opacity ändras, och med
   prefers-reduced-motion står allt still. */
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
        e.style.transform = 'scaleY(' + (1 + .42 * Math.exp(-d * d * 2)).toFixed(3) + ')';
      });
    };
    const till = e => { x = e.clientX; clearTimeout(slapp); if (!matt) mat(); if (!ram) ram = requestAnimationFrame(rita); };
    const fran = () => { matt = null; if (ram) cancelAnimationFrame(ram); ram = 0; b.forEach(e => { e.style.transform = ''; }); };
    rot.addEventListener('pointerenter', mat);
    rot.addEventListener('pointermove', till);
    rot.addEventListener('pointerleave', fran);
    rot.addEventListener('pointerdown', e => { till(e); if (e.pointerType !== 'mouse') slapp = setTimeout(fran, 420); });
  }

  /* ---------- Publiken ---------- */

  const LAGER = ['bak', 'mitt', 'fram'];
  /* Används också av rigg.js, som ritar publiken i sin egen markup. */
  const publik = (lager, hoppar) => (lager || LAGER).map(l =>
    '<span class="pub pub-' + l + (hoppar && !RO ? ' hoppar' : '') + '" aria-hidden="true"></span>').join('');

  function stall(rot, lager, hoppar){
    if (!rot || rot.querySelector(':scope > .pub')) return;
    /* Först i fältet: sidan läses fortfarande in och resten av innehållet
       kommer efter. Ordningen på skärmen styrs av z-index. */
    rot.insertAdjacentHTML('afterbegin', publik(lager, hoppar));
  }

  /* Tavlan för scenljuset, som dans.js ritar på. Aldrig på felsidan: där ska
     inget röra sig i en takt som kan tas för en ledtråd. */
  function ljus(rot){
    if (!rot || rot.matches('.fel-topp') || rot.querySelector(':scope > .scenljus')) return;
    rot.insertAdjacentHTML('afterbegin', '<canvas class="scenljus" aria-hidden="true"></canvas>');
  }

  function hoppa(rot){
    if (RO || !rot) return;
    rot.querySelectorAll('.pub').forEach(p => {
      p.classList.remove('hoppar');
      void p.offsetWidth;
      p.classList.add('hoppar');
    });
  }

  /* Ett tryck i hallen får publiken att hoppa. Knappar och länkar gör sitt
     eget. */
  function tryck(){
    if (RO) return;
    document.addEventListener('pointerdown', e => {
      const t = e.target instanceof Element && e.target.closest('.sidhuvud, .rigg, .sidfot');
      /* Inte på felsidan: där är det takten i trycken som räknas, och
         publiken ska inte leda någon åt ett visst håll. */
      if (t && !t.matches('.fel-topp') && !e.target.closest('a,button,input,select,textarea,label')) hoppa(t);
    }, { passive: true });
    document.addEventListener('animationend', e => {
      if (e.animationName === 'hopp') e.target.classList.remove('hoppar');
    });
  }

  /* ---------- Motiven på spelens plattor ---------- */

  /* Samma saker som man sedan trycker på inne i spelet, så att man känner
     igen sig: klockan, högtalaren med sina klipp, och en högtalare per genre
     (den sista är blandat, som i fritt spel). */
  const SPELA = '<path class="mo-ikon" d="M90 82v36l30-18z"/>';
  const bage = (r, a, b) => { const p = v => (100 + r * Math.sin(v)).toFixed(2) + ' ' + (100 - r * Math.cos(v)).toFixed(2); return 'M' + p(a) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(b); };
  const MOTIV = {
    /* En sekund per streck, trettio stycken. */
    klocka: () => '<circle class="mo-lada" cx="100" cy="100" r="100"/>' + [...Array(30)].map((_, i) =>
      '<g transform="rotate(' + (i * 12 + 6) + ' 100 100)"><rect class="mo-ljus" style="--i:' + i + '" x="95.5" y="6" width="9" height="19"/></g>').join('') +
      '<circle class="mo-knapp" cx="100" cy="100" r="66"/><text class="mo-tal" x="100" y="121" font-size="60" text-anchor="middle">30</text>',
    /* De fem klippen i dagens låt. */
    hogtalare: () => '<circle class="mo-lada" cx="100" cy="100" r="100"/>' + [...Array(5)].map((_, i) => {
      const d = 2 * Math.PI / 5;
      return '<path class="mo-klipp" style="--i:' + i + '" d="' + bage(86, i * d + .05, (i + 1) * d - .05) + '"/>';
    }).join('') + '<circle class="mo-kon" cx="100" cy="100" r="68"/><circle class="mo-ring" cx="100" cy="100" r="50"/><circle class="mo-knapp" cx="100" cy="100" r="37"/>' + SPELA,
    genrer: () => ['hardstyle', 'raw', 'uptempo', 'hardcore', 'frenchcore', ''].map((g, i) => {
      const x = 33 + i % 3 * 67, y = 66 + (i > 2) * 67;
      return '<g class="mo-gen" style="--i:' + i + (g ? ';--g:var(--' + g + ')' : '') + '"><circle class="mo-lada" cx="' + x + '" cy="' + y + '" r="31"/><circle class="mo-genkon" cx="' + x + '" cy="' + y + '" r="23"/><circle class="mo-lada" cx="' + x + '" cy="' + y + '" r="8"/></g>';
    }).join('')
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
      const b = e.target.closest('.bana') || e.target.parentElement;
      b.classList.add('spelas');
      setTimeout(() => b.classList.remove('spelas'), 2600);
    }), { threshold: .8 });
    alla.forEach(m => o.observe(m));
  }

  /* ---------- Det som tar plats när man kommer fram till det ---------- */

  /* På dator följer årtal, staplar och rubriker rullningen (stil.css). På
     mobil gör inget det: på iPhone kommer sådana rörelser efter fingret, och
     då vibrerar texten. Där rör sig varje sak en gång i stället, snabbt, när
     den kommer in nedifrån. Orden på /scenen/ gör det överallt, för de stod
     avhuggna så länge de väntade på rullningen.

     Rörelsen startar strax under skärmkanten och bakom mobilmenyn, så att
     ingen ser saken på plats innan den far in. Ingenting är gömt före:
     utan stöd, eller om man rullar förbi fort, står allt redan rätt. */
  const DATOR = (() => { try { return matchMedia('(hover:hover) and (min-width:860px)'); } catch(e){ return { matches: true }; } })();
  const INTAG = [
    { val: '.sc-ord > span', fran: 'translateX(-78%)', alltid: true },
    { val: '.sektionshuvud h2', fran: 'translateX(min(16vw,90px))' },
    { val: '.tl-namn', fran: 'translateX(-24px)' },
    { val: '.ar', fran: 'scaleX(.3)' },
    { val: '.event .datum-dag, .nasta-dag', fran: 'scaleY(.3)' },
    { val: '.pn-stapel i, .ps-spar i', fran: 'scaleX(0)' },
    { val: '.fest, .st-band i', del: '::before', fran: 'scaleX(0)' }
  ];
  function intag(){
    if (RO || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const hor = new WeakMap();
    const o = new IntersectionObserver(lista => lista.forEach(e => {
      const nere = e.boundingClientRect.top > innerHeight * .55;
      if (!e.isIntersecting) return;
      o.unobserve(e.target);
      const r = hor.get(e.target);
      if (!nere || (DATOR.matches && !r.alltid)) return;
      e.target.animate([{ transform: r.fran }, { transform: 'none' }],
        { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)', pseudoElement: r.del || null });
    }), { rootMargin: '0px 0px 40px 0px' });
    const leta = () => INTAG.forEach(r => document.querySelectorAll(r.val).forEach(e => {
      if (hor.has(e)) return;
      hor.set(e, r); o.observe(e);
    }));
    leta();
    /* Mycket ritas först när datan kommit. Letandet ändrar aldrig sidan, så
       bevakningen kan inte starta om sig själv. */
    let vantar = 0;
    const sidan = document.querySelector('main');
    if (sidan) new MutationObserver(() => { if (!vantar) vantar = requestAnimationFrame(() => { vantar = 0; leta(); }); }).observe(sidan, { childList: true, subtree: true });
  }

  /* På dator stannar plattorna i överkanten tills nästa täckt dem. Är en platta högre
     än skärmen måste den stanna senare, annars hinner nästa täcka slutet av
     texten innan någon läst det. --hylla är var den ska stanna annars. */
  function plattor(){
    const alla = [...document.querySelectorAll('.bana, .staplas > *')];
    if (!alla.length || !('ResizeObserver' in window)) return;
    const rakna = () => {
      if (!DATOR.matches) return;
      const meny = document.querySelector('.meny');
      const nere = meny && getComputedStyle(meny).position === 'fixed' ? meny.offsetHeight : 0;
      const matt = alla.map(e => [e.offsetHeight, parseFloat(getComputedStyle(e).getPropertyValue('--hylla')) || 0]);
      alla.forEach((e, i) => e.style.setProperty('--stopp', Math.min(matt[i][1], innerHeight - nere - matt[i][0]) + 'px'));
    };
    const o = new ResizeObserver(rakna);
    alla.forEach(e => o.observe(e));
    addEventListener('resize', rakna);
  }

  /* Namnet i sidfoten är samma equalizer som rubriken. Länken har redan
     hela namnet som aria-label. */
  function sidfot(){
    const f = document.querySelector('.sidfot');
    stall(f, ['bak', 'fram']);
    const l = f && f.querySelector('.sidfot-om .logga');
    if (!l || RO) return;
    const byt = (nod) => [...nod.childNodes].forEach(n => {
      if (n.nodeType !== 3) return byt(n);
      const d = document.createDocumentFragment();
      [...n.textContent].forEach(b => { const s = document.createElement('i'); s.className = 'eq-b'; s.textContent = b; d.appendChild(s); });
      n.replaceWith(d);
    });
    byt(l);
    equalizer(l);
  }

  /* ---------- Konfettin ---------- */

  /* Två kanoner i elementets nederkant skjuter upp platta pappersbitar, en
     gång. Allt städas bort när den sista landat. */
  function gnistor(el, farg, antal){
    if (!el || RO || !el.animate) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const lager = document.createElement('div');
    lager.className = 'gnistor';
    lager.setAttribute('aria-hidden', 'true');
    const golv = Math.min(innerHeight - 20, r.bottom);
    const farger = [farg, farg, 'var(--eld)', 'var(--eld-ljus)'];
    let sist = 0;
    for (let i = 0; i < (antal || 46); i++){
      const g = document.createElement('i');
      const vanster = i % 2 === 0;
      const x = r.left + r.width * (vanster ? .06 : .94);
      const hojd = 160 + Math.random() * 300, sida = (vanster ? 1 : -1) * (Math.random() * 240 - 40);
      const snurr = (Math.random() < .5 ? -1 : 1) * (200 + Math.random() * 500);
      g.style.cssText = 'left:' + x.toFixed(0) + 'px;top:' + golv.toFixed(0) + 'px;width:' + (6 + Math.random() * 8).toFixed(0) + 'px;height:' + (10 + Math.random() * 14).toFixed(0) + 'px;background:' + farger[i % farger.length];
      const tid = 1000 + Math.random() * 700, vanta = Math.random() * 140;
      sist = Math.max(sist, tid + vanta);
      g.animate([
        { transform: 'translate(0,0)', easing: 'cubic-bezier(.1,.7,.3,1)' },
        { transform: 'translate(' + sida * .8 + 'px,' + -hojd + 'px) rotate(' + snurr * .5 + 'deg) scaleX(.4)', offset: .42, easing: 'cubic-bezier(.45,0,.8,.7)' },
        { transform: 'translate(' + sida * 1.2 + 'px,' + (innerHeight - golv + 40) + 'px) rotate(' + snurr + 'deg)' }
      ], { duration: tid, delay: vanta, fill: 'both' });
      lager.appendChild(g);
    }
    document.body.appendChild(lager);
    setTimeout(() => lager.remove(), sist + 60);
  }

  window.hardlistScen = { publik, hoppa, gnistor, dela };

  /* Rubriken delas och publiken ställs upp så fort sidhuvudet är läst,
     innan sidan ritas. */
  const forsok = () => {
    const h = document.querySelector('main h1');
    if (!h || !(h.nextElementSibling || document.readyState !== 'loading')) return false;
    const s = h.closest('.sidhuvud');
    if (s && !s.classList.contains('utan-publik')) stall(s, null, true);
    ljus(s);
    dela(h);
    equalizer(h);
    return true;
  };
  const vakt = new MutationObserver(() => { if (forsok()) vakt.disconnect(); });
  vakt.observe(document, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => {
    forsok();
    vakt.disconnect();
    /* Sidor där sidhuvudet ritas senare av skriptet. */
    document.querySelectorAll('.sidhuvud:not(.utan-publik)').forEach(s => stall(s));
    document.querySelectorAll('.sidhuvud').forEach(ljus);
    if (window.hardlistDans) window.hardlistDans.satt();
    tryck();
    motiv();
    plattor();
    intag();
    sidfot();
  });
})();
