# CLAUDE.md — arbetsregler för HARDLIST

Läs hela den här filen innan du ändrar något. Reglerna nedan kommer ur konkreta
misstag som redan kostat tid, inte ur allmänna principer.

**Språk:** all kod, alla kommentarer, alla commit-meddelanden och all text på
sajten skrivs på svenska. Kommentarer förklarar *varför*, aldrig vad koden gör.

**Ägare:** Jonathan H (Jonte). Sajten ligger på hardlist.se, repot är
`ogmystiq/hardlist`, publicerad med GitHub Pages från `main`.

---

## Vad sajten är

En automatiserad sida för hardstyle-scenen i Norden. Nya släpp hämtas dagligen
från Spotify, kalendern listar rave i Norden och Europa, och det finns guider,
ett anthem-arkiv och ett dagligt quiz.

Bärande idé: **allt utom fyra datafiler ska sköta sig självt.**

Menyn har fem val, och varje sida hör till ett av dem:

| Meny | Sidor |
|---|---|
| Hem | `/` — idag-vyn: dagens fråga, dagens låt, Lär dig hakken, månadens line-up, nytt, snart |
| Releaser | `/releaser/` |
| Event | `/events/` (kalendern och festivalguiderna), `/guider/` (camping) |
| Spel | `/spel/`, `/quiz/`, `/latspel/`, `/fritt-spel/`, `/topplista/`, `/badges/` |
| Scenen | `/scenen/`, `/dansa/`, `/stilar/`, `/nyborjare/`, `/anthems/` |

Konto (`/konto/`, Din profil), den offentliga profilen (`/profil/`), integritet och 404 hör inte till något menyval.

---

## Filstruktur

Rena adresser utan filändelse. Varje sida är en `index.html` i egen mapp.

```
index.html              →  hardlist.se/
releaser/index.html     →  hardlist.se/releaser/
events/index.html       →  hardlist.se/events/
guider/index.html       →  hardlist.se/guider/
spel/index.html         →  hardlist.se/spel/
quiz/index.html         →  hardlist.se/quiz/
fritt-spel/index.html   →  hardlist.se/fritt-spel/     låtspelet, fritt spel
latspel/index.html      →  hardlist.se/latspel/        dagens låt, det gamla låtspelet
scenen/index.html       →  hardlist.se/scenen/
dansa/index.html        →  hardlist.se/dansa/          träna hakken och de andra danserna, se nedan
stilar/index.html       →  hardlist.se/stilar/         stilarna, kickarna och zaag
nyborjare/index.html    →  hardlist.se/nyborjare/
anthems/index.html      →  hardlist.se/anthems/
konto/index.html        →  hardlist.se/konto/          Din profil
profil/index.html       →  hardlist.se/profil/?namn=…  offentlig profil, noindex
badges/index.html       →  hardlist.se/badges/         alla badges
topplista/index.html    →  hardlist.se/topplista/      topplistan, alla spel
integritet/index.html   →  hardlist.se/integritet/
404.html                →  egen felsida
CNAME                   →  RADERA ALDRIG. Utan den slutar domänen fungera.

stil.css                →  all gemensam stil, se nedan
ram.js                  →  statusraden i sidfoten, läser data/status.json
inloggning.js           →  inloggningen, laddas av varje sida
rader.js                →  releaseraden och skivan, delade av startsidan och /releaser/
topplista.js            →  månadens line-up och placeringen efter ett svar, se nedan
affisch.js              →  topplistan som bild att dela, laddas först vid ett tryck
rigg.js                 →  genreriggen, scenen av veckans släpp, se nedan
tema.js                 →  jul- och nyårstemat 2026, slår på och av sig självt, se nedan
scen.js                 →  hallen: rubrikens bokstäver, publiken, plattornas motiv, konfettin
dans.js                 →  allt som rör sig hela tiden: dansarna, scenljuset och elden, se nedan
dans.json               →  dansarnas rörelser, packade tal, aldrig för hand
dansa.json              →  övningarna på /dansa/, samma format, aldrig för hand
kick.js                 →  kicklabbet: spelar och ritar kickarna, se nedan
ljud/kick/*.mp3         →  kickljuden, åtta slag per kick (speedcore sexton), våra egna, aldrig för hand
bilder/publik-*.svg     →  publiken i tre lager, aldrig för hand
bilder/hogtalare.svg    →  högtalaren som scenen under dansarna är byggd av
rorelse.js              →  animationerna som delas: puls, uppräkning, rangfirandet
spel.js                 →  högtalaren och klockan i spelens hallar, se nedan
dagens.js               →  hur det gått idag, på plattorna på startsidan och /spel/
ljud.js                 →  avstängningen av iTunes-ljud och raden om förlyssningen
badges.js, badges.css   →  badgesens utseende, texter och popuper, ritade i designen
profilvy.js             →  profilens delar, delade av /konto/ och /profil/
typsnitt/               →  Anybody och Archivo, ligger här i stället för hos Google Fonts
```

Alla länkar och alla `fetch()` måste vara **absoluta** (`/events/`,
`/data/releases.json`). Relativa sökvägar bryts eftersom sidorna ligger i
undermappar.

Gamla adresser fortsätter fungera: `/#releaser` och `/#kommande` leder till
`/releaser/`, `/#events` till `/events/#kalender`.

---

## Stilen och den gemensamma koden

All gemensam stil ligger i `stil.css`, som varje sida laddar. En sida får
dessutom ha **högst ett** eget `<style>`-block för det som bara finns där.

- **Ändrar du `stil.css`: ändra datumet i `?v=` i alla sidor.** GitHub Pages
  låter webbläsare spara filen i tio minuter, och utan nytt datum kan någon
  få ny markup med gammal stil. Ändras den flera gånger samma dag, lägg till
  en bokstav: `?v=2026-10-08b`.
- **Menyn och sidfoten finns som kopior i varje sida.** De måste vara
  identiska — kontrollskriptet larmar annars. Ändrar du dem, ändra i alla.
- **Skripten som delas har också `?v=`**, utom `ram.js`, `inloggning.js` och
  `ljud.js`. Samma sak gäller dem: ändras filen, byt datumet i alla sidor som
  laddar den.
- **GoatCounters skript laddas i en låst version** (`count.v5.js` med
  `integrity`). Det är det enda skriptet utifrån som varje sida laddar, och
  ändras en enda bokstav i det vägrar webbläsaren köra det. Annars hade den som
  tog sig in hos GoatCounter kunnat läsa besökarnas inloggning. Byt aldrig
  tillbaka till `count.js`. Nya versioner och deras `integrity` står på
  goatcounter.com/help/countjs-versions. En ny sida får samma rad.
- **`rader.js` och sidans eget skript delar namnrymd.** Deklarerar sidan ett
  namn som redan finns i `rader.js` stoppas hela sidans skript. Även det
  larmar kontrollskriptet för.
- **Knappens färg ligger i `.knapp::before`** och färgen som sveper in i
  `::after`. En bakgrund på själva knappen hamnar under dem och syns inte.
- **Genreriggen (`rigg.js`) är sajtens kännetecken:** scenen är en vägg av
  högtalare, en högtalare per släpp, i grupper efter genre, så att veckan går
  att räkna. På den dansar två stycken hakken. Väljer man en genre får hallen
  genrens ljus och dansarna genrens kläder. Den räknar veckans släpp, samma sju dagar som releasesidans "Senaste sju dagarna", och den
  räkningen finns bara där. Ändra den aldrig på en sida för sig. Så länge inget
  kommit idag räknas de sju dagarna före idag, annars försvann hela förra
  fredagen vid midnatt innan den nya fredagens släpp hunnit komma. Går
  hämtningen inte visar riggen felet, aldrig nollor. Test:
  `node scripts/test-rigg.mjs`.
- **Typsnitten ligger i `/typsnitt/`**, så att ingen sidvisning går till
  Google. Licenserna (SIL Open Font License) ligger bredvid.
- **Delningsbilderna i `bilder/dela/` och ikonfilerna i roten ritas i
  designen.** Ändra dem aldrig för hand. Ikonen är loggans H, mörkt på mint med
  raka hörn (på Jontes begäran, december 2026, den gamla var rosa). Mint syns i
  både mörka och ljusa flikar, det gör inte gran. Byts en ikon: byt datumet i
  `?v=` i alla sidor, annars ligger den gamla kvar i webbläsaren. Byts en
  delningsbild: ge den ett nytt namn, annars visar Discord och andra den gamla.
  `hem.png` finns kvar för länkar som redan delats, startsidan använder
  `start.png`. En ny sida får samma head-taggar som
  de andra (titel, description, robots, og-taggarna, ikonlänkarna) och lånar
  en av de befintliga delningsbilderna tills Jonte fått en ny ritad.
  Kontrollskriptet larmar för titel över 60 tecken, description över 160 och
  delningsbild utanför `bilder/dela/`.

Utseendet gjordes om i december 2026, på Jontes uppdrag, och sedan en gång till
samma månad: den första versionen var för ljus och jobbig för ögonen. Nu är
sajten **en mörkgrön hall på natten med eld på scenen**: ringar av plattor som
vrider sig på kicken, två som dansar hakken på en vägg av högtalare och en
stor publik i siluett. Den gamla designfilen (`hardlist-design.md`) gäller inte
längre. Det Jonte sagt, och som gäller:

- Det ska vara skönt för ögonen. Inga stora ljusa eller knallfärgade ytor och
  inga vita blixtar.
- Dansarna ska vara platta 2D-figurer, inte 3D-modeller.
- Hakken ska se riktig ut, med hela kroppen, och aldrig gå för fort.
- Ingen lila, och inget som ser ut som en sida gjord av AI.

- **Färgerna** står som variabler överst i `stil.css`. Gran är hallen på
  natten (`--gran`, `--djup` och `--mork` är samma gröna i tre styrkor), mossa
  är samma gröna i ljus (`--mossa`), mint är det valda och det viktiga
  (`--mint`), eld är lågorna (`--eld`, `--eld-ljus`) och glöd är skenet på väggen
  (`--glod`). Texten är `--ljus`, aldrig rent vit. Eld används aldrig för
  löptext på glöd, kontrasten räcker inte. Där används `--eld-ljus`.
