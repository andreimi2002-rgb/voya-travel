# VOYA Travel — 0.3.3 (prototip privat)

> **Vezi lumea. Altfel.**

Fundația digitală a VOYA Travel, viitoare agenție de turism revânzătoare pentru piața din România. Numele de brand este provizoriu.
Catalogul de pe `/pachete/` conține **30 de oferte reale observate în piață** pe 15.12.2026 (două reînnoite pe 16.12.2026), la agenții din România. Fiecare ofertă are link către sursă ([docs/MARKET_OFFERS.md](docs/MARKET_OFFERS.md), [docs/CATALOG.md](docs/CATALOG.md)). Ofertele nu sunt comercializate de VOYA. Butonul „Rezervă” afișează doar un ecran informativ: nu există rezervări, preluare de date personale sau plăți.

## Administrare (0.3.0–0.3.3)

Panoul `/admin/` (login pentru echipă) și baza de date Supabase (planul gratuit, regiunea Frankfurt): cererile clienților din fereastra „Contact”, dosarele de rezervare (clienți, turiști, plăți, termene, „De urmărit”), documentele dosarului și contractul cu acceptare online (model provizoriu, de verificat juridic), ofertele (import din fișier, introducere manuală, publicare / retragere, rapoarte de import), echipa cu roluri, istoricul modificărilor. Site-ul citește ofertele publicate din baza de date la fiecare build. Configurare, roluri, GDPR și backup: [docs/ADMIN.md](docs/ADMIN.md). Cheile stau numai în `.env` (local) și în Netlify (deploy-preview), niciodată în cod.

## Politica de deployment — PREVIEW ONLY

Până la aprobarea explicită a lansării comerciale, Netlify se folosește **exclusiv pentru Deploy Previews**.
Zero production deploys, fără `netlify deploy --prod`, fără build hooks de producție, fără Netlify Agent Runner.
Textul complet al politicii este în [AGENTS.md](AGENTS.md#3-politică-permanentă-de-deployment--preview-only);
pașii de conectare fără publicare inițială sunt în [docs/NETLIFY_SETUP.md](docs/NETLIFY_SETUP.md).

Flux: VS Code → localhost → commit pe branch dedicat → push → Pull Request → Deploy Preview → aprobarea proprietarului.

## Pornire locală (Windows / VS Code)

Necesită Node.js 22.23.4+ (seria 22) sau 24+ (cerință Astro 7). În PowerShell folosește `npm.cmd`:

```powershell
npm.cmd install
npm.cmd test
npm.cmd run dev        # http://localhost:4321
npm.cmd run build      # astro check + verificare catalog + build static în dist/
npm.cmd run preview    # servește dist/ local (http://localhost:4321)
```

## Ce conține 0.2.5

- Pagini de destinație `/destinatii/[țară]/` pentru cele 14 țări din catalog: descriere, „Ce poți vedea” cu hartă, „Când e cel mai bine să mergi” și ofertele ([docs/DESTINATIONS.md](docs/DESTINATIONS.md)).
- Homepage: ofertele imediat după hero; configuratorul se deschide la cerere, din „Configurator”.
- Fereastra „Contact” (cereri pe WhatsApp, telefon, e-mail), cu datele de contact încă neconfigurate ([docs/CONTACT.md](docs/CONTACT.md)).
- „Destinația zilei” pe homepage, în locul ilustrației din hero: o fotografie reală cu licență liberă, schimbată zilnic în browser, fără build zilnic.
- Ofertele expirate din Mamaia și Sinaia, înlocuite cu oferte noi observate pe 16.12.2026.

## Ce conține 0.2.4

- Pagini de hotel `/hoteluri/[nume]/` și lista `/hoteluri/`, cu facilități, sursa informațiilor și ofertele hotelului.
- Fișe unice de hotel, completate automat din feed-urile furnizorilor ([docs/CATALOG.md](docs/CATALOG.md#hoteluri-024)).
- Bugetul din configurator este opțional.

## Ce conține 0.2.3

- Căutare și filtre în catalog, cu filtrele salvate în adresa paginii. Configuratorul de pe prima pagină deschide catalogul cu criteriile aplicate ([docs/CATALOG.md](docs/CATALOG.md#căutare-și-filtre-023)).
- Paleta de culori a siglei pe tot site-ul.

## Ce conține 0.2.2

- 30 de oferte reale observate (9 charter, 10 circuite, 6 city break, 5 cazări), fiecare cu o singură plecare, agenția sursă și data observației.
- Pagini de ofertă `/pachete/[id]/`, generate static, cu ecranul informativ „Rezervă”.
- Sigla oficială VOYA Travel, favicon și fișiere de brand ([docs/BRAND.md](docs/BRAND.md)).

## Ce conține 0.2.0

- Site migrat pe **Astro** (HTML static, React doar pentru configurator), aspect și funcționalitate identice cu 0.1.0.
- **Motorul universal de pachete** (`src/catalog/`): model independent de furnizor, adaptoare JSON/CSV/manual, validare, actualizarea tarifelor, expirare, comisioane interne, separarea mediilor și blocarea datelor demo în producție. Detalii: [docs/CATALOG.md](docs/CATALOG.md).

## Ce conține 0.1.0

- Identitate vizuală: albastru marin, alb cald, crem, accente mediteraneene; Fraunces + Inter găzduite local; logo textual (în 0.2.2 înlocuite de sigla oficială și fontul Montserrat, vezi [docs/BRAND.md](docs/BRAND.md)).
- Homepage: header cu meniu mobil, hero, configurator de vacanțe, 8 categorii, destinații populare (inspirație, nu oferte), conceptul VOYA, consultanță personalizată (în curând), footer.
- Configurator: tip vacanță, țară, destinație, oraș de plecare, perioadă, flexibilitate, adulți, copii cu vârste, durată, buget în lei, transport, masă, categoria hotelului; validare și rezumat afișat **doar local**.
- Fără apeluri API, date de furnizor, costuri externe, cookie-uri sau stocare de date.
- `noindex` prin meta, antet `X-Robots-Tag` și `robots.txt`. `noindex` nu înlocuiește protecția accesului.

Detalii tehnice: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Plan: [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md). Istoric: [CHANGELOG.md](CHANGELOG.md).

## Teste

`npm.cmd test` rulează testele `node:test` pentru configurator, motorul de pachete, formatare și politica de deployment
(execută local comanda `ignore` din `netlify.toml` pentru fiecare context, fără a contacta Netlify).
