/**
 * HARDLIST — hämtar nya releaser från Spotify och skriver data/releases.json
 *
 * Kör:  SPOTIFY_ID=xxx SPOTIFY_SECRET=yyy node scripts/hamta-releaser.mjs
 * Kräver Node 18+ (inbyggd fetch). Inga npm-paket.
 *
 * VIKTIGT: sedan mars 2026 kräver Spotify att den som äger appen har ett
 * aktivt Premium-abonnemang. Löper det ut slutar appen fungera direkt, och
 * börjar fungera igen när du förnyar.
 *
 * Endpoints som används:
 *   GET /search?type=artist        max limit är 10. Alla tio träffarna hämtas
 *                                  för att kunna kräva exakt namnmatch.
 *   GET /search?type=album&q=upc:  bekräftar Deezer-radarns fynd.
 *   GET /search?type=album&q=artist:"namn" tag:new
 *                                  en artists släpp de senaste två veckorna,
 *                                  både singlar och album i ett anrop.
 *   GET /artists/{id}/albums       max limit är 10, och svaret är grupperat per
 *                                  typ, INTE datumsorterat totalt — testat 18
 *                                  aug: en artist med sju album fick alla sju
 *                                  album först, sen tre singlar. Därför två
 *                                  separata frågor med varsin include_groups.
 *
 * Spotify räknar anropen i hinkar, en per grupp av adresser. Sökningarna har en
 * och diskografierna en annan, och en full hink stoppar inte den andra. Fram
 * till december 2026 behandlades de som en enda, så när diskografierna tog slut
 * efter 100 anrop avbröts allt, och sökningarna låg oanvända. Se HINKAR nedan.
 *
 * Ordning i varje körning:
 *   1. Deezer-radar över hela listan (scripts/deezer-radar.mjs). Gratis och
 *      utan dygnskvot.
 *   2. Spotify bekräftar varje nytt fynd via skivans UPC. Bara en skiva där
 *      någon av våra Spotify-artister står med godkänns — Deezer kan blanda
 *      ihop artister med samma namn, Spotify-ID:t kan inte det.
 * Bara i huvudkörningen, en gång per dygn (scripts/korschema.mjs):
 *   3. Sökvarvet: varje artist i listan söks direkt på Spotify. Fångar det
 *      Deezer saknar eller har under ett annat namn.
 *   4. Rotationen genom artisternas diskografier, så långt den hinken räcker.
 *      Långsam men säker, och visar vad sökningen eventuellt missar.
 *
 * Torrkörning:  node scripts/hamta-releaser.mjs --torrkorning
 *   Kör steg 1 och 2 och skriver ingenting.
 *               node scripts/hamta-releaser.mjs --bara-deezer
 *   Bara steg 1, utan ett enda Spotify-anrop.
 *
 * Test:  node scripts/test-releaser.mjs
 */

