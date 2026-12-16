# Panoul de administrare și baza de date (0.3.0)

## Cum se leagă piesele

| Piesă | Ce face | Unde |
|---|---|---|
| **Supabase** (planul gratuit, regiunea Frankfurt) | Baza de date (PostgreSQL), conturile echipei, regulile de acces | supabase.com, proiectul `voya-dev` |
| **Panoul VOYA** `/admin/` | Locul unde lucrează echipa: cereri, echipă, contul meu (din 0.3.x: și ofertele) | pe site, după login |
| **Site-ul public** | Fereastra „Contact” salvează cererile în Supabase | Netlify (preview) |

Supabase este „depozitul”, iar panoul `/admin/` este „biroul”. Echipa lucrează zilnic numai în `/admin/`. Supabase se deschide doar pentru setări, conturi noi și verificări tehnice.

## Configurarea inițială (o singură dată, de către proprietar)

1. **Oprește înscrierea liberă.** Authentication → Sign In / Providers → Email: dezactivează „Allow new users to sign up”. Conturile se creează numai de administratori. Lasă activă confirmarea e-mailului.
2. **Adresele permise pentru linkurile din e-mailuri** (resetare parolă, invitații). Authentication → URL Configuration:
   - *Site URL*: adresa preview-ului 0.3.0, de exemplu `https://deploy-preview-8--voya-travel-ro.netlify.app`;
   - *Redirect URLs*: adaugă `https://deploy-preview-*--voya-travel-ro.netlify.app/**` și `http://localhost:4321/**`.
3. **Creează tabelele.** SQL Editor → New query. Lipește tot conținutul fișierului `supabase/migrations/0001_echipa_cereri_audit.sql` și apasă „Run”. Rezultatul trebuie să fie „Success. No rows returned”.
4. **Contul tău.** Authentication → Users → Add user → Create new user: e-mailul tău, o parolă puternică, cu „Auto Confirm User” bifat.
5. **Fă-te administrator.** În SQL Editor, rulează `supabase/primul-administrator.sql`, după ce înlocuiești e-mailul și numele din fișier.
6. Intră în `/admin/` pe preview, cu e-mailul și parola de la pasul 4.

## Membri noi în echipă

1. Supabase → Authentication → Users → Add user → Create new user: e-mailul colegului, o parolă temporară, „Auto Confirm User” bifat.
2. În `/admin/` → Echipa → „Conturi noi, fără rol”: alegi „Adaugă ca agent” sau „ca administrator”.
3. Colegul intră cu parola temporară și o schimbă din „Contul meu”.

Pe planul gratuit, Supabase trimite e-mailuri (invitații, resetări de parolă) numai către adresele membrilor organizației Supabase, și doar câteva pe oră. De aceea folosim „Create new user” în loc de „Invite”. Înainte de lansare configurăm un server SMTP propriu (Authentication → Emails → SMTP), de exemplu de la furnizorul de e-mail al firmei. Este o decizie separată.

## Roluri și reguli de acces

Regulile sunt în baza de date (Row Level Security), nu doar în interfață. Chiar și cineva cu cheia publică vede numai ce îi permit regulile.

| Cine | Cereri | Echipa | Istoric |
|---|---|---|---|
| Vizitator (site) | poate doar **trimite** o cerere nouă; nu poate citi nimic | — | — |
| Agent | vede toate cererile; schimbă statusul, responsabilul și notițele | vede colegii | vede |
| Administrator | ca agentul, plus ștergere | adaugă, schimbă rolul, dezactivează | vede |

- Cererile sunt limitate la 40 pe oră pe tot site-ul, ca protecție simplă împotriva abuzului. Înainte de lansarea publică se adaugă un CAPTCHA (de exemplu Cloudflare Turnstile, gratuit), după aprobare.
- **Istoricul** se scrie automat: cine a schimbat ce și când, pentru cereri și pentru echipă. În istoric nu se copiază mesajul, numele și telefonul clientului.

## Date personale (GDPR)

- Formularul cere telefonul și acordul explicit. Odată cu cererea se salvează momentul acordului și versiunea textului.
- Cererile se păstrează **12 luni**. Funcția `purge_old_requests()` le șterge pe cele mai vechi. Până la programarea ei (pg_cron), o rulează un administrator în SQL Editor: `select public.purge_old_requests();`.
- **Înainte de lansarea publică:**
  - politica de confidențialitate (operator, scop, temei, durată, drepturi, persoanele împuternicite: Supabase și, dacă e folosit, WhatsApp/Meta);
  - un acord de prelucrare a datelor (DPA) cu Supabase, disponibil în contul Supabase;
  - un proiect Supabase separat pentru producție. Proiectul `voya-dev` rămâne pentru teste.

## Chei și variabile de mediu

| Variabilă | Unde se setează |
|---|---|
| `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | local în `.env` (exclus din Git; model în `.env.example`); în Netlify numai pentru contextul **deploy-preview** |

- Cheia „publishable” poate apărea în browser: accesul e controlat de regulile de mai sus.
- Cheia **secret / service_role** și parola bazei de date **nu se pun niciodată** în site, în cod sau în mesaje.
- Fără variabile, formularul revine la WhatsApp sau previzualizare, iar `/admin/` afișează „Panoul nu este configurat”.

## Backup

Planul gratuit nu are backup descărcabil. Până la lansare:
- **Săptămânal:** Supabase → Table Editor → `requests` și `staff` → „Export to CSV”. Fișierele se salvează în afara proiectului, într-un loc protejat, pentru că conțin date personale.
- La lansare: planul Pro (backup zilnic automat, în jur de 25 $ pe lună) sau un export programat. Decizia aparține proprietarului.

## Limitele planului gratuit

- Proiectul se pune pe pauză după 7 zile fără activitate și se repornește din Supabase cu „Restore”. O cerere trimisă cât proiectul e pe pauză nu se salvează: formularul afișează o eroare și propune WhatsApp.
- 500 MB de bază de date: suficient pentru zeci de mii de cereri.
