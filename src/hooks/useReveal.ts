import { useEffect } from 'react';

/**
 * Animație discretă la apariția secțiunilor ([data-reveal]).
 * Conținutul rămâne vizibil dacă JavaScript, IntersectionObserver sau animațiile nu sunt disponibile
 * ori dacă utilizatorul preferă mișcare redusă.
 */
export function useReveal() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return;
    const root = document.documentElement;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    const viewport = window.innerHeight;
    // Elementele deja vizibile la încărcare nu se ascund.
    nodes.forEach(n => { if (n.getBoundingClientRect().top < viewport) n.classList.add('is-visible'); });
    root.classList.add('reveal-ready');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    nodes.forEach(n => { if (!n.classList.contains('is-visible')) observer.observe(n); });
    return () => { observer.disconnect(); root.classList.remove('reveal-ready'); };
  }, []);
}
