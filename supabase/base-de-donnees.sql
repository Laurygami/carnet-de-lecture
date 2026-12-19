-- =====================================================================
--  📚 Carnet de lecture — base de données Supabase
--
--  À copier-coller UNE SEULE FOIS dans Supabase :
--  menu de gauche « SQL Editor » → « New query » → coller → « Run ».
--
--  Ce script crée :
--    • profils      : le pseudo de chaque membre (créé automatiquement à l'inscription)
--    • commentaires : les commentaires sous chaque livre
--    • lectures     : le format dans lequel chaque membre a lu un livre
--    • idees        : les idées de livres proposées et les PAL (piles à lire)
--    • votes        : les « moi aussi » sur les idées
--
--  Sécurité (RLS) : tout le monde peut LIRE ; seuls les membres connectés
--  peuvent ÉCRIRE, et chacun ne peut modifier ou supprimer QUE ce qu'il a écrit.
--  Un membre administrateur (Laury) peut supprimer n'importe quel commentaire ou idée.
-- =====================================================================


-- ---------------------------------------------------------------------
--  1. PROFILS
-- ---------------------------------------------------------------------
create table public.profils (
    id          uuid primary key references auth.users (id) on delete cascade,
    pseudo      text not null check (char_length(pseudo) between 2 and 30),
    est_admin   boolean not null default false,
    cree_le     timestamptz not null default now()
);

-- Deux membres ne peuvent pas avoir le même pseudo (sans tenir compte des majuscules)
create unique index profils_pseudo_unique on public.profils (lower(pseudo));

alter table public.profils enable row level security;

create policy "Profils visibles par tous"
    on public.profils for select
    using (true);

create policy "Chacun modifie son propre profil"
    on public.profils for update
    to authenticated
    using (id = (select auth.uid()))
    with check (id = (select auth.uid()));

-- Un membre ne peut changer QUE son pseudo (pas le statut administrateur)
revoke all on public.profils from anon, authenticated;
grant select on public.profils to anon, authenticated;
grant update (pseudo) on public.profils to authenticated;


-- Création automatique du profil à l'inscription
create function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_pseudo text;
begin
    v_pseudo := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'pseudo'), ''), 'lecteur'), 30);
    if char_length(v_pseudo) < 2 then
        v_pseudo := 'lecteur';
    end if;

    -- Pseudo déjà pris : on ajoute un petit suffixe pour ne pas bloquer l'inscription
    if exists (select 1 from public.profils where lower(pseudo) = lower(v_pseudo)) then
        v_pseudo := left(v_pseudo, 25) || '-' || substr(md5(random()::text), 1, 4);
    end if;

    insert into public.profils (id, pseudo) values (new.id, v_pseudo);
    return new;
end;
$$;

create trigger apres_inscription
    after insert on auth.users
    for each row execute function public.creer_profil();


-- Petite fonction utilisée par les règles : le membre connecté est-il administrateur ?
create function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select coalesce(
        (select est_admin from public.profils where id = (select auth.uid())),
        false
    );
$$;


-- ---------------------------------------------------------------------
--  2. COMMENTAIRES
-- ---------------------------------------------------------------------
create table public.commentaires (
    id          bigint generated always as identity primary key,
    livre_id    text not null check (char_length(livre_id) between 1 and 100),
    auteur      uuid not null default auth.uid() references public.profils (id) on delete cascade,
    texte       text not null check (char_length(trim(texte)) between 1 and 2000),
    cree_le     timestamptz not null default now()
);

create index commentaires_par_livre on public.commentaires (livre_id, cree_le);

alter table public.commentaires enable row level security;

create policy "Commentaires visibles par tous"
    on public.commentaires for select
    using (true);

create policy "Un membre publie en son nom"
    on public.commentaires for insert
    to authenticated
    with check (auteur = (select auth.uid()));

create policy "Supprimer son commentaire (ou admin)"
    on public.commentaires for delete
    to authenticated
    using (auteur = (select auth.uid()) or (select public.est_admin()));

revoke all on public.commentaires from anon, authenticated;
grant select on public.commentaires to anon, authenticated;
grant insert (livre_id, texte), delete on public.commentaires to authenticated;


