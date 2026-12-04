// electron/services/fileService.ts - Local offline product image storage (data/images/products/),
// SHA-256 deduplication, URL download with magic-byte validation, and optional Supabase Storage sync.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import log from 'electron-log';
import { getDataDirectory, type SqlDatabase } from '../db/database';

export type FilePurpose = 'product' | 'customer' | 'staff' | 'supplier' | 'logo' | 'cnic' | 'document';

export interface SaveFileResult {
  success: boolean;
  filePath?: string;
  thumbPath?: string;
  hash?: string;
  deduplicated?: boolean;
  error?: string;
}

function detectImageExtension(buffer: Buffer): '.jpg' | '.png' | '.webp' | null {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return '.jpg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return '.png';
  if (
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
  ) {
    return '.webp';
  }
  return null;
}

function sanitizeSlug(raw?: string): string {
  const clean = (raw || 'item')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return clean || 'item';
}

export class FileService {
  private baseDir: string;
  private productImagesDir: string;

  constructor(private db: SqlDatabase) {
    const dataDir = getDataDirectory();
    this.baseDir = path.join(dataDir, 'files');
    this.productImagesDir = path.join(dataDir, 'images', 'products');
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
    if (!fs.existsSync(this.productImagesDir)) {
      fs.mkdirSync(this.productImagesDir, { recursive: true });
    }
  }

  public getProductImagesDirectory(): string {
    if (!fs.existsSync(this.productImagesDir)) {
      fs.mkdirSync(this.productImagesDir, { recursive: true });
    }
    return this.productImagesDir;
  }

