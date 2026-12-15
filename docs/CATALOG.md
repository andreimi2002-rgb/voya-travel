# Motorul universal de pachete turistice (0.2.0) și catalogul de oferte observate (0.2.2)

Codul este în `src/catalog/`. Este logică pură, fără interfață, testată în `tests/catalog.test.mjs`.

## Ideea de bază

Un tour-operator schimbă des **prețul și disponibilitatea**, dar rareori **produsul**. De aceea modelul are două niveluri:

| Nivel | Entități | Se schimbă |
|---|---|---|
| Produs stabil | `Destination`, `Hotel`, `TravelPackage`, `Supplier` | rar (descrieri, servicii incluse, durată) |
| Ofertă volatilă | `Offer` | des (dată de plecare, preț, disponibilitate, momentul verificării, expirare) |

Interfața și căutarea (0.2.3) citesc numai acest model. Datele demonstrative și cele comerciale au aceeași formă, deci înlocuirea lor nu cere rescrierea interfeței sau a căutării.

## Câmpuri importante

- `origin`: `demo` (date de test) sau `commercial`. Obligatoriu pe orice înregistrare.
- `source`: furnizorul, codul ofertei la furnizor (`externalId`), canalul (`api`, `xml`, `json`, `csv`, `manual`) și momentul importului.
- `Offer.verifiedAt` / `expiresAt`: când a fost verificat ultima dată prețul și până când e valabilă oferta.
- `Offer.availability`: `confirmed`, `on-request`, `unknown`, `sold-out`.
- `Price.basis`: `per-person` sau `total`, plus moneda (`RON` / `EUR`) și dacă taxele sunt incluse.
- `commission` (pe ofertă sau implicit pe furnizor): **intern**, eliminat de `toPublicOffer()` înainte de afișare. Agenția revânzătoare vinde la prețul tour-operatorului; comisionul nu se adaugă la prețul clientului.
- `MediaAsset.credit`: autor, sursă, licență, data verificării. O imagine fără credit complet nu trece validarea.

## Reguli implementate

- **Stare afișabilă** (`offerState`): o ofertă apare ca „disponibilă” doar dacă e confirmată, neexpirată și verificată în ultimele 24 de ore. Altfel apare ca neverificată, la cerere, epuizată sau expirată.
- **Actualizarea tarifelor** (`upsertOffers`): ofertele se identifică după furnizor + cod extern. Se păstrează varianta verificată cel mai recent. Duplicatele dispar, iar id-ul intern rămâne stabil.
- **Validare** (`validateCatalog`): id-uri unice, referințe existente, date și nopți coerente, prețuri pozitive, valori permise, drepturi media, fără amestec demo/comercial.
- **Mai mulți tour-operatori**: fiecare înregistrare poartă furnizorul ei. `mergeCatalogs` combină oricâte surse.

## Surse de date (adaptoare)

| Canal | Fișier | Stare |
|---|---|---|
| JSON (format universal) | `adapters/json.ts` | implementat; impune originea și furnizorul din context |
| CSV (tarife) | `adapters/csv.ts` | implementat; mapare de coloane per furnizor, date `ZZ.LL.AAAA`, prețuri `1.234,50`, coduri de masă `AI`/`HB`/`BB` etc. |
| Manual (panou de administrare, 0.3.0) | `adapters/manual.ts` | implementat |
| XML / API | `adapters/types.ts` (contract) | se scriu la primul furnizor real, după contract și documentația lui |

## Medii și date demonstrative

Fișierele de catalog stau în `catalog-data/demo/` și `catalog-data/commercial/`. Originea e dată de folder (vezi `catalog-data/README.md`).

Mediul se stabilește automat (`resolveEnvironment`):

1. `VOYA_ENV` explicit;
2. `CONTEXT` de la Netlify (`deploy-preview` → preview, `production` → production);
3. **orice alt CI/hosting → production** (fail-safe la migrarea pe alt furnizor);
4. altfel → development (localhost).

`scripts/verify-catalog.ts` rulează la fiecare `npm run build`. Validează catalogul și **oprește build-ul** dacă în producție există orice înregistrare demo. Testul automat confirmă comportamentul, inclusiv pe un hosting fără `CONTEXT`.

## Oferte reale observate în piață (0.2.2)

