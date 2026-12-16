-- VOYA Travel 0.3.3 — documentele dosarului și acceptarea online a contractului.
-- Se rulează o singură dată, în Supabase → SQL Editor, după 0001–0003.
-- Deciziile proprietarului (16.12.2026): documentele în Supabase Storage, spațiu privat; clientul primește linkuri temporare;
-- contract-model provizoriu („de verificat juridic”); semnare prin acceptare online, cu momentul, versiunea și amprenta textului.

-- ─── Spațiul privat pentru fișiere ─────────────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dosare', 'dosare', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Numai echipa citește, încarcă și șterge. Linkurile pentru client sunt semnate și expiră (create din panou).
create policy "echipa citește fișierele dosarelor" on storage.objects for select to authenticated
  using (bucket_id = 'dosare' and public.is_staff());
create policy "echipa încarcă fișiere în dosare" on storage.objects for insert to authenticated
  with check (bucket_id = 'dosare' and public.is_staff());
create policy "echipa șterge fișierele dosarelor" on storage.objects for delete to authenticated
  using (bucket_id = 'dosare' and public.is_staff());

-- ─── Documentele unui dosar ────────────────────────────────────────────────────────────────────────────────
create table public.booking_documents (
  id           uuid primary key default gen_random_uuid(),
  booking_id   uuid not null references public.bookings (id) on delete cascade,
  kind         text not null check (kind in ('bilet', 'voucher', 'informatii', 'contract-semnat', 'altele')),
  title        text not null default '' check (char_length(title) <= 120),
  storage_path text not null unique check (storage_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,200}$'),
  file_name    text not null check (char_length(file_name) between 1 and 200),
  size_bytes   integer not null check (size_bytes between 1 and 10485760),
  content_type text not null check (content_type in ('application/pdf', 'image/jpeg', 'image/png')),
  created_at   timestamptz not null default now(),
  created_by   uuid default auth.uid() references public.staff (user_id) on delete set null,
  constraint booking_documents_path check (split_part(storage_path, '/', 1) = booking_id::text)
);
create index booking_documents_booking_idx on public.booking_documents (booking_id);

alter table public.booking_documents enable row level security;
create policy "echipa vede documentele"   on public.booking_documents for select to authenticated using (public.is_staff());
create policy "echipa adaugă documente"   on public.booking_documents for insert to authenticated with check (public.is_staff());
create policy "echipa șterge documente"   on public.booking_documents for delete to authenticated using (public.is_staff());
revoke all on public.booking_documents from anon, authenticated;
grant select, delete on public.booking_documents to authenticated;
grant insert (booking_id, kind, title, storage_path, file_name, size_bytes, content_type) on public.booking_documents to authenticated;

-- ─── Contractul: linkurile de acceptare ────────────────────────────────────────────────────────────────────
-- `snapshot` este textul complet al contractului și al formularului de informare, cu datele dosarului din momentul
-- creării linkului. Nu se mai modifică: clientul acceptă exact acest conținut, iar `content_hash` (SHA-256) îl dovedește.
create table public.booking_contracts (
  id                  uuid primary key default gen_random_uuid(),
  booking_id          uuid not null references public.bookings (id) on delete cascade,
  token               text not null unique default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  template_version    text not null check (char_length(template_version) between 1 and 60),
  snapshot            jsonb not null,
  content_hash        text not null default '',
  created_at          timestamptz not null default now(),
  created_by          uuid default auth.uid() references public.staff (user_id) on delete set null,
  expires_at          timestamptz not null default now() + interval '14 days',
  revoked_at          timestamptz,
  accepted_at         timestamptz,
  accepted_name       text check (char_length(accepted_name) <= 120),
  accepted_ip         text check (char_length(accepted_ip) <= 100),
  accepted_user_agent text check (char_length(accepted_user_agent) <= 400),
  constraint booking_contracts_expiry check (expires_at > created_at and expires_at <= created_at + interval '60 days')
);
create index booking_contracts_booking_idx on public.booking_contracts (booking_id);

-- Amprenta se calculează în baza de date, din forma canonică a JSON-ului (jsonb ordonează cheile).
create function public.booking_contracts_hash() returns trigger language plpgsql set search_path = '' as $$
begin
  new.content_hash := encode(sha256(convert_to(new.snapshot::text, 'UTF8')), 'hex');
  return new;
end; $$;
create trigger booking_contracts_hash before insert on public.booking_contracts for each row execute function public.booking_contracts_hash();

