# Conectarea GitHub – Netlify (preview-only)

Starea la 15.12.2026: repository-ul `voya-travel` **nu** este conectat la Netlify, iar folderul local nu este legat (`netlify link` nu a fost rulat). Nu s-a făcut niciun deploy.

Pașii de mai jos se execută **manual, de proprietar**, numai după aprobare. Niciun pas nu necesită un plan plătit, cu excepția celor marcate.

## Înainte de conectare

1. **Vizibilitatea repository-ului.** Decizia proprietarului (15.12.2026): `andreimi2002-rgb/voya-travel` rămâne **public** temporar,
   deoarece nu conține date sensibile. Consecințe: codul este vizibil oricui; nu se adaugă niciodată secrete, chei API, date personale,
   contracte sau tarife confidențiale ale furnizorilor. Înainte de 0.2.x (date de furnizori) sau de lansare, repository-ul devine privat
   (GitHub → Settings → General → Danger Zone → Change repository visibility → Private).
2. Opțional, recomandat: GitHub → Settings → Branches → regulă pentru `main`: „Require a pull request before merging”.
3. Verifică local protecția: `npm.cmd test` (testul `deploy-policy` rulează comanda `ignore` pentru fiecare context, fără să contacteze Netlify).

## Riscul primului deploy

La importul unui repository, Netlify pornește **imediat** un build de producție al branch-ului de producție (`main`).
`main` nu conține încă `netlify.toml` (acesta este pe `feat/foundation-010`), deci barierele din fișier nu se aplică acolo.
Fără măsurile de mai jos, Netlify ar publica în producție conținutul lui `main`.

## Conectare fără publicare inițială

1. Netlify → Add new project → Import an existing project → GitHub → `voya-travel`.
2. În ecranul de configurare, **înainte de „Deploy”**:
   - Branch to deploy: `main`
   - Build command: `exit 1`  ← primul build de producție eșuează intenționat; nu se publică nimic
   - Publish directory: `dist`
3. După import, verifică în Deploys că primul deploy are starea **Failed** și că nu există un deploy publicat.
4. Project configuration → Build & deploy → Continuous deployment → Branches and deploy contexts:
   - Production branch: `main`
   - Branch deploys: **None** (niciun branch în afară de cel de producție)
   - Deploy Previews: **Any pull request against your production branch**
5. Deploys → **Stop auto publishing** (dacă opțiunea este disponibilă) — a treia barieră împotriva publicării în producție.
6. Protecția accesului: Project configuration → Access & security → Visitor access / Password protection pentru Deploy Previews.
   *Poate necesita un plan plătit — nu activa fără aprobare.* Dacă nu este disponibilă, URL-urile preview sunt greu de ghicit, dar nu private: nu publica date sensibile.
7. Repository public: dacă există opțiunea pentru Pull Request-uri din fork-uri, nu permite build-uri automate pentru ele (pot consuma credite).
8. Nu crea build hooks, nu activa Forms, Functions, Identity, Analytics sau alte servicii.

După acestea, fiecare Pull Request primește un Deploy Preview construit cu `netlify.toml` din branch-ul PR-ului (bariera `ignore` permite numai `deploy-preview`).

## Verificare fără deploy în producție

- `npm.cmd test` — verifică logica `ignore` și barierele din `netlify.toml`.
- În Netlify, la un PR, logul trebuie să arate contextul `deploy-preview` și comanda `npm run build`.
- Un push pe `main` (după un merge aprobat) trebuie să apară ca **Canceled** (bariera 1) sau **Failed** (bariera 2) — niciodată **Published**.

## Interzis

`netlify deploy --prod`, publicare manuală, build hooks pentru producție, Netlify Agent Runner, eliminarea barierelor din `netlify.toml`.
