-- SportsMasters : base de données en ligne (Supabase)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».

-- Profils publics (classement)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  pseudo text not null check (char_length(pseudo) between 3 and 20),
  score integer not null default 0,
  uniq integer not null default 0,
  level integer not null default 1,
  team jsonb default '[]',
  updated_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "profils lisibles par tous" on public.profiles for select using (true);
create policy "chacun écrit son profil" on public.profiles for insert with check (auth.uid() = id);
create policy "chacun modifie son profil" on public.profiles for update using (auth.uid() = id);

-- Sauvegardes privées
create table if not exists public.saves (
  id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz default now()
);
alter table public.saves enable row level security;
create policy "sauvegarde privée lecture" on public.saves for select using (auth.uid() = id);
create policy "sauvegarde privée écriture" on public.saves for insert with check (auth.uid() = id);
create policy "sauvegarde privée maj" on public.saves for update using (auth.uid() = id);

-- Échanges
create table if not exists public.trades (
  id bigint generated always as identity primary key,
  from_id uuid not null references auth.users(id) on delete cascade,
  from_pseudo text,
  give_card text not null,
  give_fin text default 'STANDARD',
  want_card text not null,
  status text not null default 'open' check (status in ('open', 'done', 'cancelled')),
  taker_id uuid references auth.users(id),
  claimed boolean not null default false,
  created_at timestamptz default now()
);
alter table public.trades enable row level security;
create policy "échanges lisibles par les connectés" on public.trades for select using (auth.role() = 'authenticated');
create policy "publier ses offres" on public.trades for insert with check (auth.uid() = from_id);
create policy "gérer ses offres" on public.trades for update using (auth.uid() = from_id);

-- Accepter une offre de façon atomique (un seul preneur possible)
create or replace function public.accept_trade(trade_id bigint)
returns public.trades
language plpgsql security definer set search_path = public as $$
declare t public.trades;
begin
  update public.trades set status = 'done', taker_id = auth.uid()
    where id = trade_id and status = 'open' and from_id <> auth.uid()
    returning * into t;
  return t;
end; $$;
grant execute on function public.accept_trade(bigint) to authenticated;

-- ======================= Marché (v9.1) =======================
-- Si ta base existe déjà, tu peux exécuter uniquement cette partie.
create table if not exists public.listings (
  id bigint generated always as identity primary key,
  seller_id uuid not null references auth.users(id) on delete cascade,
  seller_pseudo text,
  card text not null,
  fin text not null default 'STANDARD',
  price integer not null check (price between 10 and 1000000),
  status text not null default 'open' check (status in ('open', 'sold', 'cancelled')),
  buyer_id uuid references auth.users(id),
  claimed boolean not null default false,
  created_at timestamptz default now(),
  sold_at timestamptz
);
create index if not exists listings_open_idx on public.listings (status, created_at desc);
alter table public.listings enable row level security;
create policy "marché lisible par les connectés" on public.listings for select using (auth.role() = 'authenticated');
create policy "mettre en vente" on public.listings for insert with check (auth.uid() = seller_id and status = 'open' and buyer_id is null and claimed = false);
create policy "retirer ses ventes" on public.listings for update using (auth.uid() = seller_id and status = 'open') with check (auth.uid() = seller_id and status = 'cancelled' and buyer_id is null);

-- Achat atomique : une seule personne peut acheter une carte
create or replace function public.buy_listing(listing_id bigint)
returns public.listings
language plpgsql security definer set search_path = public as $$
declare l public.listings;
begin
  update public.listings set status = 'sold', buyer_id = auth.uid(), sold_at = now()
    where id = listing_id and status = 'open' and seller_id <> auth.uid()
    returning * into l;
  return l;
end; $$;
grant execute on function public.buy_listing(bigint) to authenticated;

-- Encaisser ses ventes : marque les ventes conclues comme encaissées et les renvoie
create or replace function public.claim_sales()
returns setof public.listings
language sql security definer set search_path = public as $$
  update public.listings set claimed = true
    where seller_id = auth.uid() and status = 'sold' and claimed = false
    returning *;
$$;
grant execute on function public.claim_sales() to authenticated;

-- ======================= Sécurité (v9.4) =======================
-- À exécuter une fois, même si la base existe déjà (sans danger si relancé).
-- 1. Les fonctions ne sont appelables que par les joueurs connectés.
revoke execute on function public.accept_trade(bigint) from public, anon;
revoke execute on function public.buy_listing(bigint) from public, anon;
revoke execute on function public.claim_sales() from public, anon;