alter table public.booking_contracts enable row level security;
create policy "echipa vede contractele"   on public.booking_contracts for select to authenticated using (public.is_staff());
create policy "echipa creează linkuri"    on public.booking_contracts for insert to authenticated with check (public.is_staff() and accepted_at is null and revoked_at is null);
create policy "echipa anulează linkuri"   on public.booking_contracts for update to authenticated using (public.is_staff()) with check (public.is_staff());
revoke all on public.booking_contracts from anon, authenticated;
grant select on public.booking_contracts to authenticated;
grant insert (booking_id, template_version, snapshot, expires_at) on public.booking_contracts to authenticated;
-- Echipa poate doar anula un link; conținutul și acceptarea nu se pot modifica.
grant update (revoked_at) on public.booking_contracts to authenticated;

-- Pagina publică /contract/ (fără cont): citește contractul numai cu linkul unic, valabil și neanulat.
create function public.contract_get(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'snapshot', c.snapshot, 'template_version', c.template_version, 'content_hash', c.content_hash,
    'expires_at', c.expires_at, 'accepted_at', c.accepted_at, 'accepted_name', c.accepted_name)
  from public.booking_contracts c
  where c.token = p_token and char_length(p_token) = 64 and c.revoked_at is null and c.expires_at > now();
$$;

-- Acceptarea: o singură dată; se salvează momentul, numele scris de client, adresa IP și browserul (pentru dovadă).
create function public.contract_accept(p_token text, p_name text, p_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.booking_contracts;
  headers json := nullif(current_setting('request.headers', true), '')::json;
begin
  select * into c from public.booking_contracts
    where token = p_token and char_length(p_token) = 64 and revoked_at is null and expires_at > now()
    for update;
  if not found then raise exception 'Linkul nu mai este valabil.' using errcode = 'P0002'; end if;
  if c.accepted_at is not null then
    return jsonb_build_object('accepted_at', c.accepted_at, 'accepted_name', c.accepted_name);
  end if;
  if p_hash is distinct from c.content_hash then
    raise exception 'Contractul s-a schimbat între timp. Reîncarcă pagina.' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 3 and 120 then
    raise exception 'Scrie numele complet.' using errcode = 'P0001';
  end if;
  update public.booking_contracts set
    accepted_at = now(),
    accepted_name = btrim(p_name),
    accepted_ip = left(split_part(coalesce(headers ->> 'x-forwarded-for', headers ->> 'x-real-ip', ''), ',', 1), 100),
    accepted_user_agent = left(coalesce(headers ->> 'user-agent', ''), 400)
  where id = c.id;
  return jsonb_build_object('accepted_at', now(), 'accepted_name', btrim(p_name));
end; $$;

revoke all on function public.contract_get(text) from public;
revoke all on function public.contract_accept(text, text, text) from public;
grant execute on function public.contract_get(text) to anon, authenticated;
grant execute on function public.contract_accept(text, text, text) to anon, authenticated;

-- ─── Istoric: documentele și contractele apar la dosar, fără conținut personal ─────────────────────────────
create or replace function public.audit_dosar() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  personal text[] := array['first_name', 'last_name', 'phone', 'email', 'address', 'birth_date',
    'snapshot', 'token', 'accepted_name', 'accepted_ip', 'accepted_user_agent', 'storage_path'];
  o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  r jsonb := coalesce(n, o);
  diff jsonb := '{}'::jsonb;
  k text;
begin
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(n) loop
      if k <> 'updated_at' and (o -> k) is distinct from (n -> k) then
        diff := diff || jsonb_build_object(k, case when k = any(personal)
          then jsonb_build_object('din', '(date personale)', 'în', '(modificat)')
          else jsonb_build_object('din', o -> k, 'în', n -> k) end);
      end if;
    end loop;
    if diff = '{}'::jsonb then return new; end if;
  else
    diff := r - personal - 'created_at' - 'updated_at';
  end if;
  if tg_table_name like 'booking\_%' then
    diff := jsonb_build_object('parte', tg_table_name) || diff;
  end if;
  insert into public.audit_log (actor, table_name, row_id, action, changes)
  values ((select auth.uid()),
          case when tg_table_name = 'clients' then 'clients' else 'bookings' end,
          case when tg_table_name in ('clients', 'bookings') then r ->> 'id' else r ->> 'booking_id' end,
          tg_op, diff);
  return coalesce(new, old);
end; $$;
create trigger booking_documents_audit after insert or update or delete on public.booking_documents for each row execute function public.audit_dosar();
create trigger booking_contracts_audit after insert or update or delete on public.booking_contracts for each row execute function public.audit_dosar();
