/* Genreriggen: veckans släpp som en ljusrigg i genrefärgerna, HARDLIST:s
   kännetecken överst på startsidan och, lägre, på releasesidan.

   Laddas efter rader.js och använder dess GENRER, GENRE_NAMN, normGenre,
   dagarFran och esc. Allt ligger i en funktion och bara window.hardlistRigg
   blir globalt, eftersom rader.js och sidornas skript delar namnrymd.

   Riggen är en hel scen: en truss över hela bredden, fem lampor och publiken
   framför. Varje strimma ljus i en stråle är ett släpp, så att veckan går
   att räkna och inte bara att ana.

   Siffrorna ska alltid vara sanna. Räkningen finns bara här, så att
   startsidan och releasesidans "Senaste sju dagarna" aldrig kan visa olika,
   och när hämtningen misslyckats ritas inga nollor, bara felet. */
(function(){
  /* "Senaste sju dagarna" är idag och de sex dagarna före, singlar och
     album lika. Listans egna regler, där album syns i 30 dagar, gäller bara
     listan. */
  const VECKA = 6;
  /* En lugn vecka ska se lugn ut: ljuset delas med veckans största antal,
     men aldrig med mindre än sex. Ett enda släpp syns alltid lite. */
  const MINSTA_TAK = 6;
  const MINSTA_LJUS = 0.12;
  const ZON = 'Europe/Stockholm';

  function rakna(releaser){
    const antal = {};
    GENRER.forEach(g => { antal[g] = 0; });
    let summa = 0;
    (releaser || []).forEach(r => {
      const n = dagarFran(r.date);
      /* Skrivet så att ett släpp utan läsbart datum (NaN) inte räknas. */
      if (!(n >= -VECKA && n <= 0)) return;
      antal[normGenre(r.genre)]++;
      summa++;
    });
    return { summa, antal };
  }

  function langd(n, antal){
    if (!n) return 0;
    const storst = Math.max(MINSTA_TAK, ...GENRER.map(g => (antal && antal[g]) || 0));
    return Math.max(MINSTA_LJUS, n / storst);
  }

  /* Så många strimmor får plats i den längsta strålen. Alla strålar delar
     mått, annars gick de inte att jämföra. */
  function tak(antal){
    return Math.max(MINSTA_TAK, ...GENRER.map(g => (antal && antal[g]) || 0));
  }

  /* Publiken ritas i kod, så att ingen bild laddas. Slumpen har ett fast frö:
     samma publik varje gång, annars byttes den ut vid varje tryck. */
  function publik(){
    let fro = 7;
    const slump = () => (fro = (fro * 16807) % 2147483647) / 2147483647;
    const lager = (steg, skala, bas) => {
      /* Golvet under axlarna fylls, annars lyser det mellan kropparna. */
      let huvud = 'M-20 ' + (bas + 58) + 'H2020V200H-20z', armar = '';
      for (let x = -20; x < 2020; x += steg * (.72 + slump() * .5)){
        const s = skala * (.88 + slump() * .26), y = bas + slump() * 16, r = 10 * s;
        const t = n => n.toFixed(1);
        huvud += 'M' + t(x - r) + ' ' + t(y) + 'a' + t(r) + ' ' + t(r * 1.16) + ' 0 1 1 ' + t(2 * r) + ' 0a' + t(r) + ' ' + t(r * 1.16) + ' 0 1 1 ' + t(-2 * r) + ' 0z' +
          'M' + t(x - 24 * s) + ' 200V' + t(y + 30 * s) + 'q2 ' + t(-14 * s) + ' ' + t(18 * s) + ' ' + t(-17 * s) + 'h' + t(12 * s) + 'q' + t(16 * s) + ' 3 ' + t(18 * s) + ' ' + t(17 * s) + 'V200z';
        const val = slump();
        const arm = (sida, hog) => {
          const ax = x + sida * 19 * s, ay = y + 22 * s, ex = ax + sida * (6 + slump() * 8) * s, ey = ay - (20 + slump() * 8) * s;
          const hx = ex - sida * (2 + slump() * 12) * s, hy = ey - hog * s;
          armar += 'M' + t(ax) + ' ' + t(ay) + 'L' + t(ex) + ' ' + t(ey) + 'L' + t(hx) + ' ' + t(hy);
          huvud += 'M' + t(hx - 5 * s) + ' ' + t(hy) + 'a' + t(5 * s) + ' ' + t(6 * s) + ' 0 1 1 ' + t(10 * s) + ' 0a' + t(5 * s) + ' ' + t(6 * s) + ' 0 1 1 ' + t(-10 * s) + ' 0z';
        };
        if (val < .5) arm(val < .25 ? 1 : -1, 26 + slump() * 12);
        if (val < .16 || val > .9){ arm(-1, 24 + slump() * 14); arm(1, 24 + slump() * 14); }
      }
      return '<path d="' + huvud + '" fill="currentColor"/><path d="' + armar + '" fill="none" stroke="currentColor" stroke-width="' + (7.5 * skala).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    };
    const svg = (klass, inre) => '<svg class="' + klass + '" viewBox="0 0 2000 200" preserveAspectRatio="xMidYMax slice">' + inre + '</svg>';
    return '<div class="rigg-publik" aria-hidden="true">' + svg('publik-bak', lager(40, .8, 92)) + svg('publik-fram', lager(54, 1.12, 118)) + '</div>';
  }
  const PUBLIK = publik();

  /* En moving head: bygeln sitter fast i trussen, huvudet och ljuset vrider
     sig tillsammans. scen.js riktar armen (data-arm). */
  const BYGEL = '<svg class="rigg-bygel" viewBox="0 0 60 64" aria-hidden="true">' +
    '<path d="M22 0h16v9H22z" fill="#3C3C47"/><path d="M8 9h44v6H8z" fill="#50505C"/>' +
    '<path d="M8 14h7v24H8zM45 14h7v24h-7z" fill="#3C3C47"/></svg>';
  const HUVUD = '<svg class="rigg-huvud" viewBox="0 0 60 64" aria-hidden="true">' +
    '<path d="M18 10h24l5 36q-17 10-34 0z" fill="#50505C"/><path d="M18 10h24l1 7H17z" fill="#77778A"/><path d="M15 32h30l1 6H14z" fill="#34343D"/>' +
    '<ellipse class="rigg-lins" cx="30" cy="48" rx="15" ry="5"/></svg>';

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

  /* Siffran på väggen i två lager: ett svagt som alltid syns, och ett som
     bara tänds där en stråle går. */
  function vagg(n){
    return '<div class="rigg-vagg" aria-hidden="true"><span class="vagg-bas" data-tal="' + n + '">' + n + '</span></div>' +
      '<div class="rigg-vagg vagg-ljus" aria-hidden="true"><span data-tal="' + n + '">' + n + '</span></div>';
  }

  function markup(o){
    o = o || {};
    const bom = '<div class="rigg-bom" aria-hidden="true"></div>';
    /* Medan Försök igen hämtar syns det att något händer. Raden kan ta
       fokus, så att den som tryckte inte tappar sin plats på sidan. */
    if (o.laddar){
      return '<div class="rigg rigg-fel rigg-laddar' + (o.kompakt ? ' rigg-kompakt' : '') + '">' + bom +
        '<p class="rigg-besked" role="status" tabindex="-1" data-fokus="laddar">Hämtar releaserna.</p></div>';
    }
    if (o.fel){
      return '<div class="rigg rigg-fel' + (o.kompakt ? ' rigg-kompakt' : '') + '">' + bom +
        '<p class="rigg-besked">Releaserna gick inte att hämta. ' +
        '<button class="chip rigg-forsok" type="button" data-genre="forsok">Försök igen</button></p></div>';
    }
    const { summa, antal } = rakna(o.releaser);
    const vald = GENRER.includes(o.vald) ? o.vald : null;
    const hogst = tak(antal);
    const lampor = GENRER.map((g, i) => {
      const n = antal[g];
      return '<button class="rigg-lampa' + (o.tands === g ? ' tands' : '') + '" type="button" data-genre="' + g + '"' + (n ? '' : ' data-av') +
        ' style="--g:var(--' + g + ');--l:' + langd(n, antal).toFixed(3) + ';--n:' + n + ';--tak:' + hogst + ';--i:' + i + '"' +
        ' aria-pressed="' + (vald === g) + '" aria-label="' + GENRE_NAMN[g] + ', ' + n + ' släpp">' + BYGEL +
        '<span class="rigg-arm" data-arm="' + g + '" aria-hidden="true">' +
          '<span class="rigg-kagla"><i class="k-dis"></i><i class="k-ljus"></i></span>' + HUVUD +
        '</span>' +
        '<span class="rigg-skylt" aria-hidden="true">' +
          '<b data-tal="' + n + '">' + n + '</b>' +
          '<span class="rigg-namn">' + GENRE_NAMN[g] + '</span>' +
        '</span>' +
        '</button>';
    }).join('');
    const nytt = senast(o.releaser);
    const upp = uppdateradText(o.status);
    const lever = summa
      ? '<p class="rigg-lever">' +
          (upp ? '<span><i class="rigg-puls" aria-hidden="true"></i><b>' + upp + '</b></span>' : '') +
          (nytt ? '<span>Senast in: ' + esc(nytt.title || nytt.titel || '') + ', ' + esc(artister(nytt.artist)) + '</span>' : '') +
        '</p>'
      : '<p class="rigg-lever"><span>Inga släpp de senaste sju dagarna.</span></p>';
    /* Den stora siffran på väggen bakom är dekor: den syns bara där ljuset
       träffar den. Siffran man ska läsa står i texten under lamporna. */
    return '<div class="rigg' + (vald ? ' har-val' : '') + (o.kompakt ? ' rigg-kompakt' : '') + (o.intro ? ' intro' : '') + (o.tands ? ' slag' : '') + '"' +
      (vald ? ' style="--vald:var(--' + vald + ')"' : '') + '>' +
      '<div class="rigg-ram">' + bom +
        '<div class="rigg-lampor" role="group" aria-label="Visa genre">' + lampor + '</div>' +
      '</div>' +
      vagg(vald ? antal[vald] : summa) +
      PUBLIK +
      '<div class="rigg-fot">' +
        '<div class="rigg-topp">' +
          '<span class="rigg-antal" data-tal="' + summa + '">' + summa + '</span>' +
          '<span class="rigg-text">släpp de senaste sju dagarna</span>' +
          '<button class="chip rigg-alla" type="button" data-genre="alla"' + (vald ? '' : ' hidden') + '>Visa alla</button>' +
        '</div>' +
        lever +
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
    /* Showen börjar bara första gången riggen ritas med intro, och lampan
       som just valts tänds på nytt. Övriga omritningar står still. */
    const forsta = !el.dataset.ritad;
    const tands = o.vald && o.vald !== el.dataset.vald ? o.vald : null;
    el.innerHTML = markup(Object.assign({}, o, { intro: o.intro && forsta && !o.fel && !o.laddar, tands }));
    if (!o.fel && !o.laddar){ el.dataset.ritad = '1'; el.dataset.vald = o.vald || ''; }
    if (o.intro && forsta && !o.fel && !o.laddar) raknaUpp(el);
    /* Lamporna är nya element efter varje omritning. scen.js ger dem samma
       vinkel som de hade, så att de inte hoppar tillbaka vid ett tryck. */
    if (window.hardlistScen) window.hardlistScen.samla();
    if (nyckel){
      const mal = el.querySelector('[data-genre="' + nyckel + '"]:not([hidden])') ||
        el.querySelector('.rigg-lampa, .rigg-forsok, [data-fokus]');
      if (mal) mal.focus({ preventScroll: true });
    }
    el.onclick = e => {
      const k = e.target.closest('[data-genre]');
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

  window.hardlistRigg = { rakna, langd, markup, rita, uppdateradText, spara, sparad };
})();
