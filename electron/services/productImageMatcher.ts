// electron/services/productImageMatcher.ts — Verified product photograph lookup
// Queries Open Food Facts (barcode & product search) and Wikimedia Commons (CC/PD verified media).
import log from 'electron-log';

export interface ProductImageCandidate {
  url: string;
  thumbUrl: string;
  title: string;
  source: 'Open Food Facts' | 'Openverse' | 'Wikimedia Commons';
  confidence: number; // 0..100
  license?: string;
}

const USER_AGENT = 'ZiaStoreMalakandPOS/1.0 (https://ziastore.local; retail-pos)';

async function fetchJsonSafe(url: string, timeoutMs = 10000): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    clearTimeout(timer);
    return null;
  }
}

/**
 * Search Open Food Facts by barcode (exact EAN/UPC) and by product name/brand.
 */
async function searchOpenFoodFacts(query: string, barcode?: string): Promise<ProductImageCandidate[]> {
  const results: ProductImageCandidate[] = [];

  // 1. Exact barcode match (if EAN-8 / UPC / EAN-13 length >= 8)
  const cleanBarcode = (barcode || '').replace(/\D/g, '');
  if (cleanBarcode.length >= 8) {
    const data = await fetchJsonSafe(`https://world.openfoodfacts.org/api/v2/product/${cleanBarcode}.json`);
    const p = data?.product;
    if (p && (p.image_front_url || p.image_url)) {
      results.push({
        url: p.image_front_url || p.image_url,
        thumbUrl: p.image_front_small_url || p.image_small_url || p.image_front_url || p.image_url,
        title: p.product_name || query,
        source: 'Open Food Facts',
        confidence: 96,
        license: 'CC BY-SA 3.0',
      });
    }
  }

  // 2. Name / brand search
  const searchTerm = query.trim();
  if (searchTerm.length >= 2) {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(searchTerm)}&search_simple=1&action=process&json=1&page_size=5`;
    const data = await fetchJsonSafe(url);
    const products = Array.isArray(data?.products) ? data.products : [];
    for (const p of products) {
      const img = p.image_front_url || p.image_url;
      if (!img) continue;
      if (results.some((r) => r.url === img)) continue;
      results.push({
        url: img,
        thumbUrl: p.image_front_small_url || p.image_small_url || img,
        title: [p.brands, p.product_name, p.quantity].filter(Boolean).join(' ').trim() || searchTerm,
        source: 'Open Food Facts',
        confidence: 82,
        license: 'CC BY-SA 3.0',
      });
      if (results.length >= 4) break;
    }
  }

  return results;
}

/**
 * Search Wikimedia Commons for verified, openly licensed photographs matching the product.
 */
async function searchWikimediaCommons(query: string): Promise<ProductImageCandidate[]> {
  const results: ProductImageCandidate[] = [];
  const clean = query.trim();
  if (!clean) return results;

  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(clean)}` +
    `&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url%7Cmime%7Cextmetadata&iiurlwidth=640&format=json&origin=*`;

  const data = await fetchJsonSafe(url);
  const pages = data?.query?.pages ? Object.values(data.query.pages) as any[] : [];
  for (const page of pages) {
    const info = page?.imageinfo?.[0];
    if (!info) continue;
    const mime = String(info.mime || '');
    if (!/^image\/(jpeg|png|webp)$/i.test(mime)) continue;
    const thumb = info.thumburl || info.url;
    if (!thumb) continue;
    const license = info.extmetadata?.LicenseShortName?.value || 'Wikimedia Commons';
    results.push({
      url: thumb,
      thumbUrl: thumb,
      title: String(page.title || clean).replace(/^File:/i, '').replace(/\.[^.]+$/, ''),
      source: 'Wikimedia Commons',
      confidence: 74,
      license,
    });
    if (results.length >= 4) break;
  }

  return results;
}

/**
 * Search Openverse (verified Creative Commons / public domain photography).
 */
async function searchOpenverse(query: string): Promise<ProductImageCandidate[]> {
  const results: ProductImageCandidate[] = [];
  const clean = query.trim();
  if (!clean) return results;

  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(clean)}&page_size=6&mature=false`;
  const data = await fetchJsonSafe(url);
  const items = Array.isArray(data?.results) ? data.results : [];
  for (const item of items) {
    const img = item.thumbnail || item.url;
    if (!img || !/^https?:\/\//i.test(img)) continue;
    results.push({
      url: img,
      thumbUrl: img,
      title: String(item.title || clean),
      source: 'Openverse',
      confidence: 80,
      license: item.license ? `CC ${String(item.license).toUpperCase()}` : 'Openverse',
    });
    if (results.length >= 4) break;
  }
  return results;
}

/**
 * Search verified, permitted product image sources for a product name, category, and optional barcode.
 */
export async function searchVerifiedProductImages(
  productName: string,
  barcode?: string,
  category?: string
): Promise<ProductImageCandidate[]> {
  try {
    const primaryQuery = productName.trim();
    const fallbackQuery = category ? `${primaryQuery} ${category}`.trim() : primaryQuery;

    const [offResults, openverseResults, wikiResults] = await Promise.all([
      searchOpenFoodFacts(primaryQuery, barcode),
      searchOpenverse(fallbackQuery),
      searchWikimediaCommons(fallbackQuery),
    ]);

    const merged = [...offResults, ...openverseResults, ...wikiResults];
    merged.sort((a, b) => b.confidence - a.confidence);
    return merged.slice(0, 8);
  } catch (err: any) {
    log.warn('[ProductImageMatcher] Search failed:', err?.message);
    return [];
  }
}