import { writeFile, readFile, mkdir, appendFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deezerRadar, normNamn, normTitel } from './deezer-radar.mjs';
import { huvudKvar } from './korschema.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/* ------------------------------------------------------------------ */
/* 1. SCENEN — inte en smaklista. Målet är att täcka alla stora namn   */
/*    så att sajten funkar för alla som kollar efter nya releaser.     */
/*    Genren styr färg och uppskattad BPM.                             */
/*    Giltiga: hardstyle | raw | uptempo | hardcore | frenchcore       */
/* ------------------------------------------------------------------ */
const ARTISTS = [
  /* --- euphoric / melodic hardstyle --- */
  { name: 'Headhunterz',            genre: 'hardstyle' },
  { name: 'Wildstylez',             genre: 'hardstyle' },
  { name: 'Brennan Heart',          genre: 'hardstyle' },
  { name: 'Da Tweekaz',             genre: 'hardstyle' },
  { name: 'Coone',                  genre: 'hardstyle' },
  { name: 'Atmozfears',             genre: 'hardstyle' },
  { name: 'D-Block & S-te-Fan',     genre: 'hardstyle' },
  { name: 'Sound Rush',             genre: 'hardstyle' },
  { name: 'Devin Wild',             genre: 'hardstyle' },
  { name: 'Refuzion',               genre: 'hardstyle' },
  { name: 'Audiotricz',             genre: 'hardstyle' },
  { name: 'Code Black',             genre: 'hardstyle' },
  { name: 'Noisecontrollers',       genre: 'hardstyle' },
  { name: 'Frontliner',             genre: 'hardstyle' },
  { name: 'Bass Modulators',        genre: 'hardstyle' },
  { name: 'Wasted Penguinz',        genre: 'hardstyle' },
  { name: 'Sub Sonik',              genre: 'hardstyle' },
  { name: 'Hard Driver',            genre: 'hardstyle' },
  { name: 'Sephyx',                 genre: 'hardstyle' },
  { name: 'Toneshifterz',           genre: 'hardstyle' },
  { name: 'Psyko Punkz',            genre: 'hardstyle' },
  { name: 'Zatox',                  genre: 'hardstyle' },

  /* --- raw / rawstyle --- */
  { name: 'Rebelion',               genre: 'raw' },
  { name: 'Sub Zero Project',       genre: 'raw' },
  { name: 'Warface',                genre: 'raw' },
  { name: 'D-Sturb',                genre: 'raw' },
  { name: 'Act of Rage',            genre: 'raw' },
  { name: 'Radical Redemption',     genre: 'raw' },
  { name: 'Ran-D',                  genre: 'raw' },
  { name: 'Adaro',                  genre: 'raw' },
  { name: 'Rooler',                 genre: 'raw' },
  { name: 'Frequencerz',            genre: 'raw' },
  { name: 'B-Front',                genre: 'raw' },
  { name: 'Phuture Noize',          genre: 'raw' },
  { name: 'Digital Punk',           genre: 'raw' },
  { name: 'Delete',                 genre: 'raw' },
  { name: 'Deluzion',               genre: 'raw', id: '3r40SMXcvhhDUE1xhU8MSB' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'E-Force',                genre: 'raw' },
  { name: 'Killshot',               genre: 'raw' },
  { name: 'Rejecta',                genre: 'raw' },
  { name: 'Riot Shift',             genre: 'raw' },
  { name: 'Unresolved',             genre: 'raw' },
  { name: 'Crypsis',                genre: 'raw' },
  { name: 'Regain',                 genre: 'raw' },
  { name: 'Aversion',               genre: 'raw' },
  { name: 'Never Surrender',        genre: 'raw' },
  { name: 'Vertile',                genre: 'raw' },
  { name: 'Requiem',                genre: 'raw' },

  /* --- uptempo --- */
  { name: 'Yoshiko',                genre: 'uptempo' },
  { name: 'Sickmode',               genre: 'uptempo' },
  { name: 'Bloodlust',              genre: 'uptempo' },
  { name: 'Deadly Guns',            genre: 'uptempo' },
  { name: 'Tha Watcher',            genre: 'uptempo' },
  { name: 'Dr. Donk',               genre: 'uptempo' },
  { name: 'Fraw',                   genre: 'uptempo' },

  /* --- hardcore --- */
  { name: 'Angerfist',              genre: 'hardcore' },
  { name: 'Partyraiser',            genre: 'hardcore' },
  { name: 'N-Vitral',               genre: 'hardcore' },
  { name: 'Miss K8',                genre: 'hardcore' },
  { name: 'Neophyte',               genre: 'hardcore' },
  { name: 'DJ Mad Dog',                genre: 'hardcore' },
  { name: 'Nosferatu',              genre: 'hardcore', id: '0S6b11xqvO6XOWZSukSjiY' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Tha Playah',             genre: 'hardcore' },
  { name: 'Furyan',                 genre: 'hardcore' },
  { name: 'Destructive Tendencies', genre: 'hardcore' },
  { name: 'Evil Activities',        genre: 'hardcore' },
  { name: 'Paul Elstak',            genre: 'hardcore' },

  /* --- frenchcore ---
     Stod förut under hardcore och uptempo. Hard techno togs bort ur listan i
     december 2026: det är en egen värld, inte en gren av det här. */
  { name: 'Dr. Peacock',            genre: 'frenchcore' },
  { name: 'Sefa',                   genre: 'frenchcore' },
  { name: 'Billx',                  genre: 'frenchcore' },
  { name: 'Radium',                 genre: 'frenchcore', id: '5YG7cC1VX7Nh7AjUOf6PcG' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'The Sickest Squad',      genre: 'frenchcore' },
  { name: 'Hyrule War',             genre: 'frenchcore' },
  { name: "D'Ort",                  genre: 'frenchcore' },
  { name: 'Tieum',                  genre: 'frenchcore' },
  { name: 'Maissouille',            genre: 'frenchcore' },
  { name: 'Le Bask',                genre: 'frenchcore' },
  { name: 'D-Frek',                 genre: 'frenchcore' },
  { name: 'Remzcore',               genre: 'frenchcore' },
  { name: 'Sickdellic',             genre: 'frenchcore' },

  /* --- saknades tidigare --- */
  { name: 'KELTEK',                 genre: 'hardstyle' },
  { name: 'The Purge',              genre: 'raw' },
  { name: 'Jay Reeve',              genre: 'raw' },
  { name: 'Primeshock',             genre: 'hardstyle' },
  { name: 'Nolz',                   genre: 'uptempo' },

  /* --- fler euphoric --- */
  { name: 'Showtek',                    genre: 'hardstyle' },
  { name: 'Technoboy',                  genre: 'hardstyle' },
  { name: 'Tuneboy',                    genre: 'hardstyle' },
  { name: 'DJ Isaac',                   genre: 'hardstyle' },
  { name: 'The Prophet',                genre: 'hardstyle' },
  { name: 'Zany',                       genre: 'hardstyle' },
  { name: 'Deepack',                    genre: 'hardstyle' },
  { name: 'Donkey Rollers',             genre: 'hardstyle' },
  { name: 'Pavo',                       genre: 'hardstyle' },
  { name: 'Builder',                    genre: 'hardstyle' },
  { name: 'Alpha²',                     genre: 'hardstyle' },
  { name: 'Max Enforcer',               genre: 'hardstyle' },
  { name: 'JDX',                        genre: 'hardstyle' },
  { name: 'Aftershock',                 genre: 'hardstyle', id: '6KlY7jizsLWQcXR1F2Sn9j' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Ecstatic',                   genre: 'hardstyle' },
  { name: 'Galactixx',                  genre: 'hardstyle' },
  { name: 'Level One',                  genre: 'hardstyle' },
  { name: 'Rebourne',                   genre: 'hardstyle' },
  { name: 'Bass Chaserz',               genre: 'hardstyle' },
  { name: 'Envine',                     genre: 'hardstyle' },
  { name: 'Dailucia',                   genre: 'hardstyle' },
  { name: 'The Pitcher',                genre: 'hardstyle' },
  { name: 'Bioweapon',                  genre: 'hardstyle' },

  /* --- fler raw --- */
  { name: 'Titan',                      genre: 'raw' },
  { name: 'Chapter V',                  genre: 'raw' },
  { name: 'Nightcraft',                 genre: 'raw' },
  { name: 'Outsiders',                  genre: 'raw' },
  { name: 'Scarra',                     genre: 'raw' },
  { name: 'Imperatorz',                 genre: 'raw' },
  { name: 'Deetox',                     genre: 'raw' },
  { name: 'Gunz for Hire',              genre: 'raw' },
  { name: 'Minus Militia',              genre: 'raw' },
  { name: 'Chain Reaction',             genre: 'raw', id: '2voeq1SXqaRk45wpKHJhgz' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Sogma',                      genre: 'raw' },
  { name: 'Cryex',                      genre: 'raw' },
  { name: 'So Juice',                   genre: 'raw' },
  { name: 'Exproz',                     genre: 'raw' },
  { name: 'Kronos',                     genre: 'raw', id: '2B3mYtzGes0f92Yfn4mVQD' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'The Saints',                 genre: 'raw' },
  { name: 'Villain',                    genre: 'raw', id: '7iajTuviby3038TmfrpvZ3' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'D-Charged',                  genre: 'raw' },
  { name: 'Dimitri K',                  genre: 'uptempo' },
  { name: 'Sovereign King',             genre: 'raw', id: '4Ub0mdQEa3RhAfwWgVXp46' }, // döpt om från "Sovereign" + pinnat — det kortare namnet gav fel artist

  /* --- fler uptempo --- */
  { name: 'Ncrypta',                    genre: 'uptempo' },
  { name: 'BOMBSQUAD',                  genre: 'uptempo' },
  { name: 'MC Nolz',                    genre: 'uptempo' },

  /* --- fler hardcore --- */
  { name: 'Broken Minds',               genre: 'hardcore' },
  { name: 'Meccano Twins',              genre: 'hardcore' },
  { name: 'Art of Fighters',            genre: 'hardcore' },
  { name: 'Tommyknocker',               genre: 'hardcore' },
  { name: 'Amnesys',                    genre: 'hardcore' },
  { name: 'Unexist',                    genre: 'hardcore' },
  { name: 'Re-Style',                   genre: 'hardcore' },
  { name: 'Hellsystem',                 genre: 'hardcore' },
  { name: 'Ophidian',                   genre: 'hardcore' },
  { name: 'Catscan',                    genre: 'hardcore' },
  { name: 'D-Fence',                    genre: 'hardcore' },
  { name: 'Andy The Core',              genre: 'hardcore' },
  { name: 'The Melodyst',               genre: 'hardcore' },
  { name: 'Drokz',                      genre: 'hardcore' },
  { name: 'Deathmachine',               genre: 'hardcore' },

  /* --- fler uptempo --- */
  { name: 'Lil Texas',                  genre: 'uptempo' },

  /* --- euphoric, omgång 2 --- */
  { name: 'Scope DJ',                    genre: 'hardstyle' },
  { name: 'A-lusion',                    genre: 'hardstyle' },
  { name: 'DJ Duro',                     genre: 'hardstyle' },
  { name: 'Hardheadz',                   genre: 'hardstyle' },
  { name: 'Demi Kanon',                  genre: 'hardstyle' },
  { name: 'A-RIZE',                      genre: 'hardstyle' },
  { name: 'Ghost Stories',               genre: 'hardstyle' },
  { name: 'Lady Faith',                  genre: 'hardstyle' },
  { name: 'High Resistance',             genre: 'hardstyle' },
  { name: 'Betavoice',                   genre: 'hardstyle' },
  { name: 'Retrospect',                  genre: 'hardstyle', id: '3SpBPLBqsJo9sW5KQUXm8q' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Crystal Lake',                genre: 'hardstyle', id: '1VfMvNSQzxakpBBo9yzudk' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Emphasis',                    genre: 'hardstyle', id: '6Eo58FM6qYycr3oP9BIeca' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Audiofreq',                   genre: 'hardstyle' },
  { name: 'Dr. Rude',                    genre: 'hardstyle' },
  { name: 'Fenix',                       genre: 'hardstyle', id: '7kBTFueiOHgnbxQB4IedXI' }, // pinnat — automatisk sökning hittade fel artist

  /* --- raw, omgång 2 --- */
  { name: 'ANDY SVGE',                   genre: 'raw' },
  { name: 'ERABREAK',                    genre: 'raw' },
  { name: 'Thyron',                      genre: 'raw' },
  { name: 'Wolv',                        genre: 'raw' },
  { name: 'Disarray',                    genre: 'raw', id: '717HuchTIxNX4TLjDPclE3' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Michael Phase',               genre: 'raw' },
  { name: 'Crossfight',                  genre: 'raw' },
  { name: 'Sledgehammers',               genre: 'raw' },
  { name: 'Sasha F',                     genre: 'raw' },
  { name: 'Avoc',                        genre: 'raw' },
  { name: 'Retaliation',                 genre: 'raw', id: '33WbKYUz0YIPwtO0HKTJX7' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'JNXD',                        genre: 'raw' },
  { name: 'Inflame',                     genre: 'raw' },
  { name: 'Brutalizer',                  genre: 'raw', id: '6416cEVN24ELoGBIrpTsUe' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Flux Overload',               genre: 'raw' },
  { name: 'Miss M',                      genre: 'raw' },
  { name: 'Doris',                       genre: 'hardcore' },

  /* --- uptempo, omgång 2 --- */
  { name: 'Cybergore',                   genre: 'uptempo' },

  /* --- hardcore, omgång 2 --- */
  { name: 'Pinotello',                   genre: 'hardcore' },
  { name: 'Da Mouth Of Madness',         genre: 'hardcore' },
  { name: 'Endymion',                    genre: 'hardcore' },

  /* --- euphoric, omgång 3 --- */
  { name: 'TAC Team',                      genre: 'hardstyle' },
  { name: 'Wildfyre',                      genre: 'hardstyle' },
  { name: 'Xense',                         genre: 'hardstyle' },
  { name: 'Zero Days',                     genre: 'hardstyle' },
  { name: 'Aztech',                        genre: 'hardstyle', id: '5BwHAtNpcEoDlIQqaBCBvc' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Crisis Era',                    genre: 'hardstyle' },
  { name: 'Firelite',                      genre: 'hardstyle' },
  { name: 'The Vision',                    genre: 'hardstyle', id: '1DV44qE0qBvaYO1q1cXT0f' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Digital Madness',               genre: 'hardstyle' },
  { name: 'Clockartz',                     genre: 'hardstyle' },
  { name: 'Adrenalize',                    genre: 'hardstyle' },
  { name: 'Degos & Re-Done',               genre: 'hardstyle' },
  { name: 'MERYLL',                        genre: 'hardstyle' },
  { name: 'Drean',                         genre: 'hardstyle' },
  { name: 'Serzo',                         genre: 'hardstyle' },
  { name: 'Caelum',                        genre: 'hardstyle', id: '4rurguPt7zC7a60LfcPDUM' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Boray',                         genre: 'hardstyle' },
  { name: 'Max Alexander',                 genre: 'hardstyle' },
  { name: 'Snowflake',                     genre: 'hardstyle', id: '1rPM4GwuDLiRsMX0rfNNg5' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Alee',                          genre: 'hardstyle', id: '07E7avQ9K8W8Gr6BCx8aU9' }, // pinnat — verifierat via hardstyle.com
  { name: 'Bright Visions',                genre: 'raw' },
  { name: 'B-Freqz',                       genre: 'hardstyle' },
  { name: 'NeoBallisticz',                 genre: 'hardstyle' },
  { name: 'Hypnose',                       genre: 'hardstyle' },
  { name: 'Distinction',                   genre: 'hardstyle' },
  { name: 'Mark Vayne',                    genre: 'hardstyle' },
  { name: 'Phyric',                        genre: 'hardstyle' },
  { name: 'TNT',                           genre: 'hardstyle' },

  /* --- raw, omgång 3 --- */
  { name: 'Toza',                          genre: 'raw' },
  { name: 'The Straikerz',                 genre: 'raw' },
  { name: 'Adjuzt',                        genre: 'raw' },
  { name: 'Dual Damage',                   genre: 'raw' },
  { name: 'Vexxed',                        genre: 'raw', id: '49QBXRxNfA7BBLMqRIB8jY' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'DEEZL',                         genre: 'raw' },
  { name: 'GLDY LX',                       genre: 'raw' },
  { name: 'Mish',                          genre: 'raw' },
  { name: 'Infliction',                    genre: 'raw' },
  { name: 'Levenkhan',                     genre: 'raw' },
  { name: 'Tharken',                       genre: 'uptempo' },
  { name: 'Satirized',                     genre: 'raw' },
  { name: 'The Dope Doctor',               genre: 'raw' },
  { name: 'Vasto',                         genre: 'raw', id: '35l9BKzdhvLy5HOC50NECa' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Livid',                         genre: 'raw', id: '3GvnEADrxf9LST8avbLuMe' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Kenai',                         genre: 'raw', id: '4bdnTbi7xnUA1rwBgSO3d7' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Karbyde',                       genre: 'raw' },
  { name: 'T-Junction',                    genre: 'raw' },
  { name: 'Unfused',                       genre: 'raw' },
  { name: 'Sakyra',                        genre: 'raw' },
  { name: 'Trespassed',                    genre: 'raw' },
  { name: 'Major Conspiracy',              genre: 'hardcore' },
  { name: 'Code Crime',                    genre: 'raw' },
  { name: 'Decim8',                        genre: 'raw' },
  { name: 'Re-Mind',                       genre: 'raw' },
  { name: 'Invictuz',                      genre: 'raw' },
  { name: 'Hardphonix',                    genre: 'raw' },
  { name: 'Arzadous',                      genre: 'raw' },
  { name: 'GVBRX',                         genre: 'raw' },
  { name: 'Anklebreaker',                  genre: 'raw' },
  { name: 'Bass Prototype',                genre: 'raw' },
  { name: 'Invector',                      genre: 'raw' },
  { name: 'AlexSo',                        genre: 'raw', id: '1zMyfwOOmRRq0yjIxpN3kN' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Vazooka',                       genre: 'raw' },
  { name: 'Jonjo',                         genre: 'raw' },
  { name: 'Rab-Beat',                      genre: 'raw' },
  { name: 'SL Complex',                    genre: 'raw' },
  { name: 'Yhimself',                      genre: 'raw' },
  { name: 'Baq',                           genre: 'raw' },
  { name: 'D-Attack',                      genre: 'raw' },
  { name: 'MasterOfTime',                  genre: 'raw' },
  { name: 'Tigaiko',                       genre: 'raw' },
  { name: 'Minoz',                         genre: 'raw' },
  { name: 'TWSTD',                         genre: 'raw', id: '2AXbtYVmNaN2RMv4Z0T24f' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Outbreak',                      genre: 'raw', id: '5tlPrdBVJtoK1uWzzFs4M1' }, // pinnat — automatisk sökning hittade fel artist, lågt lyssnarantal på nya ID:t, dubbelkolla manuellt
  { name: 'Stormerz',                      genre: 'raw' },
  { name: 'Danny Scandal',                 genre: 'raw' },
  { name: 'Barber',                        genre: 'uptempo' },

  /* --- uptempo, omgång 3 --- */
  { name: 'Lekkerfaces',                   genre: 'uptempo' },
  { name: 'Krowdexx',                      genre: 'uptempo' },
  { name: 'Anderex',                       genre: 'uptempo' },
  { name: 'Luminite',                      genre: 'uptempo' },
  { name: 'Mutilator',                     genre: 'uptempo', id: '3AkGIMk9xwDj4A5ttNBPiN' }, // pinnat — automatisk sökning hittade fel artist
  { name: 'Dither',                        genre: 'uptempo' },
  { name: 'Irradiate',                     genre: 'uptempo' },
  { name: 'GPF',                           genre: 'uptempo' },
  { name: 'Odium',                         genre: 'uptempo' },
  { name: 'Rawframez',                     genre: 'uptempo' },
  { name: 'Unproven',                      genre: 'uptempo' },
  { name: 'EQUAL2',                        genre: 'uptempo' },
  { name: 'Hysta',                         genre: 'uptempo' },
  { name: 'Neroz',                         genre: 'uptempo' },
  { name: 'Sins Of Insanity',              genre: 'uptempo' },
  { name: 'I Giocatori',                   genre: 'uptempo' },
  { name: 'Maxtreme',                      genre: 'uptempo' },
  { name: 'TNYA',                          genre: 'uptempo' },
  { name: 'Geck-O',                        genre: 'uptempo' },

  /* --- hardcore, omgång 3 --- */
  { name: 'Anime',                         genre: 'hardcore' },
  { name: 'Bloodfire',                     genre: 'hardcore' },
  { name: 'Bodyshock',                     genre: 'hardcore' },
  { name: 'Chaos Project',                 genre: 'hardcore' },
  { name: 'Djipe',                         genre: 'hardcore' },
  { name: 'F. Noize',                      genre: 'hardcore' },
  { name: 'Hardbouncer',                   genre: 'hardcore' },
  { name: 'I:gor',                         genre: 'hardcore' },
  { name: 'Korsakoff',                     genre: 'hardcore' },
  { name: 'Kurwastyle Project',            genre: 'hardcore' },
  { name: 'LunaKorpz',                     genre: 'hardcore' },
  { name: 'Noisekick',                     genre: 'hardcore' },
  { name: 'Paranoizer',                    genre: 'hardcore' },
  { name: 'Spitnoise',                     genre: 'uptempo' },
  { name: 'TerrorClown',                   genre: 'hardcore' },
  { name: 'The Dark Horror',               genre: 'hardcore' },
  { name: 'The Destroyer',                 genre: 'hardcore' },
  { name: 'The Viper',                     genre: 'hardcore' },
  { name: 'Cryogenic',                     genre: 'hardcore' },
  { name: 'Jean Marie',                    genre: 'hardcore' },
  { name: 'GridKiller',                    genre: 'hardcore' },
  { name: 'The Darkraver',                 genre: 'hardcore' },
  { name: 'DJ Vince',                      genre: 'hardcore' },

  /* Tillagda i december 2026. Det är de namn Deezer oftast nämner som liknande
     artister till dem ovan, och de som gästat dem flest gånger, kontrollerade mot
     skivbolag och samarbeten.
     larsIn: namnet delas med helt andra artister, så ID:t tas först från en skiva
     där en känd artist står med, aldrig ur en sökning på namnet. */
  { name: 'Mark With A K',                 genre: 'hardstyle' },
  { name: 'Tatanka',                       genre: 'hardstyle' },
  { name: 'Project One',                   genre: 'hardstyle' },
  { name: 'LNY TNZ',                       genre: 'hardstyle' },
  { name: 'DJ Thera',                      genre: 'hardstyle' },
  { name: 'Blutonium Boy',                 genre: 'hardstyle' },
  { name: 'Unsenses',                      genre: 'hardstyle' },
  { name: 'Ephoric',                       genre: 'hardstyle' },
  { name: 'DROPiXX',                       genre: 'hardstyle' },
  { name: 'Synthsoldier',                  genre: 'hardstyle' },
  { name: 'Pherato',                       genre: 'hardstyle' },
  { name: 'Nexone',                        genre: 'hardstyle' },
  { name: 'Macby',                         genre: 'hardstyle' },
  { name: 'Shadow Legacy',                 genre: 'hardstyle' },
  { name: 'Loic D',                        genre: 'hardstyle' },
  { name: 'Pat B',                         genre: 'hardstyle' },
  { name: '4444 OF A KIND',                genre: 'hardstyle' },
  { name: 'Solstice',                      genre: 'hardstyle', larsIn: true },
  { name: 'Sylence',                       genre: 'hardstyle', larsIn: true },
  { name: 'Ruthless',                      genre: 'hardstyle', larsIn: true },
  { name: 'Rayzen',                        genre: 'raw' },
  { name: 'Crude Intentions',              genre: 'raw' },
  { name: 'Cardination',                   genre: 'raw' },
  { name: 'Hyperverb',                     genre: 'raw' },
  { name: 'BMBERJCK',                      genre: 'raw' },
  { name: 'Hardwaxx',                      genre: 'raw' },
  { name: 'More Kords',                    genre: 'raw' },
  { name: 'Heavy Resistance',              genre: 'raw' },
  { name: 'Omnya',                         genre: 'raw' },
  { name: 'Damaxy',                        genre: 'raw' },
  { name: 'Forsaken Two',                  genre: 'raw' },
  { name: 'UNRAVELD',                      genre: 'raw' },
  { name: 'Bumloco',                       genre: 'raw' },
  { name: 'Exoform',                       genre: 'raw' },
  { name: 'D-Verze',                       genre: 'raw' },
  { name: 'Harde Kwark',                   genre: 'raw' },
  { name: 'Dikke Baap',                    genre: 'raw' },
  { name: 'Malice',                        genre: 'raw', larsIn: true },
  { name: 'High Voltage',                  genre: 'raw', larsIn: true },
  { name: 'The Smiler',                    genre: 'raw', larsIn: true },
  { name: 'Dead X',                        genre: 'raw', larsIn: true },
  { name: 'Unload',                        genre: 'raw', larsIn: true },
  { name: 'Crypton',                       genre: 'raw', larsIn: true },
  { name: 'NSIDE',                         genre: 'raw', larsIn: true },
  { name: 'Detailed',                      genre: 'raw', larsIn: true },
  { name: 'Teal',                          genre: 'raw', larsIn: true },
  { name: 'Révélation',                    genre: 'raw', larsIn: true },
  { name: 'Noxiouz',                       genre: 'uptempo' },
  { name: 'Soulblast',                     genre: 'uptempo' },
  { name: 'Revealer',                      genre: 'uptempo' },
  { name: 'Juliex',                        genre: 'uptempo' },
  { name: 'Mind Compressor',               genre: 'uptempo' },
  { name: 'Reflexx',                       genre: 'uptempo' },
  { name: 'HET POMPSTATION',               genre: 'uptempo' },
  { name: 'Cyber Gunz',                    genre: 'uptempo' },
  { name: 'Opgekonkerd',                   genre: 'uptempo' },
  { name: 'R3TRIX',                        genre: 'uptempo' },
  { name: 'Brutal Theory',                 genre: 'uptempo' },
  { name: 'Elite Enemy',                   genre: 'uptempo' },
  { name: 'NRKI',                          genre: 'uptempo' },
  { name: 'N-XD',                          genre: 'uptempo' },
  { name: 'Crusherz',                      genre: 'uptempo' },
  { name: 'Unicorn On K',                  genre: 'uptempo' },
  { name: 'illuszion',                     genre: 'uptempo' },
  { name: 'Gezellige Uptempo',             genre: 'uptempo' },
  { name: 'EZG',                           genre: 'uptempo' },
  { name: 'PEYGAN',                        genre: 'uptempo' },
  { name: 'Bössels',                       genre: 'uptempo' },
  /* Slowtempo och krach är grenar av uptempo och har därför uptempos färg.
     Tillagda på juldagen 2026, på Jontes önskan. */
  { name: 'Noiseflow',                     genre: 'uptempo' },
  { name: 'Colin Hennerz',                 genre: 'uptempo' },
  { name: 'Krachmatt',                     genre: 'uptempo' },
  { name: 'luvvtige',                      genre: 'uptempo' },
  { name: 'ijgenweis',                     genre: 'uptempo' },
  { name: 'Antenora',                      genre: 'uptempo' },
  { name: 'Invaderz',                      genre: 'uptempo' },
  { name: 'Schlot',                        genre: 'uptempo', larsIn: true },
  { name: 'Hyser',                         genre: 'uptempo', larsIn: true },
  { name: 'RWF',                           genre: 'uptempo', larsIn: true },
  { name: 'Vane',                          genre: 'uptempo', larsIn: true },
  { name: 'Plus+',                         genre: 'uptempo', larsIn: true },
  { name: 'Kemal',                         genre: 'uptempo', larsIn: true },
  { name: 'Albino',                        genre: 'uptempo', larsIn: true },
  { name: 'STV',                           genre: 'uptempo', larsIn: true },
  { name: 'Abaddon',                       genre: 'uptempo', larsIn: true },
  { name: 'Kili',                          genre: 'uptempo', larsIn: true },
  { name: 'Eternal Riot',                  genre: 'uptempo', larsIn: true },
  { name: 'Lady Dammage',                  genre: 'hardcore' },
  { name: 'The Stunned Guys',              genre: 'hardcore' },
  { name: 'Day-Mar',                       genre: 'hardcore' },
  { name: 'Chaotic Hostility',             genre: 'hardcore' },
  { name: 'Access One',                    genre: 'hardcore' },
  { name: 'Javi Boss',                     genre: 'hardcore' },
  { name: 'The Masochist',                 genre: 'hardcore' },
  { name: 'House Of Madness',              genre: 'hardcore' },
  { name: 'DJ Buzz Fuzz',                  genre: 'hardcore' },
  { name: 'D-Ceptor',                      genre: 'hardcore' },
  { name: 'Nitrogenetics',                 genre: 'hardcore' },
  { name: 'Painbringer',                   genre: 'hardcore' },
  { name: 'Hans Glock',                    genre: 'hardcore' },
  { name: 'Starving Insect',               genre: 'hardcore' },
  { name: 'Jur Terreur',                   genre: 'hardcore' },
  { name: 'Rosbeek',                       genre: 'hardcore' },
  { name: 'Cosy Nghtmre',                  genre: 'hardcore' },
  { name: 'Drs',                           genre: 'hardcore', larsIn: true },
  { name: 'Bulletproof',                   genre: 'hardcore', larsIn: true },
  { name: 'Restrained',                    genre: 'hardcore', larsIn: true },
  { name: 'Detest',                        genre: 'hardcore', larsIn: true },
  { name: 'MBK',                           genre: 'hardcore', larsIn: true },
  { name: 'Manifest Destiny',              genre: 'hardcore', larsIn: true },
  { name: 'Panic',                         genre: 'hardcore', larsIn: true },
  { name: 'Kasparov',                      genre: 'hardcore', larsIn: true },
  { name: 'Promo',                         genre: 'hardcore', larsIn: true },
  { name: 'Deathroar',                     genre: 'frenchcore' },
  { name: 'Mr. Bassmeister',               genre: 'frenchcore' },
  { name: 'Mr. Ivex',                      genre: 'frenchcore' },
  { name: 'Sprinky',                       genre: 'frenchcore' },
  { name: 'Discipl!ne',                    genre: 'frenchcore' },
  { name: 'DJ Mutante',                    genre: 'frenchcore' },
  { name: 'Toxic Twins',                   genre: 'frenchcore', larsIn: true },
  { name: 'Psiko',                         genre: 'frenchcore', larsIn: true },
  { name: 'El Desperado',                  genre: 'frenchcore', larsIn: true }
];

/* Hur många dagar bakåt som hämtas och behålls, allt äldre rensas ur
   data/releases.json. Två veckor, samma som Spotifys tag:new. Med sju dagar var
   listan nästan tom de veckor då få släpper något, som mellan jul och nyår.
   Måste matcha DAGAR_VISAS och DAGAR_VISAS_ALBUM i rader.js. */
const DAGAR_BAKAT = 14;
const DAGAR_BAKAT_ALBUM = 30;
const fonsterFor = typ => typ === 'album' ? DAGAR_BAKAT_ALBUM : DAGAR_BAKAT;

/* Uppskattad BPM per genre. Spotify slutade ge ut BPM till nya appar
   i november 2024, så den här siffran är en gissning per genre.
   Vill du ha exakt BPM: skriv in den i OVERRIDE nedan. */
const BPM_PER_GENRE = { hardstyle: 150, raw: 155, uptempo: 200, hardcore: 190, frenchcore: 200 };

/* --- Kvotskydd ---------------------------------------------------------
   Development Mode har en daglig kvot per utvecklarkonto, uppdelad i hinkar.
   Spotify säger inte hur stora de är. Uppmätt i de egna körningarna aug–dec 2026:

   diskografi  /artists/{id}/albums. Exakt 100 anrop per dygn, varje dag.
   sok         /search. Okänd. Den 17 augusti gick minst 250 sökningar på fem
               timmar utan stopp. Taket nedan är vårt eget. Når vi Spotifys
               gräns sparas den i status.json och gäller i GRANS_DAGAR, sedan
               prövas den på nytt.

   Dygnet räknas från hinkens första anrop, inte från midnatt. Därför sparas
   starten och antalet i status.json, så att flera körningar samma dag delar på
   samma räkning. */
const HINKAR = {
  sok:        { namn: 'sökningarna',  tak: 600 },
  diskografi: { namn: 'diskografierna', tak: 100 }
};
const DYGN = 24 * 3600e3;
const GRANS_DAGAR = 14;
/* Så många anrop sparas åt bekräftelserna när varven är klara. Ett nytt släpp på
   eftermiddagen ska inte behöva vänta till morgonen. */
const SOK_RESERV = 60;
const DISKOGRAFI_RESERV = 6;
/* Rotationens del åt album. Den hade egna anrop förut också, men kom sist och
   fick aldrig köra, eftersom hinken alltid var tom innan. */
const ALBUM_ANROP_PER_KORNING = 20;
/* Minsta antal följare för att en namnträff ska godtas — men bara när Spotify
   faktiskt lämnar ut siffran. Sedan de tog bort fältet ur söksvaret ligger
   kontrollen vilande. Den vaknar av sig själv om fältet återkommer. */
const MIN_FOLJARE  = 2000;
const MAX_VANTAN   = 600;   /* längsta enskilda väntan vi accepterar, sekunder */
/* Hela körningen inklusive Deezer-radarn, sekunder. 240s marginal under jobbets
   timeout-minutes (25 min = 1500s), så att status och releaser hinner skrivas
   och committas även när Spotify bromsar i slutet. */
const TIDSBUDGET   = 1260;
/* Radarn tar runt sex minuter. Taket hindrar ett segt Deezer från att äta
   tiden rotationen behöver — det radarn missar tar rotationen ändå. */
const DEEZER_BUDGET = 600;
/* Högst så många fynd bekräftas per körning. Normalt räcker en handfull, men
   dagen efter att listan fått nya artister kan det vara många. Resten prövas i
   nästa körning. */
const BEKRAFTA_TAK = 150;
const PAUS         = 300;

/* Manuell BPM för enskilda spår: "Artist – Titel": BPM */
const OVERRIDE = {
  // 'Yoshiko – Some Track': 203
};

/* ------------------------------------------------------------------ */

const ID = process.env.SPOTIFY_ID;
const SECRET = process.env.SPOTIFY_SECRET;

if (!ID || !SECRET) {
  console.error('Saknar SPOTIFY_ID / SPOTIFY_SECRET. Sätt dem som miljövariabler och kör igen.');
  process.exit(1);
}

const STATE_FIL  = resolve(ROOT, 'data/artist-ids.json');
const REL_FIL    = resolve(ROOT, 'data/releases.json');
const STATUS_FIL = resolve(ROOT, 'data/status.json');
/* Varje Deezer-fynd som Spotify prövat, godkänt eller avvisat, nycklat på
   UPC. Utan den skulle samma avvisade skiva kosta ett anrop varje morgon i
   upp till trettio dagar. */
const UPC_FIL    = resolve(ROOT, 'data/streckkoder.json');

/* --bara-deezer finns för dagar när Spotify bromsar: radarn kostar ingen
   kvot, och fynden visar vad bekräftelsen skulle kosta innan den körs. */
const BARA_DEEZER = process.argv.includes('--bara-deezer');
const TORR = BARA_DEEZER || process.argv.includes('--torrkorning');

/* Höjs när cachen måste kastas.
   1 → sparade felmatchningar (Killshot → Eminem, Malice → GACKT)
   2 → krävde exakt namnmatchning, men godtog vem som helst med rätt namn
   3 → kräver dessutom MIN_FOLJARE, efter att en okänd "Kill The Bass" med
       180 följare kommit in i flödet */
const CACHE_VERSION = 3;

let state = { version: CACHE_VERSION, ids: {}, nextIndex: 0 };
let anrop = 0;
/* { start, anrop, oppnar, grans, gransDag } per hink, sparas i status.json. */
const kvot = { sok: {}, diskografi: {} };
const T0 = Date.now();
const forbrukat = () => Math.round((Date.now() - T0) / 1000);

/* Rå sekundsiffra säger ingenting. 1905 låter lite, men är en halvtimme. */
function lasbarTid(sek){
  if (sek < 90) return `${sek} sekunder`;
  if (sek < 5400) return `${Math.round(sek / 60)} minuter`;
  return `${(sek / 3600).toFixed(1)} timmar`;
}

async function lasJson(fil, fallback) {
  try { return JSON.parse(await readFile(fil, 'utf8')); } catch { return fallback; }
}

async function skrivJson(fil, data) {
  /* Andra skyddet utöver return-satsen i run(). En torrkörning som skriver
     ofullständig data är exakt det som raderat releaselistan förut. */
  if (TORR) throw new Error(`Torrkörning försökte skriva ${fil} — avbryter.`);
  await mkdir(resolve(ROOT, 'data'), { recursive: true });
  await writeFile(fil, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

async function getToken() {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: 'Basic ' + Buffer.from(`${ID}:${SECRET}`).toString('base64')
    },
    body: 'grant_type=client_credentials'
  });
  if (!res.ok) throw new Error(`Token misslyckades: ${res.status}`);
  return (await res.json()).access_token;
}

/* Stopp avbryter hela körningen, HinkSlut bara det som använder samma hink. */
class Stopp extends Error {}
class HinkSlut extends Error {}

const hinkFor = path => path.startsWith('/search') ? 'sok' : 'diskografi';

function lasKvot(sparad) {
  for (const h of Object.keys(HINKAR)) {
    const k = sparad?.[h] || {};
    kvot[h] = {
      start: k.start || null, anrop: Number(k.anrop) || 0, oppnar: k.oppnar || null,
      grans: k.grans || null, gransDag: k.gransDag || null
    };
    if (kvot[h].gransDag && Date.now() - Date.parse(kvot[h].gransDag) > GRANS_DAGAR * DYGN) {
      kvot[h].grans = kvot[h].gransDag = null;
    }
  }
}

/* Hur många anrop hinken har kvar just nu. */
function plats(h, reserv = 0) {
  const k = kvot[h], nu = Date.now();
  if (k.oppnar && nu >= Date.parse(k.oppnar)) Object.assign(k, { oppnar: null, start: null, anrop: 0 });
  if (k.start && nu - Date.parse(k.start) >= DYGN) Object.assign(k, { start: null, anrop: 0 });
  if (k.oppnar) return 0;
  return Math.max(0, Math.min(HINKAR[h].tak, k.grans || Infinity) - reserv - k.anrop);
}

/* Morgonen startar aldrig på sekunden samma tid. Kommer den lite tidigare än
   i går är hinken fortfarande gårdagens, och öppnar om en stund. Utan väntan hade
   hela varvet hoppats över den dagen. */
async function vantaIn(h, reserv) {
  if (plats(h, reserv)) return;
  const k = kvot[h];
  const ms = (k.oppnar ? Date.parse(k.oppnar) : Date.parse(k.start) + DYGN) - Date.now() + 1000;
  if (!(ms > 0 && ms <= MAX_VANTAN * 1000 && forbrukat() + ms / 1000 < TIDSBUDGET)) return;
  console.log(`Väntar ${lasbarTid(Math.ceil(ms / 1000))} på att ${HINKAR[h].namn} ska öppna.`);
  await new Promise(r => setTimeout(r, ms));
}

function slutText(h) {
  const k = kvot[h];
  return k.oppnar
    ? `Spotify har stängt ${HINKAR[h].namn} i ${lasbarTid(Math.round((Date.parse(k.oppnar) - Date.now()) / 1000))}.`
    : `Dygnets anrop för ${HINKAR[h].namn} är slut (${k.anrop}).`;
}

async function api(path, token, forsok = 0) {
  const h = hinkFor(path), k = kvot[h];
  if (forbrukat() > TIDSBUDGET) {
    throw new Stopp(`Tidsbudgeten (${TIDSBUDGET}s) nådd. Sparar och avslutar.`);
  }
  if (!plats(h)) throw new HinkSlut(slutText(h));

  const res = await fetch('https://api.spotify.com/v1' + path, {
    headers: { Authorization: 'Bearer ' + token }
  });

  if (res.status === 429) {
    let reason = '';
    try { reason = (await res.clone().json())?.error?.reason || ''; } catch {}
    const wait = Number(res.headers.get('retry-after')) || 2;

    /* Två helt olika saker döljer sig bakom 429:

       QUOTA_EXCEEDED  hinken är tom. Väntan mäts oftast i timmar, och fler
                       försök gör bara saken värre.
       Vanlig 429      för många anrop på kort tid. Vänta ut den.

       Spotify sätter inte alltid reason, så väntetiden får också avgöra. */
    const tom = reason === 'QUOTA_EXCEEDED' || wait > MAX_VANTAN;
    if (wait > MAX_VANTAN) {
      k.oppnar = new Date(Date.now() + wait * 1000).toISOString();
      /* Gränsen är bara känd om alla anrop i dygnet är räknade. Några få betyder
         att räkningen började mitt i, eller att en annan app delar kvoten. */
      if (k.anrop >= 50) Object.assign(k, { grans: k.anrop, gransDag: new Date().toISOString() });
      throw new HinkSlut(slutText(h));
    }
    if (forbrukat() + wait > TIDSBUDGET) {
      throw new Stopp(
        `Väntan på ${lasbarTid(wait)} ryms inte i tidsbudgeten. Sparar och avslutar. ` +
        'Nästa körning fortsätter där den slutade.'
      );
    }
    if (forsok >= 3) throw new Error(`${path} → 429, gav upp efter 4 försök`);

    console.log(`  rate limit — väntar ${wait}s (försök ${forsok + 1})`);
    await new Promise(r => setTimeout(r, (wait + 1) * 1000));
    if (tom) Object.assign(k, { start: null, anrop: 0 });
    return api(path, token, forsok + 1);
  }

  /* Räknas först när Spotify släppt igenom det, så att en uppmätt gräns blir
     antalet anrop som faktiskt gick. */
  k.start ??= new Date().toISOString();
  k.anrop++;
  anrop++;

  if (res.status === 400) {
    throw new Error(`${path} → 400. Parametern godkänns inte — limit får vara max 10.`);
  }
  if (res.status === 401 || res.status === 403) {
    throw new Error(
      `${path} → ${res.status}. Kontrollera nycklarna, och att kontot som äger ` +
      'appen har aktivt Spotify Premium (krav sedan mars 2026).'
    );
  }
  if (!res.ok) throw new Error(`${path} → ${res.status}`);
  return res.json();
}

const normalisera = t => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');

/* Genretaggar som betyder att artisten hör hemma i den här scenen.
   OBS: "hardcore" ensamt är en fälla — Spotify taggar även hardcore-PUNK,
   post-hardcore, metalcore och deathcore-band med genrer som innehåller
   ordet "hardcore" (t.ex. "post-hardcore", "melodic hardcore"), trots att de
   inte har något med elektronisk hardcore att göra. Det här slank igenom
   Livid (powerviolence), Akimbo och Outbreak (hardcore-punk/metalcore) —
   se CACHE_VERSION-historiken. HARDCORE_UNDANTAG nedan filtrerar bort de
   punk/metal-varianterna innan HARD_GENRER får nappa på ordet i dem. */
const HARD_GENRER = /hardstyle|hardcore|gabber|uptempo|frenchcore|hard techno|rawstyle|jumpstyle|terror|hard dance|hardtechno/i;
const HARDCORE_UNDANTAG = /hardcore punk|post[- ]?hardcore|melodic hardcore|christian hardcore|metalcore|deathcore|beatdown|youth crew|screamo/i;
const arHardGenre = g => HARD_GENRER.test(g) && !HARDCORE_UNDANTAG.test(g);

/* Spotify rankar sökträffar efter popularitet, inte efter hur väl namnet
   stämmer. "Killshot" gav Eminem, "Malice" gav GACKT, "Yoshiko" gav Yoshiko Sai.
   Därför: hämta tio träffar och kräv EXAKT namnmatchning. Hittas ingen sådan
   hoppas artisten över helt — bättre att sakna en artist än att fylla flödet
   med låtar från fel person. */
async function hittaId(post, token) {
  const { name, id, sok } = post;
  if (id) return id;                       // manuellt fastnaglat Spotify-ID
  if (state.ids[name]) return state.ids[name];
  if (post.larsIn) return null;            // namnet räcker inte, se larId()
  /* En artist som inte finns kostar två sökningar. Räcker att fråga ibland. */
  if (state.saknas?.[name] && Date.now() - Date.parse(state.saknas[name]) < 14 * DYGN) return null;

  async function sok10(q){
    const d = await api(`/search?q=${encodeURIComponent(q)}&type=artist&limit=10`, token);
    return d.artists?.items || [];
  }
  const exaktaAv = lista => lista.filter(a => normalisera(a.name) === normalisera(name));

  let traffar = await sok10(sok || name);
  let exakta = exaktaAv(traffar);

  /* Enordsnamn som Requiem och Pavo drunknar bland Mozart och Pavarotti.
     Då — och bara då — görs ett andra försök med genreordet tillagt. Det
     kostar ett extra anrop, men bara för de artister som faktiskt missar. */
  if (!exakta.length && !sok) {
    traffar = await sok10(name + ' hardstyle');
    exakta = exaktaAv(traffar);
    if (exakta.length) console.log(`  · "${name}" hittades först på andra försöket`);
  }

  if (!exakta.length) {
    (state.saknas ??= {})[name] = new Date().toISOString().slice(0, 10);
    console.log(`  ⚠ HOPPAR ÖVER "${name}" — ingen exakt träff. ` +
                `Närmast: ${traffar.slice(0, 3).map(a => a.name).join(', ')}. ` +
                'Sätt sok eller id på artisten i listan om den finns på Spotify.');
    return null;
  }

  /* Spotify slutade lämna ut followers i söksvaret, samma väg som popularity
     tog i februari 2026. Fältet får därför bara användas när det faktiskt
     finns — annars avvisas varje artist i listan. */
  const harFoljare = a => typeof a.followers?.total === 'number';
  const foljare = a => a.followers?.total ?? 0;
  const kanRakna = exakta.some(harFoljare);

  const rankade = kanRakna
    ? [...exakta].sort((a, b) => foljare(b) - foljare(a))
    : exakta;                      // utan siffror: behåll Spotifys egen ordning
  const traff = rankade.find(a => (a.genres || []).some(arHardGenre))
                || rankade[0];

  if (kanRakna && foljare(traff) < MIN_FOLJARE) {
    console.log(`  ⚠ HOPPAR ÖVER "${name}" — namnet stämmer men artisten har bara ` +
                `${foljare(traff)} följare. Troligen fel person, eller så finns ` +
                'akten inte på Spotify under det namnet.');
    return null;
  }

  if (exakta.length > 1) {
    const valdGenre = (traff.genres || []).find(arHardGenre);
    console.log(`  · "${name}" finns i ${exakta.length} exemplar, valde ` +
                (valdGenre ? `den taggad "${valdGenre}"`
                 : kanRakna ? `den med flest följare (${foljare(traff).toLocaleString('sv')})`
                 : 'den Spotify rankar först'));
  }

  if (state.saknas) delete state.saknas[name];
  laggId(name, traff.id);
  return traff.id;
}

function relevant(dateStr, dagarBakat = DAGAR_BAKAT) {
  if (!dateStr || dateStr.length < 7) return false;
  const d = new Date(dateStr.length === 7 ? dateStr + '-01' : dateStr);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - dagarBakat);
  /* Nollställ klockslaget. Annars beror fönstret på vilken tid workflowen
     råkar köra, och en release som är exakt dagarBakat dagar gammal faller ur. */
  cutoff.setHours(0, 0, 0, 0);
  return d >= cutoff;
}

const nyckel = r => `${r.artist} – ${r.title}`.toLowerCase();

/* Omslaget följer redan med i albumsvaret, så det kostar inga extra anrop.
   300 px räcker gott till 52 px-rutorna även på skärmar med hög upplösning.
   Bara Spotifys egen bildserver godkänns: sajten får visa Spotifys omslag,
   inte vad som helst ett svar råkar peka på. Saknas fältet — det är inte
   kontrollerat mot ett riktigt svar efter Spotifys ändringar 2026 — blir
   det inget omslag, och sajten visar bokstavsrutan som förut. */
function omslagUrl(a) {
  const bilder = (Array.isArray(a.images) ? a.images : [])
    .filter(b => typeof b?.url === 'string' && b.url.startsWith('https://i.scdn.co/image/'));
  if (!bilder.length) return '';
  const exakt = bilder.find(b => b.width === 300);
  if (exakt) return exakt.url;
  /* Ingen 300-version: den minsta som ändå är minst 300, annars den största.
     "Närmast 300" valde 64 px framför 640, och det blir suddigt i mobilen. */
  const bredd = b => Number(b.width) || 0;
  const storre = bilder.filter(b => bredd(b) >= 300).sort((x, y) => bredd(x) - bredd(y));
  return (storre[0] || bilder.slice().sort((x, y) => bredd(y) - bredd(x))[0]).url;
}

/* Ett sparat fynd vet sitt eget fönster via typ — annars skulle ett album
   (30 dagars fönster) hinna åldras bort med singlarnas filter innan
   albumrotationen kommer tillbaka till artisten. */
const fonster = r => fonsterFor(r.typ);

/* Ett sparat släpp har genren artisten hade när det hittades. Byter artisten
   genre i listan ska släppet följa med samma morgon, inte ligga kvar under
   fel filter tills det åldras ut. Ett släpp i en genre som inte finns längre
   försvinner, om ingen annan på skivan står i listan. */
const GENRE_FOR = new Map(ARTISTS.map(a => [normNamn(a.name), a.genre]));
function medGenreUrListan(r) {
  const kanda = String(r.artist).split(' × ').map(n => GENRE_FOR.get(normNamn(n))).filter(Boolean);
  if (kanda.includes(r.genre)) return r;
  if (!kanda.length) return r.genre in BPM_PER_GENRE ? r : null;
  return { ...r, genre: kanda[0], bpm: OVERRIDE[`${r.artist} – ${r.title}`] ?? BPM_PER_GENRE[kanda[0]] };
}

/* Samma låt läggs ofta ut två gånger, som "WORK!" och "WORK! (Extended Version)".
   Besökaren ska se den en gång. */
const namnen = artist => artist.split(' × ').map(normNamn).sort().join('|');
function dubblett(rel, alla) {
  const nt = normTitel(rel.title);
  if (!nt) return false;
  for (const x of alla.values()) {
    if (normTitel(x.title) === nt && namnen(x.artist) === namnen(rel.artist)) return true;
  }
  return false;
}

/* Delad av sökvarvet och rotationen: bygger releaseposter ur ett /albums-svar och
   lägger de relevanta i alla-kartan. typ ('single'/'album') avgör både
   vilket fönster som gäller nu och vilket fönster posten ska bedömas mot
   nästa körning, via fonster() ovan. */
function samlaIn(items, name, genre, typ, dagarBakat, alla) {
  let nya = 0;
  for (const a of items) {
    if (!relevant(a.release_date, dagarBakat)) continue;
    const artist = (a.artists || []).map(x => x.name).join(' × ') || name;
    const rel = {
      artist,
      title: a.name,
      genre,
      bpm: OVERRIDE[`${artist} – ${a.name}`] ?? BPM_PER_GENRE[genre] ?? 150,
      date: a.release_date.length === 7 ? a.release_date + '-01' : a.release_date,
      url: a.external_urls?.spotify || '',
      typ
    };
    const omslag = omslagUrl(a);
    if (omslag) rel.omslag = omslag;
    const sparad = sammaSkiva(rel, alla);
    if (sparad && sparad.n !== nyckel(rel)) {
      alla.delete(sparad.n);
      Object.assign(sparad.x, { artist: rel.artist, title: rel.title });
      alla.set(nyckel(rel), sparad.x);
    }
    const fanns = alla.get(nyckel(rel));
    if (!fanns) {
      if (dubblett(rel, alla)) continue;
      alla.set(nyckel(rel), rel);
      nya++;
    }
    /* Poster sparade före omslagen får sitt när skivan ses igen. */
    else if (omslag && !fanns.omslag) fanns.omslag = omslag;
  }
  return nya;
}

/* --- Deezer-fynd bekräftade av Spotify ------------------------------------ */

/* Svenskt datum. GitHubs maskiner går på UTC, och med deras datum hade fredagens
   släpp räknats som framtida i körningen strax efter svensk midnatt. */
function idag(dagarSedan = 0) {
  return new Date(Date.now() - dagarSedan * DYGN).toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
}

/* Exakt samma uppslag som hittaId(), men utan att söka: fastnaglat vinner
   över cachen. Cachen kan innehålla namn som strukits ur listan (t.ex.
   "Sovereign" före omdöpningen), därför byggs kartorna från ARTISTS och inte
   från cachen. */
const perId = new Map();     // Spotify-ID → artistpost
const perNamn = new Map();   // namn i listan → Spotify-ID
const POST_FOR = new Map(ARTISTS.map(a => [a.name, a]));
const NAMN_FOR = new Map(ARTISTS.map(a => [normNamn(a.name), a.name]));
function laggId(namn, id) {
  state.ids[namn] = id;
  perNamn.set(namn, id);
  if (!perId.has(id)) perId.set(id, POST_FOR.get(namn));
}
function lasIds() {
  for (const a of ARTISTS) {
    const id = a.id || state.ids[a.name];
    if (!id) continue;
    perNamn.set(a.name, id);
    if (!perId.has(id)) perId.set(id, a);
  }
}

const varArtist = album => (album.artists || []).map(a => perId.get(a.id)).find(Boolean);

/* En skiva där en känd artist står med är bevis nog för vilka de andra på den är.
   Så får artister med larsIn i listan sitt ID, alltså namn som är så vanliga att
   en sökning lika gärna kan ge någon helt annan. */
function larId(album) {
  if (!varArtist(album)) return;
  for (const a of album.artists || []) {
    const namn = NAMN_FOR.get(normNamn(a.name));
    if (!namn || perNamn.has(namn)) continue;
    laggId(namn, a.id);
    console.log(`  · ${namn} fick sitt ID från "${album.name}"`);
  }
}

/* Spotify skriver samarbeten som "A × B", Deezer listar namnen separat.
   Titel plus minst ett gemensamt artistnamn räcker för att det ska vara samma. */
function finnsRedan(r, alla) {
  const nt = normTitel(r.titel);
  const namn = new Set([...r.artister, ...r.fran].map(normNamn));
  for (const x of alla.values()) {
    if (normTitel(x.title) === nt && x.artist.split(' × ').some(n => namn.has(normNamn(n)))) return true;
  }
  return false;
}

/* Spotify kan byta artistnamnen på en skiva efter att vi sparat den. Då skiljer sig
   nyckeln, och samma skiva hade lagts in en gång till. Adressen är alltid densamma. */
function sammaSkiva(rel, alla) {
  if (!rel.url) return null;
  for (const [n, x] of alla) if (x.url === rel.url) return { n, x };
  return null;
}

const artistLista = album => (album.artists || []).map(a => `${a.name} (${a.id})`).join(', ');

/* Returnerar { utfall: 'godkand' | 'avvisad' | 'vantar', skal, album, post }.
   'vantar' sparas inte — släppet prövas igen nästa morgon. Det används när
   svaret kan bli ett annat i morgon, aldrig när skivan bevisligen är fel. */
async function bekrafta(r, token) {
  /* En ny artist i listan har inget ID än. Det slås upp här, annars hade hens
     första släpp fått vänta en dag. */
  for (const n of r.fran) if (!perNamn.has(n)) await hittaId(POST_FOR.get(n), token);
  const saknarId = r.fran.filter(n => !perNamn.has(n));

  const sok = await api(`/search?q=upc:${r.upc}&type=album&limit=5`, token);
  const traffar = (sok.albums?.items || []).filter(Boolean);

  if (traffar.length) {
    for (const album of traffar) {
      const post = varArtist(album);
      if (post) return { utfall: 'godkand', skal: 'UPC-träff', album, post };
    }
    /* Skivan finns, men ingen av våra artister står på den. Saknas ID för
       någon av artisterna Deezer hittade den under kan det vara rätt skiva
       ändå — rotationen cachar ID:t inom ett par dygn. */
    if (saknarId.length) {
      return { utfall: 'vantar', skal: `UPC-träff, men Spotify-ID saknas ännu för ${saknarId.join(', ')}` };
    }
    return { utfall: 'avvisad', skal: `UPC-träff med fel artist: ${traffar.map(artistLista).join(' | ')}` };
  }

  /* Ingen UPC-träff. Spotify hittar inte alla streckkoder (Murdas
     12-siffriga gav inget, inte heller med en nolla framför), så ett
     anrop till artistens egen diskografi får avgöra. */
  const egen = r.fran.find(n => perNamn.has(n));
  if (!egen) {
    return { utfall: 'vantar', skal: `ingen UPC-träff, och Spotify-ID saknas ännu för ${r.fran.join(', ')}` };
  }
  if (!plats('diskografi')) {
    return { utfall: 'vantar', skal: `ingen UPC-träff. ${slutText('diskografi')}` };
  }
  const sida = await api(
    `/artists/${perNamn.get(egen)}/albums?include_groups=${r.typ}&market=SE&limit=10`,
    token
  );
  const nt = normTitel(r.titel);
  const album = (sida.items || []).find(a => normTitel(a.name) === nt && varArtist(a));
  if (album) return { utfall: 'godkand', skal: `ingen UPC-träff, titeln finns hos ${egen}`, album, post: varArtist(album) };

  /* Spotify saknar skivan helt. Det är inget säkert besked förrän släppet
     hunnit in i sökindexet, vilket kan ta ett dygn. Bara fel artist på en
     skiva Spotify faktiskt har räcker för att avvisa direkt. */
  if (r.datum >= idag(1)) {
    return { utfall: 'vantar', skal: `ingen UPC-träff och titeln saknas hos ${egen} — högst ett dygn gammalt, prövas igen` };
  }
  return { utfall: 'avvisad', skal: `ingen UPC-träff, och titeln saknas bland ${egen}s senaste på Spotify` };
}

/* --- Sökvarvet ------------------------------------------------------------ */

/* Alla släpp de senaste två veckorna av en artist, singlar och album i samma
   anrop. Sökningen går på namnet, så svaret kan innehålla namnar. Bara skivor där
   någon av våra Spotify-ID:n står med tas in. */
async function sokArtist(post, filter, token, alla) {
  const q = `artist:"${post.name.replace(/"/g, '')}" ${filter}`;
  const svar = await api(`/search?q=${encodeURIComponent(q)}&type=album&market=SE&limit=10`, token);
  const skivor = (svar.albums?.items || []).filter(Boolean);
  const egetId = perNamn.get(post.name);
  let nya = 0;
  for (const a of skivor) {
    if (a.album_type === 'compilation') continue;
    const agare = (a.artists || []).some(x => x.id === egetId) ? post : varArtist(a);
    if (!agare) continue;
    larId(a);
    const typ = a.album_type === 'album' ? 'album' : 'single';
    nya += samlaIn([a], agare.name, agare.genre, typ, fonsterFor(typ), alla);
  }
  return { skivor: skivor.length, nya };
}

/* tag:new är Spotifys eget filter för de senaste två veckorna, men det har varit
   trasigt förut (2018). Ger inte en enda av de första artisterna något svar går
   varvet över till årtalet, och då sorterar relevant() på datum i stället. */
const PROV_ANTAL = 40;
function arFilter() {
  const ar = new Date().getFullYear();
  return `year:${relevant(`${ar - 1}-12-31`) ? `${ar - 1}-${ar}` : ar}`;
}

/* Går igenom artistlistan från där förra varvet slutade. Tar sökningarna slut
   mitt i ligger resten kvar i state.sokKvar till nästa körning. */
async function sokvarv(token, alla) {
  const ut = { artister: 0, medSvar: 0, nya: 0, filter: 'tag:new', stopp: null };
  state.sokIndex = (state.sokIndex || 0) % ARTISTS.length;
  while (state.sokKvar > 0) {
    if (!plats('sok', SOK_RESERV)) { ut.stopp = slutText('sok'); break; }
    const post = ARTISTS[state.sokIndex];
    try {
      const id = await hittaId(post, token);
      if (id || post.larsIn) {
        const svar = await sokArtist(post, ut.filter, token, alla);
        if (svar.skivor) ut.medSvar++;
        if (svar.nya) console.log(`✓ (sök) ${post.name}: ${svar.nya}`);
        ut.nya += svar.nya;
      }
    } catch (err) {
      if (err instanceof Stopp || err instanceof HinkSlut) { ut.stopp = err.message; break; }
      console.log(`✗ (sök) ${post.name}: ${err.message}`);
    }
    ut.artister++;
    state.sokIndex = (state.sokIndex + 1) % ARTISTS.length;
    state.sokKvar--;
    if (ut.artister === PROV_ANTAL && !ut.medSvar) {
      ut.filter = arFilter();
      console.log(`tag:new gav inga svar alls, söker på ${ut.filter} i stället.`);
    }
    await new Promise(r => setTimeout(r, PAUS));
  }
  return ut;
}

/* --- Rotationen ----------------------------------------------------------- */

/* Ett varv genom diskografierna, artist för artist, från en egen pekare. typ är
   'single' eller 'album'. Bara artister med känt ID, så att den aldrig drar
   sökningar. Resten får sitt ID i sökvarvet. */
async function rotera(typ, start, tak, token, alla) {
  let steg = 0, klara = 0, nya = 0, stopp = null;
  while (steg < ARTISTS.length && klara < tak && plats('diskografi', DISKOGRAFI_RESERV)) {
    const { name, genre } = ARTISTS[(start + steg) % ARTISTS.length];
    const id = perNamn.get(name);
    if (id) {
      try {
        const sida = await api(`/artists/${id}/albums?include_groups=${typ}&market=SE&limit=10`, token);
        const n = samlaIn(sida.items || [], name, genre, typ, fonsterFor(typ), alla);
        if (n) console.log(`✓ (${typ}) ${name}: ${n}`);
        nya += n;
      } catch (err) {
        if (err instanceof Stopp || err instanceof HinkSlut) { stopp = err.message; break; }
        console.log(`✗ (${typ}) ${name}: ${err.message}`);
      }
      klara++;
      await new Promise(r => setTimeout(r, PAUS));
    }
    steg++;
  }
  return { klara, nya, stopp, nasta: (start + steg) % ARTISTS.length };
}

async function run() {
  const forra = await lasJson(STATUS_FIL, {});
  const huvud = !TORR && (process.env.HUVUD === 'ja' || huvudKvar(forra));
  lasKvot(forra.kvot);
  console.log(huvud ? 'Huvudkörning: hela artistlistan.' : 'Lätt körning: bara det Deezer hittat sedan sist.');

  state = await lasJson(STATE_FIL, { version: CACHE_VERSION, ids: {}, nextIndex: 0, albumIndex: 0 });

  if (state.version !== CACHE_VERSION) {
    console.log(`Cachen är från version ${state.version || 1}, nollställer artist-ID:n. ` +
                'Releaselistan behålls — gamla felmatchningar åldras ut inom två veckor.');
    state = { version: CACHE_VERSION, ids: {}, nextIndex: 0, albumIndex: 0 };
  }

  /* Behåll alltid tidigare releaser. Respektive fönster (se fonster() ovan)
     rensar dem av sig själv, och att tömma listan vid en cachenollställning
     gav flera dygn med nästan tom sajt medan rotationen hann varva. Enstaka
     felmatchningar försvinner när de blir äldre än sitt fönster. */
  const tidigare = await lasJson(REL_FIL, []);
  /* Den nyaste av två lika ligger först i filen, så den första får stå kvar. */
  const adresser = new Set();
  let dubbletter = 0;
  const alla = new Map(
    (Array.isArray(tidigare) ? tidigare : [])
      .filter(r => relevant(r.date, fonster(r)))
      .filter(r => {
        if (!r.url || !adresser.has(r.url)) { adresser.add(r.url); return true; }
        dubbletter++;
        return false;
      })
      .map(medGenreUrListan)
      .filter(Boolean)
      .map(r => [nyckel(r), r])
  );

  let stopp = null;
  lasIds();

  /* --- Deezer-radar --------------------------------------------------------- */
  console.log(`Deezer-radar över ${ARTISTS.length} artister...`);
  const radar = await deezerRadar({
    artister: ARTISTS, relevant,
    dagarBakat: DAGAR_BAKAT, dagarBakatAlbum: DAGAR_BAKAT_ALBUM,
    budgetSek: DEEZER_BUDGET
  });
  console.log(`Deezer: ${radar.releaser.length} släpp med UPC inom fönstret, ` +
              `${radar.anrop} anrop, ${radar.sekunder}s.` +
              (radar.avbrott ? `\n${radar.avbrott}` : ''));

  /* Prövade streckkoder rensas när släppet är äldre än det längsta fönstret.
     Radarn tittar aldrig längre bak än så, så posten kan aldrig behövas igen. */
  const streckkoder = await lasJson(UPC_FIL, { godkanda: {}, avvisade: {} });
  for (const grupp of [streckkoder.godkanda, streckkoder.avvisade]) {
    for (const [upc, p] of Object.entries(grupp)) {
      if (!relevant(p.datum, DAGAR_BAKAT_ALBUM)) delete grupp[upc];
    }
  }

  /* Framtida datum hoppas över utan att sparas: släppet prövas igen när
     dagen kommit, och Spotify har sällan skivan i sökindexet innan dess. */
  const dag = idag();
  /* Ett godkänt släpp prövas en gång till om fönstret blivit längre sedan dess.
     Annars hade det som redan åldrats ut aldrig kommit tillbaka. */
  const provad = r => {
    const g = streckkoder.godkanda[r.upc];
    if (g) return (g.dagar || (r.typ === 'album' ? DAGAR_BAKAT_ALBUM : 7)) >= fonsterFor(r.typ);
    return !!streckkoder.avvisade[r.upc];
  };
  /* Namn utan ID som inte heller går att slå upp: larsIn väntar på en säker skiva,
     och de i saknas finns inte på Spotify. Deras fynd skulle kosta ett anrop om
     dagen utan att någonsin kunna godkännas. */
  const kanProvas = r => r.fran.some(n =>
    perNamn.has(n) || (!POST_FOR.get(n)?.larsIn && !state.saknas?.[n]));
  const kandidater = radar.releaser
    .filter(r => r.datum <= dag && !provad(r) && kanProvas(r) && !finnsRedan(r, alla))
    .sort((a, b) => (a.datum < b.datum ? 1 : -1));
  const framtida = radar.releaser.filter(r => r.datum > dag).length;

  const token = BARA_DEEZER ? null : await getToken();
  const godkanda = [], avvisade = [], vantar = [];
  let bekraftaAnrop = 0, ejHunna = 0;

  for (const [i, r] of kandidater.entries()) {
    if (BARA_DEEZER || stopp || i >= BEKRAFTA_TAK) { ejHunna++; continue; }
    const fore = anrop;
    try {
      const svar = await bekrafta(r, token);
      if (svar.utfall === 'godkand') {
        const typ = svar.album.album_type === 'album' ? 'album' : 'single';
        const nya = samlaIn([svar.album], svar.post.name, svar.post.genre, typ, fonsterFor(typ), alla);
        larId(svar.album);
        godkanda.push({ r, ...svar, nya });
        streckkoder.godkanda[r.upc] = {
          titel: r.titel, datum: r.datum, spotify: svar.album.external_urls?.spotify || '', kollad: dag,
          dagar: fonsterFor(r.typ)
        };
      } else if (svar.utfall === 'avvisad') {
        avvisade.push({ r, ...svar });
        streckkoder.avvisade[r.upc] = { titel: r.titel, fran: r.fran, datum: r.datum, skal: svar.skal, kollad: dag };
      } else {
        vantar.push({ r, ...svar });
      }
    } catch (err) {
      if (err instanceof Stopp || (err instanceof HinkSlut && !plats('sok'))) { stopp = err.message; ejHunna++; }
      else { vantar.push({ r, skal: `fel: ${err.message}` }); }
    }
    bekraftaAnrop += anrop - fore;
    await new Promise(res => setTimeout(res, PAUS));
  }
  const deezerStatus = {
    hittade: kandidater.length,
    bekraftade: godkanda.length,
    avvisade: avvisade.length,
    vantar: vantar.length + ejHunna,
    framtida
  };
  console.log(`Bekräftelse: ${godkanda.length} godkända, ${avvisade.length} avvisade, ` +
              `${vantar.length + ejHunna} prövas igen, ${bekraftaAnrop} Spotify-anrop.`);

  if (TORR) {
    const rad = r => `${r.datum}  ${r.artister.join(', ') || r.fran.join(', ')} – ${r.titel}  [${r.typ}]  UPC ${r.upc}`;
    console.log('\n================ TORRKÖRNING — inga filer skrivna ================\n');
    console.log(`Deezer: ${radar.releaser.length} släpp med UPC inom fönstret ` +
                `(${radar.utanUpc} utan UPC, ${radar.utanTraff} artister utan exakt namnträff, ${radar.fel} fel), ` +
                `${radar.anrop} anrop, ${radar.sekunder}s.`);
    console.log(`Redan i releases.json eller framtida: ${radar.releaser.length - kandidater.length} ` +
                `(varav ${framtida} med datum efter ${dag}).`);
    console.log(`Nya fynd skickade till Spotify: ${kandidater.length}\n`);

    console.log(`Skulle läggas till (${godkanda.length}):`);
    for (const g of godkanda) {
      console.log('  ' + rad(g.r));
      console.log(`      → ${g.album.name} | ${artistLista(g.album)} | ${g.album.external_urls?.spotify}`);
      console.log(`      ${g.skal}, som ${g.post.name}${g.nya ? '' : ' (fanns redan under annan nyckel eller utanför fönstret — läggs inte till)'}`);
    }
    console.log(`\nAvvisade (${avvisade.length}):`);
    for (const a of avvisade) console.log(`  ${rad(a.r)}\n      ${a.skal}`);
    console.log(`\nPrövas igen nästa körning (${vantar.length + ejHunna}${ejHunna ? `, varav ${ejHunna} över taket` : ''}):`);
    for (const v of vantar) console.log(`  ${rad(v.r)}\n      ${v.skal}`);

    if (BARA_DEEZER) {
      /* Ett UPC-anrop per fynd, plus ett diskografianrop när UPC:n inte ger
         träff och artisten har ett känt ID. Övre gränsen förutsätter att
         ingen UPC hittas. */
      const medId = kandidater.filter(r => r.fran.some(n => perNamn.has(n))).length;
      console.log('Ej prövade mot Spotify (--bara-deezer):');
      for (const r of kandidater) {
        const utan = r.fran.filter(n => !perNamn.has(n));
        console.log('  ' + rad(r) + (utan.length ? `
      Spotify-ID saknas för ${utan.join(', ')}` : ''));
      }
      console.log(`
Bekräftelsen skulle kosta mellan ${kandidater.length} och ${kandidater.length + medId} Spotify-anrop` +
                  ` (högst ${BEKRAFTA_TAK} fynd per körning).`);
    }

    const tolv = radar.releaser.filter(r => r.upc.length === 12).length;
    const tolvNya = kandidater.filter(r => r.upc.length === 12).length;
    console.log(`\n12-siffriga UPC: ${tolv} av ${radar.releaser.length} Deezer-fynd, ` +
                `${tolvNya} av ${kandidater.length} nya fynd.`);
    console.log(`Spotify-anrop: ${anrop}${BARA_DEEZER ? '' : ' (+1 för token)'}. Tid: ${forbrukat()}s.`);
    if (stopp) console.log('\n' + stopp);
    return;
  }

  /* --- Sökvarvet och rotationen --------------------------------------------
     Bara i huvudkörningen. Tog sökningarna slut mitt i varvet fortsätter nästa
     lätta körning där det stannade. Sökvarvet går även när bekräftelserna
     stoppats av ett fel, varje del vet själv om dess hink är tom. */
  if (huvud) { state.sokKvar = ARTISTS.length; await vantaIn('sok', SOK_RESERV); }
  const sok = await sokvarv(token, alla);

  let singlar = null, album = null;
  if (huvud) {
    await vantaIn('diskografi', DISKOGRAFI_RESERV);
    singlar = await rotera('single', (state.nextIndex || 0) % ARTISTS.length,
                           HINKAR.diskografi.tak - ALBUM_ANROP_PER_KORNING - DISKOGRAFI_RESERV, token, alla);
    state.nextIndex = singlar.nasta;
    album = await rotera('album', (state.albumIndex || 0) % ARTISTS.length, ALBUM_ANROP_PER_KORNING, token, alla);
    state.albumIndex = album.nasta;
  }

  /* En lätt körning utan fynd skriver ingenting, annars hade varje kontroll
     blivit en commit och en ny publicering av sajten. */
  if (!huvud && !sok.artister && !godkanda.length && !avvisade.length && !dubbletter) {
    console.log(`\nInget nytt sedan sist. ${anrop} Spotify-anrop, ${forbrukat()}s. Inga filer skrivna.`);
    return;
  }

  const out = [...alla.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
  await skrivJson(REL_FIL, out);
  await skrivJson(STATE_FIL, state);
  await skrivJson(UPC_FIL, streckkoder);

  /* Hälsostämpel. Sajten visar den i sidfoten, så en workflow som tyst slutat
     fungera syns direkt istället för att sajten bara ser normal ut. */
  await skrivJson(STATUS_FIL, {
    uppdaterad: new Date().toISOString(),
    /* Dygnet i UTC då hela listan senast gicks igenom, se korschema.mjs. */
    huvudkorning: huvud ? new Date().toISOString().slice(0, 10)
                        : forra.huvudkorning || String(forra.uppdaterad || '').slice(0, 10),
    artister: ARTISTS.length,
    cachade: Object.keys(state.ids).length,
    releaser: out.length,
    /* Visar om Spotify skickar med omslagen. Står den på 0 när releaser
       inte gör det har fältet försvunnit ur svaret. */
    medOmslag: out.filter(r => r.omslag).length,
    anrop,
    kvot,
    /* hittade = nya Deezer-fynd som skickades till Spotify i den här körningen,
       alltså varken redan i listan, redan prövade eller med framtida datum. */
    deezer: deezerStatus,
    /* De två nedan är från den senaste huvudkörningen. Rotationens nya är det
       sökvarvet missade, så står den över noll dag efter dag är sökningen inte
       att lita på. */
    sokvarv: sok.artister ? { ...sok, kvar: state.sokKvar } : forra.sokvarv || null,
    rotation: huvud ? { singlar: singlar.klara, album: album.klara, nya: singlar.nya + album.nya }
                    : forra.rotation || null,
    avbrott: stopp || sok.stopp || singlar?.stopp || album?.stopp || radar.avbrott || null
  });
  /* Talar om för workflowen att det finns något att publicera. */
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'skrev=ja\n');

  console.log(
    `\nSökvarvet: ${sok.artister} artister, ${sok.nya} nya, ${state.sokKvar || 0} kvar.` +
    (huvud ? `\nRotationen: ${singlar.klara} singellistor och ${album.klara} albumlistor, ` +
             `${singlar.nya + album.nya} nya som sökningen missat.` : '') +
    `\n${anrop} Spotify-anrop (${kvot.sok.anrop} sökningar och ${kvot.diskografi.anrop} diskografier ` +
    `det här dygnet), ${forbrukat()}s.\n${out.length} releaser totalt i data/releases.json.`
  );
  for (const t of [stopp, sok.stopp, singlar?.stopp, album?.stopp]) if (t) console.log(t);
}

run().catch(err => { console.error(err.message || err); process.exit(1); });
