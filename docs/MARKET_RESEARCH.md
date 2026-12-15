# Research de piață — prețuri de vacanțe în România (15.12.2026)

> **0.2.2:** ofertele concrete observate pe 15.12.2026 (30, câte o plecare, cu link către sursă) sunt în [MARKET_OFFERS.md](MARKET_OFFERS.md). Observațiile despre surse sunt la final, în „Ce am învățat din colectarea ofertelor”.

**Scop:**
- prețurile catalogului demonstrativ (0.2.1) să fie realiste;
- o imagine de ansamblu asupra pieței.

**Metodă:** căutare publică pe site-urile agențiilor și ale tour-operatorilor. Nu am făcut solicitări de ofertă și nu am contactat pe nimeni.

**Limite:**
- Prețurile sunt „de la”, per persoană în cameră dublă.
- Se schimbă zilnic.
- Unele pagini sunt vechi.
- Nu sunt oferte confirmate. Le folosim doar ca reper pentru datele de test.

## Piața pe scurt

- **Dimensiune:** IBISWorld estimează ~1,7 mld. € în 2026 și ~2.500 de firme. Piața este foarte fragmentată: nicio firmă nu are peste 5%.
- **Cei mai mari jucători** (cifre din ani și surse diferite, deci nu sunt direct comparabile):
  - Dertour România: ~1,02 mld. lei, 2025;
  - Christian Tour: 600–800 mil. lei;
  - Karpaten: ~793 mil. lei;
  - alți jucători mari: TUI, Paralela 45, Join Up!, Coral Travel, Mediterana Tour.
- **Early booking pentru vara 2027:**
  - deja lansat (de exemplu TUI): avans de doar 5%, reduceri de 10–40% în funcție de hotel;
  - termene tipice: 31.01, 28.02 și 30.04.2027.
- **Plecări:**
  - charterele pleacă în principal din București, apoi din Cluj-Napoca, Timișoara și Iași;
  - TUI adaugă plecări din Constanța;
  - sezonul charter începe la sfârșitul lui aprilie.
- **Concurența pe preț e puternică la intrarea în gamă**, cu oferte „de la” foarte mici (Antalya 7 nopți de la ~240 €). Diferența se face prin hotel, regim de masă și servicii. Acesta este spațiul pentru consultanța VOYA.

## Repere de preț

### Sejururi charter (7 nopți, avion din București, per persoană)

| Destinație | Interval „de la” găsit | Exemple |
|---|---|---|
| Antalya | ~240–650 € | DiscountBooking 238 € AI; Mediterana Tour 499 €; TUI 654 € (mai 2027) |
| Creta | ~320–710 € | Vacanța Directă ~320 €; DiscountBooking 397 €; TUI 711 € (aprilie–mai 2027) |
| Hurghada | ~350–640 € | Vacanța Directă ~350 €; DiscountBooking 641 € |
| Resorturi premium (Rixos, Ikos) | ~1.100–2.000 € | Rixos Premium Belek, din Londra, de la ~1.099 £ (~1.250 €), mai mult vara |

### Circuite (avion, ghid român)

| Circuit | Repere |
|---|---|
| Italia (8 zile) | 482 € (Infoturism, fără intrări) · 824–929 € (Montana Travel, Inslapi) |
| Iordania (8–9 zile) | 1.099–1.549 € (Europa Travel, România Turistică, Sigma Royal); Paște 1.890–1.990 € |
| Maroc | de la 799 €; 1.099 € (2027); ~4.890 lei (Cistour, octombrie 2027) |

### City break (zbor + 3 nopți, per persoană)

| Segment | Repere |
|---|---|
| Low-cost, hotel 2–3★ | Paris, Roma, Viena: ~130–180 € (Veltravel, Triphunter, Alltur) |
| Mediu | Viena 320 €, Roma 340 € (4 nopți), Paris 490 € (Dolphin Travel) |
| Premium, cu mic dejun | Viena 680 € (2 nopți), Roma 935 € (Perfect Tour) |

### Cazări individuale

| Destinație | Repere |
|---|---|
| Nisipurile de Aur 4★ AI | 255–360 € / 4 nopți (cu autocar); 380–490 € / 6 nopți (Avraam Travel, 2026) |
| Thassos / Halkidiki | pachete de la ~200–320 €; reduceri early booking de până la 30–40% (DirectBooking) |
| România 4★ (sărbători 2026) | Poiana Brașov ~2.000 lei/cameră; Sinaia ~1.800 lei; Băile Felix ~2.750 lei cu demipensiune (Biz Brașov) |

## Cum am folosit reperele în catalogul demo (0.2.1, înlocuit în 0.2.2)

- Hotelurile alese sunt reale și majoritatea sunt de 4–5★, deci prețurile de test sunt peste minimul pieței. De exemplu, Creta 5★ AI e la ~1.000 €, față de „de la” 320 € pentru hoteluri mai simple.
- Circuitele, city break-urile și cazările sunt plasate în intervalele găsite pentru categoria respectivă.
- Generatorul variază prețul cu ±10% pe plecare și îl crește ușor pentru plecările mai târzii.
- În 0.2.1, toate prețurile erau **date de test** și erau etichetate ca atare. Din 0.2.2 catalogul folosește oferte reale observate ([MARKET_OFFERS.md](MARKET_OFFERS.md)).

