# Reguli pentru agenții de cod — VOYA Travel

Aceste reguli se aplică oricărei sesiuni de dezvoltare (umane sau asistate de AI), pentru toate versiunile,
până la aprobarea explicită a lansării comerciale de către proprietar.

## 1. Contextul proiectului

- VOYA Travel este o agenție de turism revânzătoare pentru piața din România, în curs de înființare. Numele de brand este provizoriu.
- Vom comercializa pachete turistice reale ale tour-operatorilor parteneri, pe bază de contracte de colaborare. Deocamdată se dezvoltă infrastructura digitală.
- Interfața este integral în limba română, cu diacritice corecte (ă, â, î, ș, ț — cu virgulă, nu cu sedilă). Ton profesionist, vizual premium și aerisit.
- Respectă scopul versiunii curente din [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md). Nu începe versiunea următoare fără aprobare.

## 2. Reguli obligatorii de dezvoltare

- Lucrează într-un branch dedicat (0.1.0: `feat/foundation-010`, 0.2.0: `feat/catalog-engine-020`). Nu face merge automat în `main`.
- Stack: Astro (output static) + React pentru componentele interactive + TypeScript strict (decizie 15.12.2026; în 0.1.0: React + Vite). Păstrează componentele care funcționează; nu reconstrui inutil.
- Din 0.3.0: Supabase (plan gratuit, Frankfurt; aprobat de proprietar pe 16.12.2026) pentru baza de date, conturile echipei și cereri. Fiecare tabel are RLS și drepturi acordate explicit. Schema se schimbă numai prin fișiere noi în `supabase/migrations/`. Cheia publică stă în `.env` și în Netlify (numai deploy-preview); cheia secret / service_role nu se folosește în site și nu intră în repository. Vezi [docs/ADMIN.md](docs/ADMIN.md).
- Nu utiliza Netlify Agent Runner.
- Nu activa servicii sau API-uri plătite și nu crea conturi fără aprobare.
- Nu introduce chei API, secrete sau date personale în repository, loguri sau Git.
- Nu efectua rezervări, plăți sau solicitări comerciale reale. Nu colecta date reale în prototip.
- Date reale numai cu sursă, drept de utilizare și dată de verificare. Nu inventa oferte, prețuri, reduceri, recenzii, număr de clienți, parteneriate, disponibilitate, licențe sau date de contact. Marchează clar conținutul demonstrativ.
- Fotografii numai cu drepturi de utilizare documentate (sursă, licență, autor, dată) — vezi [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#media).
- Evită dependența de servicii proprietare Netlify (Functions, Edge, Forms, Identity, Blobs etc.); aplicația trebuie să rămână un build static portabil.
- Pe Windows folosește `npm.cmd install`, `npm.cmd test`, `npm.cmd run build` (evită problemele de execution policy din PowerShell).
- Rulează testele și build-ul înainte de fiecare commit; raportează erorile și verificările care nu au putut fi executate. Actualizează documentația și `CHANGELOG.md` la fiecare etapă.

## 2a. Date demonstrative și direcția tehnică (0.2.x)

Cerințe pentru etapele următoare (detalii în [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md)); nu se implementează înainte de versiunea respectivă.

- Din 0.2.2, catalogul de dezvoltare conține **oferte reale observate în piață** (decizia proprietarului din 15.12.2026; înlocuiește cele 40 de pachete de test). Sunt 30 de oferte publice, disponibile la agenții din România, cu câte o singură plecare. Pachetele fără o ofertă reală cu dată au fost eliminate.
- Ofertele observate se afișează numai ca „observată la [agenție]”, cu link către sursă și data observației. Nu se prezintă niciodată ca oferte VOYA și nu sugerează parteneriate. „Rezervă” se oprește la un ecran informativ: nu colectează date și nu trimite nimic.
- Din oferte se preiau numai faptele: hotel, dată, nopți, masă, preț, servicii. Nu se copiază texte sau fotografii ale agențiilor. Neconcordanțele din sursă se notează în `notes`. Nu se inventează prețuri, date sau reduceri.
- Ofertele se reverifică manual, numai la cererea proprietarului; fără scraping automat. Ofertele expiră cu o zi înainte de plecare. După 7 zile, observația apare ca „de reverificat”.
- `observation` este permis numai în date demo. Catalogul de piață rămâne date demo și nu ajunge niciodată în producție.
- Hotelurile sunt cele din ofertele observate. Despre ele se folosesc numai informații publice: nume, zonă, categorie. Hotelurile nu au fotografii. Fotografiile destinațiilor sunt de pe Wikimedia Commons, numai cu licențe PD, CC0, CC BY sau CC BY-SA, cu autorul și licența afișate. Catalogul demo se șterge când intră pachetele reale de la furnizorii cu contract.
- Se construiește un model universal de date pentru produsele turistice, independent de furnizor, care permite integrarea prin API, XML, JSON, CSV și introducere manuală din panoul de administrare.
- Trecerea de la date demonstrative la pachete comerciale reale trebuie să fie posibilă fără reconstruirea interfeței sau a motorului de căutare.
- Mediile Development, Deploy Preview și Production sunt strict separate. Datele demonstrative nu trebuie să ajungă niciodată în producție.
- Arhitectura se pregătește pentru mai mulți tour-operatori, actualizarea tarifelor, verificarea disponibilității, expirarea ofertelor și gestionarea comisioanelor interne.
- Se menține politica PREVIEW ONLY: fără Production Deploy, Netlify Agent Runner sau servicii plătite fără aprobare explicită.
- Roadmap: 0.2.0 Motor universal de pachete turistice · 0.2.1 Catalog demonstrativ (40 de pachete) · 0.2.2 Oferte reale observate în piață și pagini de ofertă cu „Rezervă” informativ · 0.2.3 Motor de căutare și filtre avansate · 0.2.4 Pagini de hotel · 0.2.5 Pagini de destinație (descriere, ce poți vedea, „când e cel mai bine să mergi”, hartă; vremea pe luni a fost scoasă pe 16.12.2026) și „Destinația zilei” pe homepage, în locul ilustrației din hero (realizate în 0.2.5, vezi [docs/DESTINATIONS.md](docs/DESTINATIONS.md)).

## 3. Politică permanentă de deployment — PREVIEW ONLY

Aceasta este o regulă permanentă a proiectului, valabilă pentru toate versiunile de dezvoltare până la aprobarea explicită a lansării comerciale.

Netlify va fi folosit exclusiv pentru Deploy Previews, pentru a evita consumul inutil de credite.

### Fluxul obligatoriu de lucru

1. Dezvoltare în VS Code.
2. Testare pe localhost.
3. Commit pe branch dedicat.
4. Push în GitHub.
5. Pull Request.
6. Netlify Deploy Preview.
7. Verificarea și aprobarea rezultatului de către proprietar.

### Cerințe obligatorii

- Zero Production Deploys până la aprobarea explicită a proprietarului.
- Nu utiliza comanda `netlify deploy --prod`.
- Nu publica manual în producție.
- Nu declanșa build hooks pentru producție.
- Nu utiliza Netlify Agent Runner.
- Nu elimina protecția împotriva build-urilor de producție.
- Verifică și menține configurația `netlify.toml` astfel încât build-urile automate să fie permise exclusiv în contextul `deploy-preview`.
- Verifică mecanismul de protecție fără a declanșa un deploy în producție.
- Menține proiectul și preview-urile private pe durata dezvoltării.
- Nu permite indexarea preview-urilor în motoarele de căutare.
- Nu conecta servicii externe care pot genera costuri fără aprobare.
- Dacă repository-ul nu este încă legat de Netlify, documentează pașii necesari fără a declanșa publicarea inițială.

Orice sesiune viitoare de dezvoltare trebuie să respecte aceste reguli.

### Merge-uri rare și ramuri în lanț (decizie 15.12.2026)

- Pe termen apropiat nu se face merge în `main` după fiecare versiune. Se lucrează numai cu Deploy Previews; vor fi 1–3 merge-uri, mai târziu, doar la decizia proprietarului.
- Fiecare versiune nouă pornește din ramura versiunii anterioare (ex. `feat/catalog-engine-020` din `feat/foundation-010`) și are propriul PR către `main`, deci propriul Deploy Preview.
- La merge se integrează ultima ramură, care le conține pe toate; PR-urile anterioare se închid ca înlocuite, fără merge.
- Fiecare push pe o ramură cu PR deschis declanșează un build de preview: se urcă numai etape gata de verificat. Commit-urile doar de documentație sau configurare rămân locale și se urcă împreună cu următoarea etapă. `[skip netlify]` în mesajul commit-ului **nu** a oprit build-ul pentru un PR deschis (verificat la 15.12.2026), deci nu ne bazăm pe el.

### Cum este implementată protecția

| Barieră | Unde | Efect |
|---|---|---|
| 1. `ignore` | `netlify.toml` → `[build]` | Anulează orice build Git automat dacă `CONTEXT` ≠ `deploy-preview`. |
| 2. Comandă care eșuează | `netlify.toml` → `[context.production]`, `[context.branch-deploy]` | Dacă bariera 1 este ocolită (primul deploy, „Trigger deploy” manual), build-ul eșuează și nu se publică nimic. |
| 3. `noindex` | antet `X-Robots-Tag`, `<meta name="robots">`, `public/robots.txt` | Preview-urile nu sunt indexate. Nu înlocuiește protecția accesului. |
| 4. Test automat | `tests/deploy-policy.test.mjs` | Execută local comanda `ignore` pentru fiecare context și verifică barierele, fără a contacta Netlify. |
| 5. Setări Netlify UI | vezi [docs/NETLIFY_SETUP.md](docs/NETLIFY_SETUP.md) | Branch deploys dezactivate, protecția accesului, publicare automată oprită. |

Aceste bariere nu împiedică o publicare făcută intenționat prin CLI sau API — de aceea comenzile de mai sus sunt interzise.
