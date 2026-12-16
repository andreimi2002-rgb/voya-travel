# Changelog

## 0.3.3 — Documentele dosarului și contractul (16.12.2026, branch `feat/documents-033`, nepublicat)

După deciziile proprietarului din 16.12.2026.
- **Baza de date** (`supabase/migrations/0004_documente_contract.sql`):
  - spațiul privat `dosare` în Supabase Storage (PDF, JPG, PNG, cel mult 10 MB); numai echipa citește, încarcă și șterge;
  - `booking_documents`: biletul, voucherul, informațiile utile și contractul semnat ale fiecărui dosar;
  - `booking_contracts`: linkurile de acceptare. Fiecare păstrează textul complet din momentul creării, amprenta SHA-256 calculată în baza de date, expirarea (14 zile, cel mult 60) și dovada acceptării (momentul, numele scris, IP-ul, browserul). Echipa poate doar anula un link; textul și acceptarea nu se pot modifica;
  - funcțiile publice `contract_get` și `contract_accept`: singura cale prin care un vizitator fără cont ajunge la un contract, numai cu linkul unic, valabil și neanulat; acceptarea se face o singură dată și numai pentru textul cu amprenta afișată;
  - istoricul dosarului înregistrează documentele și linkurile, fără textul contractului, linkul sau datele de acceptare.
- **Panoul**, în fișa dosarului:
  - „Contract și formular de informare”: lipsurile din dosar, previzualizare și tipărire (PDF din browser), crearea linkului, starea fiecărui link (în așteptare, acceptat, anulat, expirat), copierea și anularea;
  - „Documente de călătorie”: încărcare, deschidere prin link temporar (2 minute), ștergere;
  - „Trimite clientului”: mesaj gata scris, cu linkul de contract și linkuri de 7 zile la documente, deschis în e-mailul sau WhatsApp-ul agentului;
  - dovada acceptării (moment, nume, IP, browser, amprentă) la fiecare contract acceptat.
- **Pagina publică `/contract/`**: clientul citește contractul și formularul de informare standard (OG 2/2018), scrie numele, bifează și acceptă. Linkul stă după „#”, deci nu ajunge în jurnalele serverelor; pagina nu se indexează și nu trimite Referer.
- **Contractul este un model provizoriu**, marcat vizibil „de verificat juridic”. Nu se folosește cu clienți reali până la textul avocatului. Datele firmei (denumire, CUI, licență, asigurare) rămân „[de completat]” până după înființare.
- Teste noi (`tests/contract.test.mjs`): textul fixat, lipsurile, datele firmei neinventate, starea linkurilor, numele fișierelor, mesajul, regulile SQL. SQL-ul a fost verificat și pe un PostgreSQL local (PGlite), cu un spațiu de stocare simulat.
- Nu intră încă: plata prin link și factura (0.3.4), e-mailurile automate (0.3.5–0.3.6).

## 0.3.2 — Dosarul de rezervare (16.12.2026, branch `feat/booking-032`, nepublicat)

Echivalentul fluxului Eurosite → Q, în panoul `/admin/`, după deciziile proprietarului.
- **Baza de date** (`supabase/migrations/0003_dosare.sql`):
  - tabelele `clients` (titulari), `bookings` (dosare), `booking_travelers` (turiști), `booking_extras` (servicii extra) și `booking_payments` (încasări de la clienți, plăți către tour-operatori);
  - fără CNP și fără date de pașaport;
  - numerotare automată VOYA-AAAA-NNNN;
  - RLS: numai echipa; numai administratorii șterg dosare și clienți; plățile nu se modifică, se anulează;
  - istoric complet la dosar, fără copierea datelor personale;
  - funcția `anonymize_travelers` pentru turiștii care nu sunt titulari.
- **Panoul:**
  - „De urmărit”: opțiuni care expiră, avansuri și resturi de încasat, plăți către tour-operatori, plecări fără documente;
  - „Dosare”: listă cu filtre pe status și căutare după număr, client, telefon sau cod TO;
  - „Dosar nou”, din cerere (cererea trece „în lucru”), din ofertă (preț și date preluate) sau gol, cu clientul existent sau nou;
  - fișa dosarului: status cu etape, bani (total client, rest de încasat, comision, datorat tour-operatorului), turiști cu vârsta la plecare, plăți, servicii extra, detalii editabile, istoric;
  - „Clienți”: fișa clientului cu dosarele și cererile lui.