- **Hallen** är sidans första fält och finns i tre ljus, så att menyvalen
  skiljer sig åt. Klassen står på `body`: `.hall-glod` (event, anthems, quiz,
  fritt spel), `.hall-mossa` (releaser, guider, nybörjarguiden, dagens låt,
  integritet) och ingen klass för gran (resten).
- **Fälten.** `.falt-glod`, `.falt-djup` och `.falt-mossa` byter alla färger på
  en gång, och `.fullt` gör fältet lika brett som fönstret. Skriv därför stil
  med betydelserna (`--bg`, `--text`, `--yta`, `--fokus`), aldrig med färgerna,
  så fungerar samma knapp på alla fält. `.pa-mork` ger rankats titlar ljusare
  färger på en mörk platta.
- **Två typsnitt.** Anybody i rubriker, siffror och knappar, Archivo i allt
  man läser. Rubrikerna är breda på dator och smala på mobil. `--tecken` på
  `h1` är radens längd i tecken och bestämmer storleken, så att rubriken
  fyller bredden utan att sticka ut. Ny rubrik: räkna tecknen i den längsta
  raden.
- **Ett enda sätt att visa valt:** knappen är fylld med textfärgen
  (`.chip[aria-pressed="true"]` och `[aria-selected="true"]`). Ovalda knappar
  är fyllda med ytan, aldrig en ram.
- **Stora ytor får genren dov** (40 procent av genrens färg på `--mork`), som
  genrevalet och spelaren i fritt spel och fälten på `/stilar/`. Den rena
  genrefärgen står i det lilla: pricken, spelknappen och etiketten.
- **Raka hörn, inga skuggor, inga övertoningar, inget sken.** Undantagen är
  badges, som har sin egen design, och runda saker som är runda: profilbilden
  och spelknappen.
- Inga etiketter i VERSALER, inget monospace, inga tunna ramar runt allt,
  inga "A · B · C"-rader med mittpunkter och inga pilar i knapptexter.
- Högst en nivå yta: en ruta i en ruta blir rader med luft emellan.
- **Det som avslöjar en AI-gjord sida, och som inte får komma tillbaka:** lila
  och indigo, övertoningar i blått och lila, nästan svart med en neonfärg,
  sken runt allt, glaseffekter, Inter, Geist och Space Grotesk, tre likadana
  rundade kort i rad, piller överallt, små etiketter ovanför varje rubrik och
  samma tona-in-och-glid-upp på varje sektion.
- **Rörelse.** Tre rörelser återkommer: *svepet*, en färg som drar in från
  vänster (menyn, knappar, genreplattor), *kicken*, slag i 150 BPM (publiken,
  rubrikens bokstäver, spelknappen), och *djupet*, fält som rör sig olika fort
  eller lägger sig över varandra när man rullar. *Djupet* finns bara på dator
  (Jontes beslut, december 2026), se nedan. Fyra krav gäller alltid:
  - Innehållet väntar aldrig på en animation. Allt går att läsa inom 400 ms.
  - Inget loopar i onödan. Högtalaren i spelen pumpar bara medan ett klipp
    spelar. Dansarna rör sig så länge de syns på skärmen, och
    det gör scenljuset också. Därför finns pausknappen i toppen. Den stannar
    båda, och valet sparas i webbläsaren.
  - Inget blinkar mer än tre gånger per sekund.
  - Allt står still med `prefers-reduced-motion`. Då ligger plattorna också
    efter varandra i stället för ovanpå varandra.

  **På mobil följer ingen text rullningen, och inget lägger sig över det man
  läser.** En besökare skrev att texten vibrerade när man rullade och att orden
  på `/scenen/` var avhuggna, och Jonte tyckte att det som försvann uppåt gled
  undan för fort. På en iPhone kommer sådana rörelser efter fingret, och
  plattorna hoppade när adressfältet gömdes. Därför:
  - Allt som följer rullningen ligger inuti `@media (hover:hover) and
    (min-width:860px)`, också i sidornas egna `<style>`. Undantaget är
    sågbladet på `/stilar/`, som är en bild utan text.
  - På mobil rör sig rubriker, årtal, datum och staplar en gång i stället, på
    380 ms, när de kommer in nedifrån. Listan är `INTAG` i `scen.js`. Rörelsen
    börjar vid skärmkanten, så att ingen ser saken på plats innan den far in.
  - Orden på `/scenen/` gör så överallt, även på dator.

  **Det som följer rullningen** ligger i `stil.css` med `animation-timeline`
  inuti `@supports`, så att webbläsaren kör det utan skript. Webbläsare som
  inte kan det visar allt på plats från början. Tre saker att veta:
  - Utgångsläget utan animation ska vara det färdiga läget. Göm aldrig något
    som bara rullningen tar fram.
  - `overflow:hidden` på en förälder gör den till det som rullas, och då står
    `view()` still. Använd `overflow:clip`.
  - Animationen får vara slut senast när elementet står mitt i fönstret.

  Bara `transform`, `translate` och `opacity` animeras, så att det går mjukt
  på mobil. Tider och easing står som variabler överst i `stil.css` (`--t-…`,
  `--ease-…`), och takten är 0,4 sekunder per slag (`--takt`). Det som behöver
  skript ligger i `scen.js` och `rorelse.js`. Inget rör sig bakom listor,
  releaserader, spelens svarsfält eller topplistans rader.

  Badges har sina egna regler: tagna extremt sällsynta badges rör sig hela
  tiden, och popupen och firandet för en ny badge får visas när sidan laddas.
- **Dansarna** dansar riktig hakken. Den finns i två varianter,
  vanlig och reverse, och `dans.js` ritar figuren i ren 2D. En dansare är
  `<canvas class="dans" aria-hidden="true" data-dans="hakken" …>`, och vad varje
  `data-` gör står överst i `dans.js`. Att veta:
  - Filmer som använts som förlaga får aldrig läggas i repot. Bara talen i
    `dans.json` finns här.
  - På sidan står ingen källa för dansen. Hakken är en allmän dans (Jontes
    beslut, december 2026).
  - Takten är 150 BPM och aldrig över 155 (`TAK`), också för snabbare stilar.
    Fortare ser onaturligt ut.
  - Dansarens kläder har genrens färg när den står för en genre (`data-genre`),
    annars sajtens egna.
  - Scenen de står på är en `::after` på `.med-dans`, och publiken står framför.
  - Dansarna målas på en egen tråd: `dans.js` startar sig själv som en Web
    Worker, och sidan lägger bara upp de färdiga bilderna. Kan webbläsaren inte
    det målar sidan dem själv. Använd aldrig `clip` på figurerna, på den egna
    tråden blir kanterna hackiga. Formerna målas i lager i stället.
  - **Aldrig en dansare eller scenljus på felsidan.** Det hade gett en falsk
    ledtråd till Påskägget.
- **Danssidan (`/dansa/`)** lär ut hakken, reverse hakken, jumpstyle och
  shuffle. Den har två lägen: ett steg i taget, där dansaren går långsamt till
  läget, står still och går tillbaka, och i takt, i 75 till 150 slag i minuten
  med eller utan kick. Att veta:
  - Stegen och texterna står i sidans HTML, en `<section class="ds-dans">` per
    dans. Skriptet läser dem därifrån. `data-dans`, `data-fran` och `data-till`
    säger vilken rörelse och vilka slag steget visar, `data-fart` spelar hela
    rörelsen långsamt.
  - Hakken och reverse hakken kommer från en riktig dansare. Jumpstyle och
    shuffle är byggda efter hur lärare beskriver och visar stegen. Får vi en
    riktig inspelning av dem byts de mot den.
  - Benen har varsin färg, orange närmast och grönt längst bort (klädseln `T` i
    `dans.js`), och armen har samma färg som benet den går fram med. Texterna
    säger orange och grönt, aldrig höger och vänster, eftersom figuren går att
    spegelvända.
  - `dansa.json` laddas bara där (`data-ovningar` på tavlan), så att ingen annan
    sida blir tyngre.
  - När kicken är på är det ljudets klocka som styr dansaren
    (`hardlistDans.klocka`). Annars glider de isär.
  - Dansaren, texten och knapparna ska få plats på samma skärm på mobil.
  - Inget om den som övar sparas.
- **Scenljuset** är en `<canvas class="scenljus">` som `scen.js` lägger i varje
  hall och `dans.js` ritar med WebGL: ringarna av plattor, strålkastarna och
  lågorna. Mitten, storleken, styrkan och lågorna styrs med `--ljus-…` och
  `--lagor` i `stil.css`. Kan webbläsaren inte WebGL är hallen en platt färg, och
  allt annat fungerar. Där texten står är plattorna dämpade, så att den går
  att läsa. Behåll det.
- **Sidan ska gå mjukt på en gammal telefon.** I december 2026 laggade den hos
  en besökare. Det var varken cache eller minne utan ritandet: ljuset räknade
  om hela hallen för varje punkt och bild, och dansarna målades på samma tråd
  som rullningen. Att veta:
  - Räkna aldrig ut något per bildpunkt i ljuset som går att räkna ut en gång
    per bild.
  - Tar bilderna för lång tid sänker `STEG` i `dans.js` först hur ofta
    ljuset ritas, sedan hur fint, och sist hur ofta dansarna ritas, bara på
    den enheten. Hjälper det inte går den tillbaka till full kvalitet.
  - Kicklabbets ljud är färdiga filer på ungefär 60 kB. En fil hämtas när
    labbet närmar sig skärmen eller vid ett tryck, aldrig när sidan laddas.
  - Låt aldrig en bevakning (`MutationObserver`) ändra det den själv bevakar
    utan att känna igen sin egen ändring. Raden "till rangen" startade om sin
    rörelse flera gånger per bild efter varje rätt svar, och då gick
    rullningen i 8 bilder i sekunden på en långsam telefon (`rorelse.js`).
  - Det som rör sig hela tiden ska vara ett eget element, inte en grupp inne i
    en SVG. En grupp går inte att flytta utan att hela bilden målas om. Därför
    är konen och mitten i högtalaren egna lager (`spel.js`).
  - Det som hämtas får sin plats från början (`.hamtar`, `.hog:empty`,
    `#rigg:empty`), så att det under inte hoppar när det kommer. Ändras höjden
    på kortet i ett spel ska talet i sidans `<style>` följa med.
  - Lägger du till något som rör sig: mät i Chrome med fyra gånger långsammare
    processor (utvecklarverktygen, Performance, CPU) före och efter.
