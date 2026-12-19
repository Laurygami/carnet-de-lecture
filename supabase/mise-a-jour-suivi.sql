-- =====================================================================
--  📖 Carnet de lecture — MISE À JOUR « suivi de lecture »
--
--  À exécuter UNE FOIS, APRÈS base-de-donnees.sql (déjà fait chez toi) :
--  SQL Editor → New query → coller tout ce fichier → Run.
--
--  Ajoute :
--    • suivi            : les livres de chaque membre (à lire, en cours, lu…)
--    • sessions_lecture : les pages lues chaque jour (pour le calendrier)
--    • objectifs        : les objectifs année / mois / semaine
--    • formats_du_livre : les compteurs « lu en papier / liseuse… » des fiches
--
--  Confidentialité : le suivi, le calendrier et les objectifs sont PRIVÉS.
--  Chaque membre ne voit et ne modifie que les siens. Les fiches n'affichent
--  que des totaux anonymes (ex. « Liseuse : 3 »).
-- =====================================================================


-- ---------------------------------------------------------------------
--  1. SUIVI : les livres de chaque membre
-- ---------------------------------------------------------------------
create table public.suivi (
    id             bigint generated always as identity primary key,
    membre         uuid not null default auth.uid() references public.profils (id) on delete cascade,
    livre_id       text check (char_length(livre_id) <= 100),          -- livre du catalogue (sinon vide)
    titre          text check (char_length(trim(titre)) between 1 and 200),
    auteur         text check (char_length(auteur) <= 150),
    genre          text check (char_length(genre) <= 60),
    categorie      text not null default 'Roman' check (categorie in ('Roman', 'Manga', 'BD', 'Autre')),
    pages          integer check (pages between 1 and 20000),
    statut         text not null default 'a_lire' check (statut in ('a_lire', 'en_cours', 'lu', 'abandonne')),
    page_actuelle  integer not null default 0 check (page_actuelle between 0 and 20000),
    format         text check (format in ('papier', 'liseuse', 'audio', 'ecran')),
    note           smallint check (note between 1 and 5),
    debut          date,
    fin            date,
    cree_le        timestamptz not null default now(),
    maj_le         timestamptz not null default now(),
    -- Un livre du catalogue a forcément un identifiant, un livre ajouté à la main un titre
    check (livre_id is not null or titre is not null),
    -- Un même livre du catalogue n'apparaît qu'une fois par membre
    unique (membre, livre_id)
);

create index suivi_membre on public.suivi (membre);
create index suivi_livre on public.suivi (livre_id);

alter table public.suivi enable row level security;

create policy "Chacun voit son suivi"
    on public.suivi for select to authenticated
    using (membre = (select auth.uid()));

create policy "Chacun ajoute à son suivi"
    on public.suivi for insert to authenticated
    with check (membre = (select auth.uid()));

create policy "Chacun modifie son suivi"
    on public.suivi for update to authenticated
    using (membre = (select auth.uid()))
    with check (membre = (select auth.uid()));

create policy "Chacun supprime de son suivi"
    on public.suivi for delete to authenticated
    using (membre = (select auth.uid()));

revoke all on public.suivi from anon, authenticated;
grant select, delete on public.suivi to authenticated;
grant insert (membre, livre_id, titre, auteur, genre, categorie, pages, statut,
              page_actuelle, format, note, debut, fin)
    on public.suivi to authenticated;
grant update (membre, livre_id, titre, auteur, genre, categorie, pages, statut,
              page_actuelle, format, note, debut, fin)
    on public.suivi to authenticated;

-- Date de dernière modification tenue à jour automatiquement
create function public.toucher_maj()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.maj_le := now();
    return new;
end;
$$;

create trigger suivi_maj
    before update on public.suivi
    for each row execute function public.toucher_maj();