- Teste noi (`tests/bookings.test.mjs`): sume, avertizări, preluarea din ofertă, clienți, regulile SQL și coloanele permise. SQL-ul a fost verificat și pe un PostgreSQL local (PGlite).
- Nu intră încă: contractul și documentele PDF (0.3.3), plata prin link și factura (0.3.4).

## 0.3.1 — Ofertele în baza de date și în panou (16.12.2026, branch `feat/offers-031`, nepublicat)

- **Catalogul în Supabase** (`supabase/migrations/0002_catalog_oferte.sql`):
  - `catalog_items`: furnizori, destinații, hoteluri, pachete și plecări, în modelul universal VOYA, fiecare cu originea (demo / reală), sursa (manual / import) și statusul publicat;
  - `import_runs`: raportul fiecărui import;
  - `app_settings`: mediul (`development` / `production`); în producție baza de date refuză datele demo;
  - RLS: vizitatorii citesc numai coloanele publice ale înregistrărilor publicate; echipa citește tot și scrie; numai administratorii șterg;
  - funcțiile de import `catalog_import_batch` și `catalog_import_finish` (rulează cu drepturile utilizatorului, fără cheie secretă); importurile nu suprascriu ce a fost editat manual; modul „complet” retrage ce lipsește din fișier;
  - modificările manuale intră automat în istoric (`audit_log`).
- **Panoul `/admin/`** are secțiunea „Oferte”:
  - lista pachetelor, cu filtre (furnizor, status, demo / reale, sursă), plecări, următoarea dată și prețul „de la” al tour-operatorului;
  - publicare / retragere; ștergere (administratori);
  - formular pentru o ofertă nouă sau editarea uneia introduse manual: furnizor, destinație și hotel (existente sau noi), plecări cu prețuri; data întoarcerii și expirarea se calculează automat; totul se verifică înainte de salvare;
  - „Import din fișier”: fișiere JSON (de exemplu cele demo), verificate împreună în browser înainte de scriere, import parțial sau complet, „Rapoarte de import”.
- **Site-ul citește ofertele publicate din baza de date** la build (`src/lib/catalog-build.ts`). Cât timp tabelul lipsește sau e gol, preview-ul folosește fișierele și scrie un avertisment în jurnal; în producție nu există această rezervă.
- Teste noi (`tests/catalog-db.test.mjs`): importul demo din panou dă exact catalogul din fișiere, oferta manuală, editarea, regulile SQL pentru vizitatori.
- **Amânat:** afișarea live pe `/pachete/`, fără build; adaptoarele reale și importurile programate (după contractele cu tour-operatorii).

## 0.3.0 — Administrare și cereri (16.12.2026, branch `feat/admin-030`, nepublicat)

- **Baza de date Supabase** (plan gratuit, Frankfurt), aprobată de proprietar. Schema este în `supabase/migrations/0001_echipa_cereri_audit.sql`:
  - `staff`: echipa, cu rolurile administrator și agent;
  - `requests`: cererile clienților;
  - `audit_log`: istoricul modificărilor, scris automat de triggere;
  - RLS pe fiecare tabel, drepturi acordate coloană cu coloană, limită de 40 de cereri pe oră, funcția de ștergere după 12 luni.
- **Panoul `/admin/`**, cu login prin e-mail și parolă:
  - lista cererilor, cu filtre pe status și căutare;
  - fișa unei cereri, cu link de telefon și WhatsApp spre client, status, responsabil, notițe și istoric;
  - pagina „Echipa” (numai administratori): conturi noi, roluri, dezactivare;
  - „Contul meu”: schimbarea parolei; resetarea parolei pe e-mail.
- **Fereastra „Contact”** salvează cererea în baza de date. Cere telefonul și acordul pentru prelucrarea datelor (se salvează momentul și versiunea textului). După trimitere confirmă primirea și, când numărul e configurat, oferă și trimiterea pe WhatsApp. Fără variabilele Supabase, revine la comportamentul din 0.2.5.
- **Chei:** numai în `.env` (local) și în Netlify, pentru contextul deploy-preview. Un test verifică faptul că nu apar în cod.
- Ghid de configurare, roluri, GDPR și backup: `docs/ADMIN.md`.

## 0.2.5 — Pagini de destinație și „Destinația zilei” (16.12.2026, branch `feat/destinations-025`, nepublicat)

