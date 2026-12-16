-- VOYA Travel 0.3.0 — fundația bazei de date: echipa (roluri), cererile clienților, istoricul modificărilor.
-- Se rulează o singură dată, în Supabase → SQL Editor, pe proiectul de dezvoltare (voya-dev).
-- Regulă: fiecare tabel are Row Level Security (RLS) activ; drepturile sunt acordate explicit, coloană cu coloană.

-- ─── Echipa ────────────────────────────────────────────────────────────────────────────────────────────────
create type public.staff_role as enum ('admin', 'agent');

create table public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  full_name  text not null default '' check (char_length(full_name) <= 80),
  role       public.staff_role not null default 'agent',
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
comment on table public.staff is 'Membrii echipei VOYA cu acces în /admin/. Conturile se creează numai prin invitație.';

-- Funcții folosite de reguli. SECURITY DEFINER ca să poată citi tabelul staff fără recursivitate în RLS.
create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active);
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = (select auth.uid()) and s.active and s.role = 'admin');
$$;

alter table public.staff enable row level security;
create policy "echipa vede echipa"        on public.staff for select to authenticated using (public.is_staff());
create policy "admin adaugă membri"       on public.staff for insert to authenticated with check (public.is_admin());
create policy "admin modifică membri"     on public.staff for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin șterge membri"       on public.staff for delete to authenticated using (public.is_admin() and user_id <> (select auth.uid()));

revoke all on public.staff from anon, authenticated;
grant select on public.staff to authenticated;
grant insert (user_id, email, full_name, role, active) on public.staff to authenticated;
grant update (full_name, role, active) on public.staff to authenticated;
grant delete on public.staff to authenticated;

-- Conturile create în Supabase (Authentication → Users) care nu au încă un rol. Numai pentru administratori.
create function public.staff_candidates() returns table (user_id uuid, email text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text, u.created_at
  from auth.users u
  where public.is_admin() and not exists (select 1 from public.staff s where s.user_id = u.id)
  order by u.created_at desc;
$$;
revoke all on function public.staff_candidates() from public, anon;
grant execute on function public.staff_candidates() to authenticated;

-- ─── Cererile clienților ───────────────────────────────────────────────────────────────────────────────────
create type public.request_status as enum ('noua', 'in-lucru', 'oferta-trimisa', 'inchisa');

create table public.requests (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  -- ce a scris clientul (aceleași limite ca în formular: src/lib/contact-request.ts)
  message         text not null check (char_length(btrim(message)) between 10 and 1000),
  name            text not null default '' check (char_length(name) <= 80),
  phone           text not null check (phone ~ '^\+?[0-9]{9,15}$'),
  contact_time    text not null default '' check (contact_time in ('', 'dimineata', 'dupa-amiaza', 'seara')),
  source_page     text not null default '' check (char_length(source_page) <= 300),
  -- acordul pentru prelucrarea datelor: momentul (pus de server) și versiunea textului afișat
  consent_at      timestamptz not null default now(),
  consent_version text not null check (char_length(consent_version) between 1 and 40),
  -- lucrul echipei
  status          public.request_status not null default 'noua',
  assigned_to     uuid references public.staff (user_id) on delete set null,
  notes           text not null default '' check (char_length(notes) <= 4000)
);
comment on table public.requests is 'Cererile trimise din fereastra „Contact”. Date personale: se păstrează 12 luni (purge_old_requests).';
create index requests_created_at_idx on public.requests (created_at desc);
create index requests_status_idx on public.requests (status);

alter table public.requests enable row level security;
-- Vizitatorii pot doar adăuga o cerere nouă, fără să poată citi nimic.
create policy "vizitatorii trimit cereri" on public.requests for insert to anon, authenticated
  with check (status = 'noua' and assigned_to is null and notes = '');
create policy "echipa vede cererile"      on public.requests for select to authenticated using (public.is_staff());
create policy "echipa lucrează cererile"  on public.requests for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "admin șterge cereri"       on public.requests for delete to authenticated using (public.is_admin());

revoke all on public.requests from anon, authenticated;
grant insert (message, name, phone, contact_time, source_page, consent_version) on public.requests to anon, authenticated;
grant select on public.requests to authenticated;
grant update (status, assigned_to, notes) on public.requests to authenticated;
grant delete on public.requests to authenticated;

create function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create trigger requests_touch before update on public.requests for each row execute function public.touch_updated_at();

-- Protecție simplă împotriva abuzului: cel mult 40 de cereri noi pe oră, pe tot site-ul.
-- (Înainte de lansarea publică: și un CAPTCHA, de exemplu Cloudflare Turnstile — decizie separată.)
create function public.requests_rate_limit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.requests where created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Prea multe cereri într-un timp scurt. Încearcă din nou mai târziu.' using errcode = 'P0001';
  end if;
  return new;
end; $$;
create trigger requests_rate_limit before insert on public.requests for each row execute function public.requests_rate_limit();

-- Ștergerea cererilor mai vechi de 12 luni (politica de păstrare). Se rulează manual sau programat (pg_cron).
create function public.purge_old_requests() returns integer language sql security definer set search_path = '' as $$
  with gone as (delete from public.requests where created_at < now() - interval '12 months' returning 1)
  select count(*)::integer from gone;
$$;
revoke all on function public.purge_old_requests() from public, anon, authenticated;

-- ─── Istoricul modificărilor (audit) ───────────────────────────────────────────────────────────────────────
create table public.audit_log (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  actor      uuid,            -- null = vizitator anonim (cerere nouă de pe site)
  table_name text not null,
  row_id     text not null,
  action     text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  changes    jsonb not null default '{}'::jsonb
);
create index audit_log_row_idx on public.audit_log (table_name, row_id, at desc);

alter table public.audit_log enable row level security;
create policy "echipa vede istoricul" on public.audit_log for select to authenticated using (public.is_staff());
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

-- Pentru INSERT/DELETE se salvează rândul fără datele personale ale clientului; pentru UPDATE, doar câmpurile modificate.
create function public.audit_row() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  hidden text[] := array['message', 'name', 'phone', 'source_page'];
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  diff jsonb := '{}'::jsonb;
  k text;
begin
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(n) loop
      if k <> 'updated_at' and (o -> k) is distinct from (n -> k) then
        diff := diff || jsonb_build_object(k, jsonb_build_object('din', o -> k, 'în', n -> k));
      end if;
    end loop;
    if diff = '{}'::jsonb then return new; end if;
  else
    diff := coalesce(n, o) - hidden;
  end if;
  insert into public.audit_log (actor, table_name, row_id, action, changes)
  values ((select auth.uid()), tg_table_name, coalesce(n ->> 'id', n ->> 'user_id', o ->> 'id', o ->> 'user_id'), tg_op, diff);
  return coalesce(new, old);
end; $$;

create trigger requests_audit after insert or update or delete on public.requests for each row execute function public.audit_row();
create trigger staff_audit    after insert or update or delete on public.staff    for each row execute function public.audit_row();
