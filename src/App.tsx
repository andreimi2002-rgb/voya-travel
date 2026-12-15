import { useState } from 'react';
import { categories } from './data/categories.ts';
import type { CategoryId } from './data/categories.ts';
import { initialTripRequest } from './domain/trip-request.ts';
import type { TripRequest } from './domain/trip-request.ts';
import { useReveal } from './hooks/useReveal.ts';
import { Header, PreviewBanner } from './components/layout/Header.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { Hero } from './components/home/Hero.tsx';
import { Categories } from './components/home/Categories.tsx';
import { Destinations } from './components/home/Destinations.tsx';
import { Concept } from './components/home/Concept.tsx';
import { Consultancy } from './components/home/Consultancy.tsx';
import { TripPlanner } from './components/planner/TripPlanner.tsx';

/** Mută utilizatorul la configurator și pune focusul pe câmpul indicat. */
function goToPlanner(fieldId: string) {
  document.getElementById('configurator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.setTimeout(() => document.getElementById(fieldId)?.focus({ preventScroll: true }), 50);
}

export default function App() {
  const [request, setRequest] = useState<TripRequest>(initialTripRequest);
  const [notice, setNotice] = useState('');
  useReveal();

  function selectCategory(id: CategoryId) {
    setRequest(r => ({ ...r, vacationType: id }));
    setNotice(`Am preselectat tipul de vacanță: ${categories.find(c => c.id === id)?.label}.`);
    goToPlanner('trip-vacationType');
  }

  function selectCountry(country: string) {
    setRequest(r => ({ ...r, country }));
    setNotice(`Am preselectat țara: ${country}.`);
    goToPlanner('trip-country');
  }

  return (
    <>
      <a className="skip-link" href="#continut">Sari la conținut</a>
      <PreviewBanner />
      <Header />
      <main id="continut" tabIndex={-1}>
        <span id="acasa" />
        <Hero />
        <TripPlanner request={request} onChange={setRequest} notice={notice} />
        <Categories onSelect={selectCategory} />
        <Destinations onSelect={selectCountry} />
        <Concept />
        <Consultancy />
      </main>
      <Footer />
    </>
  );
}