- **Spelen har en enda stor rund knapp**, mitt i hallen, i alla fyra
  (`spel.js`). Där man lyssnar är den en högtalare: ringen är klippen, ett
  streck per klipp, sekunderna står till vänster och poängen till höger, och
  ett tryck spelar. I dagens fråga är den en klocka med trettio streck. Att
  veta:
  - Rätt svar ger dansare, konfetti och eld i hallen, och elden växer med
    antalet rätt i rad. Fel svar ger bara en kort skakning. Vid en omladdning
    står dansarna där utan att något smäller.
  - Efter start, fel svar och Nästa låt spelas nästa klipp av sig självt.
  - Förbindelsen till Apples ljudserver öppnas vid trycket, medan sidan väntar
    på vår server, aldrig innan. Att Apple ser IP-adressen står på
    integritetssidan.
  - Facit står alltid överst under hallen, med Nästa låt direkt efter, och
    sidan rullas upp till hallen.
  - Reglerna är högst två korta meningar före start. Resten ligger längst ner.
  - I fritt spel ska högtalaren, genrerna, svårigheten och Börja spela synas
    ovanför menyn på en mobil från 640 px höjd. Startläget krymper med skärmens
    höjd (`svh`), spelet gör det inte.
  - Plattorna på startsidan och `/spel/` visar samma klocka och högtalare
    (`MOTIV` i `scen.js`), så att man känner igen sig. Ändras det ena ändras
    det andra.
- **Jul- och nyårstemat** (`tema.js`) styrs av svensk tid. Den 24 december står
  en gran mellan dansarna på startsidan, alla dansare har luva och det snöar
  lite i hallarna, men inte på spelen. Från den 25 december räknar startsidan
  ner till 2027, och årtalet är 41 högtalare som tänds en var fjärde timme. Från
  den 1 januari syns inget, bara den som har sidan öppen vid tolvslaget får se
  väggen gå igång. Att veta:
  - Prova med `?tema=jul`, `?tema=nyar` eller `?tema=av` efter adressen.
  - Datumen står överst i filen. Stilen ligger också där, inte i `stil.css`.
  - Luvan och snön ritas av `dans.js`, som läser `data-tema` på `html`.
  - `rigg.js` hämtar granen och skylten, så att de finns kvar när riggen ritas
    om. Ändras `tema.js`: byt datumet i `?v=` i alla sidor.
  - Felsidan laddar aldrig temat.
- **Kicklabbet** (`kick.js`) har fjorton kickar: euphoric, reverse bass, raw,
  PVC, bounce, zaag, piep, mikro, slowtempo, krach, hardcore, terror, speedcore
  och frenchcore. De är våra egna,
  inget är hämtat ur en låt. De spelar åtta slag (speedcore sexton) och tystnar. Ett labb är
  `<div data-kicklabb data-kickar="raw,zaag" data-start="zaag"></div>` och en
  ensam knapp `<button data-spela-kick="raw">`. Att veta:
  - **Uptempo är en genre, aldrig namnet på en kick.** Kicken hette förut Vanlig
    uptempo, och Jonte undrade två gånger hur en genre kan ha ett eget ljud. Nu
    heter den Bounce. I koden och filnamnet står `uptempo` kvar. I ett labb med
    många genrer står varje kick på sin genres rad (`GENRER` i `kick.js`).
  - Jonte har godkänt euphoric, raw, bounce, zaag och piep (december 2026, bounce, zaag
    och piep i de helt nya från den 28 december, och euphoric med kicken ur
    hans hardstyleremix samma dag), efter mycket arbete mot riktiga låtar. Byt dem aldrig utan att han fått höra den nya i en låt, med
    melodi och dropp. Euphoric ska ha ett tungt, runt dunk och ingen ljus kick.
    Bounce, zaag och piep har samma skelett: en smäll med ton på sex gånger
    basen, sedan ett ögonblick med bara ren bas, och så kommer det hårda
    tillbaka. Utan luckan i mitten studsar den inte. Smällens ton ska aldrig
    ligga över ungefär 470 Hz. Inget brus och inget svep runt kicken.
  - Bounce, zaag och piep är byggda för att likna kickarna i ett köpt
    kickpaket, men är våra egna. Paketets filer får användas i Jontes egen
    musik, men aldrig läggas i repot eller på sajten, inte ens ändrade.
  - Reverse bass, slowtempo, krach och mikro byggdes om den 28 december efter
    mätning mot riktiga låtar. Jonte har inte sagt något om dem än. Det
    mätningen visade:
    - *Krach* har bounce-kickens tre delar men grusigare. Den är inte en mörk vägg
      av bas, som vi först trodde.
    - *Slowtempo* börjar med en lång ton utan bas, sedan kommer ren bas och sist
      båda ihop. Tonen spelar melodin.
    - *Reverse bass:* basen slår till tvärt på halva slaget och ligger jämnt. Den
      växer inte.
    - *Mikron* har ett enda kickslag och sedan ett surr i flera slag, med basen
      kvar under. Därför visar vågen fyra slag (`over`).
  - *Hardcore* gjordes om den 30 december. Jonte skickade sex riktiga hardcorekickar
    och bad att den bästa skulle härmas. Nummer två låg närmast riktiga låtar. Hans
    filer får aldrig läggas i repot, licensen är okänd. Vår är byggd av formler.
  - PVC, frenchcore, terror och speedcore gjordes om samma dag och är godkända av Jonte.
    Rör dem inte. PVC:n är byggd efter Blades av Dual Damage: smällen är en enda ren
    ton fyra oktaver över basen i 0,13 sekunder, sedan ett tvärt byte till en nästan
    fyrkantig bas. Två toner i smällen eller brus lät fel. Terror ligger på 215 slag i
    minuten, för att det var så han hörde den, och speedcore tjuter inte längre.
  - **En riktig kick är hårt klippt sist i kedjan.** Vågen är nästan en fyrkant.
    Filtrera aldrig efter klippningen, då blir den mjuk. Härma en riktig kick i
    taget, aldrig snittet av många, det låter inte som någon av dem.
  - Över 200 slag i minuten fylls vågen på två slag och över 360 på fyra, annars
    blinkar den för fort.
  - Namnen under vågen flyttas in av `delarna()` när de annars hade kapats av
    skärmen på mobil. Prova varje kick på 320 px när en text ändras.
  - `vag` i `kick.js` är vågen av andra slaget i filen (mikron: de fyra första),
    uträknad ur ljudet. Byts en fil måste den räknas om, och datumet i `LJUD` bytas.
  - Slowtempo, krach och mikro är grenar av uptempo och har uptempos färg, terror
    och speedcore är hardcore och PVC är raw. De är aldrig egna genrer i kalendern, databasen eller badgesen.
- **Releaserna:** den senaste dagens släpp visas som skivor med stora omslag
  (`skiva` i `rader.js`), högst sex, resten som rader. Omslaget är alltid helt
  och obeskuret och har aldrig något ovanpå sig, det är Spotifys villkor.
  Webbläsaren minns vilka släpp som fanns vid förra besöket
  (`hardlist_releaser_sett`), och de nya får märket Ny. Det står på
  integritetssidan.
- **Dagens rubrik på `/releaser/`** ligger kvar överst bara på dator. På mobil
  täckte den hela dagen just innan nästa började, så att den såg tom ut.
- **Publiken** är tre bilder som används som mask, så att färgen kommer från
  fältet. `--nasta-falt` på `.sidhuvud` är färgen på det som kommer under, så
  att främsta raden går ihop med nästa fält. Bilderna går ihop i sidled.
- Synligt fokus: 3 px ring i fältets textfärg (`--fokus`).

---

## Filer du får redigera för hand

Exakt fyra:

```
data/events.json        kalender och bevakningslista
data/anthems.json       anthem-arkivet
data/kommande.json      kommande släpp, pre-save-länkar
data/installningar.json av och på: ljudet från iTunes och rankat, se nedan
```

### Stänga av ljudet från iTunes

All förlyssning på sajten kommer från iTunes: låtspelet, fredagens låtfråga
och senare fritt spel. Apples villkor tillåter förlyssningar för att
marknadsföra deras butik, inte som underhållning i sig. Vi använder dem ändå,
och om Apple hör av sig ska ljudet kunna stängas av på en minut.

Öppna `data/installningar.json` på GitHub, tryck på pennan och ändra till:

```json
{
  "itunesLjud": false,
  "rankat": false
}
```

Tryck Commit changes. Inom ungefär tio minuter (GitHub Pages cache) visar
låtspelet "Låtspelet är pausat" och fredagens låtfråga "Dagens låtfråga är
pausad". Inget ljud laddas. Sätt tillbaka `true` för att slå på igen.

- **Allt annat än exakt `true` räknas som av** — även ett stavfel eller en
  fil som inte går att läsa. En avstängning ska hålla även när något strular.
- Kör inte bygget efter den här ändringen, det behövs inte.
- En låtfråga som någon redan öppnat när ljudet stängs av kan inte besvaras,
  och servern räknar den då som fel när tiden gått ut.

Vid varje förlyssning står "Förhandslyssning från iTunes" med en länk till
Apple Music, som Apples villkor kräver (`ljud.js`). Före svaret går länken
till Apple Music i allmänhet, efter svaret till låten — annars hade länken
avslöjat svaret. Apples officiella märke ska in bredvid när filen finns.

### Slå på rankat

