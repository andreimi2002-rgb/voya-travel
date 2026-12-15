# Changelog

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