## Surse

- TUI, early booking vara 2027: https://www.goldring.ro/ro/news/tui-lanseaza-early-booking-pentru-vara-2027-avans-de-5-destinatii-noi-si-plecari-din-constanta
- DiscountBooking, early booking 2027: https://www.discountbooking.ro/vacante-early-booking-2027/
- Mediterana Tour, Antalya: https://mediteranatour.ro/vacante/sejur-charter-antalya-nou/
- Vacanța Directă, early booking 2027: https://www.vacantadirecta.ro/early-booking2027
- Europa Travel, Iordania: https://europatravel.ro/circuite/avion/comorile-desert-arabiei-iordania
- România Turistică, Iordania 2027: https://www.romaniaturistica.ro/oferta/revelion-iordania-2027/
- Dal Travel, Iordania: https://www.daltravel.ro/iordania
- Ocazii Turistice, Maroc: https://www.ocaziituristice.ro/circuite/maroc/
- Cistour, calendar circuite: https://www.cistour.ro/calendar-circuite-avion/
- Infoturism, Italia: https://www.infoturism.ro/circuite/italia/circuit-viaggio-italiano-vero-roma-venetia-flo_182282.html
- Montana Travel, Bella Italia: https://montanatravel.ro/oferte/circuit-bellaitalia/
- Inslapi, Bella Italia: https://inslapi.ro/element/circuit-bella-italia-milano-venetia-florenta-pisa-roma-napoli/
- Dolphin Travel, city break: https://www.dolphin-travel.com/city-break/
- Veltravel, city break: https://www.veltravel.ro/city-break/
- Triphunter, city break: https://triphunter.ro/city-break/
- Perfect Tour, city break: https://www.perfect-tour.ro/tip-oferte/pachete-city-break/
- Avraam Travel, Nisipurile de Aur: https://avraamtravel.ro/nisipurile-de-aur-all-inclusive-23-29-iunie-2026/
- DirectBooking, Thassos: https://grecia.directbooking.ro/oferte-thassos_grecia-cazare.aspx?ids=0&idr=287&tr=
- Biz Brașov, prețuri 1 Mai 2026: https://bizbrasov.ro/2026/04/14/vacanta-mai-mare-munte-poiana-brasov/
- Rixos Premium Belek (UK): https://www.luxtripper.co.uk/rixos-premium-belek/
- Ikos, early booking: https://ikosresorts.com/offers/early-booking/
- IBISWorld, piața din România: https://www.ibisworld.com/romania/industry/travel-agencies-tour-operators/200304/
- Radar Firme, Dertour: https://radarfirme.ro/bucuresti/sectorul-2/dertour-romania-sa-39257566
- Risco, Karpaten și Christian Tour: https://www.risco.ro/en/suport/comunicate-risco/karpaten-si-christian-tour-in-fruntea-agentiilor-de-turism-join-up-accelereaza-dar-ramane-pe-pierdere-6176
- News18, top agenții 2026: https://www.news18.ro/travel/top-5-cele-mai-sigure-agentii-de-turism-din-romania-in-2026-au-cel-mai-mare-volum-de-vanzari-si-cifrele-financiare-in-crestere-51203.html

## Ce am învățat din colectarea ofertelor (0.2.2)

- **Site-uri care se pot citi ca pagini publice** (oferte cu dată, hotel și preț în HTML): Coral Travel, Eximtur, Europa Travel, Dolphin Travel, Montana Travel, Ocazii Turistice, Travelminit, Avraam Travel și anunțurile de pe Infoturism.
- **Site-uri care afișează prețurile doar dinamic**, după o căutare în motorul de rezervare, sau care refuză accesul automat: Christian Tour, Karpaten, Paralela 45. Pentru acestea, observarea manuală sau, după contract, accesul prin API/XML este singura cale realistă.
- **Prețurile sunt afișate pe baze diferite:** „de la … / persoană” (Coral, circuite) sau total pentru 2 adulți (Eximtur, Coral pe pagina hotelului). Pentru comparații corecte, modelul păstrează baza prețului pe fiecare ofertă.
- **Neconcordanțe frecvente în sursă:** durata din titlu diferă de program, regimul de masă lipsește, termenele early booking au expirat, dar sunt încă afișate. Le-am notat pe fiecare ofertă și nu le-am corectat după presupuneri.
- **City break-urile** sunt vândute mai ales ca pachete dinamice (zbor de linie + hotel), cu plecări și din Constanța. Cazările în România sunt dominate de platforme de rezervare (Travelminit), cu prețuri per noapte, total pentru cameră.
- **Agenții de evitat ca sursă:** Veltravel este în insolvență (observat în research, nefolosit).
