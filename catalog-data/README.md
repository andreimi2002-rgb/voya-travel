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

Catalogul demonstrativ (40 de pachete) se adaugă în 0.2.1. În `commercial/` nu se adaugă nimic înainte de
contracte, iar repository-ul trebuie să fie privat înainte de primele date reale ale furnizorilor.
