/* Dansarna: riktiga människor, inspelade med motion capture, ritade som
   platta siluetter i träningsoverall.

   Rörelserna ligger i dans.json, som byggs av scripts/bygg-dans.mjs ur
   Carnegie Mellons fria databas. Här räknas varje ruta fram ur dem och ritas
   på en canvas. Kroppen är tredimensionell, så samma dansare kan ses från
   vilket håll som helst och vrider sig när man rullar.

     <canvas data-dans="hakk" data-bpm="190"></canvas>

   data-dans    klippet: hakk, spark, steg, marsch, hopp, twist, enben, vagg
   data-bpm     takten, annars 150
   data-vinkel  riktningen i grader, 0 är rakt mot en. Flera dansare: en var.
   data-farg    dansarens färg, en variabel i stil.css, annars --text
   data-eko     antal spår efter dansaren, som en fotografi tagen med blixt
   data-antal   antal dansare i bredd
   data-tat     publik i stället: meter mellan varje, så många som får plats
   data-ned     meter under tavlans kant, så att bara överkroppen syns
   data-platt   en enda färg, som en siluett
   data-rad     lägena i en loop bredvid varandra, som en filmremsa
   data-vrid    grader som dansaren vrids medan man rullar förbi
   data-huvud   keps, hatt, svans eller kal

   Fyra saker gäller alltid:
   - En canvas som inte syns ritas inte.
   - Med prefers-reduced-motion står alla still i en bra pose.
   - Knappen Pausa dansen i toppen stoppar alla, och valet sparas i
     webbläsaren. Det som rör sig av sig självt längre än fem sekunder ska gå
     att stoppa.
   - Dansarna är dekoration och läses aldrig upp av skärmläsare.

   Allt ligger i en funktion och bara window.hardlistDans blir globalt,
   eftersom rader.js och sidornas skript delar namnrymd. */
