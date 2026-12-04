// src/shared/lib/productImage.ts — Resolves portable SQLite image paths to offline Electron zia-media:// URLs

/**
 * Converts a stored product image reference into a browser/Electron-loadable src URL.
 * Supports:
 *  - Portable offline paths: "data/images/products/<filename>" -> "zia-media://products/<filename>"
 *  - Base64 data URIs: "data:image/..."
 *  - Blob URLs: "blob:..."
 *  - Relative/HTTP URLs: "./...", "https://..."
 */
export function resolveProductImageSrc(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('zia-media://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  const normalized = trimmed.replace(/\\/g, '/');
  const idx = normalized.indexOf('data/images/');
  if (idx >= 0) {
    const sub = normalized.slice(idx + 'data/images/'.length).replace(/^\/+/, '');
    return `zia-media://${sub}`;
  }

  // Fallback for bare filenames stored in products folder
  if (!normalized.includes('/')) {
    return `zia-media://products/${encodeURIComponent(normalized)}`;
  }

  return trimmed;
}
