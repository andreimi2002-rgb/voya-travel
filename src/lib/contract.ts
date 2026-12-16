/**
 * Contractul cu turistul și formularul de informare (0.3.3) — MODEL PROVIZORIU, DE VERIFICAT JURIDIC.
 *
 * Structura urmează OG 2/2018 privind pachetele de servicii de călătorie (care transpune Directiva (UE) 2015/2302).
 * Textul nu a fost verificat de un avocat: se înlocuiește cu modelul avocatului (sau al tour-operatorului) înainte
 * de folosirea cu clienți reali. Datele firmei lipsă apar ca „[de completat]”; nimic nu se inventează.
 *
 * `ContractSnapshot` = tot ce apare în document, „înghețat” la crearea linkului de acceptare. Același snapshot
 * se afișează în panou, pe pagina publică /contract/ și se tipărește (PDF din browser).
 */
import type { Booking, Client, Extra, Payment, Traveler } from './booking.ts';
import { bookingMoney } from './booking.ts';

export const CONTRACT_TEMPLATE_VERSION = 'provizoriu-2026-12-16';
export const PROVISIONAL_NOTICE = 'MODEL PROVIZORIU — DE VERIFICAT JURIDIC. Nu se folosește cu clienți reali.';
export const MISSING = '[de completat]';

export type AgencyInfo = {
  legalName: string | null; cui: string | null; regCom: string | null; address: string | null;
  license: string | null; insurer: string | null; insurancePolicy: string | null; phone: string | null; email: string | null;
};

export type PackageInfo = { transport: string; mealPlan: string; accommodation: string; inclusions: string[]; exclusions: string[]; conditions: string };

export type ContractSnapshot = {
  version: string;
  generatedAt: string;
  agency: AgencyInfo;
  booking: {
    number: string; title: string; destination: string; supplierName: string; toBookingCode: string;
    departureDate: string | null; returnDate: string | null; departureCity: string; currency: 'EUR' | 'RON';
    priceTotal: number; extras: { label: string; price: number }[]; clientTotal: number;
    depositAmount: number; depositDue: string | null; balanceDue: string | null; paidByClient: number;
  };
  package: PackageInfo | null;
  client: { name: string; phone: string; email: string; address: string; birthDate: string | null };
  travelers: { name: string; birthDate: string | null }[];
};

const extraLabels: Record<string, string> = { asigurare: 'Asigurare', transfer: 'Transfer', viza: 'Viză', excursie: 'Excursie opțională', altele: 'Serviciu' };

export function buildContractSnapshot(input: {
  booking: Booking; client: Client; travelers: Traveler[]; extras: Extra[]; payments: Payment[];
  agency: AgencyInfo; pkg: PackageInfo | null; now: Date;
}): ContractSnapshot {
  const { booking: b, client: c } = input;
  const m = bookingMoney(b, input.extras, input.payments);
  return {
    version: CONTRACT_TEMPLATE_VERSION,
    generatedAt: input.now.toISOString(),
    agency: { ...input.agency },
    booking: {
      number: b.number, title: b.title, destination: b.destination, supplierName: b.supplier_name, toBookingCode: b.to_booking_code,
      departureDate: b.departure_date, returnDate: b.return_date, departureCity: b.departure_city, currency: b.currency,
      priceTotal: Number(b.price_total),
      extras: input.extras.map(e => ({ label: [extraLabels[e.kind] ?? e.kind, e.description].filter(Boolean).join(' — '), price: Number(e.price) })),
      clientTotal: m.clientTotal, depositAmount: Number(b.deposit_amount), depositDue: b.deposit_due, balanceDue: b.balance_due, paidByClient: m.paidByClient,
    },
    package: input.pkg,
    client: { name: `${c.first_name} ${c.last_name}`.trim(), phone: c.phone, email: c.email, address: c.address, birthDate: c.birth_date },
    travelers: [...input.travelers].sort((a, z) => a.position - z.position).map(t => ({ name: `${t.first_name} ${t.last_name}`.trim(), birthDate: t.birth_date })),
  };
}

