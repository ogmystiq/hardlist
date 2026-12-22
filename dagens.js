/* Hur det gått med dagens fråga och dagens låt, på spelens plattor. Delas av
   startsidan och /spel/, så att båda säger samma sak. Sidan har plattorna
   med id:n fragaKnapp, fragaText, fragaLank, fragaSvit, fragaNiva, latText
   och latLank. */
(function(){
  const $ = id => document.getElementById(id);
  /* Dygnet byts vid midnatt i Sverige, var telefonen än är. */
  const svenskIdag = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });

  /* Utan konto frågar sidan inte quizservern om dagens fråga alls: första
     frågan för dygnet låser vilken fråga som gäller, och det ska ske när
     någon faktiskt vill svara. Webbläsaren vet ändå om man svarat idag. */
  function lokaltSvarIdag(){
    try {
      const s = JSON.parse(localStorage.getItem('hardlist_quiz_svar'));
      return s && s.datum === svenskIdag() ? s : null;
    } catch(e){ return null; }
  }

  /* Dagens låt: utan konto minns webbläsaren dagens svar, och då visar
     kortet hur det gick. Sidan frågar inte servern, eftersom första frågan
     för dygnet låser vilken låt som gäller. */
  function ritaLat(){
    let s = null;
    try { s = JSON.parse(localStorage.getItem('hardlist_dagens_lat')); } catch(e){}
    if (!s || s.datum !== svenskIdag() || !s.facit) return;
    const f = s.facit;
    const sek = n => String(n).replace('.', ',') + (n === 1 ? ' sekund' : ' sekunder');
    $('latText').textContent = (f.ratt && f.sekunder ? 'Rätt på ' + sek(f.sekunder) + ' idag.' : 'Inte den här gången.') + ' Ny låt i morgon.';
    $('latLank').textContent = 'Se facit';
  }

  /* Hela plattan är länken, så det är bara länktexten längst ned som byts. */
  function satKnapp(text){
    $('fragaLank').textContent = text;
  }

  async function ritaFraga(K){
    if (!K || !K.inloggad()){
      if (lokaltSvarIdag()){
        $('fragaText').textContent = 'Du har svarat idag. Ny fråga i morgon.';
        satKnapp('Se facit');
      }
      return;
    }
    let d;
    try { d = await K.rpc('quiz_dagens', { p_starta: false }); }
    catch(e){ return; }
    if (!d || d.fel) return;

    if (d.krav === 'visningsnamn'){
      $('fragaText').textContent = 'Välj ett visningsnamn för att svara och samla poäng.';
      satKnapp('Välj namn');
      $('fragaKnapp').addEventListener('click', e => { e.preventDefault(); K.valjNamn(); });
      return;
    }

    const k = d.konto;
    if (k && typeof k.svit === 'number'){
      /* Flamman slår upp i rorelse.js när sviten växt sedan förra gången. */
      $('fragaSvit').innerHTML = (k.svit >= 2 ? FLAMMA : '') + 'Svit ' + k.svit + (k.svit === 1 ? ' dag' : ' dagar');
      $('fragaSvit').dataset.svitNyckel = 'fraga';
      $('fragaSvit').dataset.svit = k.svit;
      $('fragaSvit').hidden = false;
    }
    if (k && k.rang){
      $('fragaNiva').textContent = k.rang;
      $('fragaNiva').hidden = false;
      window.hardlistRorelse && hardlistRorelse.rang(k.rang);
    }

    if (d.svar){
      const s = d.svar;
      $('fragaText').textContent =
        s.ratt ? 'Rätt idag, +' + s.plus + ' poäng. Ny fråga i morgon.'
        : s.tid_ute ? 'Tiden gick ut idag. Ny fråga i morgon.'
        : 'Fel idag. Ny fråga i morgon.';
      satKnapp('Se facit');
    } else if (d.startad){
      $('fragaText').textContent = 'Du har öppnat frågan och klockan går.';
      satKnapp('Till frågan');
    } else {
      $('fragaText').textContent = 'Klockan startar när du öppnar frågan. Du har 30 sekunder på dig.';
    }
  }

  const FLAMMA = '<span class="svit-flamma" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z"/></svg></span>';

  window.hardlistDagens = { lat: ritaLat, fraga: ritaFraga };
})();
