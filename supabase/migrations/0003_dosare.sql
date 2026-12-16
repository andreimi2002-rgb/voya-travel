-- VOYA Travel 0.3.2 — dosarele de rezervare: clienți (titulari), dosare, turiști, servicii extra, plăți.
-- Se rulează o singură dată, în Supabase → SQL Editor, după 0001 și 0002.
-- Deciziile proprietarului (16.12.2026): fără CNP și fără date de pașaport; prețul tour-operatorului + comisionul VOYA;
-- graficul de plată după condițiile tour-operatorului; toată echipa vede dosarele; păstrare cât cere legea.

-- ─── Clienții (titularii) ──────────────────────────────────────────────────────────────────────────────────
create table public.clients (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  first_name text not null check (char_length(btrim(first_name)) between 1 and 60),
  last_name  text not null check (char_length(btrim(last_name)) between 1 and 60),
  phone      text not null default '' check (phone = '' or phone ~ '^\+?[0-9]{9,15}$'),
  email      text not null default '' check (email = '' or (char_length(email) <= 120 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  address    text not null default '' check (char_length(address) <= 300),
  birth_date date check (birth_date > date '1900-01-01'),
  notes      text not null default '' check (char_length(notes) <= 2000),
  constraint clients_contact check (phone <> '' or email <> '')
);
comment on table public.clients is 'Titularii rezervărilor (semnează contractul și plătesc). Fără CNP și fără date de pașaport.';
create index clients_phone_idx on public.clients (phone);
create index clients_email_idx on public.clients (lower(email));

-- ─── Dosarele ──────────────────────────────────────────────────────────────────────────────────────────────
create type public.booking_status as enum
  ('ofertat', 'optiune', 'confirmat', 'avans-platit', 'platit-integral', 'documente-trimise', 'incheiat', 'anulat');

-- Numerotarea VOYA-AAAA-NNNN, câte o serie pe an. Tabelul nu este accesibil direct.
create table public.booking_counters (year integer primary key, last integer not null);
alter table public.booking_counters enable row level security;
revoke all on public.booking_counters from anon, authenticated;

create table public.bookings (
  id                uuid primary key default gen_random_uuid(),
  number            text not null unique default '',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid default auth.uid() references public.staff (user_id) on delete set null,
  status            public.booking_status not null default 'ofertat',
  assigned_to       uuid references public.staff (user_id) on delete set null,
  client_id         uuid not null references public.clients (id) on delete restrict,
  request_id        uuid references public.requests (id) on delete set null,
  -- ce s-a vândut (copie a ofertei, ca dosarul să rămână corect și după ce oferta dispare din catalog)
  package_id        text not null default '' check (char_length(package_id) <= 120),
  offer_id          text not null default '' check (char_length(offer_id) <= 120),
  supplier_id       text not null default '' check (char_length(supplier_id) <= 120),
  supplier_name     text not null default '' check (char_length(supplier_name) <= 120),
  title             text not null check (char_length(btrim(title)) between 1 and 200),
  destination       text not null default '' check (char_length(destination) <= 200),
  departure_date    date,
  return_date       date,
  departure_city    text not null default '' check (char_length(departure_city) <= 80),
  -- la tour-operator
  to_booking_code   text not null default '' check (char_length(to_booking_code) <= 60),
  option_expires_at timestamptz,
  -- bani (o singură monedă pe dosar)
  currency          text not null default 'EUR' check (currency in ('EUR', 'RON')),
  price_total       numeric(12, 2) not null default 0 check (price_total >= 0),
  commission_type   text not null default 'percent' check (commission_type in ('percent', 'fixed')),
  commission_value  numeric(12, 2) not null default 0 check (commission_value >= 0),
  deposit_amount    numeric(12, 2) not null default 0 check (deposit_amount >= 0),
  deposit_due       date,
  balance_due       date,
  to_payment_due    date,
  notes             text not null default '' check (char_length(notes) <= 4000),
  cancel_reason     text not null default '' check (char_length(cancel_reason) <= 500),
  constraint bookings_dates check (return_date is null or departure_date is null or return_date >= departure_date),
  constraint bookings_commission check (commission_type <> 'percent' or commission_value <= 100),
  constraint bookings_deposit check (deposit_amount <= price_total or price_total = 0)
);
comment on table public.bookings is 'Dosarele de rezervare (0.3.2). Prețul este al tour-operatorului; VOYA câștigă comisionul.';
create index bookings_client_idx on public.bookings (client_id);
create index bookings_request_idx on public.bookings (request_id);
create index bookings_status_idx on public.bookings (status);
create index bookings_departure_idx on public.bookings (departure_date);

create function public.bookings_number() returns trigger language plpgsql security definer set search_path = '' as $$
declare y integer := extract(year from now())::integer; n integer;
begin
  insert into public.booking_counters as c (year, last) values (y, 1)
    on conflict (year) do update set last = c.last + 1
    returning last into n;
  new.number := format('VOYA-%s-%s', y, lpad(n::text, 4, '0'));
  return new;
end; $$;
create trigger bookings_number before insert on public.bookings for each row execute function public.bookings_number();
create trigger bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();
create trigger clients_touch  before update on public.clients  for each row execute function public.touch_updated_at();

-- ─── Turiștii, serviciile extra, plățile ───────────────────────────────────────────────────────────────────
create table public.booking_travelers (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  position   smallint not null default 0,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 60),
  last_name  text not null check (char_length(btrim(last_name)) between 1 and 60),
  birth_date date check (birth_date > date '1900-01-01'),
  is_holder  boolean not null default false,
  created_at timestamptz not null default now()
);
create index booking_travelers_booking_idx on public.booking_travelers (booking_id, position);

create table public.booking_extras (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings (id) on delete cascade,
  kind        text not null check (kind in ('asigurare', 'transfer', 'viza', 'excursie', 'altele')),
  description text not null default '' check (char_length(description) <= 200),
  supplier    text not null default '' check (char_length(supplier) <= 120),
  price       numeric(12, 2) not null default 0 check (price >= 0),
  created_at  timestamptz not null default now()
);
create index booking_extras_booking_idx on public.booking_extras (booking_id);

create table public.booking_payments (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  -- client = încasare de la client; tour-operator = plată către tour-operator
  direction  text not null check (direction in ('client', 'tour-operator')),
  amount     numeric(12, 2) not null check (amount > 0),
  paid_on    date not null default current_date,
  method     text not null default 'transfer' check (method in ('numerar', 'card', 'transfer', 'link', 'altele')),
  reference  text not null default '' check (char_length(reference) <= 120),
  note       text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.staff (user_id) on delete set null
);
create index booking_payments_booking_idx on public.booking_payments (booking_id);

-- ─── Reguli de acces: numai echipa; ștergerea dosarelor și a clienților numai de administratori ────────────
alter table public.clients           enable row level security;
alter table public.bookings          enable row level security;
alter table public.booking_travelers enable row level security;
alter table public.booking_extras    enable row level security;
alter table public.booking_payments  enable row level security;

create policy "echipa vede clienții"      on public.clients for select to authenticated using (public.is_staff());
create policy "echipa adaugă clienți"     on public.clients for insert to authenticated with check (public.is_staff());
create policy "echipa modifică clienți"   on public.clients for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "admin șterge clienți"      on public.clients for delete to authenticated using (public.is_admin());

create policy "echipa vede dosarele"      on public.bookings for select to authenticated using (public.is_staff());
create policy "echipa deschide dosare"    on public.bookings for insert to authenticated with check (public.is_staff());
create policy "echipa lucrează dosarele"  on public.bookings for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "admin șterge dosare"       on public.bookings for delete to authenticated using (public.is_admin());

create policy "echipa vede turiștii"      on public.booking_travelers for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "echipa vede extra"         on public.booking_extras    for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "echipa vede plățile"       on public.booking_payments  for select to authenticated using (public.is_staff());
create policy "echipa înregistrează plăți" on public.booking_payments for insert to authenticated with check (public.is_staff());
create policy "echipa anulează plăți"     on public.booking_payments  for delete to authenticated using (public.is_staff());

revoke all on public.clients, public.bookings, public.booking_travelers, public.booking_extras, public.booking_payments from anon, authenticated;

grant select, delete on public.clients to authenticated;
grant insert (first_name, last_name, phone, email, address, birth_date, notes) on public.clients to authenticated;
grant update (first_name, last_name, phone, email, address, birth_date, notes) on public.clients to authenticated;

grant select, delete on public.bookings to authenticated;
grant insert (status, assigned_to, client_id, request_id, package_id, offer_id, supplier_id, supplier_name, title, destination,
  departure_date, return_date, departure_city, to_booking_code, option_expires_at, currency, price_total, commission_type,
  commission_value, deposit_amount, deposit_due, balance_due, to_payment_due, notes) on public.bookings to authenticated;
grant update (status, assigned_to, client_id, supplier_id, supplier_name, title, destination, departure_date, return_date,
  departure_city, to_booking_code, option_expires_at, currency, price_total, commission_type, commission_value,
  deposit_amount, deposit_due, balance_due, to_payment_due, notes, cancel_reason) on public.bookings to authenticated;

grant select, delete on public.booking_travelers to authenticated;
grant insert (booking_id, position, first_name, last_name, birth_date, is_holder) on public.booking_travelers to authenticated;
grant update (position, first_name, last_name, birth_date, is_holder) on public.booking_travelers to authenticated;

grant select, delete on public.booking_extras to authenticated;
grant insert (booking_id, kind, description, supplier, price) on public.booking_extras to authenticated;
grant update (kind, description, supplier, price) on public.booking_extras to authenticated;

-- Plățile nu se modifică: o greșeală se anulează (ștergere, păstrată în istoric) și se înregistrează din nou.
grant select, delete on public.booking_payments to authenticated;
grant insert (booking_id, direction, amount, paid_on, method, reference, note) on public.booking_payments to authenticated;

-- ─── Istoric: tot ce se întâmplă într-un dosar apare la dosar; datele personale nu se copiază în istoric ────
create function public.audit_dosar() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  personal text[] := array['first_name', 'last_name', 'phone', 'email', 'address', 'birth_date'];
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
create trigger clients_audit           after insert or update or delete on public.clients           for each row execute function public.audit_dosar();
create trigger bookings_audit          after insert or update or delete on public.bookings          for each row execute function public.audit_dosar();
create trigger booking_travelers_audit after insert or update or delete on public.booking_travelers for each row execute function public.audit_dosar();
create trigger booking_extras_audit    after insert or update or delete on public.booking_extras    for each row execute function public.audit_dosar();
create trigger booking_payments_audit  after insert or update or delete on public.booking_payments  for each row execute function public.audit_dosar();

-- ─── Păstrarea datelor ─────────────────────────────────────────────────────────────────────────────────────
-- Perioada pentru dosare (contract, plăți) o stabilește legislația contabilă — de confirmat cu contabilul.
-- Turiștii care nu sunt titulari pot fi anonimizați mai devreme: numele devine „Anonimizat”, data nașterii se șterge.
-- Se rulează manual de un administrator, de exemplu: select public.anonymize_travelers(date '2025-12-31');
create function public.anonymize_travelers(p_returned_before date) returns integer
language plpgsql security definer set search_path = '' as $$
declare v integer;
begin
  if not public.is_admin() then raise exception 'Numai administratorii pot anonimiza date.' using errcode = '42501'; end if;
  update public.booking_travelers t set first_name = 'Anonimizat', last_name = '-', birth_date = null
    from public.bookings b
    where b.id = t.booking_id and not t.is_holder and t.first_name <> 'Anonimizat'
      and coalesce(b.return_date, b.departure_date) < p_returned_before;
  get diagnostics v = row_count;
  return v;
end; $$;
revoke all on function public.anonymize_travelers(date) from public, anon;
grant execute on function public.anonymize_travelers(date) to authenticated;
