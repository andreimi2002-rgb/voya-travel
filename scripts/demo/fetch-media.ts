/**
 * Alege și descarcă fotografiile destinațiilor de pe Wikimedia Commons, cu drepturile de utilizare
 * citite din metadatele oficiale ale fiecărui fișier (autor, licență, sursă).
 *
 * Rulare (manuală, nu face parte din build):
 *   node --experimental-strip-types scripts/demo/fetch-media.ts [id1 id2 ...]
 * Rezultat: public/media/demo/<id>.jpg și scripts/demo/media-manifest.json.
 *
 * Licențe acceptate: domeniu public, CC0, CC BY, CC BY-SA (fără NC/ND).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { demoDestinations } from './destinations.ts';

const API = 'https://commons.wikimedia.org/w/api.php';
const USER_AGENT = 'VoyaDemoCatalogBuilder/0.2.1 (development tool)';
const THUMB_WIDTH = 1200;
const OUT_DIR = fileURLToPath(new URL('../../public/media/demo/', import.meta.url));
const MANIFEST = fileURLToPath(new URL('./media-manifest.json', import.meta.url));
const today = new Date().toISOString().slice(0, 10);

export type MediaManifestEntry = {
  destinationId: string;
  file: string;
  url: string;
  width: number;
  height: number;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  verifiedAt: string;
};

const allowedLicense = (l: string) => /^(CC0|Public domain|PD|CC[ -]BY(?:[ -]SA)?[ -]\d)/i.test(l.trim()) && !/NC|ND/i.test(l);
const stripHtml = (s: string) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
/** Numele autorului, fără adrese de e-mail și fără notele lungi pe care unii autori le pun în câmpul „Artist”. */
const cleanAuthor = (s: string) => {
  const t = stripHtml(s).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '').replace(/\s+/g, ' ').trim();
  const byline = t.match(/taken by ([^.]+)\./i)?.[1];
  return (byline ?? (t.length > 80 ? t.split(/[.;]/)[0] : t)).trim();
};

type ImageInfo = {
  thumburl: string; thumbwidth: number; thumbheight: number; width: number; height: number; mime: string; descriptionurl: string;
  extmetadata: Record<string, { value: string } | undefined>;
};
type Page = { title: string; index?: number; imageinfo?: ImageInfo[] };

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Cereri rare, cu reîncercare la 429/503 (respectă Retry-After), conform regulilor Wikimedia. */
async function politeFetch(url: string, attempt = 0): Promise<Response> {
  await sleep(1500);
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if ((res.status === 429 || res.status === 503) && attempt < 5) {
    const wait = Number(res.headers.get('retry-after')) || 10 * (attempt + 1);
    console.warn(`… limită de ritm, aștept ${wait}s`);
    await sleep(wait * 1000);
    return politeFetch(url, attempt + 1);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} pentru ${url.slice(0, 80)}`);
  return res;
}

async function api(params: Record<string, string>, attempt = 0): Promise<Page[]> {
  const qs = new URLSearchParams({
    action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: String(THUMB_WIDTH),
    iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Credit|AttributionRequired', ...params,
  });
  const res = await politeFetch(`${API}?${qs}`);
  const json = (await res.json()) as { query?: { pages?: Record<string, Page> }; error?: { code: string; info?: string } };
  // API-ul poate răspunde cu HTTP 200 și o eroare în corp (de ex. limită de ritm): nu o confundăm cu „niciun rezultat”.
  if (json.error) {
    if (attempt >= 4) throw new Error(`Commons API: ${json.error.code} ${json.error.info ?? ''}`);
    console.warn(`… eroare API (${json.error.code}), reîncerc`);
    await sleep(15000 * (attempt + 1));
    return api(params, attempt + 1);
  }
  return Object.values(json.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
}

function acceptable(p: Page): boolean {
  const i = p.imageinfo?.[0];
  if (!i || i.mime !== 'image/jpeg') return false;
  const license = i.extmetadata.LicenseShortName?.value ?? '';
  return allowedLicense(license) && i.width >= 1200 && i.width >= i.height * 1.2 && i.width <= i.height * 2.8;
}

const NOT_A_PHOTO = /map|flag|logo|coat[ _]of[ _]arms|locator|diagram|plan\b|harta|steag/i;

/**
 * Alege din imaginile folosite în articolul Wikipedia (en) al destinației: imaginea principală are prioritate,
 * apoi cele al căror nume conține numele locului. Nu folosește motorul de căutare (CirrusSearch), care poate fi
 * suprasolicitat; drepturile se citesc tot din metadatele Commons — fișierele care nu sunt pe Commons sunt ignorate.
 */
async function fromArticle(title: string): Promise<Page | undefined> {
  const qs = new URLSearchParams({
    action: 'query', format: 'json', titles: title, redirects: '1', prop: 'pageimages|images', piprop: 'name', imlimit: 'max',
  });
  const res = await politeFetch(`https://en.wikipedia.org/w/api.php?${qs}`);
  const json = (await res.json()) as { query?: { pages?: Record<string, { pageimage?: string; images?: { title: string }[] }> } };
  const article = Object.values(json.query?.pages ?? {})[0];
  if (!article) return undefined;
  const lead = article.pageimage ? `File:${article.pageimage.replace(/_/g, ' ')}` : undefined;
  const files = [...new Set([lead, ...(article.images ?? []).map(i => i.title)])]
    .filter((t): t is string => Boolean(t) && /\.jpe?g$/i.test(t!) && !NOT_A_PHOTO.test(t!));
  const words = title.toLowerCase().split(/[ ,]+/).filter(w => w.length > 2);
  const score = (t: string) => (t === lead ? 100 : 0) + (words.some(w => t.toLowerCase().includes(w)) ? 10 : 0);
  const candidates: Page[] = [];
  for (let i = 0; i < files.length; i += 50) candidates.push(...(await api({ titles: files.slice(i, i + 50).join('|') })));
  return candidates.filter(acceptable).sort((a, b) => score(b.title) - score(a.title))[0];
}

