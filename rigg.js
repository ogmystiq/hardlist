/* Genreriggen: veckans släpp som en vägg av högtalare i genrefärgerna,
   HARDLIST:s kännetecken överst på startsidan och, lägre, på releasesidan.

   Laddas efter rader.js och använder dess GENRER, GENRE_NAMN, normGenre,
   dagarFran och esc, och publiken från scen.js. Allt ligger i en funktion
   och bara window.hardlistRigg blir globalt, eftersom rader.js och sidornas
   skript delar namnrymd.

   Väggen är scenen två dansare står på (dans.js). Varje högtalare är ett
   släpp, grupperade efter genre, så att veckan går att räkna och inte bara
   att ana. Under hallen står fem knappar, en per genre, med antalet i text.
   Väljer man en genre får hallen genrens ljus och dansarna genrens kläder.

   Siffrorna ska alltid vara sanna. Räkningen finns bara här, så att
   startsidan och releasesidans "Senaste sju dagarna" aldrig kan visa olika,
   och när hämtningen misslyckats ritas inga nollor, bara felet. */
(function(){
  /* "Senaste sju dagarna" är idag och de sex dagarna före, singlar och
     album lika. Har inget kommit idag än är det i stället de sju dagarna före
     idag: annars tappade väggen hela förra fredagen vid midnatt, timmar innan
     den nya fredagens släpp kommit. Listans egna regler, där album syns i 30
     dagar, gäller bara listan. */
  const VECKA = 6;
  const ZON = 'Europe/Stockholm';

  /* Skrivet så att ett släpp utan läsbart datum (NaN) inte räknas. */
  function veckan(releaser){
    const alla = releaser || [], slut = alla.some(r => dagarFran(r.date) === 0) ? 0 : -1;
    return alla.filter(r => { const n = dagarFran(r.date); return n >= slut - VECKA && n <= slut; });
  }
  function rakna(releaser){
    const antal = {};
    GENRER.forEach(g => { antal[g] = 0; });
    const lista = veckan(releaser), summa = lista.length;
    lista.forEach(r => { antal[normGenre(r.genre)]++; });
    return { summa, antal };
  }

  /* Hur många rader väggen ska ha för att högtalarna ska bli så stora som
     möjligt på den här ytan. Varje genre börjar på en ny kolumn, och
     överkanten är alltid hel, annars gick det inte att dansa på den. */
  const kolumner = (antal, rader) => GENRER.reduce((s, g) => s + Math.ceil(((antal && antal[g]) || 0) / rader), 0);
  function rader(antal, bredd, hojd){
    let bast = 1, storst = 0;
    for (let r = 1; r <= 8; r++){
      const sida = Math.min(bredd / Math.max(1, kolumner(antal, r)), hojd / r);
      if (sida > storst + .5){ bast = r; storst = sida; }
    }
    return bast;
  }
  /* Väggens yta på en vanlig mobil och en vanlig dator. Bara till för att
     välja antalet rader, den exakta storleken räknar stil.css ut. */
  const MOBIL = [362, 96], DATOR = [690, 205], KOMPAKT_MOBIL = [362, 60], KOMPAKT_DATOR = [800, 106];

  /* Jul och nyår har egna saker på scenen, se tema.js. */
  const tema = del => window.hardlistTema ? window.hardlistTema[del]() : '';

  const publik = hoppar => window.hardlistScen ? window.hardlistScen.publik(null, hoppar) : '';

  /* Samma regel som sidfotens statusrad i ram.js, så att de två aldrig
     säger olika. Ett avbrott i status.json ändrar den inte: det betyder att
     kvoten tog slut under körningen, inte att inget uppdaterades. */
  function uppdateradText(st){
    if (!st || !st.uppdaterad) return '';
    const d = new Date(st.uppdaterad);
    if (isNaN(d)) return '';
    const dag = x => x.toLocaleDateString('sv-SE', { timeZone: ZON });
    const nar = dag(d) === dag(new Date()) ? 'idag'
              : dag(d) === dag(new Date(Date.now() - 864e5)) ? 'igår'
              : 'den ' + d.toLocaleDateString('sv-SE', { timeZone: ZON, day: 'numeric', month: 'long' });
    const klocka = d.toLocaleTimeString('sv-SE', { timeZone: ZON, hour: '2-digit', minute: '2-digit' });
    return 'Uppdaterad ' + nar + ' ' + klocka;
  }

  /* Det nyaste släppet som redan kommit ut. Vid samma datum vinner det som
     står först i listan, som i releaseraderna. */
  function senast(releaser){
    let basta = null;
    (releaser || []).forEach(r => {
      if (dagarFran(r.date) > 0) return;
      if (!basta || r.date > basta.date) basta = r;
    });
    return basta;
  }

  function markup(o){
    o = o || {};
    const klass = 'rigg' + (o.kompakt ? ' rigg-kompakt' : '');
    const ljus = '<canvas class="scenljus" aria-hidden="true"></canvas>';
    /* Medan Försök igen hämtar syns det att något händer. Raden kan ta
       fokus, så att den som tryckte inte tappar sin plats på sidan. */
    if (o.laddar){
      return '<div class="' + klass + ' rigg-fel rigg-laddar"><div class="rigg-hall">' + ljus + publik() +
        '<p class="rigg-besked" role="status" tabindex="-1" data-fokus="laddar">Hämtar releaserna.</p></div></div>';
    }
    if (o.fel){
      return '<div class="' + klass + ' rigg-fel"><div class="rigg-hall">' + ljus + publik() +
        '<p class="rigg-besked">Releaserna gick inte att hämta. ' +
        '<button class="chip rigg-forsok" type="button" data-genre="forsok">Försök igen</button></p></div></div>';
    }
    const { summa, antal } = rakna(o.releaser);
    const vald = GENRER.includes(o.vald) ? o.vald : null;
    const [rm, rd] = (o.kompakt ? [KOMPAKT_MOBIL, KOMPAKT_DATOR] : [MOBIL, DATOR]).map(y => rader(antal, ...y));
    const vagg = GENRER.filter(g => antal[g]).map(g =>
      '<span class="rigg-grupp' + (vald === g ? ' vald' : '') + (o.tands === g ? ' tands' : '') + '" style="--g:var(--' + g + ')">' +
        [...Array(antal[g])].map((_, j) => '<i style="--rad:' + j + '"><b></b></i>').join('') +
      '</span>').join('');
    /* Två dansare mot varandra: vanlig hakken till vänster, reverse till höger. */
    const dansare = summa
      ? '<canvas class="dans rigg-dansare" aria-hidden="true" data-dans="hakken,reverse" data-klader="A,B" data-vand="1,0" data-antal="2" data-avst=".78" data-hojd="1.13" data-fas="0,2"' + (vald ? ' data-genre="' + vald + '"' : '') + ' data-ljus="eld"></canvas>'
      : '';
    const lampor = GENRER.map(g => {
      const n = antal[g];
      return '<button class="rigg-lampa" type="button" data-genre="' + g + '"' + (n ? '' : ' data-av') +
        ' style="--g:var(--' + g + ')" aria-pressed="' + (vald === g) + '" aria-label="' + GENRE_NAMN[g] + ', ' + n + ' släpp">' +
        '<b aria-hidden="true" data-tal="' + n + '">' + n + '</b><span class="prick" aria-hidden="true"></span>' +
        '<span class="rigg-namn" aria-hidden="true">' + GENRE_NAMN[g] + '</span></button>';
    }).join('');
    const nytt = senast(o.releaser);
    const upp = uppdateradText(o.status);
    const lever = summa
      ? '<p class="rigg-lever">' +
          (upp ? '<span><b>' + upp + '</b></span>' : '') +
          (nytt ? '<span>Senast in: ' + esc(nytt.title || nytt.titel || '') + ', ' + esc(artister(nytt.artist)) + '</span>' : '') +
        '</p>'
      : '<p class="rigg-lever"><span>Inga släpp de senaste sju dagarna.</span></p>';
    const stil = '--rm:' + rm + ';--km:' + Math.max(1, kolumner(antal, rm)) + ';--rd:' + rd + ';--kd:' + Math.max(1, kolumner(antal, rd)) +
      (vald ? ';--vald:var(--' + vald + ')' : '');
    return '<div class="' + klass + (vald ? ' har-val' : '') + (o.intro ? ' intro' : '') + '" style="' + stil + '">' +
      '<div class="rigg-hall">' + ljus + publik(o.intro || o.tands) + (o.kompakt ? '' : tema('hall')) +
        '<div class="rigg-fot">' +
          '<div class="rigg-topp">' +
            '<span class="rigg-antal" data-tal="' + summa + '">' + summa + '</span>' +
            '<span class="rigg-text">släpp de senaste sju dagarna</span>' +
          '</div>' +
          lever +
        '</div>' +
        '<div class="rigg-scen" aria-hidden="true">' + dansare + (o.kompakt ? '' : tema('scen')) + '<div class="rigg-vagg">' + vagg + '</div></div>' +
      '</div>' +
      '<div class="rigg-lampor" role="group" aria-label="Visa genre">' + lampor +
        '<button class="chip rigg-alla" type="button" data-genre="alla"' + (vald ? '' : ' hidden') + '>Visa alla</button>' +
      '</div>' +
    '</div>';
  }

  /* Ritar om hela riggen varje gång. Klicket fångas på behållaren, och
     valj får genren, 'alla' eller 'forsok'. Fokus står kvar på samma knapp
     efter omritningen. Finns den inte längre, som Visa alla efter ett tryck
     eller Försök igen när hämtningen lyckats, går fokus till första lampan,
     annars till det som står där i stället. Utan det kastades den som
     använder tangentbord eller skärmläsare upp till sidans början. */
  /* Siffrorna räknas upp på 400 ms, så att de är läsbara när ljuset står. */
  const stilla = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return true; } };
  function raknaUpp(rot){
    if (stilla() || typeof requestAnimationFrame !== 'function') return;
    const tal = [...rot.querySelectorAll('[data-tal]')].filter(e => Number(e.dataset.tal) > 0);
    const start = performance.now(), TID = 400;
    const steg = nu => {
      const k = Math.min(1, (nu - start) / TID), e = 1 - Math.pow(1 - k, 3);
      tal.forEach(el => { el.textContent = String(Math.round(Number(el.dataset.tal) * e)); });
      if (k < 1) requestAnimationFrame(steg);
    };
    requestAnimationFrame(steg);
  }

  function rita(el, o){
    if (!el) return;
    o = o || {};
    const aktiv = document.activeElement;
    const nyckel = aktiv && el.contains(aktiv) ? (aktiv.dataset.genre || aktiv.dataset.fokus || null) : null;
    /* Väggen byggs bara första gången riggen ritas med intro, och hallen
       byter färg bara när valet ändrats. Övriga omritningar står still. */
    const forsta = !el.dataset.ritad;
    const forra = forsta ? '' : el.dataset.vald;
    const tands = o.vald && !forsta && o.vald !== forra ? o.vald : null;
    /* Tavlorna flyttas med till den nya markupen. Annars hade dansarna börjat
       om vid varje tryck, och webbläsaren till slut vägrat rita fler. */
    const kvar = ['scenljus', 'rigg-dansare'].map(k => [k, el.querySelector('canvas.' + k)]);
    el.innerHTML = markup(Object.assign({}, o, { intro: o.intro && forsta && !o.fel && !o.laddar, tands }));
    kvar.forEach(([k, gammal]) => {
      const ny = el.querySelector('canvas.' + k);
      if (!gammal || !gammal.hardlistTavla || !ny) return;
      if (ny.dataset.genre) gammal.dataset.genre = ny.dataset.genre; else delete gammal.dataset.genre;
      ny.replaceWith(gammal);
      window.hardlistDans.byt(gammal);
    });
    if (!o.fel && !o.laddar){ el.dataset.ritad = '1'; el.dataset.vald = o.vald || ''; }
    if (window.hardlistDans) window.hardlistDans.satt(el);
    if (o.intro && forsta && !o.fel && !o.laddar) raknaUpp(el);
    if (nyckel){
      const mal = el.querySelector('button[data-genre="' + nyckel + '"]:not([hidden])') ||
        el.querySelector('.rigg-lampa, .rigg-forsok, [data-fokus]');
      if (mal) mal.focus({ preventScroll: true });
    }
    el.onclick = e => {
      const k = e.target.closest('button[data-genre]');
      if (k && o && typeof o.valj === 'function') o.valj(k.dataset.genre);
    };
  }

  /* Riggen följer med mellan startsidan och releasesidan (View Transitions,
     namnet rigg i stil.css). Då måste den finnas när nästa sida ritas första
     gången, så den senaste datan sparas för besöket och nästa sida ritar
     riggen ur den direkt, innan den färska hämtningen är klar. */
  const NYCKEL = 'hardlist_rigg';
  function spara(releaser, status){
    try { sessionStorage.setItem(NYCKEL, JSON.stringify({ releaser, status })); } catch(e){}
  }
  function sparad(){
    try {
      const d = JSON.parse(sessionStorage.getItem(NYCKEL));
      return d && Array.isArray(d.releaser) ? d : null;
    } catch(e){ return null; }
  }

  window.hardlistRigg = { veckan, rakna, rader, kolumner, markup, rita, uppdateradText, spara, sparad };
})();