-- 2. Seules les finitions connues du jeu sont acceptées (protège l'affichage chez les autres joueurs).
alter table public.listings drop constraint if exists listings_fin_known;
alter table public.listings add constraint listings_fin_known
  check (fin in ('STANDARD','HOLO','GLACE','REFRACTEUR','OR','GALAXIE','PRISME','AUTO','NOIRE')) not valid;
alter table public.trades drop constraint if exists trades_fin_known;
alter table public.trades add constraint trades_fin_known
  check (give_fin in ('STANDARD','HOLO','GLACE','REFRACTEUR','OR','GALAXIE','PRISME','AUTO','NOIRE')) not valid;

-- 3. Après publication, on ne peut plus changer les cartes d'une offre ou d'une vente :
--    seules les colonnes utilisées par le jeu restent modifiables.
revoke update on public.trades from anon, authenticated;
grant update (status, claimed) on public.trades to authenticated;
revoke update on public.listings from anon, authenticated;
grant update (status) on public.listings to authenticated;

-- 4. Une offre d'échange ne peut être qu'annulée (si ouverte) ou marquée comme encaissée (si conclue).
drop policy if exists "gérer ses offres" on public.trades;
create policy "gérer ses offres" on public.trades for update
  using (auth.uid() = from_id and status in ('open', 'done'))
  with check (auth.uid() = from_id and status in ('cancelled', 'done'));

-- ======================= Comptes (v9.5) =======================
-- À exécuter une fois, même si la base existe déjà (sans danger si relancé).
-- 1. Deux joueurs ne peuvent pas avoir le même pseudo (majuscules ignorées).
--    Si cette ligne échoue, deux profils ont déjà le même pseudo : renomme l'un d'eux dans Table Editor → profiles, puis relance.
create unique index if not exists profiles_pseudo_unique on public.profiles (lower(pseudo));

-- 2. Le formulaire d'inscription vérifie qu'un pseudo est libre avant de créer le compte.
create or replace function public.pseudo_taken(p text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where lower(pseudo) = lower(trim(p)));
$$;
revoke execute on function public.pseudo_taken(text) from public;
grant execute on function public.pseudo_taken(text) to anon, authenticated;

-- ======================= Temps réel (v9.5) =======================
-- À exécuter une fois, même si la base existe déjà (sans danger si relancé).
-- Le marché, les échanges, le classement et les duels se mettent à jour en direct chez tous les joueurs.
-- Les règles de lecture (RLS) restent appliquées : chacun ne reçoit que ce qu'il a le droit de lire.
do $$
declare t text;
begin
  foreach t in array array['listings', 'trades', 'profiles'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ======================= Draft du jour (v9.8) =======================
-- À exécuter une fois, même si la base existe déjà (sans danger si relancé).
-- Un score par joueur et par jour, lisible par les connectés, jamais modifiable une fois envoyé.
-- Le lien vers profiles donne le pseudo affiché (on ne fait pas confiance à un pseudo envoyé avec le score).
create table if not exists public.drafts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  score integer not null check (score between 0 and 1364),
  picks jsonb not null default '[]' check (jsonb_typeof(picks) = 'array' and jsonb_array_length(picks) = 11),
  created_at timestamptz default now(),
  primary key (user_id, day)
);
alter table public.drafts enable row level security;
drop policy if exists "drafts lisibles par les connectés" on public.drafts;
create policy "drafts lisibles par les connectés" on public.drafts for select using (auth.role() = 'authenticated');
drop policy if exists "envoyer son draft du jour" on public.drafts;
create policy "envoyer son draft du jour" on public.drafts for insert
  with check (auth.uid() = user_id and day between current_date - 1 and current_date + 1);
create index if not exists drafts_day_score on public.drafts (day, score desc);

-- ======================= Suppression de compte (v9.9) =======================
-- À exécuter une fois, même si la base existe déjà (sans danger si relancé).
-- Obligatoire pour publier sur l'App Store et Google Play : le joueur supprime lui-même son compte depuis le jeu
-- (En ligne → Compte → Supprimer mon compte). Effacé avec le compte : profil, sauvegarde, ventes et offres
-- d'échange publiées, scores du Draft du jour. Dans les ventes et échanges conclus avec d'autres joueurs,
-- le compte supprimé est simplement retiré (l'autre joueur garde sa carte ou ses pièces).
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  update public.trades set taker_id = null where taker_id = me;
  update public.listings set buyer_id = null where buyer_id = me;
  delete from auth.users where id = me;
end; $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ======================= Signalements (v9.9) =======================
-- À exécuter une fois, même si la base existe déjà (sans danger si relancé).
-- Demandé par Apple : un joueur peut signaler un autre joueur (appui sur son pseudo).
-- Les signalements se lisent dans Table Editor → reports ; personne ne peut les lire depuis le jeu.
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('pseudo', 'triche', 'arnaque', 'autre')),
  created_at timestamptz default now()
);
alter table public.reports enable row level security;
drop policy if exists "signaler un joueur" on public.reports;
create policy "signaler un joueur" on public.reports for insert
  with check (auth.uid() = reporter_id and reporter_id <> target_id);
create index if not exists reports_target on public.reports (target_id, created_at desc);