- **Pagini de destinație** `/destinatii/[țară]/` pentru cele 14 țări din catalog, plus lista `/destinatii/` și link „Destinații” în meniu. Fiecare pagină are:
  - o descriere și „Ce poți vedea”: 6–7 obiective, scrise de VOYA, cu sursele notate (oficiile de turism, lista UNESCO);
  - o hartă statică SVG cu obiectivele numerotate, generată din Natural Earth (domeniu public), fără servicii de hărți, chei API sau cookie-uri;
  - „Când e cel mai bine să mergi”: recomandarea, un calendar pe luni, sfaturi pe tipuri de vacanță și aglomerația;
  - ofertele din catalog pentru țara respectivă și linkul spre căutare.
- **„Destinația zilei”** pe homepage, în locul ilustrației din hero.
  - Lista se pregătește la build: numai destinațiile cu fotografie documentată și ofertă valabilă.
  - Browserul alege destinația după data zilei și sare peste cele expirate între timp, fără build zilnic. Ilustrația rămâne ca rezervă.
- Breadcrumb-ul paginii de hotel duce la pagina țării; secțiunea „Destinații” de pe homepage are link spre toate destinațiile.
- **Oferte reînnoite** (observate pe Travelminit, 16.12.2026):
  - Mamaia: Hotel Sulina Internațional, 02.01.2027, în locul ofertei expirate de la Hotel Splendid;
  - Sinaia: Pensiunea Argeșu, 01.03.2027 (2 nopți), în locul ofertei de la Hotel Sinaia, care expira pe 20.12.2026.
  - Fișele celor două hoteluri noi au data proprie de verificare.
- **Sigla și sloganul noi** (primite de la proprietar pe 16.12.2026):
  - simbolul „V” din două panglici teal, cu pin de hartă, și „voya travel” mai mare, redesenate vectorial;
  - sloganul „Vezi lumea. Altfel.” înlocuiește „Lumea te așteaptă.”: în sigla din subsol, în titlul paginii principale, în titlul ferestrei și pe pagina 404;
  - fișierele din `public/brand/`, faviconul și iconițele au fost refăcute (`voya-simbol-dark.svg` a fost scos, au apărut variantele cu slogan). Detalii în `docs/BRAND.md`.
- **Homepage: ofertele înaintea configuratorului** (decizia proprietarului, 16.12.2026):
  - după hero apar 6 oferte valabile, câte una din fiecare tip pe rând, cu numărul de oferte pe tip și butonul „Toate ofertele”. Secțiunea ia datele din catalog, deci afișează automat ofertele reale când acestea înlocuiesc ofertele observate. Fără oferte, arată un mesaj de așteptare. Înlocuiește caseta „Catalog”;
  - configuratorul este ascuns și se deschide la click pe „Configurator” (antet), „Configurează vacanța”, un tip de vacanță, o destinație sau orice link spre `/#configurator`. Are buton „Ascunde configuratorul”.
- **Fereastra „Contact”** pe toate paginile, cu file pentru „Scrie-ne” (cererea vizitatorului, trimisă din WhatsApp-ul lui către numărul agenției) și „Telefon și e-mail”. Datele de contact sunt goale până la confirmare; până atunci se vede doar mesajul compus. Detalii în `docs/CONTACT.md`.
- **Vremea pe luni a fost scoasă complet** (decizia proprietarului, 16.12.2026): graficele, datele calculate și scriptul de calcul. Pe pagini rămâne „Când e cel mai bine să mergi”, ale cărei recomandări au fost verificate în dezvoltare pe mediile ERA5-Land/ERA5 (1991–2020).

## 0.2.4 — Pagini de hotel (15.12.2026, branch `feat/hotels-024`, nepublicat)

- **Pagini de hotel** `/hoteluri/[nume]/`, generate static. Conțin:
  - descrierea, categoria, zona, adresa și site-ul oficial;
  - facilitățile, grupate (plajă și piscine, spa și sport, restaurante, copii, camere, servicii);
  - toate ofertele în care apare hotelul;
  - sursa informațiilor și data verificării.
- **Lista hotelurilor** `/hoteluri/`, grupată pe țări, și link „Hoteluri” în meniu.
- Numele hotelului din cardurile de ofertă și de pe pagina ofertei duce la pagina hotelului.
- **Pregătit pentru importul automat de la furnizori:**
  - fiecare hotel real are o singură fișă, oricâți furnizori l-ar vinde;
  - hotelurile din feed-uri se leagă automat de registrul VOYA, după codul de la furnizor, după nume (fără diacritice, fără „Hotel”, „Resort”, „Adults Only”, paranteze) sau după denumiri alternative;
  - un hotel nou din feed primește automat o fișă și o pagină și este semnalat pentru completare;
  - câmpurile lipsă se completează din feed (comercial înaintea demo), iar diferențele, de exemplu stelele, se raportează;
  - facilitățile trimise ca text liber, în română sau engleză, devin coduri comune, iar textele necunoscute se raportează.