-- ---------------------------------------------------------------------
--  3. LECTURES (format de lecture de chaque membre pour chaque livre)
-- ---------------------------------------------------------------------
create table public.lectures (
    livre_id    text not null check (char_length(livre_id) between 1 and 100),
    membre      uuid not null default auth.uid() references public.profils (id) on delete cascade,
    format      text not null check (format in ('papier', 'liseuse', 'audio', 'ecran')),
    maj_le      timestamptz not null default now(),
    primary key (livre_id, membre)
);

alter table public.lectures enable row level security;

create policy "Lectures visibles par tous"
    on public.lectures for select
    using (true);

create policy "Ajouter sa lecture"
    on public.lectures for insert
    to authenticated
    with check (membre = (select auth.uid()));

create policy "Modifier sa lecture"
    on public.lectures for update
    to authenticated
    using (membre = (select auth.uid()))
    with check (membre = (select auth.uid()));

create policy "Retirer sa lecture"
    on public.lectures for delete
    to authenticated
    using (membre = (select auth.uid()));

revoke all on public.lectures from anon, authenticated;
grant select on public.lectures to anon, authenticated;
-- (update sur toutes les colonnes : nécessaire pour l'« upsert » de l'application ;
--  la règle ci-dessus garantit qu'on ne touche qu'à SES lectures)
grant insert (livre_id, membre, format, maj_le), update (livre_id, membre, format, maj_le), delete on public.lectures to authenticated;


-- ---------------------------------------------------------------------
--  4. IDÉES DE LIVRES et PAL (piles à lire)
-- ---------------------------------------------------------------------
create table public.idees (
    id            bigint generated always as identity primary key,
    sorte         text not null check (sorte in ('idee', 'pal')),
    titre         text not null check (char_length(trim(titre)) between 1 and 200),
    auteur_livre  text check (auteur_livre is null or char_length(auteur_livre) <= 120),
    categorie     text not null default 'Roman' check (categorie in ('Roman', 'Manga', 'BD', 'Autre')),
    message       text check (message is null or char_length(message) <= 1000),
    membre        uuid not null default auth.uid() references public.profils (id) on delete cascade,
    cree_le       timestamptz not null default now()
);

create index idees_par_sorte on public.idees (sorte, cree_le desc);

alter table public.idees enable row level security;

create policy "Idées visibles par tous"
    on public.idees for select
    using (true);

create policy "Un membre propose en son nom"
    on public.idees for insert
    to authenticated
    with check (membre = (select auth.uid()));

create policy "Supprimer son idée (ou admin)"
    on public.idees for delete
    to authenticated
    using (membre = (select auth.uid()) or (select public.est_admin()));

revoke all on public.idees from anon, authenticated;
grant select on public.idees to anon, authenticated;
grant insert (sorte, titre, auteur_livre, categorie, message), delete on public.idees to authenticated;


-- ---------------------------------------------------------------------
--  5. VOTES (« moi aussi ! » sur une idée)
-- ---------------------------------------------------------------------
create table public.votes (
    idee_id   bigint not null references public.idees (id) on delete cascade,
    membre    uuid not null default auth.uid() references public.profils (id) on delete cascade,
    primary key (idee_id, membre)
);

alter table public.votes enable row level security;

create policy "Votes visibles par tous"
    on public.votes for select
    using (true);

create policy "Voter en son nom"
    on public.votes for insert
    to authenticated
    with check (membre = (select auth.uid()));

create policy "Retirer son vote"
    on public.votes for delete
    to authenticated
    using (membre = (select auth.uid()));

revoke all on public.votes from anon, authenticated;
grant select on public.votes to anon, authenticated;
grant insert (idee_id), delete on public.votes to authenticated;


-- =====================================================================
--  ✅ Terminé.
--
--  Pour donner les droits d'administratrice à Laury, APRÈS qu'elle a créé
--  son compte dans l'application, lancer (en remplaçant le pseudo) :
--
--      update public.profils set est_admin = true where pseudo = 'Laury';
-- =====================================================================
