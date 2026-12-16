/**
 * Generează O SINGURĂ DATĂ hărțile statice ale țărilor (0.2.5) din Natural Earth 1:50m (domeniu public).
 * Rezultatul (`src/data/countries/maps.generated.json`) conține doar contururi SVG, fără servicii externe la vizită.
 *
 * Rulare (fișierul GeoJSON se descarcă manual, în afara repository-ului):
 *   node --experimental-strip-types scripts/content/build-maps.ts <cale>/ne_50m_admin_0_countries.geojson
 * Sursa: https://github.com/nvkelso/natural-earth-vector (geojson/ne_50m_admin_0_countries.geojson)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { countries } from '../../src/data/countries/countries.ts';
import { projection } from '../../src/data/countries/map.ts';

type Pt = [number, number];
const input = process.argv[2];
if (!input) throw new Error('Lipsește calea către ne_50m_admin_0_countries.geojson');
const OUT = new URL('../../src/data/countries/maps.generated.json', import.meta.url);
const geo = JSON.parse(readFileSync(input, 'utf8')) as { features: { properties: Record<string, string>; geometry: { type: string; coordinates: any } }[] };

const polygonsOf = (g: { type: string; coordinates: any }): Pt[][][] => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);

/** Decupează un inel la un dreptunghi (Sutherland–Hodgman). */
function clip(ring: Pt[], x0: number, y0: number, x1: number, y1: number): Pt[] {
  const edges: [(p: Pt) => boolean, (a: Pt, b: Pt) => Pt][] = [
    [p => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]],
    [p => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [p => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]],
    [p => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]],
  ];
  let out = ring;
  for (const [inside, cut] of edges) {
    const input = out;
    out = [];
    input.forEach((cur, i) => {
      const prev = input[(i + input.length - 1) % input.length];
      if (inside(cur)) {
        if (!inside(prev)) out.push(cut(prev, cur));
        out.push(cur);
      } else if (inside(prev)) out.push(cut(prev, cur));
    });
    if (!out.length) break;
  }
  return out;
}

/** Simplificare Douglas–Peucker (toleranță în pixeli). */
function simplify(pts: Pt[], tol: number): Pt[] {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    let max = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

const area = (r: Pt[]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const pathOf = (rings: Pt[][]) => rings.map(r => `M${r.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`).join('');

const maps: Record<string, { width: number; height: number; land: string; neighbors: string }> = {};
for (const c of countries) {
  const { width, height, project } = projection(c.map.bounds);
  const pad = 20;
  const land: Pt[][] = [], neighbors: Pt[][] = [];
  for (const f of geo.features) {
    const own = f.properties.ADM0_A3 === c.map.code;
    for (const poly of polygonsOf(f.geometry)) {
      // Numai inelul exterior; lacurile interioare nu contează la această scară.
      const ring = clip(poly[0].map(([lon, lat]) => project(lon, lat)), -pad, -pad, width + pad, height + pad);
      if (ring.length < 3) continue;
      // Inel închis: îl împărțim la punctul cel mai îndepărtat de primul, ca Douglas–Peucker să aibă o coardă reală.
      let far = 0;
      ring.forEach((p, i) => { if (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[far][0] - ring[0][0], ring[far][1] - ring[0][1])) far = i; });
      const simple = [...simplify(ring.slice(0, far + 1), 0.8).slice(0, -1), ...simplify([...ring.slice(far), ring[0]], 0.8).slice(0, -1)];
      if (simple.length < 3 || area(simple) < 3) continue;
      (own ? land : neighbors).push(simple);
    }
  }
  if (!land.length) throw new Error(`Fără contur pentru ${c.slug} (${c.map.code})`);
  maps[c.slug] = { width, height, land: pathOf(land), neighbors: pathOf(neighbors) };
  console.log(`${c.slug}: ${width}×${height}, ${(maps[c.slug].land.length / 1024).toFixed(1)} + ${(maps[c.slug].neighbors.length / 1024).toFixed(1)} KB`);
}

writeFileSync(OUT, JSON.stringify({
  meta: { source: 'Natural Earth 1:50m Admin 0 – Countries', license: 'Domeniu public', url: 'https://www.naturalearthdata.com/', generator: 'scripts/content/build-maps.ts' },
  maps,
}) + '\n');