/** Ce lipsește ca documentul să fie complet (se afișează în panou înainte de crearea linkului). */
export function contractGaps(s: ContractSnapshot): string[] {
  const gaps: string[] = [];
  if (!s.client.address) gaps.push('adresa titularului');
  if (!s.client.phone && !s.client.email) gaps.push('telefonul sau e-mailul titularului');
  if (!s.booking.departureDate || !s.booking.returnDate) gaps.push('datele călătoriei');
  if (!(s.booking.priceTotal > 0)) gaps.push('prețul');
  if (!s.travelers.length) gaps.push('turiștii');
  if (s.travelers.some(t => !t.birthDate)) gaps.push('data nașterii pentru toți turiștii');
  if (!s.booking.supplierName) gaps.push('tour-operatorul (organizatorul)');
  const missingAgency = (['legalName', 'cui', 'address', 'license', 'insurer', 'insurancePolicy'] as const).filter(k => !s.agency[k]);
  if (missingAgency.length) gaps.push('datele firmei VOYA (denumire, CUI, adresă, licență, asigurare) — se completează după înființare');
  return gaps;
}

// ─── Textul documentului ───────────────────────────────────────────────────────────────────────────────────
export type Block = { p: string } | { list: string[] } | { table: [string, string][] };
export type Section = { title: string; blocks: Block[] };

const fill = (v: string | null | undefined) => (v && v.trim() ? v : MISSING);
const day = (iso: string | null) => {
  if (!iso) return MISSING;
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
};
export const moneyText = (n: number, c: 'EUR' | 'RON') =>
  `${new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} ${c === 'RON' ? 'lei' : 'EUR'}`;

