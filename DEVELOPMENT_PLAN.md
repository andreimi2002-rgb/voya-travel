# Plan de dezvoltare VOYA Travel

## Politică permanentă: PREVIEW ONLY

Toate versiunile de mai jos se dezvoltă sub politica PREVIEW ONLY din [AGENTS.md](AGENTS.md#3-politică-permanentă-de-deployment--preview-only):
Netlify numai pentru Deploy Previews, zero production deploys, fără `netlify deploy --prod`, build hooks de producție sau
Netlify Agent Runner, preview-uri private și neindexate, până la aprobarea explicită a lansării comerciale de către proprietar.
Fiecare versiune: branch dedicat → localhost → commit → push → PR → Deploy Preview → aprobarea proprietarului. Fără merge automat.

Merge-uri rare: versiunile se dezvoltă pe ramuri în lanț, fiecare cu PR și Deploy Preview; 1–3 merge-uri în `main`, mai târziu, la decizia proprietarului (detalii în AGENTS.md). Commit-urile fără impact vizual rămân locale și se urcă împreună cu următoarea etapă (fiecare push pe un PR deschis = un build de preview).

## 0.1.0 — Fundație și identitate vizuală (branch `feat/foundation-010`)
- Identitate vizuală premium (paletă, tipografie locală, logo textual, ilustrații SVG originale), homepage complet în română, responsive.
- Configurator de vacanțe cu validare și rezumat local; fără pachete fictive sau simularea disponibilității.
- Cod modular (config / data / domain / lib / components / styles), teste pentru domeniu și politica de deployment.
- Criterii de acceptare: `npm.cmd install`, `npm.cmd test`, `npm.cmd run build` reușite; verificare desktop, tabletă, mobil, tastatură și consolă; niciun preț fals, date personale sau rezervări live.

## Direcția tehnică pentru etapele următoare (decizie 15.12.2026)

Aceste cerințe orientează versiunile 0.2.x; **nu** sunt o solicitare de implementare în 0.1.0.

- **Catalog de dezvoltare:** din 0.2.2 folosim oferte reale observate în piață, la agenții din România: 30 de oferte, câte o plecare fiecare (decizie 15.12.2026). Acestea înlocuiesc cele 40 de pachete de test din 0.2.1. Ofertele sunt afișate ca research de piață, cu sursa, și nu sunt comercializate de VOYA.
- **Date reale vs. date de test:** putem folosi hoteluri și destinații reale, cu informații documentate (sursă, dată a verificării) și fotografii autorizate. Tarifele, disponibilitatea și pachetele demonstrative se marchează explicit ca **date de test**, atât în date, cât și vizibil în interfață. Din 0.2.2, ofertele reale observate se marchează „Ofertă observată”, cu agenția sursă și data observației.
- **Model universal de produs turistic:** independent de furnizor, cu import prin API, XML, JSON, CSV și introducere manuală din panoul de administrare; fiecare sursă trece printr-un adaptor care normalizează datele în același model.
- **Fără reconstruire la trecerea în comercial:** interfața și motorul de căutare consumă exclusiv modelul universal, deci înlocuirea datelor demonstrative cu pachete comerciale reale nu necesită rescrierea lor.
- **Medii strict separate:** Development (localhost), Deploy Preview și Production au configurații și surse de date separate. Datele demonstrative nu trebuie să ajungă niciodată în producție (verificare automată la build: build-ul de producție eșuează dacă găsește înregistrări marcate ca test).
- **Mai mulți tour-operatori:** arhitectura acceptă mai mulți furnizori simultan, actualizarea tarifelor, verificarea disponibilității înainte de confirmare, expirarea ofertelor și gestionarea comisioanelor interne (vizibile doar în administrare).
- **PREVIEW ONLY rămâne în vigoare:** fără Production Deploy, Netlify Agent Runner sau servicii plătite fără aprobare explicită.

## 0.2.0 — Motor universal de pachete turistice
**Framework (decizie 15.12.2026): Astro**, cu `@astrojs/react` pentru componentele interactive existente (configuratorul devine „island”). Output static (`dist/`), fără adaptor Netlify, pentru portabilitate; paginile de ofertă (0.2.2) și de hotel (0.2.4) se generează ca HTML la build. Migrarea păstrează `domain/`, `lib/`, `data/` și stilurile din 0.1.0.

Model de date independent de furnizor: pachet, hotel, destinație, plecare, furnizor, tarif, disponibilitate. Câmpuri: identificator extern + furnizor, tip de produs, destinație, date, durată, aeroport, transport, ocupare/camere, servicii incluse/excluse, monedă, bază de preț (per persoană/total), taxe, condiții, stare disponibilitate, URL sau referință furnizor, data verificării, expirare, comision intern, drepturi media și marcajul sursă `demo` / `comercial`. Interfață de adaptor pentru surse (API, XML, JSON, CSV, manual), validare, normalizare, deduplicare. Configurare per mediu (Development / Deploy Preview / Production) și blocarea datelor demonstrative în producție. Tarifele neconfirmate nu se prezintă drept disponibile.

## 0.2.1 — Catalog cu 40 de pachete demonstrative (branch `feat/demo-catalog-021`)
Realizat: hoteluri reale (informații publice, fără fotografii), fotografii de destinații de pe Wikimedia Commons cu licență liberă, pagini `/pachete/` și `/credite-foto/`. Detalii în docs/CATALOG.md.
40 de pachete demonstrative (decizie 15.12.2026, înlocuiește varianta cu ~100): 10 sejururi charter (avion), 10 circuite, 10 city break-uri și 10 cazări individuale (fără transport inclus) în România, Bulgaria și Grecia. Cazările individuale folosesc transportul `fara-transport` din model. Hoteluri și destinații reale numai cu informații documentate și fotografii autorizate (registru de drepturi media). Tarife, disponibilitate și pachete marcate explicit ca date de test, în date și în interfață.

## 0.2.2 — Oferte reale observate în piață (branch `feat/market-offers-022`)
Decizie 15.12.2026. Fiecare pachet demo devine o ofertă reală disponibilă acum la o agenție din România, cu o singură plecare. Cele 10 pachete fără ofertă reală au fost eliminate, deci rămân 30.

Ce conține:
- etichetă „observată la [agenție]”, link către sursă și data observației;
- preluăm doar faptele ofertei;
- expirare la plecare și marcaj „de reverificat” după 7 zile;
- pagini statice de ofertă `/pachete/[id]/`;
- „Rezervă” deschide doar un ecran informativ, fără colectare de date.

Reverificarea se face manual, la cerere, prin `scripts/demo/packages.ts` și `generate-catalog.ts`. Lista ofertelor: docs/MARKET_OFFERS.md.

## 0.2.3 — Motor de căutare și filtre avansate (branch `feat/search-023`)
Realizat. Include și paleta siglei pe tot site-ul (punct de revenire: tag-ul `paleta-veche-0.2.2`). Detalii în docs/CATALOG.md.
Căutare peste modelul universal, pornind de la criteriile configuratorului din 0.1.0; filtre (destinație, perioadă, durată, buget, masă, categorie hotel, transport, oraș de plecare), sortare, paginare, stări goale explicite. Independent de sursa datelor (demo sau comercial).

## 0.2.4 — Pagini individuale de hotel (branch `feat/hotels-024`)
Realizat: fișe unice de hotel, legate automat de feed-urile furnizorilor (registrul VOYA + consolidare), dicționar de facilități, pagini `/hoteluri/`. Detalii în docs/CATALOG.md.
Pagini de hotel cu URL propriu, galerie autorizată, facilități și ofertele asociate. Paginile de ofertă există din 0.2.2. Fără rezervare sau plată.

## 0.2.5 — Pagini de destinație și „Destinația zilei” (idei ale proprietarului, 15.12.2026; realizată pe 16.12.2026, branch `feat/destinations-025`)

**Realizat:** câte o pagină pentru fiecare dintre cele 14 țări din catalog și „Destinația zilei” pe homepage. Detalii și pașii pentru o țară nouă: [docs/DESTINATIONS.md](docs/DESTINATIONS.md). În aceeași etapă, ofertele expirate din Mamaia și Sinaia au fost înlocuite cu oferte noi observate pe 16.12.2026.

**Tot în 0.2.5 (16.12.2026):** ofertele apar pe homepage înaintea configuratorului, care se deschide la cerere; fereastra „Contact” trimite cererile pe WhatsApp-ul agenției, după configurarea numărului ([docs/CONTACT.md](docs/CONTACT.md)).

**Schimbare (decizia proprietarului, 16.12.2026):** secțiunea „Vremea pe luni” a fost scoasă complet; pe pagini rămâne doar „Când e cel mai bine să mergi”. Odată cu ea a dispărut și nevoia de a reconfirma licența datelor Open-Meteo.

Specificația inițială:

**Pagini de destinație.** Pentru început, câte o pagină pentru fiecare țară, de exemplu `/destinatii/grecia/`. Mai târziu se pot adăuga și regiuni sau orașe. Fiecare pagină are:
- o scurtă descriere a destinației;
- „Ce poți vedea”: principalele obiective și experiențe;
- ~~vremea pe luni~~ (scoasă pe 16.12.2026);
- secțiunea **„Când e cel mai bine să mergi”**: recomandarea pe sezoane, explicată pe baza vremii, a aglomerației și a tipului de vacanță (plajă, circuit, city break);
- o hartă cu destinația și locurile principale;
- ofertele disponibile pe acea destinație, cu link către lista filtrată (folosește căutarea din 0.2.3).

**„Destinația zilei” pe homepage.** Înlocuiește ilustrația din hero („Orizont mediteranean”). În fiecare zi apar:
- o fotografie reală dintr-o destinație;
- numele destinației;
- un link spre ofertele și spre pagina acelei destinații.

**Reguli și decizii tehnice:**
- **Fotografii** numai cu drepturi de utilizare documentate: Wikimedia Commons cu licență liberă, ca în 0.2.1, sau fotografii proprii sau licențiate. Autorul și licența sunt afișate.
- **Schimbarea zilnică** se face în browser, dintr-o listă pregătită la build, după data zilei. Nu e nevoie de un build zilnic, care ar consuma credite Netlify.
- Se rotesc numai destinațiile care au oferte active. Dacă nu există niciuna, rămâne o imagine de rezervă.
- **Vremea:** mediile se calculează o singură dată, din surse cu licență compatibilă cu utilizarea comercială (de verificat, de exemplu normalele climatice publice WMO/NOAA), și se salvează în date. Fără API plătit și fără apeluri la fiecare vizită. Sursa și perioada de referință sunt afișate.
- **Hărțile:** SVG static, generat din date cartografice publice (de exemplu Natural Earth, domeniu public). Fără servicii externe de hărți, chei API sau cookie-uri. Dacă se dorește o hartă interactivă, decizia se ia separat, după ce se verifică costurile și politica de utilizare a furnizorului.
- **Textele** („Ce poți vedea”, „Când e cel mai bine să mergi”) sunt scrise de VOYA, nu copiate. Informațiile verificabile (sezoane, obiective) au surse notate în date.
- **Modelul de date** se extinde: o entitate „țară” sau „regiune” deasupra destinațiilor din catalog, plus câmpuri pentru descriere, obiective, vreme lunară, cea mai bună perioadă, hartă și fotografii.

## Idei parcate: căutare asistată și asistent AI (decizie 15.12.2026: nu acum, „vom face curând”)
Trei variante, de reluat la cererea proprietarului:
1. **Căutare „inteligentă” fără AI.** Text liber în română (de exemplu „Grecia în august, all inclusive, sub 600 €, 2 adulți și un copil”) transformat local în filtrele din 0.2.3. Gratuită, fără cheie API sau server, compatibilă cu site-ul static. Efort mic.
2. **Căutare asistată de AI.** Un model Claude (Haiku 5.5, aproximativ 0,0002 $ pe căutare) transformă textul doar în filtre; rezultatele vin numai din catalog. Necesită un endpoint care ascunde cheia, limită de cereri, plafon lunar de cheltuieli și notă GDPR. Efort mediu; recomandat după 0.3.0.
3. **Asistent de tip chat** peste catalog, cu reguli stricte (răspunde doar din ofertele noastre, nu promite prețuri sau disponibilitate), teste și moderare. Efort mare; recomandat numai cu oferte comerciale reale.

Variantele 2 și 3 cer aprobarea explicită a proprietarului pentru serviciul plătit și cheia API, care nu intră în repository. Varianta 1 rămâne rezervă pentru 2.

## 0.3.0 — Administrare și solicitări (varianta completă, aprobată pe 16.12.2026; branch `feat/admin-030`)
Decizie: bază de date online Supabase (plan gratuit, Frankfurt), conturi pentru echipă cu roluri, cererile de pe site salvate în baza de date (decizia proprietarului: da). Nu se stochează pașapoarte sau date de plată. Detalii: [docs/ADMIN.md](docs/ADMIN.md).

- **0.3.0 (realizat):** conturi și roluri (administrator, agent), panoul `/admin/` cu cererile (status, responsabil, notițe, istoric) și echipa; fereastra „Contact” salvează cererea (telefon + acord) în baza de date; reguli RLS, limită de cereri pe oră, istoric automat (audit), păstrare 12 luni.
### Traseul spre prima vânzare (decizia proprietarului, 16.12.2026)

Proprietarul vrea partea tehnică cât mai completă înainte de înființarea firmei și de începerea vânzărilor. Fluxul de lucru preia modelul cunoscut de la Paralela 45:
- **Eurosite** (sistemul de rezervări): datele de bază ale clientului, rezervarea, documentele de călătorie;
- **Q / Acqua** (back-office): datele complete ale clientului, contractul, factura.

La VOYA, rolul Eurosite îl au portalurile B2B sau API-urile tour-operatorilor. Rolul Q îl are panoul `/admin/`. Alternativa este un back-office cumpărat, după o ofertă de preț.

**Minimul pentru prima vânzare:**
- **0.3.1 (realizat, branch `feat/offers-031`):** catalogul în baza de date (tabelul `catalog_items`, cu origine demo / reală și refuzul datelor demo în producție); în panou: lista ofertelor cu filtre, publicare / retragere, oferta introdusă manual cu plecări, importul din fișier JSON (verificare în browser, mod parțial sau complet, raport pentru fiecare import); site-ul citește ofertele publicate la build.
  - **Amânat:** afișarea live pe `/pachete/` (fără build). Un pachet nou ar avea nevoie și de pagina lui, generată acum la build. Se face ca pas separat, înainte de lansare sau odată cu căutarea live la furnizori. Până atunci, modificările apar după „Retry deploy” pe preview.
  - **După contract:** adaptoarele reale (API / XML / CSV ale fiecărui tour-operator) și importurile programate (funcție Supabase programată).
- **0.3.2 (realizat, branch `feat/booking-032`):** dosarul de rezervare. Pornește dintr-o cerere sau dintr-o ofertă. Conține:
  - datele turiștilor (setul exact se decide de proprietar);
  - furnizorul și codul rezervării la tour-operator;
  - prețul de vânzare, comisionul, avansul și restul de plată, statusurile.
  - **Deciziile proprietarului pentru 0.3.2 (16.12.2026):**
    - date: toți turiștii — nume, prenume, data nașterii; titularul — în plus telefon, e-mail, adresă; fără CNP și fără date de pașaport (acestea se introduc direct în portalul tour-operatorului);
    - fișă de client (titular) refolosibilă: dosarele și cererile lui, căutare după telefon / e-mail;
    - preț: prețul tour-operatorului; VOYA câștigă comisionul de la tour-operator (procent sau sumă, notat în dosar);
    - plăți: avansul și termenul restului după condițiile tour-operatorului, completate pe dosar; panoul arată scadențele apropiate;
    - dosarul pornește dintr-o cerere, dintr-o ofertă sau gol; număr VOYA-AAAA-NNNN; statusuri: ofertat → opțiune la TO → confirmat → avans plătit → plătit integral → documente trimise → încheiat / anulat;
    - la tour-operator: codul rezervării, termenul opțiunii (cu avertizare), plățile către TO (net), servicii extra (asigurări, transferuri, vize);
    - acces: toată echipa, cu responsabil pe dosar și istoric complet;
    - păstrare: cât cere legislația contabilă (perioada se confirmă cu contabilul); turiștii care nu sunt titulari pot fi anonimizați mai devreme.
- **0.3.3 (realizat, branch `feat/documents-033`):** documentele, adică:
  - contractul cu turistul și formularul de informare standard (OG 2/2018), generate PDF din dosar;
  - încărcarea documentelor de la tour-operator (bilet, voucher, informații utile);
  - trimiterea lor clientului pe e-mail.
  - **Deciziile proprietarului pentru 0.3.3 (16.12.2026):**
    - contract: model provizoriu acum, după structura OG 2/2018, marcat vizibil „de verificat juridic”, înlocuit cu textul avocatului;
    - documentele de la tour-operator: Supabase Storage, spațiu privat; clientul primește linkuri temporare;
    - trimiterea: din e-mailul sau WhatsApp-ul agentului, cu mesaj gata scris; e-mailurile automate vin după domeniu (0.3.5–0.3.6);
    - semnarea: acceptare online. Clientul deschide un link unic, citește contractul și formularul, confirmă; se salvează momentul, versiunea textului și o amprentă a documentului. Valabilitatea juridică se confirmă cu avocatul.
- **0.3.4:** plăți și facturare: plata prin link (procesatorul se alege), factura prin API-ul unui program de facturare cu e-Factura, evidența încasărilor.
- **0.3.5:** pagini legale (termeni, confidențialitate, cookies cu consimțământ, ANPC / SOL, datele firmei și licența), e-mailuri automate către client.
- **0.3.6:** pregătirea producției: proiect Supabase de producție, SMTP propriu, CAPTCHA, backup automat, curățare după 12 luni, monitorizare, SEO de lansare. Publicarea rămâne numai cu aprobarea proprietarului.
  - **Adăugat la 0.3.6 (decizia proprietarului, 16.12.2026):** afișarea live a ofertelor pe `/pachete/` (fără build la fiecare modificare din panou); analytics (Google Analytics / Search Console) și pixelii de reclame Google / Meta, numai după consimțământul pentru cookies din 0.3.5.
  - **Găzduirea:** rămânem pe Netlify; la 0.3.6 reevaluăm după volumul de build-uri (alternativa: Cloudflare Pages). Orice plan plătit se decide de proprietar.

**În paralel, la proprietar:** Google Business Profile (în lucru), domeniul și e-mailul pe domeniu, licența de turism și asigurarea de insolvență, contractele cu tour-operatorii, procesatorul de plăți și programul de facturare (oferte de preț), modelul de contract.

**La semnarea contractelor cu tour-operatorii (pas separat, decizia proprietarului, 16.12.2026):** adaptorul fiecărui tour-operator (după documentația și mediul lui de test), fișa tour-operatorului în panou (comision, avans, termene de plată și condiții implicite, preluate automat în dosare), confirmarea potrivirilor de hoteluri, extinderea modelului dacă datele reale o cer (tip cameră, prețuri pe vârste la copii, detalii zbor, taxe), ștergerea ofertelor demo.

**Creștere (după primele vânzări):** importul automat din feed-urile furnizorilor (adaptoare), căutarea live prin API-urile furnizorilor, CRM, plata online direct pe site, contact center de tip Daktela (opțional, plătit).

## 0.4.0 — Offer Studio
Oferte personalizate din date autorizate, comparații, export și linkuri cu acces controlat. Verificare a prețului și disponibilității înainte de confirmare.

## 0.5.0+ — CRM, import, furnizori și lansare
Integrare CSV/XML/JSON/API/white-label numai după contract, acces și documentație. Normalizare, actualizare, deduplicare, expirare, testare sandbox. CRM și rezervări după definirea procesului operațional. Plăți și lansare numai după verificarea formalităților juridice, contractuale, securității și protecției datelor. Fără Agent Runner sau production deploy înainte de aprobare.