(function(){
  const VERSION = '2026-12-22c';
  const NYCKEL = 'hardlist_dans';
  const fraga = q => { try { return matchMedia(q).matches; } catch(e){ return false; } };
  const RO = fraga('(prefers-reduced-motion: reduce)');
  let pausad = false;
  try { pausad = localStorage.getItem(NYCKEL) === 'av'; } catch(e){}

  let data = null;
  const alla = new Set();

  /* ---------- Rörelserna ---------- */

  function packaUpp(j){
    const ut = {};
    for (const namn in j.klipp){
      const k = j.klipp[namn], s = atob(k.d), b = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
      const heltal = new Int16Array(b.buffer), v = new Float32Array(heltal.length);
      for (let i = 0; i < v.length; i++) v[i] = heltal[i] / j.skala;
      ut[namn] = { n: k.n, slag: k.slag, v };
    }
    return ut;
  }

  /* Läget vid en tidpunkt i loopen, 0 till 1. Kurvan går mjukt genom fyra
     rutor (Catmull-Rom), annars syns det att filen bara har 24 per sekund. */
  const lage = new Float32Array(60);
  function pose(k, fas){
    const x = ((fas % 1) + 1) % 1 * k.n, i = Math.floor(x), t = x - i, t2 = t * t, t3 = t2 * t;
    const a = ((i - 1 + k.n) % k.n) * 60, b = (i % k.n) * 60, c = ((i + 1) % k.n) * 60, d = ((i + 2) % k.n) * 60;
    const wa = -.5 * t3 + t2 - .5 * t, wb = 1.5 * t3 - 2.5 * t2 + 1, wc = -1.5 * t3 + 2 * t2 + .5 * t, wd = .5 * t3 - .5 * t2;
    for (let q = 0; q < 60; q++) lage[q] = k.v[a + q] * wa + k.v[b + q] * wb + k.v[c + q] * wc + k.v[d + q] * wd;
    return lage;
  }

  /* ---------- Kroppen ---------- */

  /* Punkterna: 0 höft, 1 bröst, 2 nacke, 3 hjässa, 4-7 vänster arm (axel,
     armbåge, hand, fingrar), 8-11 höger arm, 12-15 vänster ben (höft, knä,
     fot, tå), 16-19 höger ben. */
  const X = new Float32Array(20), Y = new Float32Array(20), Z = new Float32Array(20);

  /* En lem som smalnar av: två cirklar och tangenterna mellan dem. */
  function lem(c, x1, y1, r1, x2, y2, r2){
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
    if (d <= Math.abs(r1 - r2) + 1e-4){ const s = r1 > r2; c.moveTo((s ? x1 + r1 : x2 + r2), s ? y1 : y2); c.arc(s ? x1 : x2, s ? y1 : y2, Math.max(r1, r2), 0, 6.2832); return; }
    const v = Math.atan2(dy, dx), k = Math.acos((r1 - r2) / d);
    c.moveTo(x1 + r1 * Math.cos(v + k), y1 + r1 * Math.sin(v + k));
    c.arc(x1, y1, r1, v + k, v - k + 6.2832);
    c.arc(x2, y2, r2, v - k, v + k);
    c.closePath();
  }

  /* Bara lemmens två långsidor, från en bit ut och till änden. */
  function sidor(c, x1, y1, r1, x2, y2, r2, t){
    const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
    if (d <= Math.abs(r1 - r2) + 1e-4) return;
    const v = Math.atan2(dy, dx), k = Math.acos((r1 - r2) / d), xa = x1 + dx * t, ya = y1 + dy * t, ra = r1 + (r2 - r1) * t;
    [k, -k].forEach(w => { c.moveTo(xa + ra * Math.cos(v + w), ya + ra * Math.sin(v + w)); c.lineTo(x2 + r2 * Math.cos(v + w), y2 + r2 * Math.sin(v + w)); });
  }

  /* Ritar en person med fötterna i (px, py). m är pixlar per meter. */
  function person(c, k, fas, px, py, m, grader, o){
    const p = pose(k, fas), v = grader * Math.PI / 180, cv = Math.cos(v), sv = Math.sin(v);
    for (let i = 0; i < 20; i++){
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      X[i] = px + (x * cv + z * sv) * m;
      Z[i] = z * cv - x * sv;
      /* Kameran står lite över golvet, så att den bakre foten hamnar högre. */
      Y[i] = py - (y * .985 - Z[i] * .1) * m;
    }
    const delar = [];
    /* Lemmar ritas i två led. Kanten börjar en bit ut från leden, annars ser
       höfter och axlar ut som kulleder på en docka. */
    const lemmar = (a, b, e, ra, rb, re, sida, lyft) => delar.push({
      z: (Z[a] + Z[b] + Z[e]) / 3 + lyft, sida, rand: [a, b, e],
      kant(){ sidor(c, X[a], Y[a], ra * m, X[b], Y[b], rb * m, .34); lem(c, X[b], Y[b], rb * m, X[e], Y[e], re * m); },
      rita(){ lem(c, X[a], Y[a], ra * m, X[b], Y[b], rb * m); lem(c, X[b], Y[b], rb * m, X[e], Y[e], re * m); }
    });
    const ben = (h, sida) => {
      const fo = h + 2, ta = h + 3;
      lemmar(h, h + 1, fo, .1, .083, .068, sida, 0);
      /* Skon: en tjock sula och en rund tå. */
      delar.push({ z: (Z[fo] + Z[ta]) / 2 + .02, farg: o.sko, rita(){
        lem(c, X[fo] - (X[ta] - X[fo]) * .16, Y[fo] + .01 * m, .058 * m, X[ta], Y[ta] - .02 * m, .05 * m);
      } });
    };
    const arm = (a, sida) => {
      const ha = a + 2, fi = a + 3;
      lemmar(a, a + 1, ha, .076, .064, .05, sida, .03);
      delar.push({ z: Z[ha] + .04, farg: o.hud, rita(){
        lem(c, X[ha], Y[ha], .043 * m, X[ha] + (X[fi] - X[ha]) * .55, Y[ha] + (Y[fi] - Y[ha]) * .55, .047 * m);
      } });
    };
    ben(12, 1); ben(16, -1); arm(4, 1); arm(8, -1);
    /* Jackan: rak från axlarna ner över höfterna. */
    delar.push({ z: (Z[0] + Z[1]) / 2, rita(){
      const hy = .03 * m;
      lem(c, X[4], Y[4], .074 * m, X[12], Y[12] - hy, .104 * m);
      lem(c, X[8], Y[8], .074 * m, X[16], Y[16] - hy, .104 * m);
      lem(c, X[4], Y[4], .074 * m, X[8], Y[8], .074 * m);
      lem(c, X[12], Y[12] - hy, .104 * m, X[16], Y[16] - hy, .104 * m);
      lem(c, X[1], Y[1], .14 * m, X[0], Y[0], .125 * m);
      lem(c, X[4], Y[4], .07 * m, X[1], Y[1], .13 * m);
      lem(c, X[8], Y[8], .07 * m, X[1], Y[1], .13 * m);
    } });
    const nx = X[2], ny = Y[2], lx = X[3] - nx, ly = Y[3] - ny, ll = Math.hypot(lx, ly) || 1;
    const ux = lx / ll, uy = ly / ll, mx = nx + lx * .74, my = ny + ly * .74;
    /* Vart ansiktet pekar: tvärs mot axlarna. */
    const ax = p[12] - p[24], az = p[14] - p[26], al = Math.hypot(ax, az) || 1;
    const fx = -az / al, fz = ax / al, sidled = fx * cv + fz * sv, mot = fz * cv - fx * sv;
    delar.push({ z: Z[3] + .02, farg: o.hud, rita(){
      lem(c, nx, ny, .05 * m, mx, my, .055 * m);
      lem(c, mx - ux * .035 * m + sidled * .022 * m, my - uy * .035 * m, .078 * m, mx + ux * .03 * m, my + uy * .03 * m, .098 * m);
    } });
    /* Det på huvudet sitter på övre halvan, så att ansiktet syns under. */
    const topp = (upp, radie) => {
      const v0 = Math.atan2(uy, ux), bx = mx + ux * upp * m, by = my + uy * upp * m;
      c.moveTo(bx + Math.cos(v0 - 1.571) * radie * m, by + Math.sin(v0 - 1.571) * radie * m);
      c.arc(bx, by, radie * m, v0 - 1.571, v0 + 1.571); c.closePath();
      return [bx, by];
    };
    const har = { z: Z[3] + .06 };
    if (o.huvud === 'keps') Object.assign(har, { farg: o.sko, rita(){
      const [bx, by] = topp(.006, .112);
      /* Skärmen: åt sidan i profil, som en båge rakt framifrån. */
      if (mot > -.35) lem(c, bx + sidled * .06 * m - uy * .05 * mot * m, by + ux * .05 * mot * m + .006 * m, .022 * m, bx + sidled * .2 * m + uy * .05 * mot * m, by - ux * .05 * mot * m + .03 * m, .02 * m);
    } });
    else if (o.huvud === 'hatt') Object.assign(har, { farg: o.sko, rita(){
      const bx = mx + ux * .012 * m, by = my + uy * .012 * m, px2 = -uy, py2 = ux;
      const h = (u, t) => [bx + ux * u * m + px2 * t * m, by + uy * u * m + py2 * t * m];
      c.moveTo(...h(0, -.115)); c.lineTo(...h(.115, -.088)); c.lineTo(...h(.115, .088)); c.lineTo(...h(0, .115)); c.closePath();
      lem(c, ...h(-.012, -.135), .021 * m, ...h(-.012, .135), .021 * m);
    } });
    else if (o.huvud === 'svans') Object.assign(har, { farg: o.har, rita(){
      const [bx, by] = topp(.012, .108);
      /* Tofsen släpar efter huvudet, eftersom den räknas från bröstet. */
      const sx = bx - sidled * .1 * m + ux * .05 * m, sy = by + uy * .05 * m;
      lem(c, sx, sy, .036 * m, sx - sidled * .13 * m + (X[1] - bx) * .12, sy + .2 * m, .022 * m);
    } });
    if (har.rita) delar.push(har);

    c.lineJoin = 'round'; c.lineCap = 'butt';
    if (o.platt){
      c.fillStyle = o.farg; c.beginPath(); delar.forEach(d => d.rita()); c.fill('nonzero');
      return;
    }
    /* Bakifrån och fram. Varje del skärs ut med en kant i fältets färg, som
       bryggorna i en schablon, annars flyter armar och kropp ihop. */
    delar.sort((a, b) => a.z - b.z);
    const kant = Math.max(1.4, .021 * m);
    delar.forEach(d => {
      c.beginPath(); (d.kant || d.rita)();
      c.lineWidth = kant * 2; c.strokeStyle = o.bak; c.stroke();
      c.beginPath(); d.rita();
      c.fillStyle = d.farg || o.farg;
      c.fill('nonzero');
      /* Revären på overallen. Den sitter på utsidan och syns bara därifrån. */
      if (d.rand && m > 40 && d.sida * sv < .55){
        const [a, b, e] = d.rand, ut = d.sida * cv * .042 * m;
        c.beginPath(); c.moveTo(X[a] + ut, Y[a]); c.lineTo(X[b] + ut, Y[b]); c.lineTo(X[e] + ut * .8, Y[e] - .02 * m);
        c.lineWidth = Math.max(1.1, .019 * m); c.strokeStyle = o.rand; c.stroke();
      }
    });
  }

  /* ---------- Tavlorna ---------- */

  const variabel = (el, v) => v.startsWith('--') ? getComputedStyle(el).getPropertyValue(v).trim() || '#000' : v;
  const tolka = f => { const m = /^#([0-9a-f]{6})$/i.exec(f); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  /* Mellantonen räknas ut i stället för att göras genomskinlig, så att spåren
     blir platta tryckfärger och inte lager på lager. */
  function blanda(a, b, t){
    const x = tolka(a), y = tolka(b);
    if (!x || !y) return a;
    return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',') + ')';
  }

  function Tavla(el){
    const d = el.dataset;
    const t = {
      el, c: el.getContext('2d'), syns: false, b: 0, h: 0, farger: null, start: null, forskjut: Number(d.fas) || 0,
      las(){
        this.namn = d.dans.split(',');
        this.bpm = Number(d.bpm) || 150;
        this.vinklar = (d.vinkel || '0').split(',').map(Number);
        this.eko = Number(d.eko) || 0; this.antal = Number(d.antal) || 1; this.rad = Number(d.rad) || 0;
        this.vrid = Number(d.vrid) || 0;
        this.tat = Number(d.tat) || 0; this.ned = Number(d.ned) || 0;
        this.huvud = (d.huvud || 'keps').split(',');
        this.ton = Number(d.ton) || 0;
        this.farger = null;
      },
      matt(){
        const r = el.getBoundingClientRect(), s = Math.min(2, devicePixelRatio || 1);
        if (!r.width || !r.height) return false;
        const b = Math.round(el.clientWidth * s), h = Math.round(el.clientHeight * s);
        if (b !== el.width || h !== el.height){ el.width = b; el.height = h; }
        this.b = b; this.h = h; this.s = s;
        return true;
      },
      hamtaFarger(){
        const f = (d.farg || '--text').split(',').map(x => variabel(el, x));
        const bak = variabel(el, d.bak || '--bg');
        this.farger = f.map(x => ({ farg: x, bak, sko: variabel(el, d.sko || '--dans-sko'), har: variabel(el, d.har || '--dans-har'), rand: variabel(el, d.rand || '--dans-rand') }));
        this.bak = bak;
        /* Dansarna har olika hud, i tryckets tre toner. */
        this.hud = (d.hud || '--dans-hud,--dans-hud-2,--dans-hud-3').split(',').map(x => variabel(el, x));
      },
      rita(nu){
        if (!data || !this.b) return;
        if (!this.farger) this.hamtaFarger();
        const c = this.c, b = this.b, h = this.h;
        c.clearRect(0, 0, b, h);
        /* Två meter i höjd: plats för händerna i luften och ett hopp. */
        const m = h / (Number(d.hojd) || 2.25), golv = h - .06 * m + this.ned * m;
        let vrid = 0;
        if (this.vrid && !RO){
          const r = el.getBoundingClientRect(), y = (r.top + r.height / 2) / innerHeight - .5;
          vrid = Math.max(-1, Math.min(1, y * 1.4)) * this.vrid;
        }
        const sek = nu / 1000;
        const fas = k => sek * this.bpm / 60 / k.slag + this.forskjut;
        if (this.rad){
          /* På en smal skärm visas färre lägen, annars står de i varandra. */
          const antal = Math.min(this.rad, Math.max(3, Math.floor(b / (m * .72))));
          const k = data[this.namn[0]], f = this.farger[0], bred = b / antal;
          const bas = this.rullad == null ? fas(k) : this.rullad;
          for (let i = 0; i < antal; i++)
            person(c, k, bas + i / antal, bred * (i + .5), golv, m, this.vinklar[0] + vrid, Object.assign({ huvud: this.huvud[0], hud: this.hud[this.ton % this.hud.length] }, this.farger[i % this.farger.length] || f));
          return;
        }
        /* En publik: så många som får plats, lika tätt på mobil och dator. */
        const antal = this.tat ? Math.ceil(b / (this.tat * m)) + 1 : this.antal;
        const bred = b / (this.tat ? antal - 1 : antal), skjut = this.tat ? 0 : .5;
        for (let i = 0; i < antal; i++){
          const k = data[this.namn[i % this.namn.length]], f = this.farger[i % this.farger.length], v = this.vinklar[i % this.vinklar.length] + vrid;
          const x = this.eko ? Math.min(b - .62 * m, bred * (i + skjut + (Number(d.at) || 0))) : bred * (i + skjut), fa = fas(k) + i * (Number(d.efter) || 0);
          for (let e = this.eko; e > 0; e--)
            person(c, k, fa - e * (Number(d.steg) || .07), x - e * m * (Number(d.glid) || .34), golv, m, v,
              { platt: 1, farg: blanda(variabel(el, d.ekofarg || '--dans-eko'), this.bak, (e - 1) / this.eko), huvud: this.huvud[i % this.huvud.length] });
          person(c, k, fa, x, golv, m, v, Object.assign({ platt: 'platt' in d, huvud: this.huvud[i % this.huvud.length], hud: this.hud[(this.ton + i) % this.hud.length] }, f));
        }
      }
    };
    t.las();
    return t;
  }

  /* ---------- Klockan ---------- */

  const gar = () => !RO && !pausad && !document.hidden;
  let ram = 0, tid = 0, sist = 0;
  function varv(nu){
    ram = 0;
    /* Tiden står still medan ingen dansar, så att alla fortsätter där de var. */
    if (sist) tid += Math.min(100, nu - sist);
    sist = nu;
    let nagon = false;
    alla.forEach(t => { if (t.syns){ nagon = true; t.rita(tid); } });
    if (nagon && gar()) ram = requestAnimationFrame(varv); else sist = 0;
  }
  function starta(){ if (!ram && data && gar()) ram = requestAnimationFrame(varv); }
  /* En bra pose för den som inte vill ha rörelse: mitt i ett steg. */
  function stillbild(t){ if (data && t.matt()) t.rita(tid || Number(t.el.dataset.pose) || 620); }

  const oga = 'IntersectionObserver' in window ? new IntersectionObserver(l => l.forEach(e => {
    const t = e.target.hardlistTavla;
    if (!t) return;
    t.syns = e.isIntersecting;
    if (t.syns){ t.farger = null; stillbild(t); starta(); }
  }), { rootMargin: '80px 0px' }) : null;
  const matt = 'ResizeObserver' in window ? new ResizeObserver(l => l.forEach(e => {
    const t = e.target.hardlistTavla;
    if (t){ t.farger = null; stillbild(t); }
  })) : null;

  let hamtning = null;
  function hamta(){
    if (!hamtning) hamtning = fetch('/dans.json?v=' + VERSION).then(r => r.ok ? r.json() : Promise.reject(new Error(r.status))).then(j => {
      data = packaUpp(j);
      document.documentElement.classList.add('dansar');
      alla.forEach(stillbild);
      starta();
    }).catch(() => { /* Dansarna är dekoration. Utan dem fungerar sidan som vanligt. */ });
    return hamtning;
  }

  function satt(rot){
    (rot || document).querySelectorAll('canvas[data-dans]').forEach(el => {
      if (el.hardlistTavla) return;
      el.setAttribute('aria-hidden', 'true');
      const t = el.hardlistTavla = Tavla(el);
      alla.add(t);
      /* Finns rörelserna redan ritas första rutan direkt, så att riggen inte
         blinkar när den ritas om efter ett tryck. */
      stillbild(t);
      if (oga) oga.observe(el); else t.syns = true;
      if (matt) matt.observe(el);
      hamta();
    });
    visaKnapp();
    /* Tavlor som försvunnit ur sidan, som när riggen ritas om. */
    alla.forEach(t => { if (!t.el.isConnected){ alla.delete(t); if (oga) oga.unobserve(t.el); if (matt) matt.unobserve(t.el); } });
  }
  /* Ny färg eller nytt klipp på en tavla som redan finns. */
  function byt(el, nytt){
    Object.assign(el.dataset, nytt || {});
    const t = el.hardlistTavla;
    if (t){ t.las(); if (!gar()) stillbild(t); }
  }

  /* ---------- Knappen ---------- */

  /* Knappen läggs i toppen av varje sida med dansare. Den ligger här och
     inte i menyns markup, som är lika på alla sidor. */
  function visaKnapp(){
    if (RO || !alla.size) return;
    let k = document.querySelector('.danspaus');
    if (!k){
      const plats = document.getElementById('konto-knapp');
      if (!plats) return;
      k = document.createElement('button');
      k.type = 'button';
      k.className = 'danspaus';
      k.dataset.danspaus = '';
      plats.before(k);
    }
    const text = pausad ? 'Starta dansen' : 'Pausa dansen';
    k.setAttribute('aria-label', text);
    k.title = text;
    k.innerHTML = pausad
      ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 2v16l14-8z"/></svg>'
      : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 2h5v16H3zM12 2h5v16h-5z"/></svg>';
  }
  document.addEventListener('click', e => {
    if (!(e.target instanceof Element) || !e.target.closest('[data-danspaus]')) return;
    pausad = !pausad;
    try { localStorage.setItem(NYCKEL, pausad ? 'av' : 'pa'); } catch(e2){}
    visaKnapp();
    starta();
  });
  document.addEventListener('visibilitychange', () => { sist = 0; starta(); });

  window.hardlistDans = { satt, byt, get still(){ return !gar(); } };
  document.addEventListener('DOMContentLoaded', () => satt());
})();