- **Registrul demo** `catalog-data/demo/voya-hoteluri.json` conține 20 de fișe ale hotelurilor reale din ofertele observate.
  - Folosește numai fapte confirmate de surse oficiale sau de mai multe listări. Unde sursele se contrazic, câmpul rămâne gol.
  - Nu conține fotografii de hotel, pentru că nu avem drepturi documentate. Se afișează fotografia destinației, marcată ca atare.
- **Bugetul din configurator devine opțional.** Necompletat înseamnă fără limită de buget, așa că se afișează toate rezultatele.

## 0.2.3 — Căutare și filtre (15.12.2026, branch `feat/search-023`, nepublicat)

- **Căutare pe `/pachete/`**, cu filtre după:
  - destinație (țară, oraș, stațiune sau hotel; fără diacritice și fără majuscule);
  - tipul vacanței (mai multe deodată);
  - perioada plecării și durată;
  - buget de persoană;
  - regim de masă („cel puțin”);
  - categoria hotelului;
  - transport și oraș de plecare.
- **Sortare** după preț, data plecării și durată. Se afișează 12 rezultate o dată, cu butonul „Arată mai multe”.
- **Filtrele apar în adresa paginii**, de exemplu `/pachete/?q=grecia&tip=charter&buget=750`. Un link păstrează căutarea. Filtrele active apar ca etichete, fiecare cu buton de eliminare.
- **Când nu există rezultate**, pagina propune filtrele de eliminat și arată câte oferte ar aduce fiecare.
- **Configuratorul de pe homepage** este legat de catalog: butonul „Vezi ofertele potrivite” deschide catalogul cu criteriile aplicate.
  - Bugetul total în lei devine prețul maxim de persoană, în euro, la cursul BNR din 15.12.2026 (1 € = 5,3452 lei, în `src/config/exchange.ts`).
  - Categoriile fără filtru propriu (exotice, croaziere, early booking, last minute) afișează un mesaj explicativ.
- **Ofertele expirate** sunt excluse automat, la momentul căutării, nu la build.
- Pagina funcționează și fără JavaScript: formularul trimite filtrele în adresă, iar pagina arată toate ofertele.
- **Paleta siglei pe tot site-ul:**
  - bleumarin `#0f172a`, fundal alb-rece, secțiuni în nuanță de teal, accent portocaliu și text de accent teal;
  - punctul de revenire la culorile vechi este tag-ul `paleta-veche-0.2.2`;
  - schimbarea este un commit separat, ușor de anulat.
- **Trenul a fost eliminat complet** (decizia proprietarului): din configurator, din modelul de date și din importuri. Nu există oferte cu tren.
- Motor de căutare pur, testabil (`src/catalog/search.ts`), plus 12 teste noi (57 în total).

## 0.2.2 — Oferte reale observate în piață (15.12.2026, branch `feat/market-offers-022`, nepublicat)

Decizia proprietarului: pachetele demonstrative devin oferte reale, disponibile acum la agenții din România, cu câte o singură plecare. Ele sunt afișate ca research de piață, nu ca oferte VOYA.

- **30 de oferte observate pe 15.12.2026:** 9 sejururi charter, 10 circuite, 6 city break-uri și 5 cazări sau sejururi scurte. Surse: Coral Travel, Eximtur, Europa Travel, Montana Travel, Ecovoyage Tour (prin Infoturism), Ocazii Turistice, Dolphin Travel, Travelminit și Avraam Travel. Lista completă este în [docs/MARKET_OFFERS.md](docs/MARKET_OFFERS.md).
- **Eliminate complet** cele 10 pachete fără o ofertă reală cu dată: Zakynthos, Barcelona, Viena, Budapesta, Amsterdam, Albena, Bansko, Thassos, Halkidiki și Paralia Katerini. Au fost eliminate și destinațiile și fotografiile lor.
- **Datele preluate sunt doar faptele ofertei:** hotel, dată, nopți, masă, preț, servicii. Nu am copiat texte sau fotografii ale agențiilor. Fiecare ofertă are un link către sursă și data observației.
- **Model:**
  - `Offer.observation` (agenție, URL, data observației, preț „de la”, observații), acceptat numai în date demo;
  - regimul de masă `conform-ofertei`;
  - `TravelPackage.accommodation` pentru circuite fără hotel nominalizat.
