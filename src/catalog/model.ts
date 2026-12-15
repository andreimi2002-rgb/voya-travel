/**
 * Modelul universal al produselor turistice VOYA — independent de furnizor.
 *
 * Principiu: separăm PRODUSUL STABIL (destinație, hotel, pachet) de OFERTA VOLATILĂ
 * (dată, preț, disponibilitate, momentul verificării). Tour-operatorii schimbă prețurile și
 * disponibilitatea des; produsul rămâne același. Interfața și căutarea consumă doar acest model,
 * deci trecerea de la date demonstrative la date comerciale nu cere rescrierea lor.
 *
 * Fiecare înregistrare are `origin`: 'demo' (date de test, niciodată în producție) sau 'commercial'.
 */
import type { CategoryId } from '../data/categories.ts';
import type { MealPlan, Transport } from '../data/planner-options.ts';

export type DataOrigin = 'demo' | 'commercial';
export type SourceChannel = 'api' | 'xml' | 'json' | 'csv' | 'manual';

/** De unde provine o înregistrare: furnizor, codul lui intern și canalul de import. */
export type SourceRef = {
  supplierId: string;
  /** Identificatorul înregistrării în sistemul furnizorului. */
  externalId: string;
  channel: SourceChannel;
  /** Data și ora importului (ISO 8601). */
  importedAt: string;
};

export type Commission =
  | { type: 'percent'; value: number }
  | { type: 'fixed'; value: number; currency: Currency };

export type Supplier = {
  id: string;
  name: string;
  origin: DataOrigin;
  active: boolean;
  /** Referința contractului de colaborare (numai pentru furnizori comerciali). */
  contractRef?: string;
  /** Comision implicit — informație internă, nu se afișează public. */
  defaultCommission?: Commission;
};

/** Drepturile de utilizare ale unei imagini. Fără credit complet, imaginea nu se publică. */
export type MediaCredit = {
  author: string;
  source: string;
  sourceUrl: string;
  license: string;
  licenseUrl?: string;
  /** Data verificării licenței (AAAA-LL-ZZ). */
  verifiedAt: string;
};

export type MediaAsset = { id: string; url: string; alt: string; width?: number; height?: number; credit: MediaCredit };

/** Informație factuală documentată (descrieri de hotel/destinație). */
export type InfoSource = { sourceUrl: string; verifiedAt: string };

export type Destination = {
  id: string;
  origin: DataOrigin;
  name: string;
  country: string;
  region?: string;
  description?: string;
  media: MediaAsset[];
  info?: InfoSource;
};

export type Hotel = {
  id: string;
  origin: DataOrigin;
  name: string;
  destinationId: string;
  stars?: number;
  /** Stațiunea, cartierul sau zona în care se află hotelul. */
  area?: string;
  description?: string;
  facilities: string[];
  media: MediaAsset[];
  info?: InfoSource;
  source?: SourceRef;
};

export type ProductMealPlan = Exclude<MealPlan, 'indiferent'>;
export type ProductTransport = Exclude<Transport, 'indiferent'> | 'fara-transport';

/** Produsul stabil: ce se vinde, independent de dată și preț. */
export type TravelPackage = {
  id: string;
  origin: DataOrigin;
  source: SourceRef;
  productType: CategoryId;
  title: string;
  destinationIds: string[];
  hotelIds: string[];
  nights: number;
  transport: ProductTransport;
  mealPlan: ProductMealPlan;
  inclusions: string[];
  exclusions: string[];
  conditions?: string;
  status: 'active' | 'inactive';
};

export type Currency = 'RON' | 'EUR';

export type Price = {
  amount: number;
  currency: Currency;
  basis: 'per-person' | 'total';
  taxesIncluded: boolean;
};

export type Occupancy = { adults: number; childrenAges: number[] };

/**
 * confirmed — furnizorul a confirmat locuri la momentul `verifiedAt`;
 * on-request — necesită confirmare manuală; unknown — nu a fost verificată; sold-out — epuizat.
 */
export type Availability = 'confirmed' | 'on-request' | 'unknown' | 'sold-out';

/** Oferta volatilă: o plecare concretă, cu preț și disponibilitate la un moment dat. */
export type Offer = {
  id: string;
  origin: DataOrigin;
  packageId: string;
  source: SourceRef;
  departureDate: string;
  returnDate: string;
  /** null = fără transport inclus (ex. doar cazare). */
  departureCity: string | null;
  occupancy: Occupancy;
  price: Price;
  availability: Availability;
  /** Momentul ultimei verificări a prețului și disponibilității (ISO 8601). */
  verifiedAt: string;
  /** După acest moment oferta nu se mai afișează (ISO 8601). */
  expiresAt: string;
  /** Comision specific ofertei — intern; are prioritate față de cel implicit al furnizorului. */
  commission?: Commission;
};

export type Catalog = {
  suppliers: Supplier[];
  destinations: Destination[];
  hotels: Hotel[];
  packages: TravelPackage[];
  offers: Offer[];
};

export const emptyCatalog = (): Catalog => ({ suppliers: [], destinations: [], hotels: [], packages: [], offers: [] });

export const catalogEntities = ['suppliers', 'destinations', 'hotels', 'packages', 'offers'] as const;
export type CatalogEntity = (typeof catalogEntities)[number];

export const availabilityValues: readonly Availability[] = ['confirmed', 'on-request', 'unknown', 'sold-out'];
export const currencyValues: readonly Currency[] = ['RON', 'EUR'];
export const transportValues: readonly ProductTransport[] = ['avion', 'autocar', 'autoturism', 'tren', 'fara-transport'];
export const mealPlanValues: readonly ProductMealPlan[] = ['fara-masa', 'mic-dejun', 'demipensiune', 'pensiune-completa', 'all-inclusive', 'ultra-all-inclusive'];
