# Panoul de administrare și baza de date (0.3.0–0.3.2)

## Cum se leagă piesele

| Piesă | Ce face | Unde |
|---|---|---|
| **Supabase** (planul gratuit, regiunea Frankfurt) | Baza de date (PostgreSQL), conturile echipei, regulile de acces | supabase.com, proiectul `voya-dev` |
| **Panoul VOYA** `/admin/` | Locul unde lucrează echipa: de urmărit, cereri, dosare, clienți, oferte, import, echipă, contul meu | pe site, după login |
| **Site-ul public** | Fereastra „Contact” salvează cererile în Supabase; la build citește ofertele publicate | Netlify (preview) |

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

## Ofertele în baza de date (0.3.1)

### Pornire (o singură dată)

1. **Creează tabelele catalogului.** SQL Editor → New query → lipește tot conținutul `supabase/migrations/0002_catalog_oferte.sql` → „Run”. Rezultatul: „Success. No rows returned”.
2. **Mută ofertele demo în baza de date.** În `/admin/` → Oferte → „Import din fișier” → alege **toate cele 10 fișiere** din `catalog-data/demo/` deodată (se verifică împreună, pentru că registrul de hoteluri depinde de destinațiile din celelalte fișiere) → tipul „Parțial” → „Importă”.
3. **Reconstruiește preview-ul**, ca site-ul să citească din baza de date: Netlify → Deploys → ultimul deploy preview al PR-ului → „Retry deploy” (sau orice push nou pe branch). În jurnalul build-ului apare `[catalog] sursa: baza de date`. Nu folosi „Trigger deploy” pe producție.

Până la pasul 2, build-ul folosește fișierele din proiect și scrie în jurnal un avertisment. În producție nu există această rezervă: site-ul se construiește numai din baza de date, iar dacă tabelul lipsește build-ul se oprește.

### Cum lucrezi cu ofertele

- **Oferte**: lista pachetelor, cu furnizorul, plecările, următoarea dată, prețul „de la” (prețul tour-operatorului), sursa (import sau manual) și statusul. Filtre după furnizor, status, demo / reale, sursă.
- **Publică / Retrage**: retragerea scoate pachetul și plecările lui de pe site la următorul build, fără să șteargă nimic. „Șterge” (numai administratori) elimină definitiv pachetul și plecările.
- **Ofertă nouă**: formular cu furnizorul (sau unul nou), tipul, destinația (sau una nouă), hotelul (din listă, nou sau „fără hotel unic” pentru circuite), nopți, transport, masă, ce include / nu include, condiții și plecările (dată, oraș, preț, monedă, preț pe persoană sau total, adulți, disponibilitate). Data întoarcerii și expirarea se calculează automat. Totul se verifică înainte de salvare, cu aceleași reguli ca la build.
- **Bifa „Ofertă de test (demo)”** este pusă implicit cât timp mediul este „dezvoltare”. O ofertă reală (fără bifă) nu poate folosi furnizori, destinații sau hoteluri demo.
- **Pachetele importate** nu se editează în panou: se actualizează la următorul import de la furnizor. Cele introduse manual nu sunt suprascrise de importuri.
- **Import din fișier**: fișiere JSON în formatul universal (`docs/CATALOG.md`), câte unul pe furnizor. „Parțial” adaugă și actualizează. „Complet” consideră fișierul oferta întreagă a furnizorului și retrage pachetele și plecările lui care lipsesc. Fiecare import lasă un raport (cine, când, ce fișier, câte înregistrări, observații) în „Rapoarte de import”.
- **Istoric**: modificările manuale (publicare, retragere, editare, ștergere) se scriu automat în `audit_log`. Importurile au propriul raport.

### Când apar modificările pe site

Site-ul este static: preia catalogul la fiecare build. După modificări în panou, reconstruiește preview-ul („Retry deploy”, ca mai sus). Afișarea live, fără build, rămâne un pas separat (vezi DEVELOPMENT_PLAN.md).

### Mediul și datele demo

Tabelul `app_settings` are cheia `environment` = `development`. Proiectul Supabase de **producție** (creat la 0.3.6) primește `production`: acolo baza de date refuză orice rând demo, iar build-ul de producție oprește publicarea dacă găsește date demo.

### Importuri automate (mai târziu)

Importul de acum se face din panou, cu fișiere. Importurile programate (de exemplu în fiecare noapte, direct din API-ul sau XML-ul tour-operatorului) au nevoie de un server: o funcție Supabase programată. Se scriu după contract, pe documentația fiecărui furnizor, și folosesc aceleași funcții de import din baza de date.

## Dosarele de rezervare (0.3.2)

### Pornire (o singură dată)

SQL Editor → New query → lipește tot conținutul `supabase/migrations/0003_dosare.sql` → „Run” („Success. No rows returned”). Apoi reîncarcă `/admin/`: apar „De urmărit”, „Dosare” și „Clienți”.

### Fluxul (echivalentul Eurosite → Q)

1. **Dosar nou**, pornit din trei locuri:
   - dintr-o **cerere**: în fișa cererii, „Creează dosar din această cerere” (cererea trece automat „în lucru”);
   - dintr-o **ofertă**: Oferte → pachetul → „Dosar” la plecarea dorită, sau alegi pachetul și data în formularul de dosar;
   - **gol**: Dosare → „Dosar nou”, completat manual.