export function contractSections(s: ContractSnapshot): Section[] {
  const a = s.agency;
  const b = s.booking;
  const p = s.package;
  const balance = Math.max(0, b.clientTotal - b.depositAmount);
  return [
    {
      title: '1. Părțile',
      blocks: [
        { p: `Agenția de turism: ${fill(a.legalName)}, CUI ${fill(a.cui)}, nr. de înregistrare la Registrul Comerțului ${fill(a.regCom)}, cu sediul în ${fill(a.address)}, licența de turism ${fill(a.license)}, denumită în continuare „Agenția”, în calitate de comerciant care vinde pachetul.` },
        { p: `Organizatorul pachetului (tour-operatorul): ${fill(b.supplierName)}, denumit în continuare „Organizatorul”${b.toBookingCode ? `, cod rezervare ${b.toBookingCode}` : ''}.` },
        { p: `Călătorul (titularul contractului): ${fill(s.client.name)}, domiciliat în ${fill(s.client.address)}, telefon ${fill(s.client.phone)}, e-mail ${fill(s.client.email)}, care contractează în nume propriu și pentru ceilalți călători enumerați mai jos.` },
      ],
    },
    {
      title: '2. Obiectul contractului: pachetul de servicii de călătorie',
      blocks: [
        { table: [
          ['Pachet', b.title],
          ['Destinația', fill(b.destination)],
          ['Perioada', `${day(b.departureDate)} – ${day(b.returnDate)}`],
          ['Plecare din', fill(b.departureCity)],
          ...(p ? [['Transport', p.transport], ['Cazare', fill(p.accommodation)], ['Masă', p.mealPlan]] as [string, string][] : []),
          ['Dosar VOYA', b.number],
        ] },
        ...(p?.inclusions.length ? [{ p: 'Servicii incluse:' }, { list: p.inclusions }] : []),
        ...(p?.exclusions.length ? [{ p: 'Servicii neincluse:' }, { list: p.exclusions }] : []),
        { p: 'Călători:' },
        { list: s.travelers.map(t => `${t.name}${t.birthDate ? `, născut(ă) la ${day(t.birthDate)}` : ''}`) },
        { p: 'Caracteristicile principale ale serviciilor, condițiile specifice ale Organizatorului și programul (dacă există) fac parte din prezentul contract, ca anexe.' },
      ],
    },
    {
      title: '3. Prețul și plata',
      blocks: [
        { table: [
          ['Prețul pachetului', moneyText(b.priceTotal, b.currency)],
          ...b.extras.map(e => [e.label, moneyText(e.price, b.currency)] as [string, string]),
          ['Total de plată', moneyText(b.clientTotal, b.currency)],
          ['Avans', `${moneyText(b.depositAmount, b.currency)}${b.depositDue ? `, până la ${day(b.depositDue)}` : ''}`],
          ['Rest de plată', `${moneyText(balance, b.currency)}${b.balanceDue ? `, până la ${day(b.balanceDue)}` : ''}`],
          ...(b.paidByClient > 0 ? [['Achitat până la data documentului', moneyText(b.paidByClient, b.currency)] as [string, string]] : []),
        ] },
        { p: 'Prețul include taxele, comisioanele și costurile suplimentare cunoscute la data contractului, cu excepția celor menționate expres ca neincluse. Plățile în euro se pot face în lei, la cursul comunicat de Agenție în ziua plății.' },
        { p: 'Neplata la termen a avansului sau a restului de plată poate duce la anularea rezervării de către Organizator, cu aplicarea taxelor de anulare prevăzute la punctul 6.' },
      ],
    },
    {
      title: '4. Modificarea prețului și a serviciilor',
      blocks: [
        { p: 'Prețul poate fi majorat numai dacă această posibilitate este prevăzută în contract și numai ca urmare a modificării costului combustibilului sau al altor surse de energie pentru transport, a taxelor impuse de terți (de exemplu taxe de aeroport, de port, turistice) sau a cursurilor de schimb relevante. Călătorul este informat cu cel puțin 20 de zile înainte de începerea pachetului, cu justificarea și calculul majorării.' },
        { p: 'Dacă majorarea depășește 8% din prețul total sau dacă Organizatorul modifică semnificativ una dintre caracteristicile principale ale serviciilor, Călătorul poate accepta modificarea sau poate rezilia contractul fără plata unor penalități, în termenul comunicat de Agenție.' },
      ],
    },
    {
      title: '5. Cesiunea contractului',
      blocks: [{ p: 'Călătorul poate transfera contractul unei persoane care îndeplinește condițiile aplicabile pachetului, cu o notificare transmisă Agenției pe un suport durabil cu cel puțin 7 zile înainte de începerea pachetului. Cedentul și cesionarul răspund solidar pentru plata soldului și a eventualelor costuri suplimentare rezultate din transfer, comunicate în prealabil.' }],
    },
    {
      title: '6. Rezilierea contractului',
      blocks: [
        { p: 'Călătorul poate rezilia contractul în orice moment înainte de începerea pachetului, cu plata unei taxe de reziliere stabilite conform condițiilor Organizatorului, anexate. Nu se datorează taxă de reziliere în cazul unor circumstanțe inevitabile și extraordinare la destinație sau în imediata apropiere, care afectează semnificativ executarea pachetului; în acest caz Călătorul are dreptul la rambursarea integrală a plăților.' },
        { p: 'Dacă Organizatorul anulează pachetul înainte de începere din alte motive decât culpa Călătorului, acesta are dreptul la rambursarea integrală a sumelor plătite, în cel mult 14 zile, și, după caz, la despăgubiri, în condițiile legii.' },
      ],
    },
    {
      title: '7. Răspunderea, asistența și reclamațiile',
      blocks: [
        { p: 'Organizatorul răspunde pentru executarea serviciilor de călătorie incluse în pachet. Agenția transmite Organizatorului, fără întârziere, mesajele, cererile și reclamațiile Călătorului și îi acordă asistență în cazul în care se află în dificultate.' },
        { p: `Neconformitățile constatate în timpul călătoriei se comunică imediat reprezentantului Organizatorului la destinație și Agenției (telefon ${fill(a.phone)}, e-mail ${fill(a.email)}), pentru a putea fi remediate. Călătorul poate avea dreptul la reducerea prețului și/sau la despăgubiri pentru neconformități.` },
        { p: 'Litigiile se soluționează pe cale amiabilă. Călătorul se poate adresa Autorității Naționale pentru Protecția Consumatorilor (ANPC) și platformei europene de soluționare online a litigiilor, precum și instanțelor competente.' },
      ],
    },
    {
      title: '8. Protecția în caz de insolvență',
      blocks: [{ p: `Agenția și Organizatorul dețin protecție în caz de insolvență, care asigură rambursarea plăților și, dacă transportul este inclus, repatrierea călătorilor. Asigurător pentru Agenție: ${fill(a.insurer)}, polița ${fill(a.insurancePolicy)}. Datele de contact ale asigurătorului se comunică la cerere și se află pe documentele de călătorie.` }],
    },
    {
      title: '9. Documente de călătorie și formalități',
      blocks: [{ p: 'Călătorul are obligația de a deține documentele necesare călătoriei (carte de identitate sau pașaport valabil, vize, acordul părinților pentru minori, după caz) și de a respecta formalitățile sanitare și vamale ale destinației. Agenția informează Călătorul asupra acestor cerințe înainte de încheierea contractului. Documentele de călătorie (bilete, voucher, informații utile) se transmit înainte de plecare.' }],
    },
    {
      title: '10. Date personale',
      blocks: [{ p: 'Datele personale ale călătorilor se prelucrează numai pentru încheierea și executarea contractului (inclusiv transmiterea către Organizator, transportatori și unitățile de cazare) și pentru obligațiile legale ale Agenției, conform Regulamentului (UE) 2016/679. Detalii în politica de confidențialitate a Agenției.' }],
    },
    {
      title: '11. Dispoziții finale',
      blocks: [
        { p: 'Contractul se încheie prin acceptarea lui de către Călător (inclusiv prin acceptare online, cu înregistrarea momentului și a conținutului acceptat) și intră în vigoare la data acceptării. Fac parte integrantă din contract: formularul de informare standard (OG 2/2018), condițiile Organizatorului și documentele de călătorie.' },
        { p: 'Prin acceptare, Călătorul confirmă că a primit formularul de informare standard înainte de încheierea contractului și că a luat la cunoștință condițiile de mai sus.' },
      ],
    },
  ];
}

