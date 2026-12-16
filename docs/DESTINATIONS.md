# Pagini de destinație și „Destinația zilei” (0.2.5)

## Ce conține fiecare pagină

Pagina `/destinatii/[țară]/` se generează static din:

| Parte | Sursa | Fișier |
|---|---|---|
| Descriere, „Ce poți vedea”, „Când e cel mai bine să mergi” | text scris de VOYA | `src/data/countries/countries.ts` |
| Harta | Natural Earth, generată o singură dată | `src/data/countries/maps.generated.json` |
| Fotografia, ofertele, locurile din catalog | catalogul | `catalog-data/` |

`name` din `countries.ts` trebuie să fie identic cu `country` din destinațiile catalogului (fără deosebire de diacritice și majuscule). Un test verifică faptul că fiecare țară din catalog are o pagină.

În producție, catalogul demo nu se încarcă. Paginile rămân, dar fără oferte și fără fotografie, până când intră ofertele reale.

## Adăugarea unei țări noi

1. Adaugă țara în `src/data/countries/countries.ts`:
   - textele, cu sursele în `sources`;
   - codul ISO `ADM0_A3` din Natural Earth (de exemplu `GRC`);
   - limitele hărții `[vest, sud, est, nord]`, în grade.
2. Generează hărțile, după ce descarci `ne_50m_admin_0_countries.geojson` din [natural-earth-vector](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) în afara repository-ului:
   ```powershell
   node --experimental-strip-types scripts/content/build-maps.ts C:\cale\ne_50m_admin_0_countries.geojson
   ```
3. Scrie „Când e cel mai bine să mergi” pe baza mediilor climatice lunare și a aglomerației. Lunile din `best` și `good` nu se suprapun.
4. Rulează `npm.cmd test` și `npm.cmd run build`.

## Vremea pe luni — scoasă (decizia proprietarului, 16.12.2026)

Paginile nu mai au secțiunea „Vremea pe luni”; rămâne doar „Când e cel mai bine să mergi”. Graficele, datele calculate (`climate.generated.json`, `climate-stations.ts`) și scriptul `scripts/content/fetch-climate.ts` au fost șterse. Se pot recupera din istoricul git (commit-ul `7042f5c`).

Recomandările din „Când e cel mai bine să mergi” au fost verificate în dezvoltare pe mediile lunare ERA5-Land și ERA5 (1991–2020) și pe temperatura apei din Open-Meteo Marine. Cifrele nu se mai afișează și nu se mai păstrează în proiect, deci nu mai e nevoie de reconfirmarea licenței Open-Meteo pentru lansare.

## Hărțile

- Contururile vin din Natural Earth 1:50m (domeniu public), sunt simplificate și salvate ca trasee SVG.
- Proiecția este echirectangulară, corectată la latitudinea medie (`src/data/countries/map.ts`).
- Obiectivele din „Ce poți vedea” apar numerotate, în aceeași ordine ca în listă.
- Nu folosim servicii de hărți, chei API sau cookie-uri. O hartă interactivă ar fi o decizie separată (costuri, politica furnizorului).

## „Destinația zilei”

- La build, `buildDailyPicks` pregătește lista cu destinațiile care au fotografie documentată și cel puțin o ofertă valabilă. Ordinea este fixă, amestecată după id.
- În browser, `pickForDay` alege destinația după data locală: aceeași pentru toți vizitatorii din aceeași zi.
  - Destinațiile ale căror oferte au expirat între timp sunt sărite, deci nu e nevoie de un build zilnic.
- Dacă nu rămâne nicio destinație valabilă, homepage-ul afișează ilustrația originală („Orizont mediteranean”).
- Fotografia apare cu autorul, licența și linkul spre Wikimedia Commons.