async function pick(query: string, file?: string, wiki?: string): Promise<Page | undefined> {
  if (file) return (await api({ titles: file })).find(acceptable);
  if (wiki) {
    const found = await fromArticle(wiki);
    if (found) return found;
  }
  for (const search of [`${query} incategory:Quality_images`, `${query} filetype:bitmap`, query]) {
    const found = (await api({ generator: 'search', gsrnamespace: '6', gsrlimit: '15', gsrsearch: search })).find(acceptable);
    if (found) return found;
  }
  return undefined;
}

const only = process.argv.slice(2);
const manifest: Record<string, MediaManifestEntry> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
mkdirSync(OUT_DIR, { recursive: true });

for (const d of demoDestinations) {
  if (only.length ? !only.includes(d.id) : Boolean(manifest[d.id])) continue;
  let page: Page | undefined;
  try {
    page = await pick(d.query, d.file, d.wiki);
  } catch (e) {
    console.warn(`✖ ${d.id}: ${(e as Error).message}`);
    continue;
  }
  if (!page) { console.warn(`✖ ${d.id}: nicio imagine cu licență acceptată`); continue; }
  const i = page.imageinfo![0];
  const img = await politeFetch(i.thumburl);
  writeFileSync(`${OUT_DIR}${d.id}.jpg`, Buffer.from(await img.arrayBuffer()));
  const m = i.extmetadata;
  manifest[d.id] = {
    destinationId: d.id,
    file: page.title,
    url: `/media/demo/${d.id}.jpg`,
    width: i.thumbwidth,
    height: i.thumbheight,
    author: cleanAuthor(m.Artist?.value ?? '') || 'Autor necunoscut',
    license: m.LicenseShortName?.value ?? '',
    licenseUrl: m.LicenseUrl?.value ?? '',
    sourceUrl: i.descriptionurl,
    verifiedAt: today,
  };
  console.log(`✔ ${d.id}: ${page.title} · ${manifest[d.id].license} · ${manifest[d.id].author}`);
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
}

writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Manifest: ${Object.keys(manifest).length} imagini.`);
