/* Högtalaren: den stora runda knappen som alla låtspel spelas med, och det
   som händer i hallen när man svarar.

   Förut hade varje spel sin egen spelruta med en ljudvåg och texten "Klipp 1
   av 6, 0,5 sekunder, 100 poäng". Den som var ny visste inte var man skulle
   trycka eller vad som hände om man missade. Nu är det samma sak överallt:
   tryck på högtalaren, hör klippet, svara. Ringen runt har en bit per klipp,
   så det syns hur mycket man får höra och hur mycket som är kvar.

     const h = hardlistSpel.hogtalare(el, { id, klipp:[…], poang:[…] });
     h.nytt({ steg, spar })   vilket klipp som gäller, och hur försöken gick
     h.hel()                  hela förlyssningen, efter svaret
     h.tid(t, langd)          var i ljudet man är
     h.spelar(true/false)     medan det låter
     h.text('…')              raden under högtalaren, vad man gör nu
     h.ratt(genre, svit)      elden, dansarna och ringarna
     h.fel()                  ljuset går ner och högtalaren skakar
     h.lugn()                 tillbaka till början inför nästa låt
     h.soker(true/false)      ringar ut i hallen medan man väntar på någon
     h.mitt(tal)              ett tal i mitten i stället för spelknappen
     h.small()                en stor våg, när något börjar

   Sidorna sköter själva ljudet och servern. Här finns bara det man ser.
   Allt ligger i en funktion och bara window.hardlistSpel blir globalt.
   Med prefers-reduced-motion står allt still, och inget försvinner. */