Decizia proprietarului (15.12.2026): fiecare pachet demo este o ofertă reală, publică și disponibilă la data observației, la o agenție din România, cu o singură plecare. Ofertele servesc ca research de piață. **Nu sunt oferte VOYA.** Lista completă, cu linkuri, este în [MARKET_OFFERS.md](MARKET_OFFERS.md).

| Grupă | Oferte | Surse |
|---|---|---|
| Sejururi charter (avion, 7 nopți) | 9 | Coral Travel, Eximtur |
| Circuite | 10 | Europa Travel, Montana Travel, Ecovoyage Tour (Infoturism), Ocazii Turistice |
| City break (zbor + hotel) | 6 | Dolphin Travel |
| Cazări și sejururi scurte (RO, BG) | 5 | Travelminit, Avraam Travel |

- **Eliminate complet** (nu am găsit o ofertă reală cu dată): Zakynthos, Barcelona, Viena, Budapesta, Amsterdam, Albena, Bansko, Thassos, Halkidiki și Paralia Katerini.
- **Furnizorii** din `catalog-data/demo/piata-*.json` sunt agențiile observate, câte un fișier fiecare. Nu au comision și nu au contract.
- **`Offer.observation`** reține agenția, URL-ul, data observației (`2026-12-15T12:00:00Z`), dacă prețul este „de la” și observațiile (`notes`), inclusiv neconcordanțele din sursă. Validarea respinge o observație în date comerciale.
- **Preluăm numai faptele ofertei:** hotel, dată, nopți, masă, preț, bază de preț, servicii. Nu preluăm texte sau fotografii ale agențiilor. Când sursa nu precizează regimul de masă, folosim `conform-ofertei`. Circuitele fără hotel nominalizat folosesc `accommodation`.
- **Starea ofertei:**
  - ofertele sunt „la cerere”;
  - expiră cu o zi înainte de plecare (`expiresAt` = ziua anterioară, 23:59:59Z);
  - după 7 zile de la observare, cardul și pagina afișează „de reverificat”.
  - Paginile sunt statice, deci starea se calculează la build. Un build nou o actualizează.
- **Pagina ofertei** `/pachete/[id]/` are:
  - sursa, plecarea și prețul;
  - observații, servicii incluse și neincluse;
  - butonul „Rezervă”, care deschide un dialog informativ. Dialogul nu trimite și nu salvează nimic.
- **Hotelurile nu au fotografii.** Fotografiile destinațiilor vin de pe Wikimedia Commons, numai cu licențe PD, CC0, CC BY sau CC BY-SA. Autorul și licența sunt afișate pe card și pe pagina `/credite-foto/`.
- **Reverificarea** se face manual, numai la cererea proprietarului; fără scraping automat. Se actualizează `scripts/demo/packages.ts` (inclusiv `OBSERVED_AT`) și se regenerează.
- Catalogul se șterge când intră pachetele reale de la furnizorii cu contract: se golesc `catalog-data/demo/` și `public/media/demo/`. Până atunci, build-ul de producție se oprește intenționat.

Regenerare:

```powershell
node --experimental-strip-types scripts/demo/fetch-media.ts       # descarcă fotografiile lipsă + manifestul de licențe
node --experimental-strip-types scripts/demo/generate-catalog.ts  # scrie catalog-data/demo/piata-*.json și docs/MARKET_OFFERS.md
```

## Căutare și filtre (0.2.3)

Codul este în `src/catalog/search.ts`, ca logică pură. La build, pagina `/pachete/` primește un index cu datele publice ale ofertelor. În browser, `src/scripts/catalog-search.ts` filtrează și reordonează cardurile deja randate. Nu există cereri în rețea și nu se salvează nimic.

- **Filtre și parametrii lor în adresă:**

  | Parametru | Filtru |
  |---|---|
  | `q` | destinație |
  | `tip` | grupe (listă) |
  | `de-la`, `pana-la` | fereastra datelor de plecare |
  | `nopti` | 1-3, 4-6, 7-9, 10+ |
  | `buget` | € de persoană |
  | `masa` | regim de masă, „cel puțin” |
  | `stele` | categoria hotelului |
  | `transport` | transport |
  | `plecare` | oraș de plecare |
  | `sortare` | ordinea rezultatelor |
  | `categorie` | numai pentru mesaj |

  Valorile necunoscute sunt ignorate.
