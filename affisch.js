/* Månadens topplista som en affisch, 1080 x 1920, att dela i en story.

   Laddas först när någon trycker på Gör en affisch (topplista/index.html).
   Bilden ritas i webbläsaren, så inget skickas någonstans förrän man själv
   delar den. Namnen är de som redan syns på topplistan. Dansaren är den som
   dansar i hallen just då. */
(function(){
  const B = 1080, H = 1920, KANT = 72, BRED = B - 2 * KANT;
  /* Canvas tar bara bredden som ord, inte som procent. */
  const SNITT = ['extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded', 'extra-expanded'];
  const farg = namn => getComputedStyle(document.documentElement).getPropertyValue(namn).trim();
  const tal = n => Number(n || 0).toLocaleString('sv-SE', { maximumFractionDigits: 1 });
  const PLATS = { 1: '#E3BC62', 2: '#C6CFD0', 3: '#CB8F60' };

  function hamtaBild(src, kors){
    return new Promise(ok => {
      const i = new Image();
      if (kors) i.crossOrigin = 'anonymous';
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = src;
    });
  }
  const typ = (c, snitt, storlek) => { c.font = '900 ' + snitt + ' ' + storlek + 'px Anybody, sans-serif'; };

  /* Det snitt som fyller bredden bäst utan att bli högre än tak. */
  function passa(c, text, bredd, tak){
    let bast = null;
    for (const s of SNITT){
      typ(c, s, 100);
      const w = c.measureText(text).width, storlek = Math.min(tak, bredd / w * 100), fyller = storlek * w / 100;
      if (!bast || storlek > bast.storlek + .5 || (Math.abs(storlek - bast.storlek) <= .5 && fyller > bast.fyller)) bast = { s, storlek, fyller };
    }
    return bast;
  }

  /* Samma ringar av plattor som i hallen, men stilla. */
  function ringar(c, x, y){
    c.fillStyle = farg('--gran'); c.fillRect(0, 0, B, H);
    const ton = [farg('--mossa'), '#263D33', '#22362E'];
    const matt = [[215, 330, 14], [344, 520, 20], [536, 780, 26], [798, 1120, 34], [1140, 1600, 42]];
    matt.forEach(([in_, ut, antal], r) => {
      for (let i = 0; i < antal; i++){
        const v = Math.PI * 2 / antal, lucka = 7 / ut, a = i * v + r * .19;
        c.beginPath();
        c.arc(x, y, ut, a + lucka, a + v - lucka);
        c.arc(x, y, in_, a + v - lucka * ut / in_, a + lucka * ut / in_, true);
        c.closePath();
        c.fillStyle = ton[(i * 7 + r * 5) % 3];
        c.fill();
      }
    });
    c.beginPath(); c.arc(x, y, 200, 0, Math.PI * 2); c.fillStyle = farg('--mossa-2'); c.fill();
  }

  function publik(c, bild, ton, topp, hojd, flytt){
    if (!bild) return;
    const w = Math.round(hojd * 2340 / 391), t = document.createElement('canvas');
    t.width = B; t.height = Math.round(hojd);
    const k = t.getContext('2d');
    for (let x = -flytt; x < B; x += w) k.drawImage(bild, x, 0, w, hojd);
    k.globalCompositeOperation = 'source-in';
    k.fillStyle = ton; k.fillRect(0, 0, B, hojd);
    c.drawImage(t, 0, topp);
  }

  /* Dansaren kopieras ur tavlan i hallen. Har den inte ritats än blir
     affischen utan, hellre det än att vänta. */
  function dansare(c, mitt, golv, hojd){
    const d = document.querySelector('.sidhuvud .dans');
    if (!d || !d.width || !d.height) return;
    try {
      const w = hojd * d.width / d.height;
      c.imageSmoothingQuality = 'high';
      c.drawImage(d, mitt - w / 2, golv - hojd, w, hojd);
    } catch(e){}
  }

  function namnet(c, r, x, y, bredd, tak, min){
    const p = passa(c, r.namn, bredd - (min ? 36 : 0), tak);
    typ(c, p.s, p.storlek);
    const bas = y + p.storlek * .86;
    if (min){
      c.fillStyle = farg('--ljus');
      c.fillRect(x, y - p.storlek * .02, p.fyller + 36, p.storlek * 1.14);
    }
    c.fillStyle = min ? farg('--mork') : r.ledig ? farg('--text-3') : farg('--ljus');
    c.fillText(r.namn, x + (min ? 18 : 0), bas);
    const steg = Math.max(56, tak * .42), rad = y + p.storlek * 1.14 + 22 + steg * .74;
    typ(c, 'semi-expanded', steg);
    c.fillStyle = PLATS[r.plats] || farg('--ljus');
    c.fillText(r.plats, x, rad);
    const lang = c.measureText(r.plats).width + 20;
    c.fillStyle = farg('--text-2');
    c.font = '600 ' + Math.max(32, steg * .5) + 'px Archivo, sans-serif';
    c.fillText(r.ledig ? 'Ett rätt svar räcker' : tal(r.poang) + ' poäng', x + lang, rad - steg * .1);
    return rad + 46;
  }

  async function rita(t){
    const lista = t.manad.lista, jag = t.manad.jag;
    const datum = new Date((t.manad_datum || new Date().toISOString().slice(0, 10)) + 'T12:00:00Z');
    const m = datum.toLocaleDateString('sv-SE', { month: 'long', timeZone: 'Europe/Stockholm' });
    const [bak, fram] = await Promise.all([hamtaBild('/bilder/publik-bak.svg'), hamtaBild('/bilder/publik-fram.svg'),
      document.fonts.load('900 100px Anybody'), document.fonts.load('600 40px Archivo')]);
    const duk = document.createElement('canvas'); duk.width = B; duk.height = H;
    const c = duk.getContext('2d');
    c.textBaseline = 'alphabetic';
    ringar(c, 540, 1390);

    typ(c, 'expanded', 44);
    c.fillStyle = farg('--ljus'); c.fillText('HARD', KANT, 176);
    const x = KANT + c.measureText('HARD').width;
    c.fillStyle = farg('--mint'); c.fillText('LIST', x, 176);

    const rubrik = ['Topplistan', 'i ' + m];
    let y = 222;
    for (const rad of rubrik){
      const p = passa(c, rad, 640, 92);
      typ(c, p.s, p.storlek); c.fillStyle = farg('--eld-ljus');
      c.fillText(rad, KANT, y + p.storlek * .86); y += p.storlek * 1.02;
    }
    y += 50;

    const arJag = r => !!(jag && r.namn === jag.namn);
    const stora = lista.slice(0, 3);
    if (stora.length < 3) stora.push({ plats: lista.length + 1, namn: 'Ledig', ledig: true });
    /* Som på sidan: alla på första plats får egen rad, sedan två i bredd. */
    const ettor = stora.filter(r => r.plats === 1), resten = stora.filter(r => r.plats !== 1);
    ettor.forEach(r => { y = namnet(c, r, KANT, y, BRED, ettor.length > 1 ? 132 : 190, arJag(r)); });
    if (resten.length === 1) y = namnet(c, resten[0], KANT, y, BRED, 100, arJag(resten[0]));
    else if (resten.length) y = Math.max(...resten.map((r, i) => namnet(c, r, KANT + i * (BRED / 2 + 20), y, BRED / 2 - 20, 92, arJag(r))));

    /* Plats fyra till tio på löpande rader, och din egen sist om du ligger
       längre ner. */
    const fler = lista.slice(3, 10);
    if (jag && !lista.slice(0, 10).some(arJag)) fler.push(jag);
    let fx = KANT; y += 26;
    for (const r of fler){
      typ(c, 'condensed', 44);
      const nr = r.plats + '  ', w1 = c.measureText(nr).width, w2 = c.measureText(r.namn).width;
      if (fx > KANT && fx + w1 + w2 > B - KANT){ fx = KANT; y += 66; }
      c.fillStyle = farg('--text-2'); c.fillText(nr, fx, y);
      if (arJag(r)){ c.fillStyle = farg('--ljus'); c.fillRect(fx + w1 - 10, y - 42, w2 + 20, 56); c.fillStyle = farg('--mork'); }
      else c.fillStyle = farg('--ljus');
      c.fillText(r.namn, fx + w1, y);
      fx += w1 + w2 + 44;
    }

    /* Dansaren får platsen som blir över mellan namnen och publiken. */
    publik(c, bak, farg('--mossa'), 1560, 190, 300);
    dansare(c, 540, 1722, Math.min(640, (1722 - y) * 1.06));
    publik(c, fram, farg('--mork'), 1668, 150, 900);
    c.fillStyle = farg('--mork'); c.fillRect(0, 1780, B, H - 1780);
    typ(c, 'expanded', 54);
    c.fillStyle = farg('--mint');
    c.fillText('hardlist.se', KANT, 1846);
    c.font = '600 34px Archivo, sans-serif'; c.fillStyle = farg('--ljus'); c.textAlign = 'right';
    c.fillText('Ny fråga och ny låt varje dag', B - KANT, 1842);
    return new Promise((ok, fel) => duk.toBlob(b => b ? ok({ blob: b, namn: 'hardlist-topplistan-' + m + '.png', manad: m }) : fel(new Error('bilden')), 'image/png'));
  }

  window.hardlistAffisch = { rita };
})();