Rankat är gömt sedan december 2026 (Jontes beslut), eftersom ingen spelade det
och det kräver att flera är inne samtidigt. Koden och databasen är orörda. När
det finns spelare: ändra `"rankat": false` till `"rankat": true` i samma fil.
Då kommer valet i fritt spel, knappen och listan på topplistan och raden i
reglerna tillbaka av sig själva. Allt annat än exakt `true` räknas som av.
Duellanten och Obesegrad går inte att ta medan rankat är gömt. De syns bland
badgesen med texten Kommer senare, som försvinner av sig själv när rankat slås
på.

Quizfrågorna ligger i databasen, inte i repot. Se **Quizet** nedan.

Varje event i `data/events.json` har fältet `genrer`, en lista med något av
`hardstyle`, `raw`, `uptempo`, `hardcore` och `frenchcore`.
Kalendern visar dem som färgprickar och filtrerar på dem. Ett event med tom
lista syns bara när ingen genre är vald, så hellre tom än gissad.

**Regionerna i kalendern.** Fältet `region` är `norden` eller `europa`. Knapparna
Sverige och Nederländerna läser landskoden sist i `city` ("Gävle, SE",
"Rotterdam, NL"), så skriv alltid orten så. Listan visar 24 event och sedan en
knapp för resten.

Fältet `"prenumeration": false` sätts på kvällar och mindre festivaler ute i
Europa. De syns i kalendern på `/events/`, men hamnar inte i `kalender.ics` och
inte i startsidans strukturerade data. Annars får den som prenumererar sextio
holländska klubbkvällar i sin egen telefon. Startsidan visar bara Norden under
"Nästa i Norden".

**Vilka event i Europa som är med:** hård musik ska vara huvudsaken, datumet ska
stå hos arrangören eller i två oberoende källor, och länken går till arrangören
eller den officiella biljettsidan. Inte med: hard techno, blandade festivaler,
kvällar för den som är under 16 och små gratiskvällar. Källor att jämföra:
raveagenda.com och harderstylemap.com. Skiljer sig tiderna åt mellan källorna
skrivs ingen tid ut.

`data/kommande.json` går inte att bygga automatiskt. Spotify har ingen
endpoint för osläppt material — allt skriptet kan hämta är redan utgivet.
Försök inte ersätta filen med ett script eller en workflow; den är och
förblir handskriven.

## Filer du ALDRIG får skriva eller ladda upp

```
data/releases.json      data/artist-ids.json     kalender.ics
releaser.xml            data/streckkoder.json    data/latspel.json
```

De byggs av GitHub Actions. Skriver du en tom eller ofullständig version
raderas serverns riktiga innehåll.

**Det har hänt två gånger.** Första gången försvann hela releaselistan, andra
gången 47 ljudadresser till quizet. Skripten har numera spärrar som vägrar
skriva över större data med mindre, men rör dem inte alls.

Samma sak gäller reservkopiorna i sidorna. Rör dem aldrig för hand, och flytta
aldrig deras markörer — saknas en markör stoppar byggskriptet, och då commitas
inte morgonens releaser:

| Reservkopia | Fylls av |
|---|---|
| `SEED_EVENTS` och JSON-LD (`EVENTS-LD`) i `index.html` | `bygg-metadata.mjs`, ur `data/events.json` |
| `SEED_ANTHEMS` i `anthems/index.html` | `bygg-metadata.mjs`, ur `data/anthems.json` |
| `SEED_LATSPEL` i `latspel/index.html` | ingen — står still tills låtspelet byggs om, se **Låtspelet** |

---

## Spotify — hårda gränser, uppmätta i praktiken

| Sak | Läge |
|---|---|
| Dagskvot i Development Mode | uppdelad i **hinkar**, en per grupp av adresser. När en är tom fungerar de andra. Spotify säger inte hur stora de är. |
| `/artists/{id}/albums` | exakt **100 anrop per dygn**, uppmätt varje dag aug–dec 2026 |
| `/search` | gränsen är okänd, men minst 250 per dygn. Taket är vårt eget, 600 (`HINKAR`). Når vi Spotifys gräns sparas den i `status.json` och gäller i två veckor. |
| Dygnet | räknas från hinkens första anrop, inte från midnatt |
| `tag:new` | album släppta de senaste två veckorna, bara i sökning på `type=album` |
| Artistlista | drygt 400 namn. Alla söks varje morgon. |
| `preview_url` | död sedan nov 2024, returnerar alltid null |
| `popularity` | borttaget feb 2026 |
| `followers` | **borttaget ur söksvaret**. Se nedan. |
| `/artists/{id}/albums` | max `limit=10` sedan feb 2026 |
| Extended Quota Mode | omöjligt, kräver företag och 250 000 användare |
| Premium på kontot | krävs sedan mars 2026 |

**Kryssa aldrig i *tvinga* flera gånger samma dag.** Hela listan går att gå
igenom en gång per dygn. De lätta körningarna gör nästan inga anrop och får gå
hur ofta som helst.

Vid 429: väntetid över tio minuter betyder att hinken är tom, sluta använda den.
Kortare betyder tillfällig broms.

---

## Morgonkörningen: Deezer hittar, Spotify bekräftar

### Så startas den

**Supabase startar körningen 05:07 UTC** (07:07 svensk sommartid, 06:07
vintertid). Ett pg_cron-jobb, `hardlist-releaser`, anropar GitHubs API med
workflow_dispatch på `main` (migrationen `20261007120000_morgonkorning.sql`).
GitHubs eget schema startar i praktiken 3 till 20 timmar för sent och är reserv,
plus tre lätta körningar: vid lunch, på eftermiddagen och strax efter svensk
midnatt, då fredagens släpp kommer.

För att de lätta körningarna ska gå i tid finns ett jobb till i Supabase,
`hardlist-releaser-latt`. Jonte lägger in det i SQL Editor, det finns inte som
migration. Saknas det i `cron.job` är koden:

```sql
select cron.schedule('hardlist-releaser-latt', '10 10,15,23 * * *', 'select morgonkorning.starta_releaser()');
```

Tokenen ligger i Supabase Vault under namnet `github_token`. Den får aldrig
stå i repot, i en migration eller i ett kommando som sparas i historiken.
Det är en finkornig token som bara gäller det här repot, med rättigheten
Actions: läsa och skriva. Går den ut startar ingenting förrän reserven vid
lunch — byt den i Vault, inget annat behöver ändras.

Om morgonen inte startade, kolla i Supabase SQL Editor:

```sql
select status, return_message, start_time from cron.job_run_details
  order by start_time desc limit 5;
select status_code, content, created from net._http_response
  order by created desc limit 5;
```

204 betyder att GitHub tog emot starten.

### Vad varje start gör

`scripts/korschema.mjs` läser `data/status.json` från `main` som den ser ut just
då och avgör:

- **Huvudkörning**, en gång per dygn från 05 UTC: Deezer, hela artistlistan mot
  Spotify och rotationen. Dagen sparas i `huvudkorning`.
- **Lätt körning**, resten av dygnet: bara det Deezer hittat sedan sist. Hittar
  den inget skriver den inget och commitar inget. Den stannar direkt om en
  körning gick för mindre än tre timmar sedan.
- **Räkna aldrig på om det körts "i dag".** Så var det förut, och då stoppade en
  försenad reserv strax efter midnatt morgonens körning tre gånger i december.
- **Tvinga en huvudkörning:** Actions, Hämta releaser, Run workflow, kryssa i
  *tvinga*. Det tar av samma dygnskvot, så gör det bara när du vet varför.
- **Två körningar går aldrig samtidigt.** Den andra får vänta.
- **En körning som kraschar** innan den commitat räknas inte. Nästa start kör
  igen.

### Push under körningen

Boten hämtar senaste `main` innan den pushar och lägger sina egna filer ovanpå
(`releases.json`, `artist-ids.json`, `streckkoder.json`, `status.json`).
Sedan körs bygget om, så att handskrivna ändringar från `main` alltid vinner.
Nekas pushen ändå försöker den igen, upp till fem gånger.

### Fyra sätt att hitta släpp

1. **Deezer-radar** (`scripts/deezer-radar.mjs`) går igenom hela listan i varje
   körning och tar med alla Deezer-artister med exakt samma namn. Släpp inom
   fönstret som inte redan finns i `data/releases.json` blir kandidater. Högst
   tio minuter. Heter artisten något annat på Deezer, eller finns på flera
   profiler, står det i `ALIAS`.
2. **Spotify bekräftar** varje kandidat genom att söka på skivans UPC. Den
   godkänns bara om en artist på skivan har samma Spotify-ID som skriptet
   använder för någon i listan — fastnaglat ID vinner över cachen. Ger UPC:n
   ingen träff görs ett anrop mot artistens egen diskografi efter samma titel.
   Datum efter idag prövas nästa dag. Högst `BEKRAFTA_TAK` per körning.
   Avvisas för gott bara när Spotify har skivan med fel artist, eller när
   skivan saknas helt och släppet är äldre än ett dygn. Ett nytt släpp kan
   saknas i Spotifys sökindex första dygnet.
3. **Sökvarvet** söker på varje artist med `tag:new` i huvudkörningen, och
   godkänner bara skivor med rätt Spotify-ID. Det tar sökhinken, som förut stod
   nästan oanvänd. Räcker den inte till hela listan fortsätter varvet i nästa
   körning. Slutar `tag:new` fungera söker det på årtalet i stället.
4. **Rotationen** läser artisternas diskografier med de hundra anrop som finns,
   74 singellistor och 20 albumlistor per dygn. `rotation.nya` i
   `status.json` är det sökvarvet missat. Är den noll i flera veckor räcker
   sökvarvet.

Släpp som är samma låt i två versioner (vanlig och Extended Mix) av samma
artister visas en gång.

**Listan visar två veckor, album i 30 dagar.** `DAGAR_BAKAT` och
`DAGAR_BAKAT_ALBUM` i skriptet måste vara lika med `DAGAR_VISAS` och
`DAGAR_VISAS_ALBUM` i `rader.js`.

**Prova varje ändring i hämtningen med `node scripts/test-releaser.mjs`.** Det kör
hela skriptet mot påhittade svar från Deezer och Spotify, även när kvoten tar
slut eller något går sönder. Nycklarna finns bara hos GitHub, så det är enda
sättet att prova före nästa morgon.

