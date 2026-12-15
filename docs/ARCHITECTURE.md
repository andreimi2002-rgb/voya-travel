# Arhitectură — VOYA Travel 0.2.0

Site **Astro 7** (output static în `dist/`) + **React 19** numai pentru componentele interactive („islands”) + TypeScript strict.
Portabil pe orice furnizor de hosting static (Netlify, Cloudflare Pages, Vercel, nginx etc.), fără adaptor sau servicii Netlify.
Nu există backend, API-uri externe sau colectare de date.

## Structură

```
src/
  pages/        index.astro, 404.astro — fiecare pagină devine un fișier HTML la build
  layouts/      BaseLayout.astro — <head>, noindex, fonturi, header, footer, animații la derulare
  components/
    brand/      Logo.astro, Icon.tsx (SVG inline, randat static și în React)
    layout/     Header.astro (+ banner preview, meniu mobil cu script mic), Footer.astro
    home/       Hero, Categories, Destinations, Concept, Consultancy, SectionHeading (.astro, fără JS)
    planner/    TripPlanner.tsx (island React, client:load), Stepper, TripSummary
  catalog/      motorul universal de pachete — vezi docs/CATALOG.md
  config/       site.ts — nume, slogan, versiune, navigare
  data/         conținut static: categorii, destinații, opțiuni configurator
  domain/       trip-request.ts — criteriile configuratorului (model, validare, rezumat)
  lib/          date calendaristice, formatare lei, plural românesc, preset-bus (secțiuni statice → configurator)
  scripts/      scripturi mici de pagină (navigare către configurator)
  styles/       tokens.css (culori, tipografie), base, layout, home, planner
catalog-data/   demo/ și commercial/ — fișierele de catalog (originea = folderul)
scripts/        verify-catalog.ts — validare + gardă „fără date demo în producție”, rulată la build
tests/          node:test — configurator, catalog, politica de deployment
```

Regula de dependență: `pages/components → catalog/domain/data/lib → (nimic)`. `catalog/`, `domain/` și `lib/` nu importă
React sau Astro, deci sunt testate direct cu Node și refolosite la build, în paginile viitoare și pe server.
`catalog/load-files.ts` folosește `node:fs` și se importă numai la build, niciodată în browser.

Comunicarea dintre secțiunile statice (categorii, destinații) și configurator trece prin `lib/preset-bus.ts`.
O preselecție făcută înainte ca React să se încarce este păstrată și aplicată la montare.

## Identitate vizuală

- Culori: albastru marin `#11283f`, alb cald `#fbf8f2`, crem `#f3ebdd`; accente mediteraneene: teracotă `#b4552f`, albastru egeean `#2c6e8f`, ocru `#e0a54b`, oliv `#6b7550`.
- Tipografie (din 0.2.2): Montserrat, același font ca sigla, pentru titluri (ExtraBold/Bold) și text, găzduit local prin `@fontsource-variable` (licență SIL OFL 1.1), cu subset latin-ext pentru diacritice. Fără Google Fonts sau alte CDN-uri.
- Sigla oficială (din 0.2.2): simbol cu traseu, bifă și pin, plus „voya travel” în contururi SVG; culori `--brand-*`. Detalii: docs/BRAND.md.
- Ilustrații: SVG originale, fără fotografii (nu există încă drepturi documentate).
- Animații: intrare discretă în hero, apariție la derulare, mișcare lentă a valurilor; toate dezactivate la `prefers-reduced-motion`.

## Media

Înainte de a adăuga fotografii: păstrează pentru fiecare fișier sursa, autorul, licența, URL-ul licenței, data verificării
și restricțiile, într-un registru (propunere pentru 0.2.0: `src/data/media-credits.ts` + afișare în pagină unde licența o cere).
Fotografiile furnizate de tour-operatori se folosesc numai conform contractului.

## Accesibilitate

Link „Sari la conținut”, navigare completă cu tastatura, meniu mobil cu `aria-expanded` și închidere cu Escape,
etichete pentru toate câmpurile, erori asociate prin `aria-describedby`, sumar de erori focusabil cu linkuri către câmpuri,
rezumat focusat după validare, anunțuri `aria-live` la preselecții, contrast AA, ținte de atingere ≥ 42 px.

## Pregătire pentru modulele viitoare (neimplementate)

| Modul | Punct de pornire |
|---|---|
| Catalog de pachete | **Implementat în 0.2.0** (`src/catalog/`, vezi docs/CATALOG.md). `TripRequest` devine criteriul de filtrare în 0.2.3. |
| Integrări tour-operatori (API/XML/JSON/CSV) | Contractul `SourceAdapter` și adaptoarele JSON, CSV și manual există (`src/catalog/adapters/`). XML/API se adaugă per furnizor, rulate la build sau pe server, niciodată în browser (chei API). |
| Panou de administrare | Aplicație sau rută separată, cu autentificare, înainte de orice date personale reale. |
| VOYA Offer Studio | Consumă `TripRequest` + pachete din catalog; reutilizează `domain/` și `lib/`. |
| CRM | Solicitările pornesc din rezumatul configuratorului, după definirea bazei legale GDPR. |
| Motor de rezervări | Numai după contracte, verificare preț/disponibilitate în timp real și formalități juridice. |

Rutarea este dată de `src/pages/` (Astro). Paginile de ofertă `/pachete/[id]/` (0.2.2) se generează static din catalog; paginile de hotel urmează în 0.2.4.
