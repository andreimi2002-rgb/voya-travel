import type { CategoryIcon } from '../../data/categories.ts';

type IconName = CategoryIcon | 'arrow' | 'arrow-down' | 'menu' | 'close' | 'minus' | 'plus' | 'check' | 'compass' | 'shield' | 'chat' | 'phone' | 'mail';

const paths: Record<IconName, string> = {
  sun: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  route: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12-10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 17h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16',
  city: 'M3 21h18M5 21V8l5-3v16m0 0V10h5v11m0-8h4v8M7.5 11h.01M7.5 14h.01M7.5 17h.01M12.5 13h.01M12.5 16h.01',
  palm: 'M12 21c0-5 .5-9 2-12M14 9c-1.5-2.5-4.5-3.5-8-2 2 .3 3.6 1.2 4.6 2.6M14 9c2-2 5-2.3 7-.5-1.8-.2-3.7.3-5 1.3M14 9c.5-2.6-.3-4.7-2.5-6 .5 1.6.4 3.3-.3 4.7M4 21h16',
  ship: 'M3 17c1.5 1.3 3 1.3 4.5 0s3-1.3 4.5 0 3 1.3 4.5 0 3-1.3 4.5 0M5 14l-1-4h16l-2 4M7 10V6h10v4M10 6V3h4v3',
  mountain: 'm2 20 7-12 4 6 3-4 6 10H2Zm7-12 2 3.5',
  calendar: 'M4 6h16v14H4V6Zm0 4h16M8 3v5m8-5v5m-8 6h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4.5l3 2',
  arrow: 'M5 12h14m-5-5 5 5-5 5',
  'arrow-down': 'M12 5v14m-5-5 5 5 5-5',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  minus: 'M6 12h12',
  plus: 'M12 6v12M6 12h12',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.5-12.5-2 5-5 2 2-5 5-2Z',
  shield: 'M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Zm-3 9 2 2 4-4',
  chat: 'M5 18.5V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8l-3 2.5ZM9 9h6m-6 3h4',
  phone: 'M5 4h3.5l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5V18a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z',
  mail: 'M4 6h16v12H4V6Zm0 0 8 6.5L20 6',
};

export function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}
