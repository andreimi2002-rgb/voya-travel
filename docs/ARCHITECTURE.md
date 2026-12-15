# Arhitectură — VOYA Travel 0.1.0

Aplicație React 19 + TypeScript (strict) + Vite 7, build static în `dist/`, portabil pe orice furnizor de hosting
(Netlify, Cloudflare Pages, Vercel, un server nginx etc.). Nu există backend, API-uri externe sau colectare de date.

## Structură

```
src/
  config/       site.ts — nume, slogan, versiune, navigare
  data/         conținut static: categorii, destinații, opțiuni configurator
  domain/       logică pură, fără React: trip-request.ts (model, validare, rezumat)
  lib/          utilitare: date calendaristice, formatare lei, plural românesc
  hooks/        useReveal — animații discrete la derulare
  components/
    brand/      Logo, Icon (SVG inline)
    layout/     Header (+ banner preview), Footer
    home/       Hero, Categories, Destinations, Concept, Consultancy, SectionHeading
    planner/    TripPlanner, Stepper, TripSummary
  styles/       tokens.css (culori, tipografie), base, layout, home, planner
tests/          node:test — domeniu și politica de deployment
```

Regula de dependență: `components → domain/data/lib → (nimic)`. `domain/` și `lib/` nu importă React, deci pot fi
testate direct cu Node și refolosite de module viitoare (inclusiv pe server).

## Identitate vizuală

- Culori: albastru marin `#11283f`, alb cald `#fbf8f2`, crem `#f3ebdd`; accente mediteraneene: teracotă `#b4552f`, albastru egeean `#2c6e8f`, ocru `#e0a54b`, oliv `#6b7550`.
- Tipografie: Fraunces (titluri, serif editorial) și Inter (text), găzduite local prin `@fontsource-variable` (licență SIL OFL 1.1), cu subset latin-ext pentru diacritice. Fără Google Fonts sau alte CDN-uri.
- Logo textual: „VOYA” serif cu spațiere largă, punct teracotă, „Travel” italic.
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
| Catalog de pachete | `TripRequest` devine criteriul de filtrare; `data/planner-options.ts` are valori stabile (id) pentru mapare. Model separat pachet / hotel / destinație / plecare / furnizor (vezi DEVELOPMENT_PLAN 0.2.0). |
| Integrări tour-operatori (API/XML/JSON/CSV) | Un strat `src/integrations/<furnizor>/` cu adaptoare care normalizează datele în modelul de catalog; rulare pe server, nu în browser (chei API). |
| Panou de administrare | Aplicație sau rută separată, cu autentificare, înainte de orice date personale reale. |
| VOYA Offer Studio | Consumă `TripRequest` + pachete din catalog; reutilizează `domain/` și `lib/`. |
| CRM | Solicitările pornesc din rezumatul configuratorului, după definirea bazei legale GDPR. |
| Motor de rezervări | Numai după contracte, verificare preț/disponibilitate în timp real și formalități juridice. |

Odată cu primul modul cu mai multe pagini se recomandă introducerea unui router (ex. React Router) și separarea pe `src/features/<modul>/`.