Prövade streckkoder sparas i `data/streckkoder.json` så ingen skiva kollas
två gånger. Antal fynd, bekräftade och avvisade står i `data/status.json`.

Torrkörning utan att skriva filer eller köra rotationen:
`node scripts/hamta-releaser.mjs --torrkorning`

Samma sak utan ett enda Spotify-anrop, för dagar när kvoten är slut. Visar
fynden och vad bekräftelsen skulle kosta:
`node scripts/hamta-releaser.mjs --bara-deezer`

Namnmatchningen på Deezer räcker inte för att välja rätt artist — Emphasis
heter likadant som en helt annan artist även på Spotify. Det är ID-jämförelsen
som skyddar, aldrig namnet.

---

## Så väljs rätt artist

Tre spärrar i ordning:

1. **Exakt namnmatchning.** Spotify rankar efter popularitet, inte namnlikhet —
   en sökning på Killshot gav Eminem, Malice gav GACKT, Requiem gav Mozart.
2. **Genretagg** när flera heter exakt likadant.
3. **Följartröskel** `MIN_FOLJARE = 2000` — men **vilande**, eftersom Spotify
   slutat lämna ut fältet.

Missar första sökningen görs ett andra försök med ordet hardstyle tillagt.
Finns artisten inte alls frågar skriptet igen först efter två veckor.

**Vanliga namn får `larsIn: true`.** Malice, Detailed och Panic heter många. Då
söker skriptet aldrig på namnet, utan tar ID:t från en skiva där en artist vi
redan känner står med. Tills dess händer inget med dem. Hellre det än fel person.

**Nya artister:** Deezers lista över liknande artister visar vilka som saknas.
Kontrollera skivbolag och samarbeten innan någon läggs till. Techno, tekno och
MC:s ska inte in, och genren sätts efter vad artisten gör, aldrig på en gissning.

**Lärdom värd att minnas:** jag byggde en gång en spärr på `followers` utan att
kontrollera att fältet fanns. Resultatet var att 170 artister avvisades med
"0 följare". **Verifiera att ett API-fält faktiskt returneras innan du bygger
logik på det.**

---

## CACHE_VERSION

Höjs den kastas alla cachade artist-ID:n, och uppbyggnaden tar cirka fyra dygn
eftersom varje artist då kostar två anrop i stället för ett.

**Releaselistan ska aldrig kastas vid en versionshöjning.** En tidigare version
tömde den, vilket gav flera dygn med nästan tom sajt. Fönstret på två veckor
rensar gammalt ändå.

Höj bara versionen när matchningslogiken verkligen ändrats.

---

## Quizet

En fråga per dygn, samma för alla. **Allt avgörs på servern** (Supabase):
vilken fråga som gäller, rättningen, poängen och topplistan. Sidan får dagens
fråga och alternativen, aldrig vilket som är rätt — facit kommer först efter
svar. Fram till oktober 2026 låg alla svar öppet i `data/quiz-live.json` och
`SEED_QUIZ`. Lägg aldrig tillbaka svar i något som sajten publicerar.

- **Dygnsgräns** vid midnatt svensk tid. Servern väljer dagens fråga slumpvis
  första gången någon frågar efter den och sparar valet i `quiz.dagar`, med
  alternativen blandade. Minst använda frågan väljs först, så ingen upprepas
  förrän potten är slut. Textfrågor och låtfrågor är skilda pottar.
- **Utan konto:** servern rättar och visar facit men sparar ingenting. Inga
  poäng, ingen svit, ingen rang — varken på servern eller i webbläsaren.
  `localStorage` minns bara dagens svar (`hardlist_quiz_svar`) så att facit
  står kvar vid omladdning. Överst visas en knapp för att logga in. Gamla
  poäng i `hardlist_quiz_v1` raderas när sidan laddas.
- **Med konto:** kräver visningsnamn. Utan namn ger `quiz_dagens` ingen fråga
  och ingen starttid, och `quiz_svara` vägrar rätta. Sidan skickar till
  `/konto/` och tillbaka med `hardlistKonto.valjNamn()`. Ett svar per konto och dygn. 30 sekunder från första gången
  kontot hämtade frågan — sidan hämtar den först när man trycker på "Visa
  dagens fråga", så att bara titta på topplistan inte bränner dagen. För sent
  eller inget svar räknas som fel.
- **Poäng:** grundpoäng + min(svit − 1, 10) × 2 för rätt svar. Grundpoängen
  är 10 för en textfråga och 20 för en låtfråga (fredag, eller en extrainsatt
  låtdag) — det avgörs av frågans `musik`-flagga i `quiz.registrera`. Fel svar
  ger noll och bryter sviten, en missad dag också. Det här är poängen från
  dagens fråga. Poängen till rangen från alla spel står under **Poäng och rang**.
- **Topplistan** (`quiz_topplista` och `topplista`) lämnar bara ut visningsnamn, bild,
  badge vid namnet, poäng och rang. Totalt och innevarande månad, topp 50.
- Allt om ett konto raderas med kontot (`on delete cascade`).

Tabellerna ligger i schemat `quiz`, som API:t inte exponerar. Sajten når dem
bara genom `quiz_dagens`, `quiz_svara` och `quiz_topplista`. Lägg aldrig till
`quiz` i `[api] schemas` i `supabase/config.toml`.

**Frågebanken finns inte i repot.** Repot är publikt — allt som committas går
att läsa för vem som helst, också i historiken.

### Lägga till frågor

1. Skriv frågorna i en fil **utanför repot**, till exempel
   `C:\Users\jonte\hardlist-privat\nya.json`. Samma format som förut:

   ```json
   { "fragor": [
     { "f": "Frågan?", "s": ["Rätt svar", "Fel", "Fel", "Fel"], "r": 0,
       "fk": "Förklaringen som visas efter svar." },
     { "typ": "musik", "artist": "Artistnamn", "titel": "Låttitel",
       "itunesId": 123456789, "f": "Vilken låt är det här?",
       "s": ["Låttitel", "Annan låt", "Tredje låt", "Fjärde låt"],
       "r": 0, "fk": "Artistnamn — Låttitel." }
   ] }
   ```

   `r` är numret på rätt alternativ räknat från 0. Ordningen spelar ingen
   roll, servern blandar varje dag.
2. Prova först: `node scripts/quiz-lagg-till.mjs C:\Users\jonte\hardlist-privat\nya.json --torrkorning`
3. Skicka in: samma kommando utan `--torrkorning`. Kopian uppdateras
   automatiskt efteråt.

Skriptet går via `npx supabase db query --linked`, så det kräver att du är
inloggad i Supabase-CLI:t (`npx supabase login`). Ingen hemlig nyckel behövs.

Samma fråga med samma rätta svar och titel läggs inte in två gånger — den
uppdateras i stället. Vill du ändra en befintlig fråga: kopiera den ur kopian
med sitt `id`, ändra, och skicka in. Ta en fråga ur rotation med
`"aktiv": false` — radera aldrig, gamla dagar pekar på den.

### Kopian av banken

`C:\Users\jonte\hardlist-privat\quiz-bank.json` är en kopia av hela banken,
med svar, ljud och vilka datum varje fråga använts. Uppdateras av
`quiz-lagg-till.mjs`, eller för sig:

`node scripts/quiz-exportera.mjs`

Kör den efter ändringar som gjorts direkt i databasen. Mappen får aldrig
flyttas in i repot.

### Låtfrågor

**Låtquiz på fredagar.** Musikfrågor spelar 30 sekunder från **Apples iTunes
Search API** — gratis, ingen inloggning, lagligt. Spotify går inte att använda
eftersom `preview_url` är död. Ljudadressen hämtas en gång när frågan läggs
in och sparas i databasen. Ingenting slås upp när frågan ställs.

**Fast iTunes-ID vinner över söksträngen.** Sökningens första träff kan byta
låt när Apple ändrar rankningen — så spelade quizet en gång Upchurch i stället
för Miss K8. Därför har varje låtfråga fältet `itunesId`:

- `"itunesId": 1234567` — ljudet hämtas med lookup på just den inspelningen.
- `"itunesId": null` — ingen säker inspelning finns. Frågan får inget ljud och
  visas aldrig, hellre det än fel låt på en fredag.
- fältet saknas — skriptet söker på `sok`. Bara för nya frågor tills rätt ID
  är framletat.

Söksträngar ska vara **bara artist och titel**. Lägger du till genrenamn hittar
iTunes ingenting — "Showtek FTS hardstyle" misslyckades, "Showtek FTS" fungerade.

Ett ID godkänns bara när `artistName` innehåller frågans artist och `trackName`
är titeln — ingen remix, ingen annan version. Skriptet kontrollerar det och
lämnar frågan utan ljud om det inte stämmer.

**Extra låtdagar för test:** lägg in datumet i `quiz.extra_latdagar` innan
någon hämtat dagens fråga — sedan står frågan fast. Startsidan och kontosidan
frågar efter dagens fråga åt inloggade besökare, så i praktiken låses den
strax efter midnatt. Lägg in datumet **dagen innan**:
`npx supabase db query --linked "insert into quiz.extra_latdagar values ('2026-10-09')"`

**Ljud och volym:** använd aldrig Web Audio för att styra volymen. Det kräver
CORS på ljudfilen, och misslyckas det blir det helt tyst i stället för dämpat —
ett svårare problem än det skulle lösa. Testa i stället om `audio.volume` biter
(iOS ignorerar den) och visa texten "Volym styrs med knapparna på telefonen" när
den inte gör det.

I fritt spel och Dagens låt finns inget volymreglage alls. Där står i stället
"Volymen styr du med knapparna på sidan av telefonen." vid spelaren, eftersom
iPhone inte låter sidan ändra volymen och den som letar efter ett reglage annars
tror att något är trasigt. Testet ligger i `ljud.js` (`hardlistLjud.telefonVolym`),
så texten syns aldrig på dator, och den försvinner när första klippet har spelats.

### Fritt spel

Låtspelet på `/fritt-spel/` spelar ur låtbiblioteket, med samma sätt att
gissa som Dagens låt: sökruta med förslag, sex försök, klipp på 0,5, 1, 2, 4,
8 och 16 sekunder och Hoppa över. Poängen följer försöket låten klaras på:
100, 70, 50, 30, 20 och 10. Förebilden är songspot.co.

