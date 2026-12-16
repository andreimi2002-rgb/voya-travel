# Sigla VOYA Travel

Sigla oficială actuală a fost primită de la proprietar pe 16.12.2026 și înlocuiește planșa din 15.12.2026. Fișierele de mai jos sunt redesenate vectorial după imaginea primită.

**Simbolul:** un „V” (și o bifă) din două panglici teal în degrade, cu un pin de hartă portocaliu deasupra panglicii din dreapta.

**Textul siglei:**
- „voya”: Montserrat ExtraBold (800), bleumarin;
- „travel”: Montserrat Medium (500), teal;
- sloganul: „Vezi lumea. Altfel.” — „Vezi lumea.” Medium bleumarin, „Altfel.” Bold portocaliu.

Sloganul apare în sigla din subsol, în titlul paginii principale și în titlul ferestrei. Varianta cu slogan nu se folosește în antet: la înălțimea antetului textul ar fi prea mic.

## Tipografia site-ului

Tot site-ul folosește Montserrat, ca sigla (`@fontsource-variable/montserrat`, găzduit local, cu diacritice românești):
- titlurile mari sunt ExtraBold (800), cu litere apropiate, ca „voya”;
- celelalte titluri sunt Bold (700);
- textul este Regular sau Medium;
- accentele din titluri (`<em>`) sunt teal, Medium, fără italic, ca „travel”;
- excepție: în titlul paginii principale, sloganul urmează sigla — „Altfel.” este ExtraBold portocaliu (`#ea580c`, nuanță mai închisă decât în siglă, pentru contrast pe fundal deschis).

## Culori

| Rol | Culoare | Token CSS |
|---|---|---|
| Bleumarin (text „voya”, fundal închis) | `#0f172a` | `--brand-navy` |
| Teal (cerc, „travel”) | `#0b7f82` | `--brand-teal` |
| Teal deschis (cerc pe fundal închis) | `#0ea5a8` | `--brand-teal-bright` |
| Aqua („travel” pe fundal închis) | `#5eead4` | `--brand-aqua` |
| Mentă | `#ccfbf1` | `--brand-mint` |
| Portocaliu (pin) | `#fb923c` | `--brand-orange` |

Sigla v2 (16.12.2026) are culorile ei, măsurate din imagine: bleumarin `#071d35` („voya”, „Vezi lumea.”), teal `#14a7ac` („travel”), portocaliu `#f77d19` („Altfel.”), panglici în degrade `#14e6dc` → `#0a3d5c` și `#12dccd` → `#03a5ae`, pin `#fc910d` / `#fa7208`. Paleta site-ului de mai sus a rămas neschimbată.

Culorile paletei sunt măsurate din planșa din 15.12.2026. Din 0.2.3, tot site-ul folosește această paletă (tokens în `src/styles/tokens.css`). Ilustrațiile din hero și de pe cardurile de destinații își păstrează culorile până la înlocuirea lor cu fotografii (0.2.5). Paleta veche, din 0.1.0 (bleumarin `#11283f`, crem, teracotă), se poate recupera de la tag-ul `paleta-veche-0.2.2`.

## Fișiere

| Fișier | Folosire |
|---|---|
| `src/components/brand/Logo.astro` | Sigla din antet (fundal deschis) și din subsol (`tone="light" slogan`, fundal închis, cu slogan). SVG inline: textul ia culorile din CSS, simbolul are degradeuri fixe. |
| `public/brand/voya-logo.svg` / `voya-logo-dark.svg` | Sigla orizontală, fără slogan, pe fundal deschis / închis |
| `public/brand/voya-logo-slogan.svg` / `voya-logo-slogan-dark.svg` | Sigla orizontală cu sloganul „Vezi lumea. Altfel.”, pe fundal deschis / închis |
| `public/brand/voya-simbol.svg` | Simbolul color, fundal transparent |
| `public/brand/voya-simbol-monocrom.svg` | Simbolul într-o singură culoare (bleumarin) |
| `public/brand/voya-iconita.svg` | Iconiță de aplicație (pătrat alb rotunjit) |
| `public/brand/voya-avatar-1080.png` | Avatar pentru Instagram, Facebook și TikTok (1080×1080, fundal alb; platforma îl decupează în cerc) |
| `public/favicon.svg`, `public/favicon-32.png` | Favicon: simbolul pe pătrat alb rotunjit |
| `public/apple-touch-icon.png` | Iconiță iOS (180×180, pătrat plin; iOS rotunjește singur colțurile) |

## Note

- În SVG-uri, textul este convertit în contururi. Site-ul nu încarcă fontul Montserrat, iar sigla arată la fel peste tot.
- Montserrat are licența SIL Open Font License 1.1: utilizare comercială gratuită, inclusiv ca siglă.
- Geometria simbolului și pozițiile textului au fost măsurate pe imaginea primită și verificate prin suprapunere cu originalul. Simbolul este o redesenare simplificată: degradeurile și umbra din pliul „V”-ului sunt aproximate.
- Varianta veche a siglei (cercul teal cu traseu punctat) se poate recupera din istoricul git, de la commit-ul `f2f7f4d`.
- **Sigla verticală nu este încă exportată.** Se poate genera la cerere.
- Pentru tipar (cărți de vizită, materiale), cereți designerului fișierele sursă: SVG/PDF vectorial și coduri CMYK/Pantone. Versiunile de aici sunt pentru ecran.
- Datele de contact din planșă (telefon, e-mail, domeniu) sunt exemple de machetă. Nu se folosesc pe site până nu sunt confirmate.
