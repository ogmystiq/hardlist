-- Hard techno tas bort från sajten och frenchcore blir den femte genren.
--
-- Hard techno är en egen värld, inte en gren av hardstyle. Artisterna är redan
-- borta ur listan i hamta-releaser.mjs. Här får spelen, rankat, topplistan och
-- badgesen samma genrer som sidan.
--
-- Ingenting raderas. Technolåtarna tas ur spel men finns kvar, eftersom gamla
-- omgångar och matcher pekar på dem, och den som tagit Technoörat behåller det.
--
-- Går att köra flera gånger. Sidan fungerar både före och efter.

begin;

/* ---------- frenchcore blir en giltig genre ---------- */

-- techno står kvar som tillåtet, annars hade det som redan är spelat brutit mot
-- regeln. Reglerna skrivs om i stället för att räknas upp här, så att ingen
-- tabell glöms bort.
do $$
declare
  r record;
begin
  for r in
    select conrelid::regclass as tabell, conname, pg_get_constraintdef(oid) as regel
    from pg_constraint
    where contype = 'c' and connamespace = 'latbibliotek'::regnamespace
      and pg_get_constraintdef(oid) like '%''techno''%'
      and pg_get_constraintdef(oid) not like '%''frenchcore''%'
  loop
    execute format('alter table %s drop constraint %I', r.tabell, r.conname);
    execute format('alter table %s add constraint %I %s', r.tabell, r.conname,
      replace(r.regel, '''techno''::text', '''techno''::text, ''frenchcore''::text'));
  end loop;
end
$$;

/* ---------- badgesen ---------- */

-- Kommer betyder att badgen inte delas ut. Technoörat går inte att ta längre,
-- men raden behövs för den som har det.
insert into profil.katalog (id, niva, hemlig, kommer) values
  ('g-frenchcore', 3, false, false),
  ('g-techno', 3, false, true)
on conflict (id) do update set kommer = excluded.kommer;

/* ---------- funktionerna ---------- */

-- Byter genren i de funktioner som gäller just nu, i stället för att klistra in
-- dem på nytt här. Då följer senare ändringar i dem med. Hela scenen kräver
-- därefter de fem genreöron som går att ta: hardstyle, raw, uptempo, hardcore
-- och frenchcore.
do $$
declare
  r record;
begin
  for r in
    select p.oid from pg_proc p
    where p.pronamespace in ('public'::regnamespace, 'latbibliotek'::regnamespace, 'profil'::regnamespace)
      and p.prokind = 'f'
      and (p.prosrc like '%''techno''%' or p.prosrc like '%''g-techno''%')
  loop
    execute replace(replace(pg_get_functiondef(r.oid),
      '''techno''', '''frenchcore'''), '''g-techno''', '''g-frenchcore''');
  end loop;
end
$$;

/* ---------- låtarna ---------- */

-- Samma artister som står under frenchcore i hamta-releaser.mjs. De låg förut
-- under hardcore och uptempo.
update latbibliotek.artister set genre = 'frenchcore', andrad = now()
where namn in ('Dr. Peacock', 'Sefa', 'Billx', 'Radium', 'The Sickest Squad', 'Hyrule War', 'D''Ort', 'Tieum')
  and genre <> 'frenchcore';

update latbibliotek.latar set genre = 'frenchcore'
where artist_namn in (select namn from latbibliotek.artister where genre = 'frenchcore')
  and genre <> 'frenchcore';

update latbibliotek.latar set aktiv = false where genre = 'techno' and aktiv;
update latbibliotek.artister set aktiv = false, andrad = now() where genre = 'techno' and aktiv;

-- Ingen ska stå och vänta på en motståndare i en genre som inte finns.
delete from latbibliotek.ko where genre = 'techno';

commit;

-- Så ser det ut efteråt. Frenchcore ska ha låtar, och techno ska inte synas.
select genre, count(*) as latar_i_spel
from latbibliotek.latar
where aktiv and trasig is null
group by genre
order by genre;