**Allt avgörs på servern**, i `supabase/migrations/20261007210000_fritt_spel_sok.sql`:

- `fritt_ny` väljer låten ur urvalet för genren och svårigheten.
  `fritt_spela` lämnar ut ljudet och startar klockan. `fritt_gissa` rättar en
  gissning, eller Hoppa över när låten är null. Sidan får aldrig veta svaret
  förrän låten är klar.
- `latspel_sok` ger förslag från hela biblioteket, så att listan inte avslöjar
  genren eller svaret.
- Samma låt i en annan version räknas som rätt: `latbibliotek.grundtitel` tar
  bort Extended Mix, Radio Edit, Original Mix och gästartister. Remixer av
  andra artister är andra låtar.
- Svårigheten är andelen av genren efter popularitet: Lätt 15 procent, Medel
  40, Svår 75 och Expert alla. Måttet är Deezers rank (`latbibliotek.latar.deezer_rank`),
  bara talet, inga andra Deezer-data. Låtar utan rank räknas efter iTunes
  ordning per artist, som följer popularitet dåligt (`latbibliotek.popularitet`).
  Nya låtar får rank med `node scripts/latbibliotek.mjs --rank`, som bara
  frågar om låtar som inte prövats (`rank_hamtad`). Rank tas bara från en
  träff med samma artist och samma grundtitel.
- Varje försök får klippet plus 20 sekunder att skriva. Har mer tid gått räknas
  gissningen på ett senare försök. Ljudadressen är Apples egen, så den som vill
  kan slå upp den; det stoppas bara med ljud genom en egen server.
- Inloggade med visningsnamn får rätt per genre, rundor per dag och hörda
  låtar sparade. Ingen låt kommer tillbaka förrän urvalet är slut, och sedan
  börjar det om. Utan konto rensas rundorna efter ett dygn
  (`hardlist-latspel-rensa`).
- Genreöronen, Hela scenen och Maraton delas ut i `latbibliotek.sok_avsluta`,
  i ett eget exception-block.
- Det första flervalet (`latspel_ny`, `latspel_spela`, `latspel_langre` och
  `latspel_svara`) står kvar på servern men används inte av sajten. Dagens låt
  har egna funktioner (`dag_*`) och rankat sina (`rankat_*`). Bara
  `latspel_min`, kontots siffror under valet i fritt spel, används fortfarande.

På iPhone måste ljudet startas av ett tryck. Trycket på högtalaren eller Börja spela spelar en
tyst ljudsnutt i samma spelare, och då får den spela klippen sedan. Klippet
stoppas efter ljudets egen position, så att laddtiden inte äter av klippet.

### Rankat

**Gömt just nu**, se *Slå på rankat* ovan.

Rankat är ett val inne i fritt spel, "Spela fritt" eller "Rankat", aldrig en
egen sida. `/fritt-spel/#rankat` öppnar rankat direkt. Vanligt fritt spel är
oförändrat. Allt avgörs på servern, i
`supabase/migrations/20261012100000_rankat_matcher.sql`, som bygger vidare på
tabellerna från `20261007230000_rankat.sql`.

- **Bara inloggade med visningsnamn.** Utan konto, eller utan namn, står det
  varför och en knapp till inloggningen eller namnvalet.
- **Matchen:** tio låtar i vald genre, på Svår under 1 300 i rating och på
  Expert från 1 300. Varje låt är flerval som Dagens låt: fyra alternativ och
  klipp på 0,5, 1, 3, 7 och 15 sekunder med "Längre". Ett svar per låt. Rätt
  ger 100, 70, 40, 20 eller 10 efter klippet, fel eller att tiden går ut ger 0.
  Sökrutan används inte, så den kan inte kolla låtar.
- **Tiden mäts på servern.** Varje klipp har klippets längd plus tolv sekunder
  (`latbibliotek.rankat_svarstid`), räknat från att `rankat_spela` lämnade ut
  ljudet. Att spela klippet igen startar inte om klockan. Ett svar efter
  fristen räknas som att tiden gick ut. Alternativen lämnas ut först när
  klockan går, och vilket som är rätt först efter svaret. Ljudadressen är
  Apples egen, samma begränsning som i fritt spel.
- **Funktionerna:** `rankat_starta(genre)`, `rankat_nasta(match)`,
  `rankat_spela(omgang)`, `rankat_langre(omgang)`, `rankat_svara(omgang, plats)`,
  `rankat_ge_upp(match)`, `rankat_min()` och `rankat_topplista(genre)`, där
  genre kan vara `alla`, och för live `rankat_ko(genre)`, `rankat_ko_lamna()`
  och `rankat_motstandare(match)`.
- **Live först, i upp till 30 sekunder.** "Hitta motståndare" ställer en i kö
  (`latbibliotek.ko`, `rankat_ko(genre)`, som sidan frågar varannan sekund).
  Servern parar ihop två som är inne samtidigt i samma genre, med rating inom
  ±100 och 20 till för varje sekund den som väntat längst har väntat, högst
  ±400. Båda får samma tio låtar och alternativ i samma stund (`matcher.live`
  är lika för båda, `mot_typ` är `live`) och ser varandras låt och poäng
  (`rankat_motstandare(match)`, var tredje sekund). Var och en spelar i egen
  takt. Den som är klar först väntar (`vantar` i svaret från `rankat_nasta`),
  och var och en räknas ihop när båda är klara. Ger någon upp, eller gör
  ingenting på två minuter (`latbibliotek.rankat_borta`) medan den andra
  väntar, förlorar hen och den andra vinner. `rankat_ko_lamna()` lämnar kön.
  Har någon hunnit para ihop sig med en när sidan ger upp kön kommer
  live-matchen tillbaka i stället för att räknas som uppgiven. Sidan frågar
  servern i stället för att använda Realtime, så att inget schema behöver
  öppnas för API:t. Migrationen är `20261012200000_rankat_live.sql`.
- **Annars asynkront.** Efter 30 sekunder utan live-motståndare startar sidan
  `rankat_starta`. Servern letar upp en annan spelares färdiga
  match i samma genre, spelad med en rating nära ens egen: ±100, sedan ±200,
  ±300 och ±400. Man får samma tio låtar med samma alternativ och jämför
  poängen när man är klar. Aldrig samma låtar två gånger (`matcher.rot`), och
  aldrig en match med låtar som tagits ur spel. Den som spelade först ändras
  inte av att någon möter hens resultat. Ingen behöver vänta.
- **Skuggmotståndaren** spelas när ingen finns i närheten. Ratingen sätts till
  ens egen ±50, och poängen räknas fram när matchen startar, låt för låt:
  chansen att klara låten följer Elo mellan skuggans rating och låtens
  (`latar.rating`), och hur tidigt den klaras följer skuggans rating mot
  1 000. På 1 000 mot en låt på 1 000 klaras hälften, på något av de tre
  första klippen. Låtarnas rating flyttas efter varje färdig match, så att
  skuggan blir rimligare med tiden. Poängen visas först när matchen är klar.
- **Rating:** 1 000 från början, per genre och totalt (genren `alla` i
  `latbibliotek.rating`). Elo med K 32, och K 48 de fem första matcherna.
  Aldrig under 0. Vinst, förlust och oavgjort räknas, liksom vinster i rad.
  Under fem matcher står "Placeringsmatch". Historiken är `latbibliotek.matcher`.
- **Skydd mot att två konton hjälper varandra** (`20261013100000_rankat_skydd.sql`).
  Facit visas efter varje låt, så en person med två konton kan låta det ena
  lära sig svaren åt det andra. Därför möts samma två konton högst två gånger
  per dygn, live och asynkront (`latbibliotek.rankat_for_ofta`), och en
  färdig match används som motståndare högst fem gånger
  (`rankat_max_ateranvandning`). Poäng till rangen från rankat är högst 20
  per dygn (`quiz.rankat_tak`), och en match som lämnas när alla låtar är
  besvarade räknas som den blev, inte som uppgiven. Tid, poäng och rättning
  räknas på servern, och inga tabeller i `latbibliotek` är öppna för API:t.
  Det som inte går att stoppa: en person som spelar med två konton vid samma
  skärm, och att Apples ljudadress går att slå upp.
- **Ge upp:** två tryck på "Ge upp matchen". Det är förlust, oavsett poängen.
  Samma sak när man startar en ny match mitt i en annan. En uppgiven match ger
  inga poäng till rangen, annars kunde man starta och ge upp för att samla
  förlustpoäng, och den används aldrig som motståndare. Samma match kan bara
  spelas en gång, och en låt som pågår fortsätter efter omladdning.
- **Poäng till rangen:** vinst 8, oavgjort 4 och förlust 2, högst 20 per konto
  och dygn i svensk tid (`quiz.rankat_tak`). Går genom `quiz.ge_spelpoang` med
  spelet `rankat`, så topplistan, rangen och profilen räknar med dem.
- **Titlarna** följer ratingen de står bredvid: Intro under 900, Kick 900,
  Build-up 1 100, Reverse bass 1 300, Screech 1 500, Distortion 1 700, Drop
  1 900 och Endshow 2 100. Namnen och gränserna står i
  `latbibliotek.rankat_titel`, färgerna i `stil.css` (`--rt-1` till `--rt-8`).
  Vid namnet i topplistan och på profilen gäller totalratingen, och bara efter
  fem matcher. Vid matchen och i genrens lista gäller genrens rating.
- **Rankat-topplistan** per genre och totalt ligger på `/topplista/`, under
  den vanliga. Man syns där efter fem matcher. Delen är dold tills någon finns
  på den, man själv har börjat spela rankat eller man kom dit via en länk från
  rankat. Rankat har ingen egen rad på `/spel/`, det nås inne i fritt spel.
- **Badges:** Duellanten vid första vinsten och Obesegrad vid tio vinster i rad,
  i ett eget exception-block i `latbibliotek.rankat_avsluta`.

### Dagens låt

