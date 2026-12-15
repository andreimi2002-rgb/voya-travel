# VOYA Travel — 0.1.0 (prototip privat)

> **Lumea te așteaptă.**

Fundația digitală a VOYA Travel, viitoare agenție de turism revânzătoare pentru piața din România. Numele de brand este provizoriu.
Nu există încă oferte reale, rezervări, preluare de date personale sau plăți.

## Politica de deployment — PREVIEW ONLY

Până la aprobarea explicită a lansării comerciale, Netlify se folosește **exclusiv pentru Deploy Previews**.
Zero production deploys, fără `netlify deploy --prod`, fără build hooks de producție, fără Netlify Agent Runner.
Textul complet al politicii este în [AGENTS.md](AGENTS.md#3-politică-permanentă-de-deployment--preview-only);
pașii de conectare fără publicare inițială sunt în [docs/NETLIFY_SETUP.md](docs/NETLIFY_SETUP.md).

Flux: VS Code → localhost → commit pe branch dedicat → push → Pull Request → Deploy Preview → aprobarea proprietarului.

## Pornire locală (Windows / VS Code)

Necesită Node.js 22.13+ (seria 22) sau 24+. În PowerShell folosește `npm.cmd`:

```powershell
npm.cmd install
npm.cmd test
npm.cmd run dev        # http://localhost:5173
npm.cmd run build      # verificare TypeScript + build în dist/
npm.cmd run preview    # servește dist/ local
```

## Ce conține 0.1.0

- Identitate vizuală: albastru marin, alb cald, crem, accente mediteraneene; Fraunces + Inter găzduite local; logo textual.
- Homepage: header cu meniu mobil, hero, configurator de vacanțe, 8 categorii, destinații populare (inspirație, nu oferte), conceptul VOYA, consultanță personalizată (în curând), footer.
- Configurator: tip vacanță, țară, destinație, oraș de plecare, perioadă, flexibilitate, adulți, copii cu vârste, durată, buget în lei, transport, masă, categoria hotelului; validare și rezumat afișat **doar local**.
- Fără apeluri API, date de furnizor, costuri externe, cookie-uri sau stocare de date.
- `noindex` prin meta, antet `X-Robots-Tag` și `robots.txt`. `noindex` nu înlocuiește protecția accesului.

Detalii tehnice: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Plan: [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md). Istoric: [CHANGELOG.md](CHANGELOG.md).

## Teste

`npm.cmd test` rulează testele `node:test` pentru validarea configuratorului, formatare și politica de deployment
(execută local comanda `ignore` din `netlify.toml` pentru fiecare context, fără a contacta Netlify).