  /**
   * Save a product image buffer into data/images/products/ with SHA-256 deduplication.
   * Returns portable relative DB path: "data/images/products/<filename>"
   */
  public saveProductImageBuffer(buffer: Buffer, slugHint?: string): SaveFileResult {
    try {
      const ext = detectImageExtension(buffer);
      if (!ext) {
        return { success: false, error: 'Unsupported or corrupted image format (JPG, PNG, WebP required).' };
      }
      if (buffer.length > 8 * 1024 * 1024) {
        return { success: false, error: 'Image exceeds 8MB limit.' };
      }

      const sha = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16);
      const dir = this.getProductImagesDirectory();

      // Duplicate prevention: check if any existing file already has this content hash
      const existingFiles = fs.readdirSync(dir);
      const dup = existingFiles.find((f) => f.includes(`_${sha}.`));
      if (dup) {
        const rel = `data/images/products/${dup}`;
        return { success: true, filePath: rel, thumbPath: rel, hash: sha, deduplicated: true };
      }

      const slug = sanitizeSlug(slugHint);
      const filename = `${slug}_${sha}${ext}`;
      const fullPath = path.join(dir, filename);
      fs.writeFileSync(fullPath, buffer);

      const relPath = `data/images/products/${filename}`;
      log.info(`[FileService] Saved product image: ${relPath} (${buffer.length} bytes)`);

      // Optional non-blocking Supabase Storage sync if configured
      void this.trySyncToSupabaseStorage(filename, buffer, ext);

      return { success: true, filePath: relPath, thumbPath: relPath, hash: sha, deduplicated: false };
    } catch (err: any) {
      log.error('[FileService] saveProductImageBuffer failed:', err.message);
      return { success: false, error: err.message };
    }
  }

  /**
   * Save a base64-encoded image to disk.
   * Product images go to data/images/products/ with portable relative paths.
   */
  public saveImage(base64Data: string, purpose: FilePurpose, slugOrExistingPath?: string): SaveFileResult {
    try {
      const base64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
      const buffer = Buffer.from(base64, 'base64');

      if (purpose === 'product') {
        return this.saveProductImageBuffer(buffer, slugOrExistingPath);
      }

      const ext = detectImageExtension(buffer) || '.jpg';
      const subDir = path.join(this.baseDir, purpose);
      if (!fs.existsSync(subDir)) fs.mkdirSync(subDir, { recursive: true });

      const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16);
      const filename = `${Date.now()}_${hash}${ext}`;
      const fullPath = path.join(subDir, filename);
      fs.writeFileSync(fullPath, buffer);

      log.info(`[FileService] Saved ${purpose} image: ${fullPath}`);
      return { success: true, filePath: fullPath, thumbPath: fullPath, hash };
    } catch (err: any) {
      log.error('[FileService] Failed to save image:', err.message);
      return { success: false, error: err.message };
    }
  }

  /**
   * Download an image from a verified HTTP(S) URL, validate its image signature,
   * deduplicate by SHA-256, and save locally inside data/images/products/.
   */
  public async saveProductImageFromUrl(imageUrl: string, slugHint?: string): Promise<SaveFileResult> {
    try {
      if (!/^https?:\/\//i.test(imageUrl)) {
        return { success: false, error: 'Only HTTP/HTTPS image URLs are allowed.' };
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(imageUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'ZiaStoreMalakandPOS/1.0 (https://ziastore.local)' },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        return { success: false, error: `HTTP ${response.status} while downloading image.` };
      }
      const arrayBuf = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      return this.saveProductImageBuffer(buffer, slugHint);
    } catch (err: any) {
      log.warn('[FileService] saveProductImageFromUrl failed:', err.message);
      return { success: false, error: err.message };
    }
  }

  /**
   * Optional background upload to Supabase Storage bucket "product-images" when configured.
   * Never blocks or fails offline local operations.
   */
  private async trySyncToSupabaseStorage(filename: string, buffer: Buffer, ext: string): Promise<void> {
    try {
      const urlRow = this.db.prepare("SELECT value FROM settings WHERE key = 'supabase_url'").get() as any;
      const keyRow = this.db.prepare("SELECT value FROM settings WHERE key = 'supabase_anon_key'").get() as any;
      const baseUrl = String(urlRow?.value || '').trim().replace(/\/+$/, '');
      const apiKey = String(keyRow?.value || '').trim();
      if (!baseUrl || !apiKey) return;

      const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      await fetch(`${baseUrl}/storage/v1/object/product-images/${encodeURIComponent(filename)}`, {
        method: 'POST',
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': contentType,
          'x-upsert': 'true',
        },
        body: new Uint8Array(buffer),
      });
    } catch {
      // Strictly optional — offline mode continues silently
    }
  }

  /**
   * Check whether a stored product image path exists on disk.
   */
  public productImageExists(storedPath?: string | null): boolean {
    if (!storedPath) return false;
    if (storedPath.startsWith('data:image/')) return true;
    if (storedPath.startsWith('data/images/products/')) {
      const filename = path.basename(storedPath);
      return fs.existsSync(path.join(this.productImagesDir, filename));
    }
    return fs.existsSync(storedPath);
  }

  /**
   * Delete a file by path (soft-safe: ignores missing files)
   */
  public deleteFile(filePath: string): boolean {
    if (!filePath) return true;
    const resolved = filePath.startsWith('data/images/products/')
      ? path.join(this.productImagesDir, path.basename(filePath))
      : filePath;
    if (!fs.existsSync(resolved)) return true;
    try {
      fs.unlinkSync(resolved);
      return true;
    } catch (err: any) {
      log.warn('[FileService] Could not delete file:', err.message);
      return false;
    }
  }

  /**
   * Scan DB for referenced paths, then clean up any orphaned files on disk.
   */
  public cleanOrphans(): { deleted: number; errors: number } {
    const referenced = new Set<string>();

    const cols = [
      { table: 'products', col: 'image_path' },
      { table: 'products', col: 'thumb_path' },
      { table: 'customers', col: 'photo_path' },
      { table: 'customers', col: 'cnic_front_image' },
      { table: 'customers', col: 'cnic_back_image' },
      { table: 'staff_profiles', col: 'photo_path' },
      { table: 'branding', col: 'logo_path' },
    ];

    for (const { table, col } of cols) {
      try {
        const rows = this.db.prepare(`SELECT ${col} FROM ${table} WHERE ${col} IS NOT NULL`).all() as any[];
        rows.forEach((r) => {
          if (r[col]) {
            referenced.add(r[col]);
            referenced.add(path.basename(r[col]));
          }
        });
      } catch { /* skip missing columns */ }
    }

    let deleted = 0;
    let errors = 0;
    const walk = (dir: string) => {
      if (!fs.existsSync(dir)) return;
      for (const f of fs.readdirSync(dir)) {
        const full = path.join(dir, f);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) { walk(full); continue; }
        if (!referenced.has(full) && !referenced.has(f)) {
          try { fs.unlinkSync(full); deleted++; } catch { errors++; }
        }
      }
    };
    walk(this.baseDir);
    walk(this.productImagesDir);
    log.info(`[FileService] Orphan cleanup: deleted ${deleted}, errors ${errors}`);
    return { deleted, errors };
  }
}

export function createFileService(db: SqlDatabase): FileService {
  return new FileService(db);
}