`/latspel/` är Dagens låt: flerval med fyra alternativ, klipp på 0,5, 1, 3, 7
och 15 sekunder, och svar med ett tryck. Samma låt och samma alternativ för
alla, ny vid midnatt svensk tid, i `supabase/migrations/20261007220000_dagens_lat.sql`.

- `latbibliotek.dagens_rad` väljer låten första gången någon frågar och sparar
  den i `latbibliotek.dagens`, som dagens fråga. Urvalet är de 40 procent mest
  kända låtarna, och den minst använda väljs först, så ingen upprepas förrän
  alla varit dagens låt.
- `dag_lat`, `dag_spela`, `dag_langre` och `dag_svara` fungerar som
  flervalet i fritt spel. Ett försök per konto och dag (`latbibliotek.dag_forsok`).
  Utan konto minns webbläsaren bara dagens svar.
- Halv sekund (rätt på första klippet) och Radar (tio gånger) delas ut i ett
  eget exception-block i `dag_svara`.
- Utmaningen mot en kompis ligger kvar i sidan som förut, med sökning i den
  gamla listan `data/latspel.json`. Sidan går bara till den nya dagens låt när
  adressen inte är en duell.

### Låtspelet

Låtspelets lista (`data/latspel.json`, `SEED_LATSPEL`) byggdes ur den gamla
`data/quiz.json` och byggs inte längre — den står still tills låtspelet
byggts om. Den kopplar ljudadress till artist och titel, så en fredagsfråga
vars låt finns i listan går att slå upp. Nya låtfrågor ska därför inte läggas
till i låtspelets lista förrän deras fredag har passerat.

---

## Poäng och rang

Alla spel ger poäng till rangen och topplistan. Poängen kan ha en decimal, och
rangen räknas på summan. Allt avgörs på servern, i
`supabase/migrations/20261011100000_poang_till_rangen.sql`.

| Spel | Poäng till rangen |
|---|---|
| Dagens fråga | Som ovan: 10 (20 på låtfrågan) + min(svit − 1, 10) × 2. Ligger i `quiz.svar.plus`. |
| Dagens låt | 20, 15, 10, 7 eller 5 efter vilket av de fem klippen svaret räknas på. Fel svar ger 0. |
| Fritt spel | Per rätt låt: 0,2 på Lätt, 0,4 på Medel, 0,7 på Svår, 1 på Expert. Högst 10 poäng per konto och dygn från fritt spel, räknat i svensk tid. |
| Rankat | Vinst 8, oavgjort 4, förlust 2. Uppgiven match 0. Högst 20 poäng per konto och dygn från rankat, räknat i svensk tid. |

- **Spelpoängen i spelen (100, 70 och så vidare) är en annan sak** och ändras
  inte. Efter varje låt visar sidan även vad den gav till rangen, till exempel
  "+0,4 till rangen" (`rang_plus` och `rang_tak` i svaret).
- **Rangerna:** Nybörjare 0, Raver 100, Frontrow 400, Hardhead 1 000, Hakker
  2 400, Gabber 5 000, Oldschool 10 000, Legend 20 000. Skalan står på två
  ställen som måste vara lika: `quiz.rang` och `profil.rang_json`. Badgen
  Legend kräver också 20 000 (`badges.js` och `quiz.legend_badge`).
- **Var poängen ligger:** Dagens låt, fritt spel och rankat i `quiz.spelpoang`,
  en rad per omgång eller match (samma ger aldrig poäng två gånger). Vyn `quiz.alla_poang`
  lägger ihop dem med dagens fråga, och `quiz.total(konto)` ger summan.
  Topplistan, månaden, rangen, profilen och månadsbadgesen räknas alla från
  vyn. `quiz.ge_spelpoang` ger poängen och håller taken i fritt spel och rankat.
- **Poängen delas ut i ett eget exception-block** i `dag_svara` och
  `latbibliotek.sok_avsluta`, så att ett fel där aldrig stoppar ett svar.
- **Bara konton med visningsnamn** samlar poäng, som förut. Utan konto syns
  ingen `rang_plus` och sidan föreslår inloggning.
- **Topplistan** ligger på `/topplista/` (`public.topplista(p_spel)`, med
  `alla`, `fraga`, `lat`, `fritt` eller `rankat`). Rangen vid varje namn är alltid
  summan från alla spel, också när listan visar ett spel.
- **Den som ligger på listan ska synas utan att någon klickar** (Jontes beslut,
  december 2026). Därför ritar `topplista.js` månadens namn som en line-up på
  startsidan, `/spel/`, `/quiz/` och överst på `/topplista/`: topp tre i
  affischstorlek, plats fyra till tio under. Att veta:
  - Den måste se bra ut med två namn. Är någon av de tre stora platserna tom
    står det "Ledig" där, och vad som krävs för att ta den. Är månaden kort
    visas även flest poäng totalt.
  - Efter varje svar säger spelen vilken plats man ligger på och hur långt det
    är till nästa (`efter` och `kort`). Utan konto står vilken plats svaret
    hade gett. Räkna aldrig fram en plats på något annat ställe.
  - Affischen (`affisch.js`) ritas i webbläsaren och visar bara det som redan
    syns på listan. På iPhone går delningen bara att öppna direkt efter ett
    tryck, därför är det två knappar.
- **Månadsbadgesen** räknas på månadens poäng från alla spel. Ögonblicksbilden
  i `profil.manader` sparar poängen avrundad till heltal, men placeringen
  räknas på de exakta.
- Ändras reglerna: ändra dem här också, och skriv en ny migration. Det som
  redan getts räknas inte om av sig självt.

## Profiler och badges

Din profil ligger på `/konto/` (adressen är kvar, eftersom inloggningen och
quizet skickar dit) och den offentliga profilen på `/profil/?namn=…`. Båda
ritas av `profilvy.js`. Badgesens utseende, texter och popuper kommer från
designen i `badges.js` och `badges.css` — **ändra dem inte för hand.** Ändras
de: byt datumet i `?v=` i sidorna som laddar dem och i `BADGE_VERSION` i
`inloggning.js`.

**Det enda undantaget:** ytorna i `badges.css` (firandet, popupen och
knapparna) har sajtens gröna och eld och raka hörn, och `theme-color` och
`background_color` i `site.webmanifest` är gran. Badgesens
egna färger, former och animationer, och allt i `badges.js`, är orörda och
får inte ändras. Därför är hardcore fortfarande lila där, fast den är grön på
resten av sajten. Badges visas alltid på ett mörkt fält, de är ritade för det.

**Servern delar ut alla badges.** Tabellerna ligger i schemat `profil`, som
API:t inte exponerar, precis som `quiz`. Sajten når dem bara genom
`profil_visa`, `profil_min`, `profil_valj_badge`, `profil_satt_bild`,
`profil_rapportera_bild`, `profil_osedda` och `profil_sedda`. Lägg aldrig till
`profil` i `[api] schemas`.

- **Id:n måste stämma** mellan `badges.js` och `profil.katalog`. Kontrollskriptet
  larmar annars. Reglerna för när en badge delas ut står i
  `supabase/migrations/20261007141500_profiler_och_badges.sql`.
- **Quizet får aldrig gå sönder för badgesens skull.** Utdelningen i
  `quiz_svara` ligger i ett eget exception-block, och `quiz_topplista` faller
  tillbaka till det gamla svaret om profildelen kraschar. Behåll det så.
- **Månadsbadges** delas ut av pg_cron-jobbet `hardlist-manadsbadges` varje natt
  strax efter midnatt svensk tid. Det sparar förra månadens placeringar en gång
  och delar ut Vid staketet, I båset, Headliner, Residenten och Veteranen.
- **Statistiken per spel** på profilen (`profil.statistik`, i `profil_visa` och
  `profil_min` under `statistik`) räknas ur det som redan sparas, i
  `supabase/migrations/20261011200000_profilstatistik.sql`. Ritas av
  `profilvy.js` med stilen i `profilstat.css`. Kraschar den visas profilen ändå.
  - *Dagens fråga:* `quiz.konton` (spelade, rätt, svit, bästa svit) och poängen.
  - *Dagens låt:* `dag_forsok` och omgångarna: spelade, rätt, klippet svaret
    räknades på (oftast, vid lika det kortaste) och dagar i rad med rätt. Är
    dagens låt spelad och fel är sviten bruten.
  - *Fritt spel:* omgångarna med läge `fritt`: spelade, rätt, rätt per
    svårighet och mest spelade genre. Fritt spel har ingen svit.
  - *Plats:* totalt ur `quiz.alla_poang`, och bästa månadsplats ur
    `profil.manader` samt innevarande månad.
  - Bara aggregat, aldrig något om en enskild dag eller vilket alternativ som
    var rätt. Samma sak syns för alla som ser profilen.
- **Badges med `kommer: true`** delas inte ut än. Just nu bara Anthemkännaren.
  Duellanten och Obesegrad delas ut i rankat, se **Rankat**.
- **Technoörat är utgången** (`utgatt: true` i `badges.js`, `kommer` i
  `profil.katalog`): den delas inte ut och räknas inte, men den som har den
  behåller den. Hela scenen kräver i stället Frenchcoreörat. Bytet ligger i
  `supabase/migrations/20261222210000_frenchcore.sql`.
- **Grundaren delas bara ut till Jonte** (kontot mystiq). Den har en egen nivå,
  Unik (nivå 5 i `profil.katalog`, `unik: true` i `badges.js`), och ett unikt
  index i databasen gör att den aldrig kan finnas på mer än ett konto. Den
  syns bara på profilen som har den och räknas inte in i "X av Y".

### Dela ut en badge för hand

Tipsaren och Faktakollen, och Påskägget om det behövs — aldrig Grundaren. Kör i Supabase, SQL Editor, med
visningsnamnet och badgens id:

```sql
select profil.dela_ut('nattraver', 'faktakollen');
```

Personen får popupen nästa gång sajten öppnas.

### Påskägget