- **Expirare și vechime:** ofertele expiră cu o zi înainte de plecare. După 7 zile, observația apare ca „de reverificat”. Reverificarea se face manual, la cerere, fără scraping.
- **Pagini noi `/pachete/[id]/`** pentru fiecare ofertă: fotografie, hotel, plecare și preț, observații, servicii incluse și neincluse, sursa.
  - Butonul **„Rezervă”** deschide un ecran informativ: rezervările nu sunt active și nu se trimit și nu se salvează date.
- **Cardurile** au eticheta „Ofertă observată”, numele agenției, data plecării, baza prețului (per persoană sau total) și linkul „Vezi oferta”.
- Furnizorii demo sunt acum agențiile observate, fără comision și fără contract. Producția rămâne blocată pentru orice date demo.
- Teste rescrise pentru catalogul de piață (45 în total).
- **Sigla oficială** (planșa de brand primită de la proprietar):
  - Sigla nouă (simbolul cu traseu, bifă și pin, plus „voya travel”) înlocuiește logo-ul textual în header și footer.
  - Favicon nou, varianta simplificată; iconițe PNG noi (32 px și apple-touch); avatar pentru rețele sociale.
  - Fișiere de brand în `public/brand/`, culorile siglei ca tokens `--brand-*`.
  - Detalii: [docs/BRAND.md](docs/BRAND.md).
- **Tipografie unificată cu sigla:**
  - Tot site-ul folosește acum Montserrat, găzduit local (SIL OFL 1.1), în locul fonturilor Fraunces și Inter.
  - Titlurile sunt ExtraBold/Bold, cu litere apropiate.
  - Accentele din titluri sunt în teal, fără italic, ca „travel” din siglă.

## 0.2.1 — Catalog cu 40 de pachete demonstrative (15.12.2026, branch `feat/demo-catalog-021`, nepublicat)

- 40 de pachete demonstrative în formatul universal, de la doi furnizori demonstrativi: 10 sejururi charter, 10 circuite, 10 city break-uri și 10 cazări individuale (România, Bulgaria, Grecia).
- Destinații și hoteluri reale (informații publice, orientative). Prețurile, plecările și disponibilitatea sunt de test și sunt etichetate ca atare. Hotelurile nu au fotografii.
- Fotografiile destinațiilor vin de pe Wikimedia Commons, cu licențe libere. Autorul și licența sunt citite din metadatele oficiale.
- Pagini noi:
  - `/pachete/`: catalog pe categorii; carduri cu preț „de la”, plecări și eticheta „date de test”.
  - `/credite-foto/`.
- Secțiune de catalog pe homepage și „Pachete” în navigare.
- Prețurile de test sunt calibrate pe ofertele publice ale agențiilor din România: [docs/MARKET_RESEARCH.md](docs/MARKET_RESEARCH.md).
- Câmp nou `area` (zonă/stațiune) pentru hoteluri în modelul universal.
- Producția nu încarcă catalogul demo, iar build-ul de producție se oprește dacă există date demo.
- Scripturi noi:
  - `scripts/demo/fetch-media.ts`: fotografii și licențe, cu limitare de ritm.
  - `scripts/demo/generate-catalog.ts`: oferte deterministe.
- Teste noi pentru catalogul demo: distribuție, țări, marcaje, licențe, carduri.

## 0.2.0 — Motor universal de pachete turistice (15.12.2026, branch `feat/catalog-engine-020`, nepublicat)

### Framework
- Migrare de la Vite SPA la **Astro 7** (output static, fără adaptor Netlify) cu `@astrojs/react`. Doar configuratorul rămâne componentă React interactivă; restul paginii este HTML static.
- Componente statice rescrise în `.astro` (header, footer, hero, categorii, destinații, concept, consultanță); meniul mobil și animațiile folosesc scripturi mici, fără React.
- Pagină 404; eliminat redirect-ul global de tip SPA din `netlify.toml`; Node 24 pe Netlify.
- `npm run build` = `astro check` + verificarea catalogului + `astro build`.

