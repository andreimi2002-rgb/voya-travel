# Sigla VOYA Travel

Sigla oficială a fost primită de la proprietar pe 15.12.2026, ca planșă de brand. Fișierele de mai jos sunt redesenate vectorial după această planșă.

**Simbolul:** un traseu punctat care pornește dintr-un inel și se încheie cu o bifă și un pin de locație, pe un cerc teal.

**Textul siglei:**
- „voya”: Montserrat ExtraBold (800), litere apropiate;
- „travel”: Montserrat Medium (500);
- sloganul: „Lumea te așteaptă”.

## Tipografia site-ului

Tot site-ul folosește Montserrat, ca sigla (`@fontsource-variable/montserrat`, găzduit local, cu diacritice românești):
- titlurile mari sunt ExtraBold (800), cu litere apropiate, ca „voya”;
- celelalte titluri sunt Bold (700);
- textul este Regular sau Medium;
- accentele din titluri (`<em>`) sunt teal, Medium, fără italic, ca „travel”.

## Culori

| Rol | Culoare | Token CSS |
|---|---|---|
| Bleumarin (text „voya”, fundal închis) | `#0f172a` | `--brand-navy` |
| Teal (cerc, „travel”) | `#0b7f82` | `--brand-teal` |
| Teal deschis (cerc pe fundal închis) | `#0ea5a8` | `--brand-teal-bright` |
| Aqua („travel” pe fundal închis) | `#5eead4` | `--brand-aqua` |
| Mentă | `#ccfbf1` | `--brand-mint` |
| Portocaliu (pin) | `#fb923c` | `--brand-orange` |

Culorile sunt măsurate din planșă. Din 0.2.3, tot site-ul folosește această paletă (tokens în `src/styles/tokens.css`). Ilustrațiile din hero și de pe cardurile de destinații își păstrează culorile până la înlocuirea lor cu fotografii (0.2.5). Paleta veche, din 0.1.0 (bleumarin `#11283f`, crem, teracotă), se poate recupera de la tag-ul `paleta-veche-0.2.2`.

## Fișiere

| Fișier | Folosire |
|---|---|
| `src/components/brand/Logo.astro` | Sigla din header (pe fundal deschis) și footer (`tone="light"`, pe fundal închis). Este un SVG inline, cu culori din CSS. |
| `public/brand/voya-logo.svg` | Sigla orizontală pe fundal deschis |
| `public/brand/voya-logo-dark.svg` | Sigla orizontală pe fundal închis |
| `public/brand/voya-simbol.svg` / `voya-simbol-dark.svg` | Simbolul pe cerc |
| `public/brand/voya-simbol-monocrom.svg` | Simbolul monocrom, fără cerc |
| `public/brand/voya-iconita.svg` | Iconiță de aplicație (pătrat rotunjit) |
| `public/brand/voya-avatar-1080.png` | Avatar pentru Instagram, Facebook și TikTok (1080×1080; platforma îl decupează în cerc) |
| `public/favicon.svg`, `public/favicon-32.png` | Favicon simplificat: doar bifa și pinul, ca în planșă la 32 și 16 px |
| `public/apple-touch-icon.png` | Iconiță iOS (180×180, pătrat plin; iOS rotunjește singur colțurile) |

## Note

- În SVG-uri, textul este convertit în contururi. Site-ul nu încarcă fontul Montserrat, iar sigla arată la fel peste tot.
- Montserrat are licența SIL Open Font License 1.1: utilizare comercială gratuită, inclusiv ca siglă.
- Geometria simbolului a fost măsurată pe avatarul din planșă și verificată prin suprapunere cu originalul. Diferențele rămân doar la marginile netezite.
- **Sigla verticală nu este încă exportată.** Se poate genera la cerere.
- Pentru tipar (cărți de vizită, materiale), cereți designerului fișierele sursă: SVG/PDF vectorial și coduri CMYK/Pantone. Versiunile de aici sunt pentru ecran.
- Datele de contact din planșă (telefon, e-mail, domeniu) sunt exemple de machetă. Nu se folosesc pe site până nu sunt confirmate.