/**
 * Formularul de informare standard pentru pachetele de servicii de călătorie (OG 2/2018, după modelul din
 * Directiva (UE) 2015/2302, anexa I). Textul este o redare fidelă a drepturilor esențiale — de verificat juridic
 * față de forma oficială înainte de folosire.
 */
export function infoFormSections(s: ContractSnapshot): Section[] {
  const a = s.agency;
  return [
    {
      title: 'Formular de informare standard pentru contractele privind pachetele de servicii de călătorie',
      blocks: [
        { p: `Combinația de servicii de călătorie care vă este oferită reprezintă un pachet în sensul Directivei (UE) 2015/2302 și al OG 2/2018. Prin urmare, beneficiați de toate drepturile UE care se aplică pachetelor. ${fill(s.booking.supplierName)} va fi pe deplin responsabil(ă) pentru executarea corespunzătoare a pachetului în ansamblu. În plus, conform legislației, ${fill(s.booking.supplierName)} și ${fill(a.legalName)} dețin protecție pentru a vă rambursa plățile și, în cazul în care transportul este inclus în pachet, pentru a asigura repatrierea dumneavoastră în cazul în care devin insolvenți.` },
        { p: 'Drepturile principale în temeiul Directivei (UE) 2015/2302:' },
        { list: [
          'Călătorii vor primi toate informațiile esențiale privind pachetul înainte de încheierea contractului privind pachetul de servicii de călătorie.',
          'Întotdeauna există cel puțin un comerciant care răspunde pentru executarea corespunzătoare a tuturor serviciilor de călătorie incluse în contract.',
          'Călătorilor li se comunică un număr de telefon de urgență sau datele unui punct de contact prin intermediul căruia pot lua legătura cu organizatorul sau cu agenția de turism.',
          'Călătorii pot transfera pachetul unei alte persoane, cu notificare în prealabil într-un termen rezonabil și eventual cu costuri suplimentare.',
          'Prețul pachetului poate fi majorat numai dacă anumite costuri cresc (de exemplu, prețul combustibilului) și dacă acest lucru este prevăzut în mod expres în contract și, în orice caz, nu mai târziu de 20 de zile înainte de începerea pachetului. Dacă majorarea prețului depășește 8% din prețul pachetului, călătorul poate rezilia contractul. Dacă organizatorul își rezervă dreptul la o majorare a prețului, călătorul are dreptul la o reducere a prețului în cazul în care costurile relevante scad.',
          'Călătorii pot rezilia contractul fără plata vreunui comision de reziliere și pot obține o rambursare integrală a tuturor plăților dacă oricare dintre elementele esențiale ale pachetului, altul decât prețul, este modificat semnificativ. Dacă înainte de începerea pachetului comerciantul responsabil anulează pachetul, călătorii au dreptul la o rambursare și, după caz, la o despăgubire.',
          'În circumstanțe excepționale, de exemplu dacă la destinație există probleme grave de securitate care ar putea afecta pachetul, călătorii pot rezilia contractul fără plata vreunui comision de reziliere înainte de începerea pachetului.',
          'În plus, călătorii pot rezilia contractul în orice moment înainte de începerea pachetului, în schimbul unui comision de reziliere adecvat și justificabil.',
          'Dacă, după începerea pachetului, elemente semnificative ale acestuia nu pot fi furnizate conform contractului, vor trebui oferite călătorului alte servicii corespunzătoare, fără costuri suplimentare. Călătorii pot rezilia contractul fără plata unui comision de reziliere în cazul în care serviciile nu sunt executate în conformitate cu contractul, iar acest lucru afectează în mod substanțial executarea pachetului, iar organizatorul nu reușește să remedieze problema.',
          'Călătorii au, de asemenea, dreptul la o reducere a prețului și/sau la despăgubiri pentru daune în cazul în care serviciile de călătorie nu sunt executate sau sunt executate în mod necorespunzător.',
          'Organizatorul trebuie să acorde asistență în cazul în care călătorul se află în dificultate.',
          'În cazul în care organizatorul sau, în unele state membre, comerciantul cu amănuntul intră în insolvență, plățile vor fi rambursate. În cazul în care organizatorul sau, după caz, comerciantul cu amănuntul intră în insolvență după începerea pachetului și dacă transportul este inclus în pachet, repatrierea călătorilor este garantată.',
        ] },
        { p: `${fill(a.legalName)} a contractat protecția în caz de insolvență cu ${fill(a.insurer)} (polița ${fill(a.insurancePolicy)}). Călătorii pot contacta această entitate dacă serviciile le sunt refuzate din cauza insolvenței.` },
        { p: 'Textul integral al legii: Ordonanța Guvernului nr. 2/2018 privind pachetele de servicii de călătorie și serviciile de călătorie asociate, publicată în Monitorul Oficial al României.' },
      ],
    },
  ];
}

