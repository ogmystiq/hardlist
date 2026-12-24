/**
 * HARDLIST — avgör om hämtningen av releaser ska gå just nu, och hur mycket
 * den ska göra. Delas av workflowen (spärren) och hamta-releaser.mjs, så att de
 * två aldrig kan tycka olika.
 *
 * Det finns två sorters körningar:
 *   huvudkörning  en gång per dygn, från 05 UTC. Går igenom hela artistlistan.
 *   lätt körning  resten av dygnet. Bara det Deezer hittat sedan sist.
 *
 * Dygnet räknas i UTC och börjar klockan 05, inte vid svensk midnatt. GitHubs
 * reservschema startar ibland så sent att det går efter midnatt. Förut
 * räknades en sådan körning som nästa dags, och då stoppades den riktiga
 * morgonkörningen några timmar senare. Det hände den 2, 3 och 16 december 2026.
 *
 * Kör:  node scripts/korschema.mjs < data/status.json   → "ja" eller "nej"
 */

import { pathToFileURL } from 'node:url';

const HUVUD_TIMME = 5;
/* Två starter tätt inpå varandra betyder att både Supabase och GitHubs reserv
   gick. Den andra har inget att hitta. */
const MINST_MELLAN = 3 * 3600e3;

const utcDag = d => d.toISOString().slice(0, 10);

export function huvudKvar(status, nu = new Date()) {
  /* Äldre status.json saknar huvudkorning. Då var varje körning en full. */
  const senast = status?.huvudkorning || String(status?.uppdaterad || '').slice(0, 10);
  return nu.getUTCHours() >= HUVUD_TIMME && senast !== utcDag(nu);
}

export function skaKora(status, nu = new Date()) {
  if (huvudKvar(status, nu)) return true;
  /* Går tiden inte att läsa blir jämförelsen falsk och körningen går, hellre en
     för mycket än en dag utan releaser. */
  return !(nu - Date.parse(status?.uppdaterad) < MINST_MELLAN);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  let s = '';
  for await (const d of process.stdin) s += d;
  let status = null;
  try { status = JSON.parse(s); } catch {}
  console.log(skaKora(status) ? 'ja' : 'nej');
}
