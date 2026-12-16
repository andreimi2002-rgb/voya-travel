-- VOYA Travel 0.3.1 — catalogul de oferte în baza de date.
-- Se rulează o singură dată, în Supabase → SQL Editor, DUPĂ 0001_echipa_cereri_audit.sql.
--
-- Un singur tabel, `catalog_items`, păstrează toate entitățile modelului universal (src/catalog/model.ts):
-- furnizori, destinații, hoteluri, pachete și oferte (plecări cu preț). Obiectul complet stă în `data` (JSON),
-- iar coloanele de lângă el servesc la filtrare, publicare și import. Validarea modelului se face în cod,
-- la import și la build (aceleași reguli ca înainte).

-- ─── Setări ale proiectului (mediul) ───────────────────────────────────────────────────────────────────────
create table public.app_settings (key text primary key, value text not null);
alter table public.app_settings enable row level security;
create policy "echipa vede setările" on public.app_settings for select to authenticated using (public.is_staff());
revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to authenticated;
-- În proiectul de producție, valoarea se schimbă în 'production' (vezi docs/ADMIN.md): atunci datele demo sunt refuzate.
insert into public.app_settings (key, value) values ('environment', 'development');

-- ─── Importuri ─────────────────────────────────────────────────────────────────────────────────────────────
create table public.import_runs (
  id           uuid primary key default gen_random_uuid(),
  started_at   timestamptz not null default now(),
  finished_at  timestamptz,
  started_by   uuid default auth.uid(),
  supplier_id  text not null,
  channel      text not null check (channel in ('api', 'xml', 'json', 'csv', 'manual')),
  origin       text not null check (origin in ('demo', 'commercial')),
  file_name    text not null default '',
  -- 'complet': ce lipsește din import se retrage de pe site; 'partial': se adaugă / actualizează doar ce vine
  mode         text not null default 'partial' check (mode in ('complet', 'partial')),
  status       text not null default 'in-curs' check (status in ('in-curs', 'reusit', 'esuat')),
  counts       jsonb not null default '{}'::jsonb,
  issues       jsonb not null default '[]'::jsonb
);
alter table public.import_runs enable row level security;
create policy "echipa vede importurile"  on public.import_runs for select to authenticated using (public.is_staff());
create policy "echipa pornește importuri" on public.import_runs for insert to authenticated with check (public.is_staff());
create policy "echipa încheie importuri" on public.import_runs for update to authenticated using (public.is_staff()) with check (public.is_staff());
revoke all on public.import_runs from anon, authenticated;
grant select on public.import_runs to authenticated;
grant insert (supplier_id, channel, origin, file_name, mode) on public.import_runs to authenticated;
grant update (finished_at, status, counts, issues) on public.import_runs to authenticated;

-- ─── Catalogul ─────────────────────────────────────────────────────────────────────────────────────────────
create table public.catalog_items (
  entity        text not null check (entity in ('supplier', 'destination', 'hotel', 'package', 'offer')),
  id            text not null check (id ~ '^[a-z0-9][a-z0-9:_-]{0,119}$'),
  origin        text not null check (origin in ('demo', 'commercial')),
  supplier_id   text,
  -- oferta → pachetul ei
  parent_id     text,
  -- numai înregistrările publicate sunt vizibile pe site
  published     boolean not null default true,
  -- 'manual' = introdusă / editată în panou: importurile nu o suprascriu
  channel       text not null default 'manual' check (channel in ('api', 'xml', 'json', 'csv', 'manual')),
  import_run_id uuid references public.import_runs (id) on delete set null,
  data          jsonb not null check (data ->> 'id' = id and jsonb_typeof(data) = 'object'),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  updated_by    uuid default auth.uid(),
  primary key (entity, id)
);
comment on table public.catalog_items is 'Catalogul VOYA: furnizori, destinații, hoteluri, pachete, oferte (modelul universal în coloana data).';
create index catalog_items_parent_idx   on public.catalog_items (parent_id) where entity = 'offer';
create index catalog_items_supplier_idx on public.catalog_items (supplier_id, entity);
create index catalog_items_public_idx   on public.catalog_items (entity) where published;

alter table public.catalog_items enable row level security;
-- Site-ul (vizitatori și build-ul) citește doar ce e publicat.
create policy "site citește catalogul publicat" on public.catalog_items for select to anon using (published);
create policy "echipa vede tot catalogul"       on public.catalog_items for select to authenticated using (published or public.is_staff());
create policy "echipa adaugă în catalog"        on public.catalog_items for insert to authenticated with check (public.is_staff());
create policy "echipa modifică catalogul"       on public.catalog_items for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "admin șterge din catalog"        on public.catalog_items for delete to authenticated using (public.is_admin());

revoke all on public.catalog_items from anon, authenticated;
grant select (entity, id, origin, supplier_id, parent_id, published, data, updated_at) on public.catalog_items to anon;
grant select on public.catalog_items to authenticated;
grant insert (entity, id, origin, supplier_id, parent_id, published, channel, import_run_id, data) on public.catalog_items to authenticated;
grant update (origin, supplier_id, parent_id, published, channel, import_run_id, data) on public.catalog_items to authenticated;
grant delete on public.catalog_items to authenticated;

