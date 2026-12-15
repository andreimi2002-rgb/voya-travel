import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, SubmitEvent } from 'react';
import { categories } from '../../data/categories.ts';
import {
  countrySuggestions, departureCities, flexibilityOptions, hotelCategoryOptions, limits, mealPlanOptions, transportOptions,
} from '../../data/planner-options.ts';
import type { DateFlexibility } from '../../data/planner-options.ts';
import {
  fieldOrder, hasErrors, initialTripRequest, normalizeTripRequest, summarizeTripRequest, validateTripRequest,
} from '../../domain/trip-request.ts';
import type { SummaryItem, TripErrors, TripField, TripRequest } from '../../domain/trip-request.ts';
import { addDays, daysBetween, todayIso } from '../../lib/dates.ts';
import { formatLei } from '../../lib/format.ts';
import { onPreset } from '../../lib/preset-bus.ts';
import { Icon } from '../brand/Icon.tsx';
import { Stepper } from './Stepper.tsx';
import { TripSummary } from './TripSummary.tsx';
import { queryFromTripRequest, searchHref } from '../../catalog/search.ts';

const fieldId = (f: TripField) => `trip-${f}`;
const errorId = (f: TripField) => `trip-${f}-error`;

const fieldLabels: Record<TripField, string> = {
  vacationType: 'Tipul vacanței', country: 'Țara', destination: 'Destinația', departureCity: 'Orașul de plecare',
  startDate: 'Data plecării', endDate: 'Data întoarcerii', flexibility: 'Flexibilitatea datelor', adults: 'Adulți',
  children: 'Copii', nights: 'Durata sejurului', budget: 'Bugetul total', transport: 'Transportul preferat',
  mealPlan: 'Regimul de masă', hotelCategory: 'Categoria hotelului',
};

const groupFormatter = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 });

/** Când datele sunt exacte, durata se deduce din perioadă. */
function syncNights(r: TripRequest): TripRequest {
  if (r.flexibility !== 'exacte' || !r.startDate || !r.endDate) return r;
  const span = daysBetween(r.startDate, r.endDate);
  return span !== null && span >= limits.nights.min && span <= limits.nights.max ? { ...r, nights: span } : r;
}

