# Motorul universal de pachete turistice (0.2.0)

Codul este în `src/catalog/`. Este logică pură, fără interfață, testată în `tests/catalog.test.mjs`.

## Ideea de bază

Un tour-operator schimbă des **prețul și disponibilitatea**, dar rareori **produsul**. De aceea modelul are două niveluri:

| Nivel | Entități | Se schimbă |
|---|---|---|
| Produs stabil | `Destination`, `Hotel`, `TravelPackage`, `Supplier` | rar (descrieri, servicii incluse, durată) |
| Ofertă volatilă | `Offer` | des (dată de plecare, preț, disponibilitate, momentul verificării, expirare) |

Interfața și căutarea (0.2.2) citesc numai acest model. Datele demonstrative și cele comerciale au aceeași formă, deci înlocuirea lor nu cere rescrierea interfeței sau a căutării.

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

## Ce urmează

- 0.2.1: catalogul de 40 de pachete demo în `catalog-data/demo/`: 10 sejururi charter, 10 circuite, 10 city break-uri și 10 cazări individuale (fără transport) în România, Bulgaria și Grecia. Plus etichete vizibile „date de test” în interfață.
- 0.2.2: căutare și filtre peste acest model, pornind de la criteriile configuratorului.
- 0.2.3: pagini de hotel și ofertă generate static de Astro.
