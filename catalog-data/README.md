# Date de catalog

| Folder | Origine | Unde ajunge |
|---|---|---|
| `demo/` | date de test (`origin: "demo"`) | Development și Deploy Preview. **Niciodată în producție** — build-ul de producție se oprește dacă le găsește. |
| `commercial/` | pachete reale, de la furnizori cu contract | Toate mediile. |

Originea este dată de folder, nu de conținutul fișierului. Fiecare fișier JSON are formatul universal
(vezi `src/catalog/model.ts` și `docs/CATALOG.md`) și declară furnizorul:

```json
{ "meta": { "supplierId": "demo-voya" }, "suppliers": [], "destinations": [], "hotels": [], "packages": [], "offers": [] }
```

Hotelurile au o singură fișă, oricâți furnizori le-ar vinde: fișierele cu `meta.supplierId: "voya"` sunt
**registrul de hoteluri VOYA** (fișe verificate: descriere, adresă, facilități, fotografii autorizate, denumiri și coduri
la furnizori), iar hotelurile din feed-uri se leagă automat de ele la încărcare (vezi `src/catalog/hotels.ts` și docs/CATALOG.md).

Din 0.2.2, `demo/` conține ofertele reale observate în piață (`piata-*.json`, câte un fișier pe agenție, generate de `scripts/demo/generate-catalog.ts`). În `commercial/` nu se adaugă nimic înainte de
contracte, iar repository-ul trebuie să fie privat înainte de primele date reale ale furnizorilor.