/** Configuratorul de vacanțe — singura componentă interactivă React a paginii (Astro island). */
export function TripPlanner() {
  const today = useMemo(() => todayIso(), []);
  const [request, onChange] = useState<TripRequest>(initialTripRequest);
  // Mesaj anunțat (aria-live) după o preselecție din categorii sau destinații.
  const [notice, setNotice] = useState('');

  useEffect(() => onPreset(preset => {
    onChange(r => ({ ...r, ...preset }));
    if (preset.vacationType) setNotice(`Am preselectat tipul de vacanță: ${categories.find(c => c.id === preset.vacationType)?.label}.`);
    else if (preset.country) setNotice(`Am preselectat țara: ${preset.country}.`);
  }), []);
  const [attempted, setAttempted] = useState(false);
  // Rezumatul este legat de cererea exactă validată; orice modificare ulterioară îl ascunde.
  const [result, setResult] = useState<{ source: TripRequest; items: SummaryItem[]; href: string } | null>(null);
  const visibleResult = result && result.source === request ? result : null;
  const summaryRef = useRef<HTMLDivElement>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const errors: TripErrors = attempted ? validateTripRequest(request, today) : {};
  const errorList = fieldOrder.filter(f => errors[f]);

  function update(patch: Partial<TripRequest>) {
    onChange(syncNights({ ...request, ...patch }));
  }

  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setAttempted(true);
    const issues = validateTripRequest(request, today);
    if (hasErrors(issues)) {
      setResult(null);
      requestAnimationFrame(() => errorSummaryRef.current?.focus());
      return;
    }
    const clean = normalizeTripRequest(request);
    onChange(clean);
    setResult({ source: clean, items: summarizeTripRequest(clean), href: searchHref(queryFromTripRequest(clean)) });
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  function reset() {
    onChange({ ...initialTripRequest, childrenAges: [] });
    setAttempted(false);
    setResult(null);
    document.getElementById(fieldId('vacationType'))?.focus();
  }

  function focusField(f: TripField) {
    const target = f === 'children' && request.childrenAges.length
      ? document.querySelector<HTMLElement>('[data-child-age]') ?? document.getElementById(fieldId(f))
      : document.getElementById(fieldId(f));
    target?.focus();
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /** Atribute ARIA comune pentru un câmp. */
  const aria = (f: TripField, hint?: string) => ({
    id: fieldId(f),
    'aria-invalid': errors[f] ? true : undefined,
    'aria-describedby': [hint, errors[f] ? errorId(f) : null].filter(Boolean).join(' ') || undefined,
  });

  const setChildren = (count: number) => {
    if (!Number.isFinite(count)) return;
    const n = Math.max(limits.children.min, Math.min(limits.children.max, Math.trunc(count)));
    const ages = request.childrenAges.slice(0, n);
    while (ages.length < n) ages.push(null);
    update({ childrenAges: ages });
  };

  const travelers = request.adults + request.childrenAges.length;
  const exactDates = request.flexibility === 'exacte' && Boolean(request.startDate && request.endDate);

  return (
    <section className="planner" id="configurator" aria-labelledby="configurator-title">
      <div className="shell">
        <div className="planner__card">
          <header className="planner__head">
            <div>
              <p className="eyebrow">Configurator de vacanțe</p>
              <h2 id="configurator-title">Cum arată vacanța ta ideală?</h2>
            </div>
            <p className="planner__intro">
              Completează criteriile și vezi rezumatul lor. În această versiune, configuratorul nu caută pachete,
              nu verifică disponibilitatea și nu trimite datele nicăieri.
            </p>
          </header>

          <p className="visually-hidden" role="status" aria-live="polite">{notice}</p>

          {errorList.length > 0 && (
            <div ref={errorSummaryRef} className="error-summary" tabIndex={-1} role="group" aria-labelledby="erori-title">
              <h3 id="erori-title">Verifică {errorList.length === 1 ? 'un câmp' : `${errorList.length} câmpuri`}:</h3>
              <ul>
                {errorList.map(f => (
                  <li key={f}>
                    <a href={`#${fieldId(f)}`} onClick={ev => { ev.preventDefault(); focusField(f); }}>
                      <strong>{fieldLabels[f]}:</strong> {errors[f]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form className="planner__form" onSubmit={submit} noValidate>
            <Group title="Destinația" index="01">
              <Field field="vacationType" label="Tipul vacanței" errors={errors}>
                <select {...aria('vacationType')} value={request.vacationType}
                  onChange={e => update({ vacationType: e.target.value as TripRequest['vacationType'] })}>
                  <option value="oricare">Orice tip de vacanță</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </Field>
              <Field field="country" label="Țara" optional errors={errors}>
                <input {...aria('country')} list="sugestii-tari" autoComplete="off" maxLength={limits.textLength.country}
                  placeholder="Oricare" value={request.country} onChange={e => update({ country: e.target.value })} />
                <datalist id="sugestii-tari">{countrySuggestions.map(c => <option key={c} value={c} />)}</datalist>
              </Field>
              <Field field="destination" label="Destinația" optional errors={errors}>
                <input {...aria('destination')} autoComplete="off" maxLength={limits.textLength.destination}
                  placeholder="Oraș, insulă sau regiune" value={request.destination} onChange={e => update({ destination: e.target.value })} />
              </Field>
            </Group>

            <Group title="Perioada" index="02">
              <fieldset className="field field--wide chips" aria-describedby={errors.flexibility ? errorId('flexibility') : undefined}>
                <legend>Flexibilitatea datelor</legend>
                <div className="chips__list">
                  {flexibilityOptions.map(o => (
                    <label key={o.value} className="chip">
                      <input type="radio" name="flexibility" value={o.value} checked={request.flexibility === o.value}
                        id={o.value === request.flexibility ? fieldId('flexibility') : undefined}
                        onChange={() => update({ flexibility: o.value as DateFlexibility })} />
                      <span>{o.label}</span>
                    </label>
                  ))}
                </div>
                <ErrorText field="flexibility" errors={errors} />
              </fieldset>
              <Field field="startDate" label="Data plecării" optional={request.flexibility === 'flexibil'} errors={errors}>
                <input {...aria('startDate')} type="date" min={today} max={addDays(today, limits.maxDaysAhead)}
                  value={request.startDate} onChange={e => update({ startDate: e.target.value })} />
              </Field>
              <Field field="endDate" label="Data întoarcerii" optional errors={errors}>
                <input {...aria('endDate')} type="date" min={request.startDate ? addDays(request.startDate, 1) : today}
                  max={addDays(today, limits.maxDaysAhead + limits.nights.max)}
                  value={request.endDate} onChange={e => update({ endDate: e.target.value })} />
              </Field>
              <div className="field-wrap">
                <Stepper id={fieldId('nights')} label="Durata sejurului (nopți)" unit="nopți" value={request.nights}
                  min={limits.nights.min} max={limits.nights.max} invalid={Boolean(errors.nights)}
                  describedBy={[exactDates ? 'trip-nights-hint' : null, errors.nights ? errorId('nights') : null].filter(Boolean).join(' ') || undefined}
                  onChange={nights => update({ nights })} />
                {exactDates && <p className="field__hint" id="trip-nights-hint">Calculată din datele exacte alese.</p>}
                <ErrorText field="nights" errors={errors} />
              </div>
            </Group>

            <Group title="Călătorii" index="03">
              <div className="field-wrap">
                <Stepper id={fieldId('adults')} label="Adulți" unit="adulți" value={request.adults}
                  min={limits.adults.min} max={limits.adults.max} invalid={Boolean(errors.adults)}
                  describedBy={errors.adults ? errorId('adults') : undefined} onChange={adults => update({ adults })} />
                <ErrorText field="adults" errors={errors} />
              </div>
              <div className="field-wrap">
                <Stepper id={fieldId('children')} label="Copii (0–17 ani)" unit="copii" value={request.childrenAges.length}
                  min={limits.children.min} max={limits.children.max} invalid={Boolean(errors.children)}
                  describedBy={errors.children ? errorId('children') : undefined} onChange={setChildren} />
                <ErrorText field="children" errors={errors} />
              </div>
              <Field field="departureCity" label="Orașul de plecare" errors={errors}>
                <select {...aria('departureCity')} value={request.departureCity} onChange={e => update({ departureCity: e.target.value })}>
                  {departureCities.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              {request.childrenAges.length > 0 && (
                <fieldset className="field field--wide child-ages">
                  <legend>Vârsta copiilor la data întoarcerii</legend>
                  <div className="child-ages__list">
                    {request.childrenAges.map((age, i) => (
                      <label key={i} className="child-age">
                        <span>Copilul {i + 1}</span>
                        <select data-child-age value={age ?? ''} aria-invalid={errors.children && age === null ? true : undefined}
                          onChange={e => {
                            const ages = [...request.childrenAges];
                            ages[i] = e.target.value === '' ? null : Number(e.target.value);
                            update({ childrenAges: ages });
                          }}>
                          <option value="">Alege</option>
                          <option value="0">Sub 1 an</option>
                          {Array.from({ length: limits.childAge.max }, (_, k) => k + 1).map(n => (
                            <option key={n} value={n}>{n} {n === 1 ? 'an' : 'ani'}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </Group>

            <Group title="Preferințe și buget" index="04">
              <Field field="transport" label="Transportul preferat" errors={errors}>
                <select {...aria('transport')} value={request.transport} onChange={e => update({ transport: e.target.value as TripRequest['transport'] })}>
                  {transportOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
              <Field field="mealPlan" label="Regimul de masă" errors={errors}>
                <select {...aria('mealPlan')} value={request.mealPlan} onChange={e => update({ mealPlan: e.target.value as TripRequest['mealPlan'] })}>
                  {mealPlanOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
              <Field field="hotelCategory" label="Categoria hotelului" errors={errors}>
                <select {...aria('hotelCategory')} value={request.hotelCategory} onChange={e => update({ hotelCategory: e.target.value as TripRequest['hotelCategory'] })}>
                  {hotelCategoryOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Field>
              <Field field="budget" label="Bugetul total (lei, opțional)" errors={errors}
                hint={request.budget && travelers > 0 && Number.isFinite(request.budget)
                  ? `Aprox. ${formatLei(request.budget / travelers)} / persoană`
                  : 'Opțional. Pentru toți călătorii, incluzând transportul; necompletat = fără limită.'}>
                <div className="input-affix">
                  <input {...aria('budget', 'trip-budget-hint')} inputMode="numeric" autoComplete="off" placeholder="ex. 8.000"
                    value={request.budget === null ? '' : groupFormatter.format(request.budget)}
                    onChange={e => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
                      update({ budget: digits ? Number(digits) : null });
                    }} />
                  <span aria-hidden="true">lei</span>
                </div>
              </Field>
            </Group>

            <div className="planner__actions">
              <p>Toate câmpurile marcate „opțional” pot rămâne necompletate.</p>
              <button type="button" className="button button--ghost" onClick={reset}>Resetează</button>
              <button type="submit" className="button">Vezi criteriile <Icon name="arrow" size={18} /></button>
            </div>
          </form>

          {visibleResult && <TripSummary ref={summaryRef} items={visibleResult.items} href={visibleResult.href} onEdit={() => document.getElementById(fieldId('vacationType'))?.focus()} />}
        </div>
      </div>
    </section>
  );
}

function Group({ title, index, children }: { title: string; index: string; children: ReactNode }) {
  return (
    <fieldset className="planner__group">
      <legend><span aria-hidden="true">{index}</span> {title}</legend>
      <div className="planner__fields">{children}</div>
    </fieldset>
  );
}

type FieldProps = { field: TripField; label: string; errors: TripErrors; optional?: boolean; hint?: string; children: ReactNode };

function Field({ field, label, errors, optional, hint, children }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={fieldId(field)}>
        {label} {optional && <span className="field__optional">opțional</span>}
      </label>
      {children}
      {hint && <p className="field__hint" id={`${fieldId(field)}-hint`}>{hint}</p>}
      <ErrorText field={field} errors={errors} />
    </div>
  );
}

function ErrorText({ field, errors }: { field: TripField; errors: TripErrors }) {
  if (!errors[field]) return null;
  return <p className="field__error" id={errorId(field)}>{errors[field]}</p>;
}
