/* Topplistan som en line-up: den som leder står störst, som headlinern på en
   festivalaffisch, och resten i fallande storlek. Delas av startsidan, /spel/,
   /topplista/, Dagens fråga och Dagens låt, så att alla visar samma sak.

   Den som ligger på listan ska synas utan att någon behöver leta upp
   /topplista/. Därför står ledaren redan i hallen, namnen på startsidan och
   Spel, och grannarna i listan direkt efter ett svar.

   Med få spelare ska listan locka i stället för att se tom ut. En ledig plats
   visas som ledig, och raden under säger vad ett rätt svar räcker till. Det
   är alltid räknat på den riktiga listan.

   Allt kommer från servern (topplista). Sidan räknar aldrig ut någons poäng,
   bara avståndet mellan två rader. */
(function(){
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tal = n => Number(n || 0).toLocaleString('sv-SE', { maximumFractionDigits: 1 });
  /* Avståndet räknas på tiondelar, annars blir 0,3 minus 0,1 inte 0,2. */
  const skillnad = (a, b) => Math.round((Number(a) - Number(b)) * 10) / 10;
  const poangText = n => tal(n) + ' poäng';
  const STORA = 3, MED = 10, TOTALT = 5;
  /* Det minsta ett rätt svar på dagens fråga ger. */
  const RATT_SVAR = 10;

  const manaden = t => new Date((t && t.manad_datum || new Date().toISOString().slice(0, 10)) + 'T12:00:00Z')
    .toLocaleDateString('sv-SE', { month: 'long', timeZone: 'Europe/Stockholm' });

  let lofte = null, badgesKlara = null;
  /* En hämtning per sidvisning, om inte någon nyss tagit poäng. */
  function hamta(ny){
    const K = window.hardlistKonto;
    if (!K) return Promise.reject(new Error('inget konto'));
    if (!lofte || ny){
      lofte = K.rpc('topplista', { p_spel: 'alla' }).then(t => {
        if (!t || t.fel || !t.manad) throw new Error('topplistan');
        return t;
      });
      lofte.catch(() => { lofte = null; });
    }
    return lofte;
  }
  /* Badgen vid namnet ritas när badges.js har laddats, och den laddas bara
     när någon som syns har en. */
  function medBadges(rader, rita){
    const K = window.hardlistKonto;
    if (badgesKlara || !K || !K.badges || !rader.some(r => r && r.badge)) return;
    K.badges().then(B => { badgesKlara = B; rita(); }).catch(() => {});
  }
  function badge(r, storlek){
    const b = r.badge && badgesKlara && badgesKlara.hitta(r.badge);
    return b ? badgesKlara.medaljHtml(b, true, storlek || 24) : '';
  }

  const bild = r => '<span class="tl-bild" aria-hidden="true">' + (r.bild
    ? '<img src="' + esc(r.bild) + '" alt="" loading="lazy" width="56" height="56">'
    : esc(String(r.namn).charAt(0).toUpperCase())) + '</span>';
  const profil = r => '/profil/?namn=' + encodeURIComponent(r.namn);

  /* Hur brett ett namn är i Anybody, vikt 900 och normal bredd, räknat i em.
     Korta namn dras ut och långa trycks ihop, så att alla fyller sin rad och
     blir lika höga. Då behövs ingen mätning i sidan och inget hoppar. */
  const SMALA = /[ijl.,:;'|1 ]/, HALVSMALA = /[frtI\-]/, BREDA = /[mwMW]/;
  function snitt(namn){
    let em = 0;
    for (const c of String(namn)) em += SMALA.test(c) ? .38 : HALVSMALA.test(c) ? .55 : BREDA.test(c) ? 1.1 : .76;
    const bredd = Math.max(60, Math.min(150, Math.round(620 / em)));
    return 'font-stretch:' + bredd + '%;--em:' + (em * bredd / 100).toFixed(2);
  }

  const mening = lista => lista.length < 2 ? lista.join('') : lista.slice(0, -1).join(', ') + ' och ' + lista[lista.length - 1];

  /* Vilken plats en viss poäng räcker till i den här listan. */
  function platsFor(lista, poang){
    const over = lista.filter(r => Number(r.poang) > poang).length;
    return { plats: over + 1, delad: lista.some(r => Number(r.poang) === poang) };
  }
  function platsText(p){
    if (p.plats === 1) return p.delad ? 'delad förstaplats' : 'förstaplatsen';
    return (p.delad ? 'delad ' : '') + 'plats ' + p.plats;
  }

  /* ---------- ledaren i hallen ---------- */

  function hall(el){
    if (!el) return;
    const rita = t => {
      const lista = t.manad.lista, m = manaden(t);
      if (!lista.length){
        el.innerHTML = '<span class="tl-leder">Ingen leder ' + m + ' än. Första rätta svaret hamnar överst.</span>';
        return;
      }
      const forst = lista.filter(r => r.plats === 1);
      const fa = forst.length === 1 || (forst.length === 2 && (forst[0].namn + forst[1].namn).length <= 20);
      const namn = fa ? mening(forst.map(r => '<b>' + esc(r.namn) + '</b>'))
        : '<b>' + esc(forst[0].namn) + '</b> och ' + (forst.length - 1) + ' till';
      el.innerHTML = '<a class="tl-leder" href="' + (forst.length === 1 ? profil(forst[0]) : '/topplista/') + '">' +
        '<span class="tl-bilder">' + forst.slice(0, 2).map(bild).join('') + '</span><span>' + namn + ' leder ' + m + '</span></a>';
    };
    /* Går listan inte att hämta står platsen tom. Hallen ser hel ut ändå. */
    hamta().then(rita).catch(() => {});
  }

  /* ---------- line-upen ---------- */

  function stor(r, arJag){
    return '<li class="tl-rad tl-p' + r.plats + (arJag ? ' tl-jag' : '') + '"><a href="' + profil(r) + '">' +
      '<span class="tl-namn" style="' + snitt(r.namn) + '">' + esc(r.namn) + '</span>' +
      '<span class="tl-meta"><span class="tl-plats">' + r.plats + '</span>' + bild(r) +
        '<span class="tl-under"><b>' + tal(r.poang) + ' p</b><span>' + esc(r.rang) + '</span></span>' +
        badge(r, 34) + (arJag ? '<span class="du">Du</span>' : '') + '</span></a></li>';
  }
  function ledig(plats, text){
    return '<li class="tl-rad tl-ledig tl-p' + plats + '"><a href="/quiz/">' +
      '<span class="tl-namn" style="' + snitt('Ledig') + '">Ledig</span>' +
      '<span class="tl-meta"><span class="tl-plats">' + plats + '</span><span class="tl-under"><span>' + text + '</span></span></span></a></li>';
  }
  const liten = (r, arJag) => '<li' + (arJag ? ' class="tl-jag"' : '') + '><a href="' + profil(r) + '"><span class="tl-nr">' + r.plats + '</span>' +
    '<b>' + esc(r.namn) + '</b><span>' + tal(r.poang) + ' p</span></a></li>';

  /* Raden som säger vad som gäller just dig. */
  function personligt(t){
    const K = window.hardlistKonto, lista = t.manad.lista, jag = t.manad.jag;
    if (jag) return avstand(lista, jag, manaden(t));
    const p = platsText(platsFor(lista, RATT_SVAR));
    return 'Ett rätt svar på dagens fråga ger minst ' + RATT_SVAR + ' poäng. Just nu räcker det till ' + p + '.' +
      (K && K.inloggad() ? '' : ' Logga in först, så syns ditt namn.');
  }

  function avstand(lista, jag, m){
    const i = lista.findIndex(r => r.namn === jag.namn);
    const fore = i > 0 ? lista.slice(0, i).reverse().find(r => Number(r.poang) > Number(jag.poang)) : null;
    const lika = lista.filter(r => r.namn !== jag.namn && Number(r.poang) === Number(jag.poang));
    if (fore) return 'Du ligger på ' + platsText({ plats: jag.plats, delad: lika.length > 0 }) + '. ' + poangText(skillnad(fore.poang, jag.poang)) + ' upp till ' + esc(fore.namn) + '.';
    if (i < 0) return 'Du ligger på plats ' + jag.plats + ' i ' + m + '.';
    if (lika.length) return 'Du delar ledningen i ' + m + ' med ' + (lika.length === 1 ? esc(lika[0].namn) : lika.length + ' andra') + '.';
    const efter = lista[i + 1];
    return 'Du leder ' + m + (efter ? ', ' + poangText(skillnad(jag.poang, efter.poang)) + ' före ' + esc(efter.namn) : '') + '.';
  }

  function rita(el){
    if (!el) return;
    const sektion = el.closest('section');
    const mala = t => {
      const lista = t.manad.lista, jag = t.manad.jag, m = manaden(t);
      const arJag = r => !!(jag && r.namn === jag.namn);
      const rubrik = sektion && sektion.querySelector('[data-tl-rubrik]');
      /* På topplistans egen sida står ordet redan i hallen. */
      if (rubrik) rubrik.textContent = rubrik.dataset.tlRubrik === 'manad' ? m.charAt(0).toUpperCase() + m.slice(1) : 'Topplistan i ' + m;
      const stora = lista.slice(0, STORA).map(r => stor(r, arJag(r)));
      if (lista.length < STORA) stora.push(ledig(lista.length + 1, lista.length ? 'Ett rätt svar räcker för att vara med' : 'Första rätta svaret i ' + m + ' hamnar här'));
      const fler = lista.slice(STORA, MED);
      if (jag && !lista.slice(0, MED).some(arJag)) fler.push(jag);
      const totalt = t.total && t.total.lista || [];
      el.innerHTML =
        '<ol class="tl">' + stora.join('') + '</ol>' +
        (fler.length ? '<ol class="tl-fler">' + fler.map(r => liten(r, arJag(r))).join('') + '</ol>' : '') +
        '<p class="tl-not">' + personligt(t) + '</p>' +
        /* I början av en månad är listan kort. Då syns de som har flest poäng
           totalt också. När månaden fyllts på hade det bara varit samma namn
           en gång till. */
        (totalt.length && lista.length < MED && !el.hasAttribute('data-utan-totalt') ? '<div class="tl-totalt"><h3>Flest poäng totalt</h3><ol class="tl-fler">' + totalt.slice(0, TOTALT).map(r => liten(r, arJag(r))).join('') + '</ol></div>' : '');
      medBadges(lista.slice(0, STORA), () => mala(t));
    };
    hamta().then(mala).catch(() => { el.innerHTML = '<p class="tl-not tl-fel">Topplistan gick inte att hämta just nu.</p>'; });
  }

  /* ---------- efter ett svar ---------- */

  function granne(r, arJag){
    return '<li class="' + (arJag ? 'jag' : '') + '"><a class="q-rad" href="' + profil(r) + '"><span class="plats">' + r.plats + '</span>' +
      '<span class="bild" aria-hidden="true">' + (r.bild ? '<img src="' + esc(r.bild) + '" alt="" loading="lazy" width="44" height="44">' : esc(String(r.namn).charAt(0).toUpperCase())) + '</span>' +
      '<span class="namn-del"><span class="namn-rad"><span class="namn">' + esc(r.namn) + '</span>' + badge(r) + (arJag ? '<span class="du">Du</span>' : '') + '</span>' +
      '<span class="rang">' + esc(r.rang) + '</span></span><span class="poang">' + tal(r.poang) + ' p</span></a></li>';
  }

  const lank = '<a class="sektionslank" href="/topplista/">Hela listan</a>';

  /* Var svaret placerar dig. Med konto: din rad och de närmaste runt dig, för
     det är dem du kan gå om. Utan konto: vad poängen hade räckt till.
     o.poang är vad svaret gav, eller hade gett med konto. o.ny betyder att
     svaret kom nyss, och då hämtas listan på nytt. */
  function efter(el, o){
    if (!el) return;
    const K = window.hardlistKonto, inne = !!(K && K.inloggad());
    if (!inne && !(o.ratt && o.poang > 0)){ el.innerHTML = ''; return; }
    const ruta = (rubrik, text, knapp, vid) => {
      el.innerHTML = '<div class="tl-efter">' + (rubrik ? '<p class="tl-efter-rubrik">' + rubrik + '</p>' : '') + '<p>' + text + '</p>' +
        '<button class="knapp knapp-sek" type="button">' + knapp + '</button></div>';
      el.querySelector('button').addEventListener('click', vid);
    };
    const loggaIn = rubrik => ruta(rubrik, 'Svaret var värt ' + poangText(o.poang) + '. Logga in, så räknas nästa och ditt namn syns på listan.', 'Logga in',
      () => K.loggaIn().catch(() => { location.href = '/konto/'; }));
    const mala = t => {
      const lista = t.manad.lista, jag = t.manad.jag, m = manaden(t);
      if (!inne) return loggaIn('Med konto hade du fått ' + platsText(platsFor(lista, o.poang)) + ' i ' + m);
      if (!jag){
        /* Rätt svar men ingen plats: kontot saknar visningsnamn. */
        if (o.ratt) ruta('', 'Välj ett visningsnamn, så samlar du poäng och syns på topplistan.', 'Välj namn', () => K.valjNamn());
        else el.innerHTML = '<div class="tl-efter"><p>Du syns på topplistan i ' + m + ' efter ditt första rätta svar.</p>' + lank + '</div>';
        return;
      }
      const i = lista.findIndex(r => r.namn === jag.namn);
      const start = Math.max(0, Math.min(i - 1, lista.length - 3));
      const runt = i < 0 ? [jag] : lista.slice(start, start + 3);
      el.innerHTML = '<div class="tl-efter"><p class="tl-efter-rubrik">' + avstand(lista, jag, m) + '</p>' +
        '<ol class="q-rader">' + runt.map(r => granne(r, r.namn === jag.namn)).join('') + '</ol>' + lank + '</div>';
      if (o.ny && window.hardlistRorelse){
        const min = el.querySelector('li.jag');
        if (min) hardlistRorelse.spela(min, 'lyser');
      }
      medBadges(runt, () => { o.ny = false; mala(t); });
    };
    hamta(o.ny && inne).then(mala).catch(() => { if (inne) el.innerHTML = ''; else loggaIn(''); });
  }

  /* Samma sak på en enda rad, för fritt spel, där man svarar ofta. */
  function kort(el){
    if (!el) return;
    hamta(true).then(t => { if (t.manad.jag) el.textContent = tolkText(avstand(t.manad.lista, t.manad.jag, manaden(t))); }).catch(() => {});
  }
  const tolkText = html => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent; };

  window.hardlistTopp = { hamta, hall, rita, efter, kort, avstand, platsFor, platsText, snitt, manaden };
})();