2. **Clientul (titularul)**: îl cauți după nume, telefon sau e-mail; dacă e nou, îl adaugi (nume, prenume, telefon sau e-mail, data nașterii, adresa pentru contract). Titularul devine primul turist.
3. **Rezervarea la tour-operator** o faci în portalul lui, ca până acum. În dosar notezi codul rezervării și până când e ținută opțiunea.
4. **Turiștii**: nume, prenume, data nașterii; panoul arată vârsta la plecare. Datele de pașaport sau de buletin **nu** se păstrează în panou.
5. **Bani**: prețul tour-operatorului (total dosar), comisionul VOYA (procent sau sumă), avansul cerut și termenele (avans, rest, plata către tour-operator), după condițiile tour-operatorului. Panoul calculează totalul clientului, restul de încasat și ce datorezi tour-operatorului.
6. **Plăți**: înregistrezi fiecare încasare de la client și fiecare plată către tour-operator. O plată greșită se anulează (rămâne în istoric) și se înregistrează din nou.
7. **Servicii extra**: asigurări, transferuri, vize, excursii, cu prețul lor.
8. **Statusul**: ofertat → opțiune la TO → confirmat → avans plătit → plătit integral → documente trimise → încheiat (sau anulat, cu motiv).

Numărul dosarului (VOYA-2027-0001) se dă automat, câte o serie pe an. Tot ce se schimbă apare în „Istoric”, fără să copieze datele personale.

### De urmărit

Pagina de start pentru lucru zilnic. Arată:
- opțiunile care expiră în 2 zile;
- avansurile și resturile clienților cu scadența în 7 zile;
- plățile către tour-operatori cu scadența în 7 zile;
- plecările din următoarele 14 zile fără documente trimise.

Ce e depășit apare cu roșu.

### Clienți

Fișa clientului arată datele lui, dosarele și cererile de pe site trimise de pe același telefon. De acolo deschizi direct un dosar nou pentru el.

### Acces și ștergere

- Toată echipa vede și lucrează toate dosarele. Fiecare dosar are un responsabil.
- Numai administratorii șterg dosare sau clienți. Un client cu dosare nu se poate șterge. Pentru o rezervare renunțată, folosește statusul „Anulat”, nu ștergerea.

### Păstrarea datelor

- Dosarele (contract, plăți) se păstrează cât cere legislația contabilă. Perioada exactă o confirmă contabilul.
- Turiștii care nu sunt titulari pot fi anonimizați mai devreme, de un administrator, în SQL Editor. De exemplu, `select public.anonymize_travelers(date '2026-01-01');` anonimizează turiștii din dosarele încheiate înainte de acea dată. Regula se automatizează la 0.3.6.

## Documentele și contractul (0.3.3)

### Pornire (o singură dată)

SQL Editor → New query → lipește tot conținutul `supabase/migrations/0004_documente_contract.sql` → „Run” („Success. No rows returned”). În Storage apare spațiul `dosare`, marcat privat. Nu îl face public.

### Contractul

- În fișa dosarului, „Contract și formular de informare” arată ce lipsește din dosar (adresa titularului, datele nașterii, datele firmei etc.).
- „Previzualizează / tipărește” arată contractul cu datele curente. Pentru PDF, la tipărire alegi „Salvează ca PDF”.
- „Creează link de acceptare” fixează textul din acel moment. Clientul vede exact acest text, chiar dacă dosarul se modifică după aceea. Dacă schimbi ceva important, anulează linkul vechi și creează altul.
- Clientul deschide linkul, citește, scrie numele, bifează și apasă „Accept contractul”. Se salvează momentul, numele, adresa IP, browserul și amprenta textului (SHA-256). Linkul expiră după 14 zile.
- **Modelul este provizoriu, de verificat juridic.** Nu se folosește cu clienți reali până la textul avocatului. Datele firmei se completează în `src/config/site.ts` (`agency`) după înființare. Avocatul confirmă și valabilitatea acceptării online.

### Documentele de călătorie

- Se încarcă din fișa dosarului (PDF, JPG, PNG, cel mult 10 MB) și stau în spațiul privat `dosare`.
- „Deschide” creează un link valabil 2 minute, numai pentru tine.

### Trimiterea către client

- „Trimite clientului” → bifezi linkul de contract și documentele → „Pregătește mesajul”. Linkurile documentelor sunt valabile 7 zile.
- Mesajul se deschide în e-mailul sau WhatsApp-ul tău, sau îl copiezi. Panoul nu trimite nimic singur.
- După trimitere, schimbă statusul dosarului în „Documente trimise”.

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
- **Săptămânal:** Supabase → Table Editor → `requests`, `staff`, `clients`, `bookings`, `booking_travelers`, `booking_payments`, `booking_extras`, `booking_documents`, `booking_contracts` și `catalog_items` → „Export to CSV”. Din Storage → `dosare`, descarci fișierele dosarelor active. Fișierele se salvează în afara proiectului, într-un loc protejat, pentru că conțin date personale.
- La lansare: planul Pro (backup zilnic automat, în jur de 25 $ pe lună) sau un export programat. Decizia aparține proprietarului.

## Limitele planului gratuit

- Proiectul se pune pe pauză după 7 zile fără activitate și se repornește din Supabase cu „Restore”. O cerere trimisă cât proiectul e pe pauză nu se salvează: formularul afișează o eroare și propune WhatsApp.
- 500 MB de bază de date: suficient pentru zeci de mii de cereri.