### Motorul de pachete (`src/catalog/`)
- Model universal: furnizor, destinație, hotel, pachet (stabil) și ofertă (volatilă: dată, preț, disponibilitate, verificare, expirare), cu marcaj `demo`/`commercial` și sursă (furnizor, cod extern, canal).
- Adaptoare JSON (format universal), CSV (tarife, mapare de coloane, formate românești) și manual; contract comun pentru XML/API.
- Validare de integritate, normalizare (masă, transport, monedă, numere, date), actualizarea tarifelor cu deduplicare, starea ofertelor (disponibilă / neverificată / la cerere / epuizată / expirată), comisioane interne excluse din datele publice.
- Separarea mediilor Development / Deploy Preview / Production, cu detectare fail-safe; `scripts/verify-catalog.ts` oprește build-ul de producție dacă găsește date demo.
- `catalog-data/demo` și `catalog-data/commercial` (goale; catalogul demo vine în 0.2.1).

### Teste și documentație
- 36 de teste (14 noi pentru catalog, inclusiv garda de producție rulată ca proces separat).
- `docs/CATALOG.md` nou; actualizate `docs/ARCHITECTURE.md`, `README.md`, `AGENTS.md`, `DEVELOPMENT_PLAN.md` (Astro; catalog demo de 40 de pachete: 10 sejururi charter, 10 circuite, 10 city break-uri, 10 cazări individuale în RO/BG/GR).
- `npm audit`: 4 vulnerabilități moderate în `css-what` (dependență de build a Astro, prin `svgo`); afectează doar procesarea SVG-urilor proprii la build. Singura remediere oferită este revenirea la Astro 5, deci nu s-a aplicat.

## 0.1.0 — Fundație și identitate vizuală (15.12.2026, branch `feat/foundation-010`, nepublicat)

### Identitate vizuală
- Paletă: albastru marin, alb cald, crem, accente mediteraneene (teracotă, albastru egeean, ocru, oliv).
- Tipografie Fraunces + Inter, găzduită local (`@fontsource-variable`, SIL OFL 1.1), cu diacritice românești.
- Logo textual „VOYA · Travel”, favicon SVG, ilustrație SVG originală în hero (fără fotografii cu drepturi nedocumentate).
- Animații discrete, dezactivate la `prefers-reduced-motion`.

### Homepage
- Header fix cu meniu mobil accesibil, hero cu sloganul „Lumea te așteaptă.”, configurator central.
- 8 categorii: Sejururi, Circuite, City break, Destinații exotice, Croaziere, Vacanțe în România, Early Booking, Last Minute — preselectează tipul în configurator.
- Destinații populare (inspirație, fără oferte) — preselectează țara în configurator.
- Secțiuni „Conceptul VOYA” și „Consultanță personalizată” (în curând), footer profesional cu informații legale în pregătire.

### Configurator
- Câmpuri noi: țară, perioadă (plecare/întoarcere), flexibilitatea datelor, copii cu vârste, regim de masă, categoria hotelului, transport.
- Validare pe câmp, sumar de erori cu linkuri, durata calculată automat pentru date exacte, rezumat local cu buget/persoană.
- Nu generează pachete, nu simulează disponibilitatea, nu transmite și nu salvează date.

### Tehnic
- Cod reorganizat în `config/`, `data/`, `domain/`, `lib/`, `hooks/`, `components/`, `styles/`; adăugat `vite.config.ts` și `@vitejs/plugin-react`.
- Teste noi (22): validare, rezumat, date, formatare lei, plural românesc, politica de deployment.
- Starter-ul a fost integrat în repository-ul Git `voya-travel`.

### Deployment (PREVIEW ONLY)
- `netlify.toml`: păstrată bariera `ignore`; adăugată a doua barieră (build care eșuează în `production` și `branch-deploy`), antete `X-Robots-Tag: noindex` și antete de securitate.
- `public/robots.txt` cu `Disallow: /`.
- Politica integrală în `AGENTS.md`; repository-ul rămâne temporar public, prin decizia proprietarului; pași de conectare fără publicare inițială în `docs/NETLIFY_SETUP.md`.

### Documentație de planificare
- `DEVELOPMENT_PLAN.md` și `AGENTS.md`: direcția tehnică pentru 0.2.x (catalog demonstrativ de ~100 de pachete marcate ca date de test, model universal de produs turistic, medii separate, mai mulți tour-operatori, comisioane interne) și roadmap-ul 0.2.0–0.2.3. Neimplementate în 0.1.0.
