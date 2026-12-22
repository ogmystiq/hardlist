/* Genreriggen: veckans släpp som en vägg av högtalare i genrefärgerna,
   HARDLIST:s kännetecken överst på startsidan och, lägre, på releasesidan.

   Laddas efter rader.js och använder dess GENRER, GENRE_NAMN, normGenre,
   dagarFran och esc, och publiken från scen.js. Allt ligger i en funktion
   och bara window.hardlistRigg blir globalt, eftersom rader.js och sidornas
   skript delar namnrymd.

   Fem staplar, en per genre, och varje högtalare är ett släpp, så att
   veckan går att räkna och inte bara att ana. På varje stapel står en
   dansare i genrens färg (dans.js). Väljer man en genre dränks hallen i
   genrens färg.

   Siffrorna ska alltid vara sanna. Räkningen finns bara här, så att
   startsidan och releasesidans "Senaste sju dagarna" aldrig kan visa olika,
   och när hämtningen misslyckats ritas inga nollor, bara felet. */
(function(){
  /* "Senaste sju dagarna" är idag och de sex dagarna före, singlar och
     album lika. Listans egna regler, där album syns i 30 dagar, gäller bara
     listan. */
  const VECKA = 6;
  /* En lugn vecka ska se lugn ut: högtalarna blir aldrig större än om
     veckans högsta stapel hade sex släpp. */
  const MINSTA_TAK = 6;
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

  function tak(antal){
    return Math.max(MINSTA_TAK, ...GENRER.map(g => (antal && antal[g]) || 0));
  }

  /* Hur många högtalare i bredd staplarna ska ha för att högtalarna ska bli
     så stora som möjligt, när den högsta stapeln har så här många släpp.
     Alla staplar delar mått, annars gick de inte att jämföra. */
  function kolumner(hogst, bredd, hojd){
    let bast = 1, storst = 0;
    for (let k = 1; k <= 8; k++){
      const sida = Math.min(bredd / k, hojd / Math.ceil(hogst / k));
      if (sida > storst + .5){ bast = k; storst = sida; }
    }
    return bast;
  }
  /* En stapels mått på en vanlig mobil och en vanlig dator. Bara till för
     att välja antalet i bredd, den exakta storleken räknar stil.css ut. */
  const MOBIL = [60, 250], DATOR = [235, 380], KOMPAKT_MOBIL = [60, 120], KOMPAKT_DATOR = [235, 190];

  /* Vem som står på vilken stapel. Rörelsen är vald efter hur stilen känns:
     marsch till hardstyle, hopp till raw, snabba fötter till uptempo, sparkar
     till hardcore och ett vridande gung till hard techno. Takterna är vanliga
     för stilen, aldrig en viss låts. */
  const DANSARE = {
    hardstyle: 'data-dans="marsch" data-bpm="150" data-vinkel="42" data-huvud="keps"',
    raw: 'data-dans="hopp" data-bpm="155" data-vinkel="-18" data-huvud="svans" data-ton="1"',
    uptempo: 'data-dans="hakk" data-bpm="200" data-vinkel="52" data-huvud="keps" data-ton="1"',
    hardcore: 'data-dans="spark" data-bpm="175" data-vinkel="-48" data-huvud="kal" data-ton="2"',
    techno: 'data-dans="twist" data-bpm="145" data-vinkel="24" data-huvud="hatt"'
  };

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
    const fond = '<span class="rigg-fond" aria-hidden="true"></span>';
    /* Medan Försök igen hämtar syns det att något händer. Raden kan ta
       fokus, så att den som tryckte inte tappar sin plats på sidan. */
    if (o.laddar){
      return '<div class="' + klass + ' rigg-fel rigg-laddar">' + fond + publik() +
        '<p class="rigg-besked" role="status" tabindex="-1" data-fokus="laddar">Hämtar releaserna.</p></div>';
    }
    if (o.fel){
      return '<div class="' + klass + ' rigg-fel">' + fond + publik() +
        '<p class="rigg-besked">Releaserna gick inte att hämta. ' +
        '<button class="chip rigg-forsok" type="button" data-genre="forsok">Försök igen</button></p></div>';
    }
    const { summa, antal } = rakna(o.releaser);
    const vald = GENRER.includes(o.vald) ? o.vald : null;
    const forra = GENRER.includes(o.forra) ? o.forra : null;
    const byte = o.tands || (forra && !vald);
    const hogst = tak(antal);
    const km = kolumner(hogst, ...(o.kompakt ? KOMPAKT_MOBIL : MOBIL)), kd = kolumner(hogst, ...(o.kompakt ? KOMPAKT_DATOR : DATOR));
    const staplar = GENRER.map((g, i) => {
      const n = antal[g];
      return '<button class="rigg-lampa' + (o.tands === g ? ' tands' : '') + '" type="button" data-genre="' + g + '"' + (n ? '' : ' data-av') +
        ' style="--g:var(--' + g + ');--i:' + i + '"' +
        ' aria-pressed="' + (vald === g) + '" aria-label="' + GENRE_NAMN[g] + ', ' + n + ' släpp">' +
        /* Ingen släpp, ingen som dansar. */
        (n ? '<canvas class="dans rigg-dansare" aria-hidden="true" data-farg="--dansfarg" data-hojd="1.9" ' + DANSARE[g] + '></canvas>' : '') +
        '<span class="rigg-stapel" aria-hidden="true">' +
          [...Array(n)].map((_, j) => '<i style="--rad:' + Math.floor(j / kd) + '"><b></b></i>').join('') +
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
          (upp ? '<span><b>' + upp + '</b></span>' : '') +
          (nytt ? '<span>Senast in: ' + esc(nytt.title || nytt.titel || '') + ', ' + esc(artister(nytt.artist)) + '</span>' : '') +
        '</p>'
      : '<p class="rigg-lever"><span>Inga släpp de senaste sju dagarna.</span></p>';
    const stil = '--km:' + km + ';--rm:' + Math.ceil(hogst / km) + ';--kd:' + kd + ';--rd:' + Math.ceil(hogst / kd) +
      (vald ? ';--vald:var(--' + vald + ')' : '') +
      (byte ? ';--forra:var(--' + (forra || 'hall') + ');--fran:' + GENRER.indexOf(vald || forra) : '');
    return '<div class="' + klass + (vald ? ' har-val' : '') + (o.intro ? ' intro' : '') + (byte ? ' slag' : '') + '" style="' + stil + '">' +
      fond + publik(o.intro || byte) +
      '<div class="rigg-fot">' +
        '<div class="rigg-topp">' +
          '<span class="rigg-antal" data-tal="' + summa + '">' + summa + '</span>' +
          '<span class="rigg-text">släpp de senaste sju dagarna</span>' +
          '<button class="chip rigg-alla" type="button" data-genre="alla"' + (vald ? '' : ' hidden') + '>Visa alla</button>' +
        '</div>' +
        lever +
      '</div>' +
      '<div class="rigg-lampor" role="group" aria-label="Visa genre">' + staplar + '</div>' +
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
    el.innerHTML = markup(Object.assign({}, o, { intro: o.intro && forsta && !o.fel && !o.laddar, tands, forra: o.vald === forra ? '' : forra }));
    if (!o.fel && !o.laddar){ el.dataset.ritad = '1'; el.dataset.vald = o.vald || ''; }
    if (window.hardlistDans) window.hardlistDans.satt(el);
    if (o.intro && forsta && !o.fel && !o.laddar) raknaUpp(el);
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

  window.hardlistRigg = { rakna, kolumner, markup, rita, uppdateradText, spara, sparad };
})();