(function(){
  const RO = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return true; } })();
  const GENRER = ['hardstyle', 'raw', 'uptempo', 'hardcore', 'frenchcore'];
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5v13l11-6.5z"/></svg>';
  const PAUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5h4v13H3zM9 1.5h4v13H9z"/></svg>';
  const komma = n => String(n).replace('.', ',');

  const punkt = (v, r) => { const a = (v - 90) * Math.PI / 180; return [(Math.cos(a) * r).toFixed(2), (Math.sin(a) * r).toFixed(2)]; };
  function bage(v0, v1, r){
    const a = punkt(v0, r), b = punkt(v1, r);
    return 'M' + a + 'A' + r + ' ' + r + ' 0 ' + (v1 - v0 > 180 ? 1 : 0) + ' 1 ' + b;
  }

  /* ---------- Hallen ---------- */

  /* Ringarna i scenljuset har sin mitt i högtalaren, så att det är den som
     lyser upp hallen. Var den hamnar beror på skärmen, så det mäts. */
  function lysFran(hall, el){
    if (!hall || !el) return;
    const stall = () => {
      const h = hall.getBoundingClientRect(), k = el.getBoundingClientRect();
      if (!h.height || !k.width) return;
      const s = hall.style;
      s.setProperty('--ljus-x', ((k.left + k.width / 2 - h.left) / h.width * 100).toFixed(2));
      s.setProperty('--ljus-y', ((k.top + k.height / 2 - h.top) / h.height * 100).toFixed(2));
      s.setProperty('--ljus-r', (k.width / .53 / h.height * 100).toFixed(2));
      if (window.hardlistDans) hardlistDans.las();
    };
    stall();
    if ('ResizeObserver' in window){ const o = new ResizeObserver(stall); o.observe(hall); o.observe(el); }
    addEventListener('load', stall);
  }

  const ljus = (hall, styrka) => {
    if (styrka == null) hall.style.removeProperty('--ljus-styrka');
    else hall.style.setProperty('--ljus-styrka', styrka);
    if (window.hardlistDans) hardlistDans.las();
  };

  /* Dansarna kommer upp på var sin sida om högtalaren, i genrens kläder. De
     läggs in först när någon svarat rätt, så att telefonen slipper rita dem
     medan man lyssnar. */
  function dansare(hall, genre){
    if (hall.querySelector(':scope > .hog-dans')) return;
    const c = document.createElement('canvas');
    c.className = 'dans hog-dans';
    Object.assign(c.dataset, { dans: 'hakken,reverse', klader: 'E,D', antal: '2', vand: '1,0', avst: '1.82', hojd: '1.16', fas: '0,4', bak: '--hall' });
    if (genre) c.dataset.genre = genre;
    hall.appendChild(c);
    if (window.hardlistDans) hardlistDans.satt(hall);
  }

  function ringar(el, klass){
    if (RO || !el) return;
    const r = document.createElement('span');
    r.className = 'hog-ringar ' + klass;
    r.setAttribute('aria-hidden', 'true');
    r.innerHTML = '<i></i><i></i><i></i>';
    el.appendChild(r);
    setTimeout(() => r.remove(), 1600);
  }

  /* svit är antalet rätt i rad i det här besöket. Lågorna växer med den.
     lugnt är för en omladdning, då är dansarna där men inget smäller. */
  function ratt(hall, el, genre, svit, lugnt){
    const g = GENRER.includes(genre) ? genre : null;
    if (!hall) return;
    hall.classList.remove('hog-fel');
    hall.classList.add('hog-ratt');
    if (g) hall.style.setProperty('--vald', 'var(--' + g + ')');
    dansare(hall, g);
    /* Har man rullat ner till svaren syns varken eld eller dansare. */
    if (!lugnt) upp();
    if (lugnt){ ljus(hall, null); return; }
    ljus(hall, 1.15);
    ringar(el, 'stora');
    if (window.hardlistDans) hardlistDans.eld(Math.min(1.7, 1 + .14 * ((svit || 1) - 1)));
    if (window.hardlistScen){
      hardlistScen.gnistor(hall, g ? 'var(--' + g + ')' : 'var(--ratt)', 54);
      hardlistScen.hoppa(hall);
    }
    try { if (!RO && navigator.vibrate) navigator.vibrate([25, 50, 60]); } catch(e){}
  }

  const upp = () => { if (scrollY > 30) scrollTo({ top: 0, behavior: RO ? 'auto' : 'smooth' }); };
  let felTid = 0;
  function fel(hall, el, kort){
    if (!hall) return;
    upp();
    hall.classList.add('hog-fel');
    ljus(hall, .22);
    if (window.hardlistRorelse && el) hardlistRorelse.spela(el, 'skak');
    try { if (!RO && navigator.vibrate) navigator.vibrate(90); } catch(e){}
    clearTimeout(felTid);
    felTid = setTimeout(() => { hall.classList.remove('hog-fel'); ljus(hall, null); }, kort ? 700 : 1500);
  }

  function lugn(hall){
    if (!hall) return;
    clearTimeout(felTid);
    hall.classList.remove('hog-ratt', 'hog-fel');
    hall.style.removeProperty('--vald');
    ljus(hall, null);
    hall.querySelectorAll(':scope > .hog-dans').forEach(c => c.remove());
    if (window.hardlistDans) hardlistDans.satt(hall);
  }

  /* ---------- Högtalaren ---------- */

  /* Förbindelsen till Apples ljudserver öppnas medan man väntar på vår egen,
     så att klippet kan börja direkt när adressen kommer. Aldrig innan någon
     tryckt: Apple ska inte kontaktas av den som bara tittar på sidan. */
  let forbunden = false;
  function forbind(){
    if (forbunden) return;
    forbunden = true;
    const l = document.createElement('link');
    l.rel = 'preconnect';
    l.href = 'https://audio-ssl.itunes.apple.com';
    document.head.appendChild(l);
  }

  function hogtalare(el, val){
    const hall = el.closest('.sidhuvud');
    let klipp = val.klipp, poang = val.poang;
    const n = klipp.length, bit = 360 / n, glapp = 5;
    const biten = (i, klass) => '<path class="' + klass + '" pathLength="1" d="' + bage(i * bit + glapp / 2, (i + 1) * bit - glapp / 2, 109) + '"/>';
    el.classList.add('hog');
    el.innerHTML =
      '<p class="hog-tal hog-tid"><b>' + komma(klipp[0]) + '</b><span>sekunder</span></p>' +
      '<button class="hog-knapp" type="button" id="' + val.id + '" aria-label="Spela klippet">' +
        '<svg class="hog-bild" viewBox="-120 -120 240 240" aria-hidden="true">' +
          '<circle class="hog-lada" r="119"/>' +
          klipp.map((_, i) => '<g class="hog-bit">' + biten(i, 'spar') + biten(i, 'gang') +
            '<g class="marke" transform="translate(' + punkt((i + .5) * bit, 109).join(' ') + ')"><path class="kryss" d="M-4.500-4.500l9 9M4.500-4.500l-9 9"/><path class="bock" d="M-5.500.500l4 4 7.500-8.500"/><path class="hopp" d="M-5 0h10"/></g></g>').join('') +
          '<circle class="hog-ram" r="95"/>' +
        '</svg>' +
        /* Konen och mitten ligger i egna lager, inte som grupper i bilden
           ovanför. En grupp inne i en SVG går inte att flytta utan att hela
           bilden målas om, och det blir en gång per bild så länge det låter. */
        '<span class="hog-kon" aria-hidden="true"><svg class="hog-bild" viewBox="-120 -120 240 240"><circle class="hog-mem" r="87"/><path class="hog-glans" d="M46.100-73.800A87 87 0 1 1-46.100 73.800z"/><circle class="hog-vals" r="66"/></svg>' +
          '<span class="hog-mitt"><svg class="hog-bild" viewBox="-120 -120 240 240"><circle class="hog-kapa" r="43"/></svg></span></span>' +
        '<span class="hog-ikon">' + PLAY + '</span>' +
      '</button>' +
      '<p class="hog-tal hog-poang"><b>' + poang[0] + '</b><span>poäng</span></p>' +
      '<p class="hog-text" role="status"></p>';
    const knapp = el.querySelector('.hog-knapp'), ikon = el.querySelector('.hog-ikon');
    const tidTal = el.querySelector('.hog-tid b'), tidEnhet = el.querySelector('.hog-tid span'), poangTal = el.querySelector('.hog-poang b');
    const bitar = [...el.querySelectorAll('.hog-bit')], gang = bitar.map(b => b.querySelector('.gang'));
    let steg = 0, helt = false, visad = poang[0], ram = 0;
    lysFran(hall, knapp);

    /* Talet räknas ner i stället för att bara bytas, så att det syns att ett
       längre klipp kostar poäng. */
    function siffra(till){
      const fran = visad; visad = till;
      cancelAnimationFrame(ram);
      if (RO || fran === till){ poangTal.textContent = till; return; }
      const start = performance.now();
      const gor = nu => {
        const k = Math.min(1, (nu - start) / 420), e = 1 - Math.pow(1 - k, 3);
        poangTal.textContent = Math.round(fran + (till - fran) * e);
        if (k < 1) ram = requestAnimationFrame(gor);
      };
      ram = requestAnimationFrame(gor);
    }

    /* Ringarna läggs in först när de behövs, och ligger sedan kvar. */
    function vagor(){
      if (RO || el.querySelector('.hog-ringar.takt')) return;
      const r = document.createElement('span');
      r.className = 'hog-ringar takt'; r.setAttribute('aria-hidden', 'true'); r.innerHTML = '<i></i><i></i>';
      el.appendChild(r);
    }

    const h = {
      el, knapp,
      nytt(lage){
        const forut = steg;
        steg = lage.steg; helt = false;
        el.classList.remove('hel');
        const s = klipp[steg];
        tidTal.textContent = komma(s);
        tidEnhet.textContent = s === 1 ? 'sekund' : 'sekunder';
        siffra(poang[steg]);
        if (steg > forut && window.hardlistRorelse) ['.hog-tid', '.hog-poang'].forEach(k => hardlistRorelse.spela(el.querySelector(k), 'puls-en'));
        bitar.forEach((b, i) => {
          b.setAttribute('class', 'hog-bit' + (i <= steg ? ' oppen' : '') + (lage.spar && lage.spar[i] ? ' ' + lage.spar[i] : ''));
        });
        h.tid(0);
        knapp.setAttribute('aria-label', 'Spela klippet, ' + komma(s) + (s === 1 ? ' sekund' : ' sekunder'));
      },
      hel(){
        helt = true;
        el.classList.add('hel');
        bitar.forEach(b => b.classList.add('oppen'));
        h.tid(0);
        knapp.setAttribute('aria-label', 'Spela hela förlyssningen');
      },
      /* Bitarna är lika långa fast klippen inte är det. Varje bit fylls
         medan just dess del av klippet hörs. */
      tid(t, langd){
        gang.forEach((g, i) => {
          const fran = helt ? i / n : (i ? klipp[i - 1] : 0), till = helt ? (i + 1) / n : klipp[i];
          const x = helt ? t / (langd || 30) : t;
          g.style.strokeDashoffset = 1 - Math.min(1, Math.max(0, (x - fran) / (till - fran)));
        });
      },
      spelar(ja){
        el.classList.toggle('spelar', !!ja);
        el.classList.remove('vantar');
        ikon.innerHTML = ja ? PAUS : PLAY;
        if (ja) vagor();
      },
      soker(ja){ el.classList.toggle('soker', !!ja); if (ja) vagor(); },
      mitt(tal){ ikon.innerHTML = tal == null ? PLAY : '<b>' + tal + '</b>'; },
      small(){ ringar(el, 'stora'); h.puls(); },
      vantar(ja){ el.classList.toggle('vantar', !!ja); if (ja) forbind(); },
      text(t){ const p = el.querySelector('.hog-text'); if (p.textContent !== t) p.textContent = t; },
      ratt(genre, svit, lugnt){ el.classList.add('klar'); ratt(hall, el, genre, svit, lugnt); },
      fel(kort){ if (!kort) el.classList.add('klar'); fel(hall, knapp, kort); },
      klar(){ el.classList.add('klar'); },
      lugn(){ el.classList.remove('klar', 'spelar', 'vantar', 'hel', 'soker'); lugn(hall); },
      puls(){ if (window.hardlistRorelse) hardlistRorelse.spela(knapp, 'puls'); }
    };
    return h;
  }

  /* ---------- Klockan i dagens fråga ---------- */

  /* Samma stora runda knapp, men med ett streck per sekund. Trycket öppnar
     frågan, och sedan är den klockan. När man svarat står utfallet i mitten,
     och strecken visar hur mycket tid man hade kvar.

       ur.vila(text, gor, mitt)   före frågan. gor är vad trycket gör, och utan
                                  den går den inte att trycka på
       ur.gar()                   klockan går
       ur.tid(kvar)               sekunder kvar
       ur.ratt(svit, lugnt) och ur.fel(lugnt) */
  const JA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const NEJ = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  function klocka(el, sekunder){
    const hall = el.closest('.sidhuvud');
    el.className = 'hog hog-klocka';
    el.innerHTML = '<button class="hog-knapp" type="button" disabled><svg class="hog-bild" viewBox="-120 -120 240 240" aria-hidden="true">' +
      '<circle class="hog-lada" r="119"/>' +
      [...Array(sekunder)].map((_, i) => '<rect class="sek" x="-5" y="-114" width="10" height="22" transform="rotate(' + (i + .5) * 360 / sekunder + ')"/>').join('') +
      '<circle class="hog-kapa" r="78"/></svg>' +
      '<span class="hog-klocktal">' + sekunder + '</span></button><p class="hog-text" role="status"></p>';
    const knapp = el.querySelector('.hog-knapp'), tal = el.querySelector('.hog-klocktal'), rad = el.querySelector('.hog-text'), streck = [...el.querySelectorAll('.sek')];
    let sist = null, gor = null;
    lysFran(hall, knapp);
    knapp.addEventListener('click', () => { if (gor) gor(); });
    const lage = (klass, mitt) => {
      el.classList.remove('gar', 'snart', 'ja', 'nej', 'av');
      if (klass) el.classList.add(klass);
      if (mitt != null) tal.innerHTML = mitt;
    };
    return {
      el, knapp,
      vila(text, tryck, mitt){
        gor = tryck || null;
        lage(gor ? '' : 'av', mitt == null ? sekunder : mitt);
        sist = null;
        streck.forEach(r => r.classList.remove('slut'));
        knapp.disabled = !gor;
        knapp.setAttribute('aria-label', text || 'Klockan');
        rad.textContent = text || '';
        lugn(hall);
      },
      vantar(ja){ el.classList.toggle('vantar', !!ja); knapp.disabled = !!ja; },
      gar(){ gor = null; knapp.disabled = true; knapp.setAttribute('aria-label', 'Tid kvar'); lage('gar', null); rad.textContent = ''; el.classList.remove('vantar'); },
      tid(kvar){
        const s = Math.ceil(kvar);
        if (s === sist) return;
        sist = s;
        tal.textContent = s;
        streck.forEach((r, i) => r.classList.toggle('slut', i < sekunder - s));
        el.classList.toggle('snart', s <= 10);
        if (s <= 5 && s > 0 && window.hardlistRorelse) hardlistRorelse.spela(tal, 'puls-en');
      },
      ratt(svit, lugnt){ gor = null; knapp.disabled = true; lage('ja', JA); rad.textContent = svit > 1 ? svit + ' dagar i rad' : ''; ratt(hall, el, null, svit, lugnt); },
      fel(lugnt){ gor = null; knapp.disabled = true; lage('nej', NEJ); rad.textContent = ''; if (!lugnt) fel(hall, knapp); }
    };
  }

  /* Låtens namn slår in bokstav för bokstav, som rubrikerna. Ett ord som är
     längre än raden måste få brytas, och då står namnet bara där. */
  function titel(el){
    if (!el || RO || !window.hardlistScen || el.textContent.split(/\s+/).some(o => o.length > 13)) return;
    hardlistScen.dela(el);
  }

  window.hardlistSpel = { hogtalare, klocka, ratt, fel, lugn, titel };
})();