/** Mesajul pentru client (e-mail sau WhatsApp), cu linkurile temporare. */
export function clientMessage(input: { clientName: string; bookingNumber: string; title: string; contractUrl: string | null; documents: { label: string; url: string }[]; validDays: number }): string {
  const lines = [`Bună ziua, ${input.clientName.split(' ')[0] || ''},`.replace(/, ,$/, ','), ''];
  lines.push(`Vă trimitem documentele pentru rezervarea ${input.bookingNumber} — ${input.title}.`, '');
  if (input.contractUrl) lines.push('Contractul și formularul de informare, de citit și acceptat online:', input.contractUrl, '');
  if (input.documents.length) {
    lines.push('Documente de călătorie:');
    for (const d of input.documents) lines.push(`• ${d.label}: ${d.url}`);
    lines.push('');
  }
  lines.push(`Linkurile sunt valabile ${input.validDays} zile. Vă rugăm să descărcați documentele.`, '', 'Cu drag,', 'Echipa VOYA Travel');
  return lines.join('\n');
}

export type ContractLinkRow = { id: string; booking_id: string; token: string; template_version: string; snapshot: ContractSnapshot; content_hash: string;
  created_at: string; created_by: string | null; expires_at: string; revoked_at: string | null; accepted_at: string | null; accepted_name: string | null;
  accepted_ip: string | null; accepted_user_agent: string | null };
export type ContractLinkState = 'acceptat' | 'anulat' | 'expirat' | 'in-asteptare';
export function contractLinkState(r: Pick<ContractLinkRow, 'accepted_at' | 'revoked_at' | 'expires_at'>, now: Date): ContractLinkState {
  if (r.accepted_at) return 'acceptat';
  if (r.revoked_at) return 'anulat';
  if (Date.parse(r.expires_at) <= now.getTime()) return 'expirat';
  return 'in-asteptare';
}
export const contractUrl = (origin: string, token: string) => `${origin}/contract/#t=${token}`;

/** Numele fișierului, sigur pentru spațiul de stocare: „Voucher Hotel Ăla.pdf” → „voucher-hotel-ala.pdf”. */
export function safeFileName(name: string): string {
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) : '';
  const base = (dot > 0 ? name.slice(0, dot) : name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'document';
  return ext ? `${base}.${ext}` : base;
}
export const ALLOWED_DOC_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export const MAX_DOC_BYTES = 10 * 1024 * 1024;
