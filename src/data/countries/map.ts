/**
 * Proiecția hărților statice (0.2.5): echirectangulară, cu scara pe longitudine corectată la latitudinea medie.
 * Folosită și de generatorul de hărți (scripts/content/build-maps.ts), și de pagina destinației pentru puncte.
 */
export type Bounds = readonly [west: number, south: number, east: number, north: number];

export const MAP_WIDTH = 1000;

export function projection(bounds: Bounds) {
  const [west, south, east, north] = bounds;
  const kx = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const scale = MAP_WIDTH / ((east - west) * kx);
  const height = Math.round((north - south) * scale);
  return {
    width: MAP_WIDTH,
    height,
    project: (lon: number, lat: number): [number, number] => [(lon - west) * kx * scale, (north - lat) * scale],
  };
}
