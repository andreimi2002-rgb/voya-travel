/**
 * Categoriile de produse turistice. Descrierile sunt generale:
 * nu conțin oferte, reduceri sau promisiuni comerciale.
 */
export const categories = [
  { id: 'sejur', label: 'Sejururi', description: 'Vacanțe la mare sau la munte, cu cazare într-un singur loc.', icon: 'sun' },
  { id: 'circuit', label: 'Circuite', description: 'Itinerarii cu mai multe opriri, pentru cultură și peisaje.', icon: 'route' },
  { id: 'city-break', label: 'City break', description: 'Câteva zile într-un oraș, între muzee, cafenele și străzi noi.', icon: 'city' },
  { id: 'exotic', label: 'Destinații exotice', description: 'Insule și țări îndepărtate, pentru o vacanță altfel.', icon: 'palm' },
  { id: 'croaziera', label: 'Croaziere', description: 'Mai multe porturi într-o singură călătorie, pe mare sau pe fluviu.', icon: 'ship' },
  { id: 'romania', label: 'Vacanțe în România', description: 'Litoral, munte, stațiuni balneare și locuri de redescoperit.', icon: 'mountain' },
  { id: 'early-booking', label: 'Early Booking', description: 'Pentru cei care își planifică vacanța cu mult timp înainte.', icon: 'calendar' },
  { id: 'last-minute', label: 'Last Minute', description: 'Pentru plecări apropiate, când decizia vine repede.', icon: 'clock' },
] as const;

export type Category = (typeof categories)[number];
export type CategoryId = Category['id'];
export type CategoryIcon = Category['icon'];

export const categoryIds: readonly CategoryId[] = categories.map(c => c.id);