På felsidan står ledtråden "Vilse? Hitta takten." Den som trycker i rätt takt,
sex slag i rad på den stora 404:an eller på ledtråden, tar Påskägget. Sidan
sparar de sex senaste trycken och skickar dem till `profil_hitta` när
mellanrummen är jämna sinsemellan — sidan vet aldrig vilken takt som är rätt.
Servern räknar bara på medelvärdet, som får avvika högst 6,7 procent från
takten. Vid fel säger den om det gick för fort eller för långsamt och om det
var nära, och sidan visar "Lugnare.", "Snabbare." eller "Nästan." Högst 20
försök per konto och dygn, och bara för inloggade med visningsnamn. Varje
försök sparas med sina mellanrum i `profil.hitta_logg`, som API:t inte når,
så att det går att se hur trycken såg ut om någon inte lyckas:

```sql
select p.visningsnamn, l.skapad, l.mellanrum, l.ratt from profil.hitta_logg l
  join public.profiler p on p.id = l.anvandare order by l.skapad desc limit 20;
```

**Takten ligger bara i `profil.hemligheter`** (namnet `paskagg_bpm`) i
produktionsdatabasen. Den får aldrig hamna i repot, i en migration, i
kommentarer eller i commit-meddelanden — repot är publikt, och då går
Påskägget att läsa sig till på GitHub. Ska den ändras, gör det i SQL Editor.

### Granska rapporterade bilder

En rapport döljer bilden direkt, tills du har granskat den. Ingen avisering
finns än, så titta då och då:

```sql
select * from profil.rapporterade_bilder;
```

Godkänn (bilden syns igen, och nya rapporter döljer den inte):

```sql
select profil.godkann_bild('nattraver');
```

Ta bort (profilen blir utan bild direkt):

```sql
select profil.ta_bort_bild('nattraver');
```

Storage tillåter inte att filer raderas från SQL, så svaret ger sökvägen till
filen. Radera den sedan i Supabase: Storage, bucketen `profilbilder`, mappen
med det id som står först i sökvägen.

### Profilbilder

Bucketen `profilbilder` är publik, högst 300 kB, bara WebP och JPEG. Sidan
beskär och gör om bilden i webbläsaren, så att EXIF och GPS försvinner.
Edge Function `radera-konto` tar bort användarens mapp innan inloggningen
raderas, och raderar inte kontot alls om bilderna inte gick att ta bort.

## Faktakorrigeringar från Jonte

Han kan scenen. **Hans korrigeringar väger tyngre än research.**

- **Nedlagda av Q-dance, får aldrig listas som aktiva:** Qlimax (sista nov 2024),
  Qapital, The Qontinent, Q-BASE, Impaqt, EPIQ, alla X-Qlusive.
- **Hard techno finns inte på sajten** sedan december 2026 (Jontes beslut): det
  är en egen värld, inte en gren av hardstyle. Lägg aldrig till artister, event
  eller låtar för det, till exempel Vieze Asbak och Fantasm. Frenchcore tog
  platsen som femte genre.
- **REBiRTH** ligger i Helvoirt, inte Haaksbergen.
- **Defqon.1 2026** ställdes in efter första dagen, Nederländernas första kod röd
  för värme. Nästa: 24–27 juni 2027. Många behöll sina biljetter.
- **Klassikerlistan** ska vara gamla låtar alla kan, inte nya artister.
- **Snabbaste vägen ut från mainstage** är bakom scenen.

**Verifiera alltid biljettlänkar.** Prioritering: arrangörens egen biljettsida,
sen officiell leverantör, sen startsidan. Är biljetterna inte släppta, sätt
`urlText` så knappen inte lovar något som inte finns.

---

## Ton och design

Hårt, högt och kompromisslöst. Passar ämnet.

- **Gör den inte "vänligare".** Mjuka, rundade, generiska drag gör att den ser
  ut som vilken sida som helst och tappar trovärdighet i scenen.
- **Inga påhittade emblem eller certifikat.** Det som bygger förtroende är att
  säga vem som ligger bakom, hur ofta sidan uppdateras, och att den saknar
  annonser och cookies. Allt tre är sant. Skriv inte "ingen spårning":
  sajten räknar sidvisningar med GoatCounter, utan cookies och utan att
  känna igen besökare, och det står på integritetssidan.
- **Inget cringe.** Inga hjärtan, inga "made with love", inga utropstecken.
- Fem genrefärger: hardstyle (cyan), raw (rosa), uptempo (gul), hardcore
  (grön) och frenchcore (blå), alltid som fylld platta med mörk text. I koden heter de `hardstyle`, `raw`,
  `uptempo`, `hardcore` och `frenchcore`. Äldre data kan ha `euphoric`, som
  räknas som hardstyle.
- **Färg betyder genre, aldrig dekoration.** Undantagen är exakt dessa:
  - Defqon-scenerna heter färger (RED, BLUE, BLACK, INDIGO, UV, MAGENTA,
    GREEN, PINK, GOLD) och får en prick i sin egen färg i Defqon-guidens
    scenlista.
  - Plats 1, 2 och 3 i topplistan: siffran i guld, silver och brons. Aldrig
    som bakgrund på raden, och siffran står alltid med.
  - Gran, mossa, mint, eld och glöd är sajtens egna färger och betyder ingen genre.
  - I spelen: rätt svar i cyan, fel svar i rosa och klockans sista tio
    sekunder i rosa.
  - Deezers logga (`bilder/deezer.png`) är lila och visas i sin egen färg,
    eftersom Deezers villkor kräver deras logga. Den står i källraden
    bredvid Spotify med texten "Data från Deezer". Ändra aldrig färg,
    beskärning eller proportioner.
  - Badges (`badges.js`, `badges.css`): illustrationerna får använda
    genrefärgerna fritt, de extremt sällsynta bär alla fem i en stjärna, och
    genreöronen bär sin genres färg. Formen visar alltid nivån, så färgen
    står aldrig ensam. Badges är spelutmärkelser, inte förtroendeemblem.
  - Titlarna i rankat (`--rt-1` till `--rt-8` i `stil.css`): namnet får
    titelns färg i topplistan, på profilen och vid matchen, och ratingen
    står i samma färg. Titeln står alltid som text bredvid, så färgen är
    aldrig det enda som visar rangen. Färgerna är valda så att ingen liknar
    en genrefärg för mycket.

  Färgen står aldrig ensam — alltid tillsammans med ikon eller text. Inga fler
  undantag.
- BPM visas inte på låtar — Spotify lämnar inte ut den, och att gissa och
  presentera det som fakta är sämre än att utelämna. På `/stilar/` står ungefär
  vilket tempo varje stil ligger i, eftersom det hör till skillnaden mellan
  dem. Där är det spann, med källor längst ner på sidan.

**Skriv aldrig ut siffror eller påståenden du inte kan belägga.** Bättre att
säga "många" än att hitta på en procentsats.

---

## Skills i `.claude/skills/`

Skillsen i `.claude/skills/` är kopior av superpowers, UI UX Pro Max och
frontend-design. De ligger i repot för att molnsessionerna inte kan installera
plugins. Var de kommer ifrån, vilken commit och vilken licens står i
`.claude/skills/KALLOR.md`.

- **Ändra dem aldrig för hand.** De uppdateras genom att hämtas på nytt från
  källan, och då byts commit och datum i `KALLOR.md`.
- Gäller en skill något annat än den här filen, till exempel om typsnitt,
  färger eller rundade former, vinner den här filen och designfilen.

---

## Innan du säger att något är klart

**Kör kontrollskriptet:** `node scripts/kontrollera.mjs`

Det går igenom alla sidor (19 just nu, nya mappar med `index.html` räknas av sig själva) och larmar för:

- obalanserade taggar, JavaScript som inte parsar, och mer än ett eget
  `<style>`-block
- `getElementById`-mål som inte finns, och dubbletter av id
- JSON-filer som inte parsar
- brutna interna länkar, relativa sökvägar och `url()` i `stil.css` som leder
  ingenstans
- obalanserade klamrar i CSS:en, och inmatningsfält under 16 px
- saknade eller felvända markörer för byggskriptet
- meny eller sidfot som skiljer sig mellan sidorna
- två skript på samma sida som deklarerar samma namn
- gamla typsnitt, monospace eller anrop till Google Fonts
- badge-id:n i `badges.js` som saknas i `profil.katalog` på servern, eller tvärtom

Det kan inte se hur sidan ser ut. **Kör därför även kontrollskriptet för
utseendet**, med den lokala servern igång i ett annat fönster:
`node scripts/kontrollera-utseende.mjs`. Det öppnar varje sida på 360 och
1440 px och larmar för:

- en sida som går att rulla i sidled
- knappar och länkar under 44 px höga på mobil (länkar mitt i löptext räknas inte)
- text med lägre kontrast än WCAG kräver: 4,5:1, och 3:1 för stor text. Text
  på bilder kontrolleras inte, så titta själv på den

Skriptet stoppar alla anrop till Supabase, så att en kontroll aldrig skapar
rundor eller väljer dagens fråga i den riktiga databasen. Behåll det.

Med `--bredd mobil` eller `--bredd dator` går det att köra dem var för sig
samtidigt, och med `--bilder <mapp utanför repot>` sparar det en skärmbild per sida och bredd.
Kända avvikelser står i `UNDANTAG` i skriptet, var och en med en motivering.
Listan ska krympa, inte växa.

Skriptet ser inte allt heller. Titta själv, på mobil och dator:
`node scripts/lokal-server.mjs` visar sajten som GitHub Pages gör, med rena
adresser och felsidan, och skriver ut adressen för mobilen på samma wifi.
Mobilen: inget bredare än 360 px och tryckytor minst 44 px.

**Kör bygget efter varje ändring i datafilerna:**
`node scripts/bygg-metadata.mjs`

---

## Arbetssätt

Jonte vill ha **ett steg i taget**, inte allt på en gång. Han bygger i GitHubs
webbgränssnitt och har inte programmeringsvana — förklara vad som ska klickas,
inte vad koden gör.

Han ställer bra kontrollfrågor. Tar han upp något som verkar fel, **kolla efter
i stället för att försvara.** Han har haft rätt varje gång.

Säg när något inte går. Att lova en funktion som kräver en server, eller att
ranka på ordet "hardstyle" mot sajter med tio års historik, hjälper ingen.
