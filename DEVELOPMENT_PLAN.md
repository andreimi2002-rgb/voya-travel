# Plan de dezvoltare VOYA Travel

## Politică permanentă: PREVIEW ONLY

Toate versiunile de mai jos se dezvoltă sub politica PREVIEW ONLY din [AGENTS.md](AGENTS.md#3-politică-permanentă-de-deployment--preview-only):
Netlify numai pentru Deploy Previews, zero production deploys, fără `netlify deploy --prod`, build hooks de producție sau
Netlify Agent Runner, preview-uri private și neindexate, până la aprobarea explicită a lansării comerciale de către proprietar.
Fiecare versiune: branch dedicat → localhost → commit → push → PR → Deploy Preview → aprobarea proprietarului. Fără merge automat.

## 0.1.0 — Fundație și identitate vizuală (branch `feat/foundation-010`)
- Identitate vizuală premium (paletă, tipografie locală, logo textual, ilustrații SVG originale), homepage complet în română, responsive.
- Configurator de vacanțe cu validare și rezumat local; fără pachete fictive sau simularea disponibilității.
- Cod modular (config / data / domain / lib / components / styles), teste pentru domeniu și politica de deployment.
- Criterii de acceptare: `npm.cmd install`, `npm.cmd test`, `npm.cmd run build` reușite; verificare desktop, tabletă, mobil, tastatură și consolă; niciun preț fals, date personale sau rezervări live.

## 0.2.0 — Catalog și model de date
Separă pachetul de hotel, destinație, plecare și furnizor. Câmpuri: identificator extern + furnizor, tip de produs, destinație, date, durată, aeroport, transport, ocupare/camere, servicii incluse/excluse, monedă, bază de preț (per persoană/total), taxe, condiții, stare disponibilitate, URL sau referință furnizor, data verificării, expirare și drepturi media. Tarifele neconfirmate nu se prezintă drept disponibile. Date demonstrative distincte de cele reale.

## 0.3.0 — Administrare și solicitări
Autentificare și autorizare înainte de date personale reale; administrare catalog, solicitări, audit, backup. Nu stoca pașapoarte sau date de plată în această etapă.

## 0.4.0 — Offer Studio
Oferte personalizate din date autorizate, comparații, export și linkuri cu acces controlat. Verificare a prețului și disponibilității înainte de confirmare.

## 0.5.0+ — CRM, import, furnizori și lansare
Integrare CSV/XML/JSON/API/white-label numai după contract, acces și documentație. Normalizare, actualizare, deduplicare, expirare, testare sandbox. CRM și rezervări după definirea procesului operațional. Plăți și lansare numai după verificarea formalităților juridice, contractuale, securității și protecției datelor. Fără Agent Runner sau production deploy înainte de aprobare.
