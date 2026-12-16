# Pagini de destinație și „Destinația zilei” (0.2.5)

## Ce conține fiecare pagină

Pagina `/destinatii/[țară]/` se generează static din:

| Parte | Sursa | Fișier |
|---|---|---|
| Descriere, „Ce poți vedea”, „Când e cel mai bine să mergi” | text scris de VOYA | `src/data/countries/countries.ts` |
| Vremea pe luni | calculată o singură dată | `src/data/countries/climate.generated.json` |
| Harta | Natural Earth, generată o singură dată | `src/data/countries/maps.generated.json` |
| Fotografia, ofertele, locurile din catalog | catalogul | `catalog-data/` |

`name` din `countries.ts` trebuie să fie identic cu `country` din destinațiile catalogului (fără deosebire de diacritice și majuscule). Un test verifică faptul că fiecare țară din catalog are o pagină.

În producție, catalogul demo nu se încarcă. Paginile rămân, dar fără oferte și fără fotografie, până când intră ofertele reale.

## Adăugarea unei țări noi

1. Adaugă țara în `src/data/countries/countries.ts`:
   - textele, cu sursele în `sources`;
   - codul ISO `ADM0_A3` din Natural Earth (de exemplu `GRC`);
   - limitele hărții `[vest, sud, est, nord]`, în grade.
2. Adaugă un punct de referință pentru vreme (unul pe țară, decizia proprietarului din 16.12.2026) în `src/data/countries/climate-stations.ts`. `sea` este un punct pe mare din apropiere și lipsește la destinațiile fără mare.
3. Calculează vremea:
   ```powershell
   node --experimental-strip-types scripts/content/fetch-climate.ts
   ```
   - Scriptul respectă limita pe minut a API-ului gratuit; rularea poate dura câteva minute.
   - Rezultatele intermediare se păstrează în `%TEMP%\voya-climate-cache`. Șterge folderul pentru un recalcul complet.
4. Generează hărțile, după ce descarci `ne_50m_admin_0_countries.geojson` din [natural-earth-vector](https://github.com/nvkelso/natural-earth-vector/tree/master/geojson) în afara repository-ului:
   ```powershell
   node --experimental-strip-types scripts/content/build-maps.ts C:\cale\ne_50m_admin_0_countries.geojson
   ```
5. Scrie „Când e cel mai bine să mergi” pe baza valorilor calculate. Lunile din `best` și `good` nu se suprapun.
6. Rulează `npm.cmd test` și `npm.cmd run build`.

## Datele de vreme

- **Aer:** reanaliza ERA5-Land (temperaturi, ~9 km, numai uscat) și ERA5 (precipitații, ~25 km), Copernicus Climate Change Service. Perioada de referință este 1991–2020, prin API-ul de arhivă Open-Meteo.
  - ERA5 la ~25 km amestecă uscatul cu marea pe coastă: pentru Chania dădea 26,7 °C / 24,8 °C în iulie. De aceea temperaturile vin din ERA5-Land.
  - Zilele cu ploaie sunt zilele cu cel puțin 1 mm.
- **Apă:** temperatura la suprafața mării din Open-Meteo Marine, media 2023–2025. Seria disponibilă începe la sfârșitul lui 2022.
- Valorile sunt **medii orientative**, nu prognoze. Reanaliza netezește relieful: pentru stațiunile montane, temperaturile pot diferi de cele măsurate local.
- **Licențe:** datele Open-Meteo sunt CC BY 4.0; ERA5 și ERA5-Land sunt sub licența Copernicus, care permite și uz comercial cu atribuire. Atribuirea este afișată pe fiecare pagină.
- **De reconfirmat înainte de lansarea comercială:** API-ul gratuit Open-Meteo este destinat uzului necomercial. L-am folosit o singură dată, în dezvoltare. Înainte de lansare:
  - fie confirmăm cu Open-Meteo că datele deja calculate pot fi folosite;
  - fie le recalculăm direct din Copernicus Climate Data Store (gratuit, dar necesită un cont, deci aprobarea proprietarului).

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
