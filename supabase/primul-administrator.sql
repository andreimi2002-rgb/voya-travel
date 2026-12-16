-- VOYA Travel 0.3.0 — primul administrator (se rulează o singură dată, în Supabase → SQL Editor).
-- Înainte: Authentication → Users → „Add user” → „Create new user”, cu e-mailul și parola ta și „Auto Confirm User” bifat.
-- Apoi înlocuiește mai jos adresa de e-mail și numele, și apasă „Run”.
-- Ceilalți membri ai echipei se adaugă din panoul /admin/ (pagina „Echipa”), nu de aici.

insert into public.staff (user_id, email, full_name, role)
select id, email, 'NUMELE TĂU', 'admin'
from auth.users
where email = 'adresa-ta@exemplu.ro';

-- Verificare: trebuie să apară un rând cu rolul „admin”.
select email, full_name, role, active from public.staff;