- **Bugetul** se compară cu un preț estimat de persoană, în euro:
  - prețul total se împarte la numărul de adulți din ofertă;
  - prețul în lei se convertește la cursul din `src/config/exchange.ts` (BNR, actualizat manual).
  - Prețurile afișate rămân cele din ofertă. Copiii nu sunt încă incluși în calcul.
- **Expirarea:** ofertele expirate sunt excluse la momentul căutării, în browser. Un build nou nu este necesar.
- **Cazuri speciale:**
  - Ofertele fără transport inclus se potrivesc oricărui oraș de plecare.
  - Regimul de masă „conform ofertei” și pachetele fără hotel nominalizat nu trec de filtrele de masă, respectiv de stele, pentru că valoarea lor nu e cunoscută.
- **Configurator → căutare** (`queryFromTripRequest`):
  - tipul vacanței devine grupă (sejur = charter + cazare; România = destinația „România”);
  - data, cu flexibilitatea, devine o fereastră de plecare;
  - durata devine un interval de nopți;
  - bugetul total în lei, împărțit la călători, devine euro de persoană;
  - „Mașina proprie” devine „Transport propriu”;
  - „Alt oraș” nu filtrează.
- Când nu există rezultate, `relaxations` propune filtrele de eliminat, cu numărul de oferte pentru fiecare.
- Același motor va funcționa pe pachetele comerciale, fără modificări: citește numai modelul universal.

## Hoteluri (0.2.4)

**O fișă pe hotel, oricâți furnizori.** Hotelurile vin în două straturi, unite la încărcare de `consolidateHotels` (`src/catalog/hotels.ts`):

| Strat | Unde | Ce conține |
|---|---|---|
| Registrul VOYA | fișiere cu `meta.supplierId: "voya"` (demo: `catalog-data/demo/voya-hoteluri.json`) | fișe verificate: descriere scrisă de VOYA, adresă, site oficial, facilități, fotografii cu drepturi, `aliases` (alte denumiri), `supplierCodes` („furnizor:cod”), sursa și data verificării |
| Feed-urile furnizorilor | hotelurile din fișierele furnizorilor, odată cu pachetele | ce trimite furnizorul: nume, stele, zonă, facilități ca text liber, eventual fotografii |

**Potrivirea unui hotel din feed**, în ordine:
1. codul lui la furnizor, găsit în `supplierCodes` din registru;
2. numele și destinația. Diacriticele, majusculele, textul dintre paranteze și cuvintele generice („Hotel”, „Resort”, „Spa”, „Adults Only”, „All Inclusive”) se ignoră. De exemplu, „Hotel Splendid Conference & Spa (Adults Only 16+)” se potrivește cu „Splendid Conference & Spa Hotel – Adults Only”;
3. același id.

Dacă nu se potrivește nimic, se creează automat o fișă nouă, care primește pagină. Verificarea catalogului o semnalează ca „de completat în registru”. Același hotel trimis de doi furnizori fără fișă în registru devine tot o singură fișă.

**Completarea câmpurilor.** Registrul are prioritate. Câmpurile lipsă se iau din feed-uri: întâi din cele comerciale, apoi din cele mai recente. Diferențele, de exemplu stele diferite, apar ca avertismente. Numele folosit de furnizor se adaugă automat la `aliases`. Pachetele sunt redirecționate spre fișa comună.

**Facilități** (`src/catalog/facilities.ts`): un dicționar de coduri cu etichete în română și sinonime în română și engleză („Outdoor pool”, „piscină exterioară” → `piscina-exterioara`). Un text necunoscut nu se afișează. Verificarea îl raportează, ca să fie adăugat în dicționar.

**Pagini:**
- `/hoteluri/` listează hotelurile pe țări;
- `/hoteluri/[nume]/` are adresa derivată din nume, unică; la nume identice se adaugă destinația.

Fără fotografie de hotel cu drepturi documentate, pagina folosește fotografia destinației, cu mențiunea „Fotografie a destinației, nu a hotelului”.

**Când vin feed-uri reale**, după contracte:
1. fișierele furnizorului se pun în `catalog-data/commercial/`;
2. hotelurile se leagă singure;
3. `npm.cmd run verify:catalog` arată fișele noi și diferențele;
4. echipa completează registrul doar pentru acestea.

## Ce urmează