-- ---------------------------------------------------------------------
--  2. SESSIONS DE LECTURE : pages lues par jour (calendrier, séries)
-- ---------------------------------------------------------------------
create table public.sessions_lecture (
    id        bigint generated always as identity primary key,
    membre    uuid not null default auth.uid() references public.profils (id) on delete cascade,
    suivi_id  bigint not null references public.suivi (id) on delete cascade,
    jour      date not null default current_date,
    pages     integer not null check (pages between 0 and 5000),
    minutes   integer check (minutes between 0 and 1440),
    cree_le   timestamptz not null default now()
);

create index sessions_membre_jour on public.sessions_lecture (membre, jour);

alter table public.sessions_lecture enable row level security;

create policy "Chacun voit ses sessions"
    on public.sessions_lecture for select to authenticated
    using (membre = (select auth.uid()));

-- On ne peut noter une session que sur un livre de SON suivi
create policy "Chacun ajoute ses sessions"
    on public.sessions_lecture for insert to authenticated
    with check (
        membre = (select auth.uid())
        and exists (select 1 from public.suivi s
                    where s.id = suivi_id and s.membre = (select auth.uid()))
    );

create policy "Chacun supprime ses sessions"
    on public.sessions_lecture for delete to authenticated
    using (membre = (select auth.uid()));

revoke all on public.sessions_lecture from anon, authenticated;
grant select, delete on public.sessions_lecture to authenticated;
grant insert (suivi_id, jour, pages, minutes) on public.sessions_lecture to authenticated;


-- ---------------------------------------------------------------------
--  3. OBJECTIFS : nombre de livres visé par année / mois / semaine
-- ---------------------------------------------------------------------
create table public.objectifs (
    membre   uuid primary key default auth.uid() references public.profils (id) on delete cascade,
    annee    integer not null default 0 check (annee between 0 and 1000),
    mois     integer not null default 0 check (mois between 0 and 200),
    semaine  integer not null default 0 check (semaine between 0 and 100),
    maj_le   timestamptz not null default now()
);

alter table public.objectifs enable row level security;

create policy "Chacun voit ses objectifs"
    on public.objectifs for select to authenticated
    using (membre = (select auth.uid()));

create policy "Chacun crée ses objectifs"
    on public.objectifs for insert to authenticated
    with check (membre = (select auth.uid()));

create policy "Chacun modifie ses objectifs"
    on public.objectifs for update to authenticated
    using (membre = (select auth.uid()))
    with check (membre = (select auth.uid()));

revoke all on public.objectifs from anon, authenticated;
grant select on public.objectifs to authenticated;
grant insert (membre, annee, mois, semaine) on public.objectifs to authenticated;
grant update (membre, annee, mois, semaine) on public.objectifs to authenticated;

create trigger objectifs_maj
    before update on public.objectifs
    for each row execute function public.toucher_maj();


-- ---------------------------------------------------------------------
--  4. Compteurs anonymes des fiches (« Liseuse : 3 »)
-- ---------------------------------------------------------------------
create function public.formats_du_livre(p_livre text)
returns table (format text, nombre bigint)
language sql
stable
security definer
set search_path = ''
as $$
    select s.format, count(*)
    from public.suivi s
    where s.livre_id = p_livre
      and s.statut in ('lu', 'en_cours')
      and s.format is not null
    group by s.format;
$$;

revoke all on function public.formats_du_livre(text) from public;
grant execute on function public.formats_du_livre(text) to anon, authenticated;


-- ---------------------------------------------------------------------
--  5. Reprise des données déjà saisies
-- ---------------------------------------------------------------------
-- Formats déjà indiqués sur les fiches → livres « lus »
insert into public.suivi (membre, livre_id, statut, format)
select l.membre, l.livre_id, 'lu', l.format
from public.lectures l
on conflict (membre, livre_id) do nothing;

-- Anciennes PAL partagées → livres « à lire »
insert into public.suivi (membre, titre, auteur, categorie, statut)
select i.membre, i.titre, i.auteur_livre, i.categorie, 'a_lire'
from public.idees i
where i.sorte = 'pal';

delete from public.idees where sorte = 'pal';
