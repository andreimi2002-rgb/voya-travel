# Fereastra „Contact” și cererile pe WhatsApp

Butonul **Contact** din colțul din dreapta-jos apare pe toate paginile (`src/components/layout/ContactWidget.astro`). Are două file:

- **Scrie-ne:** vizitatorul descrie vacanța dorită, iar opțional își scrie numele și când poate fi sunat. Butonul deschide WhatsApp-ul vizitatorului (link „click to chat”, `wa.me`) cu mesajul gata scris, către numărul agenției. Vizitatorul decide dacă trimite mesajul.
- **Telefon și e-mail:** datele de contact ale agenției.

Site-ul nu are server pentru aceste cereri: nu salvează, nu trimite și nu stochează nimic. Cererea ajunge doar dacă vizitatorul o trimite din WhatsApp. Agenția îl vede atunci cu numărul lui de telefon și îl poate contacta.

## Activare

Datele sunt în `src/config/site.ts` → `contact` și rămân `null` până când proprietarul le confirmă:

```ts
export const contact = {
  whatsapp: '407XXXXXXXX',          // format internațional, numai cifre, fără „+” și fără 0 la început
  phone: '+40 7XX XXX XXX',         // cum se afișează
  email: 'contact@domeniu.ro',
};
```

Cât timp `whatsapp` este `null`, butonul se numește „Vezi mesajul” și arată doar textul compus. Un test verifică faptul că datele rămân goale în repository. Testul se actualizează odată cu activarea.

## Înainte de activare

- Un cont **WhatsApp Business** pe numărul agenției. Aplicația e gratuită; nu folosim WhatsApp Business API, care e cu plată.
- **Politica de confidențialitate** trebuie să menționeze că cererile pe WhatsApp sunt prelucrate prin WhatsApp (Meta), plus durata păstrării conversațiilor și cine le vede.
- Programul de răspuns, afișat în fila „Telefon și e-mail”.