-- updated_at / updated_by la fiecare modificare
create function public.catalog_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); new.updated_by := (select auth.uid()); return new; end; $$;
create trigger catalog_touch before update on public.catalog_items for each row execute function public.catalog_touch();

-- În proiectul de producție, datele demo sunt refuzate chiar de baza de date.
create function public.catalog_no_demo_in_production() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.origin = 'demo' and exists (select 1 from public.app_settings where key = 'environment' and value = 'production') then
    raise exception 'Date demo refuzate: acesta este proiectul de producție.' using errcode = 'P0001';
  end if;
  return new;
end; $$;
create trigger catalog_no_demo before insert or update on public.catalog_items for each row execute function public.catalog_no_demo_in_production();

-- Istoric: modificările făcute manual din panou (publicare, editare, ștergere). Importurile au propriul raport (import_runs),
-- ca să nu umple istoricul cu mii de rânduri la fiecare actualizare de preț.
create function public.catalog_audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  r public.catalog_items := coalesce(new, old);
  diff jsonb := '{}'::jsonb;
begin
  if tg_op = 'UPDATE' then
    if new.import_run_id is distinct from old.import_run_id then return new; end if;  -- scris de un import
    if new.published is distinct from old.published then
      diff := diff || jsonb_build_object('published', jsonb_build_object('din', old.published, 'în', new.published));
    end if;
    if new.data is distinct from old.data then
      diff := diff || jsonb_build_object('data', jsonb_build_object('din', 'versiunea anterioară', 'în', 'conținut modificat'));
    end if;
    if diff = '{}'::jsonb then return new; end if;
  elsif tg_op = 'INSERT' then
    if new.import_run_id is not null then return new; end if;
    diff := jsonb_build_object('titlu', coalesce(new.data ->> 'title', new.data ->> 'name', new.id));
  else
    diff := jsonb_build_object('titlu', coalesce(old.data ->> 'title', old.data ->> 'name', old.id));
  end if;
  insert into public.audit_log (actor, table_name, row_id, action, changes)
  values ((select auth.uid()), 'catalog_items', r.entity || ':' || r.id, tg_op, diff);
  return coalesce(new, old);
end; $$;
create trigger catalog_audit after insert or update or delete on public.catalog_items for each row execute function public.catalog_audit();

-- ─── Import în bloc (un singur apel pentru sute de înregistrări) ───────────────────────────────────────────
-- Rulează cu drepturile utilizatorului (RLS se aplică): numai echipa poate importa.
-- Înregistrările introduse manual (channel = 'manual') nu sunt suprascrise de import.
create function public.catalog_import_batch(p_run uuid, p_items jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  v_run public.import_runs;
  v_written integer;
  v_kept integer;
begin
  select * into v_run from public.import_runs where id = p_run and status = 'in-curs';
  if not found then raise exception 'Importul % nu există sau s-a încheiat.', p_run; end if;

  with incoming as (
    select x.entity, x.id, x.supplier_id, x.parent_id, x.data
    from jsonb_to_recordset(p_items) as x(entity text, id text, supplier_id text, parent_id text, data jsonb)
  ), written as (
    insert into public.catalog_items as c (entity, id, origin, supplier_id, parent_id, published, channel, import_run_id, data)
    select entity, id, v_run.origin, supplier_id, parent_id, true, v_run.channel, p_run, data from incoming
    on conflict (entity, id) do update
      set data = excluded.data, supplier_id = excluded.supplier_id, parent_id = excluded.parent_id,
          origin = excluded.origin, channel = excluded.channel, import_run_id = excluded.import_run_id, published = true
      where c.channel <> 'manual'
    returning 1
  )
  select count(*) into v_written from written;
  v_kept := jsonb_array_length(p_items) - v_written;
  return jsonb_build_object('scrise', v_written, 'pastrate_manual', v_kept);
end; $$;
revoke all on function public.catalog_import_batch(uuid, jsonb) from public, anon;
grant execute on function public.catalog_import_batch(uuid, jsonb) to authenticated;

-- Încheierea importului: la modul 'complet', pachetele și ofertele furnizorului care nu au venit în acest import
-- sunt retrase de pe site (nu șterse: istoricul și eventualele dosare rămân valide).
create function public.catalog_import_finish(p_run uuid, p_counts jsonb, p_issues jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  v_run public.import_runs;
  v_retired integer := 0;
begin
  select * into v_run from public.import_runs where id = p_run and status = 'in-curs';
  if not found then raise exception 'Importul % nu există sau s-a încheiat.', p_run; end if;
  if v_run.mode = 'complet' then
    with retired as (
      update public.catalog_items set published = false, import_run_id = p_run
      where supplier_id = v_run.supplier_id and entity in ('package', 'offer') and channel <> 'manual'
        and published and import_run_id is distinct from p_run
      returning 1
    ) select count(*) into v_retired from retired;
  end if;
  update public.import_runs
    set finished_at = now(), status = 'reusit', counts = p_counts || jsonb_build_object('retrase', v_retired), issues = p_issues
    where id = p_run;
  return jsonb_build_object('retrase', v_retired);
end; $$;
revoke all on function public.catalog_import_finish(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.catalog_import_finish(uuid, jsonb, jsonb) to authenticated;
