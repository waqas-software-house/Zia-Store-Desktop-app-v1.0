// electron/backup/backupService.ts - Database backup, snapshot, restore & diagnostics service
import path from 'path';
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { app } from 'electron';
import log from 'electron-log';
import type { SqlDatabase } from '../db/database';

const execFileAsync = promisify(execFile);

export function getBackupsDirectory(): string {
  const baseDir = app?.isPackaged ? app.getPath('userData') : process.cwd();
  const backupsDir = path.join(baseDir, 'data', 'backups');
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }
  return backupsDir;
}

export function getUserFilesDirectory(): string {
  const baseDir = app?.isPackaged ? app.getPath('userData') : process.cwd();
  const filesDir = path.join(baseDir, 'data', 'files');
  if (!fs.existsSync(filesDir)) {
    fs.mkdirSync(filesDir, { recursive: true });
  }
  return filesDir;
}

export interface BackupHistoryEntry {
  id: number;
  backup_path: string;
  file_size_bytes: number;
  trigger_type: string;
  created_at: string;
}

export interface DatabaseDiagnostics {
  dbSizeBytes: number;
  walSizeBytes: number;
  pageSizeBytes: number;
  pageCount: number;
  integrityStatus: string;
  tableCounts: Record<string, number>;
  lastBackupAt?: string;
  totalBackupsCount: number;
}

/**
 * Creates an atomic timestamped backup copy of pos_database.sqlite
 */
export function createDatabaseBackup(
  dbFilePath: string,
  triggerType: 'pre-migration' | 'pre-update' | 'manual' | 'auto' | 'pre-restore',
  dbInstance?: SqlDatabase,
  targetDirectory?: string
): { success: boolean; backupPath?: string; fileSize?: number; error?: string } {
  try {
    if (!fs.existsSync(dbFilePath)) {
      return { success: true }; // Nothing to back up yet
    }

    // Checkpoint WAL first to flush committed changes into main sqlite file
    if (dbInstance) {
      try {
        dbInstance.pragma('wal_checkpoint(TRUNCATE)');
      } catch (cpErr) {
        log.warn('[Backup] WAL checkpoint warning prior to backup:', cpErr);
      }
    }

    const backupsDir = targetDirectory && fs.existsSync(targetDirectory)
      ? targetDirectory
      : getBackupsDirectory();

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `pos_backup_${triggerType}_${timestamp}.sqlite`;
    const destinationPath = path.join(backupsDir, backupFileName);

    fs.copyFileSync(dbFilePath, destinationPath);
    const stats = fs.statSync(destinationPath);

    log.info(`[Backup] Created ${triggerType} backup: ${destinationPath} (${stats.size} bytes)`);

    // Log to backups_log in database if instance is available
    if (dbInstance) {
      try {
        dbInstance.exec(`
          CREATE TABLE IF NOT EXISTS backups_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            backup_path TEXT NOT NULL,
            file_size_bytes INTEGER,
            trigger_type TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);
        dbInstance.prepare(`
          INSERT INTO backups_log (backup_path, file_size_bytes, trigger_type)
          VALUES (?, ?, ?)
        `).run(destinationPath, stats.size, triggerType);
      } catch (logErr) {
        log.warn('[Backup] Could not record backup in backups_log table:', logErr);
      }
    }

    // Keep only last 25 backups to manage disk space
    pruneOldBackups(backupsDir, 25);

    return { success: true, backupPath: destinationPath, fileSize: stats.size };
  } catch (err: any) {
    log.error('[Backup] Failed to create database backup:', err);
    return { success: false, error: err?.message || 'Backup failed' };
  }
}

/**
 * Restores the active database from a specified backup file.
 * Automatically takes a safety copy of the current database before restoring.
 */
export function restoreDatabase(
  backupFilePath: string,
  currentDbPath: string,
  dbInstance?: SqlDatabase
): { success: boolean; safetyCopyPath?: string; error?: string } {
  try {
    if (!fs.existsSync(backupFilePath)) {
      return { success: false, error: 'Specified backup file does not exist.' };
    }

    // 1. Create safety backup of current state
    let safetyPath: string | undefined;
    if (fs.existsSync(currentDbPath)) {
      const safetyRes = createDatabaseBackup(currentDbPath, 'pre-restore', dbInstance);
      if (safetyRes.success) {
        safetyPath = safetyRes.backupPath;
      }
    }

    // 2. Checkpoint and close/flush existing database instance if accessible
    if (dbInstance) {
      try {
        dbInstance.pragma('wal_checkpoint(TRUNCATE)');
      } catch (walErr) {
        log.warn('[Restore] Pre-restore wal_checkpoint error:', walErr);
      }
    }

    // 3. Remove existing WAL and SHM files to prevent state corruption
    const walPath = `${currentDbPath}-wal`;
    const shmPath = `${currentDbPath}-shm`;
    if (fs.existsSync(walPath)) {
      try { fs.unlinkSync(walPath); } catch (_) {}
    }
    if (fs.existsSync(shmPath)) {
      try { fs.unlinkSync(shmPath); } catch (_) {}
    }

    // 4. Overwrite active database file with backup
    fs.copyFileSync(backupFilePath, currentDbPath);

    // 5. Verify integrity of restored database
    if (dbInstance) {
      try {
        dbInstance.pragma('journal_mode = WAL');
        dbInstance.pragma('foreign_keys = ON');
        const check = dbInstance.prepare('PRAGMA integrity_check').get() as any;
        if (check?.integrity_check !== 'ok') {
          log.error('[Restore] Restored database integrity check failed:', check);
          // Rollback if possible
          if (safetyPath && fs.existsSync(safetyPath)) {
            fs.copyFileSync(safetyPath, currentDbPath);
          }
          return { success: false, error: `Integrity check failed: ${JSON.stringify(check)}` };
        }
      } catch (verifyErr: any) {
        log.error('[Restore] Integrity verification failed:', verifyErr);
      }
    }

    log.info(`[Restore] Successfully restored database from: ${backupFilePath}`);
    return { success: true, safetyCopyPath: safetyPath };
  } catch (err: any) {
    log.error('[Restore] Database restore failed:', err);
    return { success: false, error: err?.message || 'Database restore failed' };
  }
}

/**
 * Creates a complete ZIP package containing the SQLite database AND user files (CNIC scans, logos, images).
 * Uses Windows built-in tar or PowerShell Compress-Archive.
 */
export async function exportFullBackupZip(
  currentDbPath: string,
  destinationZipPath: string,
  dbInstance?: SqlDatabase
): Promise<{ success: boolean; zipPath?: string; error?: string }> {
  try {
    // Checkpoint WAL first
    if (dbInstance) {
      try {
        dbInstance.pragma('wal_checkpoint(TRUNCATE)');
      } catch (_) {}
    }

    const filesDir = getUserFilesDirectory();
    const tempDir = path.join(getBackupsDirectory(), `temp_zip_${Date.now()}`);
    fs.mkdirSync(tempDir, { recursive: true });

    // Copy DB and manifest
    const stagedDb = path.join(tempDir, 'pos_database.sqlite');
    fs.copyFileSync(currentDbPath, stagedDb);

    // Copy files folder if exists
    const stagedFiles = path.join(tempDir, 'files');
    if (fs.existsSync(filesDir)) {
      fs.cpSync(filesDir, stagedFiles, { recursive: true });
    }

    // Write metadata manifest
    const manifest = {
      appName: 'Zia Store Malakand POS & Mini-ERP',
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      dbSize: fs.statSync(stagedDb).size,
      hasFiles: fs.existsSync(stagedFiles),
    };
    fs.writeFileSync(path.join(tempDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

    // Try Windows tar -a -c -f <zip> *
    try {
      await execFileAsync('tar', ['-a', '-c', '-f', destinationZipPath, '-C', tempDir, '.']);
    } catch {
      // Fallback: PowerShell Compress-Archive
      const psCommand = `Compress-Archive -Path '${tempDir}\\*' -DestinationPath '${destinationZipPath}' -Force`;
      await execFileAsync('powershell', ['-NoProfile', '-Command', psCommand]);
    }

    // Clean up staging folder
    fs.rmSync(tempDir, { recursive: true, force: true });

    log.info(`[Backup] Exported full ZIP archive to ${destinationZipPath}`);
    return { success: true, zipPath: destinationZipPath };
  } catch (err: any) {
    log.error('[Backup] Full ZIP export failed:', err);
    return { success: false, error: err?.message || 'Full ZIP export failed' };
  }
}

/**
 * Gathers complete database performance, sizing, and health metrics.
 */
export function getDatabaseDiagnostics(
  dbFilePath: string,
  dbInstance: SqlDatabase
): DatabaseDiagnostics {
  let dbSizeBytes = 0;
  let walSizeBytes = 0;

  try {
    if (fs.existsSync(dbFilePath)) {
      dbSizeBytes = fs.statSync(dbFilePath).size;
    }
    const walPath = `${dbFilePath}-wal`;
    if (fs.existsSync(walPath)) {
      walSizeBytes = fs.statSync(walPath).size;
    }
  } catch (_) {}

  // PRAGMA diagnostics
  let pageSizeBytes = 4096;
  let pageCount = 0;
  let integrityStatus = 'ok';

  try {
    const ps = dbInstance.prepare('PRAGMA page_size').get() as any;
    if (ps?.page_size) pageSizeBytes = Number(ps.page_size);

    const pc = dbInstance.prepare('PRAGMA page_count').get() as any;
    if (pc?.page_count) pageCount = Number(pc.page_count);

    const ic = dbInstance.prepare('PRAGMA integrity_check').get() as any;
    if (ic?.integrity_check) integrityStatus = ic.integrity_check;
  } catch (prErr: any) {
    integrityStatus = `Error: ${prErr.message}`;
  }

  // Count core entities
  const tables = ['products', 'categories', 'customers', 'invoices', 'invoice_items', 'stock_movements', 'suppliers', 'cash_book', 'audit_log'];
  const tableCounts: Record<string, number> = {};

  for (const t of tables) {
    try {
      const res = dbInstance.prepare(`SELECT COUNT(*) as c FROM ${t}`).get() as any;
      tableCounts[t] = res?.c || 0;
    } catch {
      tableCounts[t] = 0;
    }
  }

  // Backup log info
  let lastBackupAt: string | undefined;
  let totalBackupsCount = 0;
  try {
    const bLog = dbInstance.prepare('SELECT created_at FROM backups_log ORDER BY created_at DESC LIMIT 1').get() as any;
    if (bLog?.created_at) lastBackupAt = bLog.created_at;

    const bCount = dbInstance.prepare('SELECT COUNT(*) as c FROM backups_log').get() as any;
    if (bCount?.c) totalBackupsCount = bCount.c;
  } catch (_) {}

  return {
    dbSizeBytes,
    walSizeBytes,
    pageSizeBytes,
    pageCount,
    integrityStatus,
    tableCounts,
    lastBackupAt,
    totalBackupsCount,
  };
}

/**
 * Reclaims deleted pages, compacts SQLite file, and resets freelist.
 */
export function vacuumDatabase(dbInstance: SqlDatabase): { success: boolean; error?: string } {
  try {
    dbInstance.exec('VACUUM');
    log.info('[DB] VACUUM completed successfully.');
    return { success: true };
  } catch (err: any) {
    log.error('[DB] VACUUM failed:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Rebuilds all database indexes (including FTS5 search tables).
 */
export function reindexDatabase(dbInstance: SqlDatabase): { success: boolean; error?: string } {
  try {
    dbInstance.exec('REINDEX');
    log.info('[DB] REINDEX completed successfully.');
    return { success: true };
  } catch (err: any) {
    log.error('[DB] REINDEX failed:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Prunes older backups to maintain clean disk space.
 */
function pruneOldBackups(backupsDir: string, maxFiles: number) {
  try {
    const files = fs.readdirSync(backupsDir)
      .filter(f => f.startsWith('pos_backup_') && f.endsWith('.sqlite'))
      .map(f => ({ name: f, path: path.join(backupsDir, f), time: fs.statSync(path.join(backupsDir, f)).mtimeMs }))
      .sort((a, b) => b.time - a.time);

    if (files.length > maxFiles) {
      for (const oldFile of files.slice(maxFiles)) {
        try {
          fs.unlinkSync(oldFile.path);
          log.info(`[Backup] Pruned old backup: ${oldFile.name}`);
        } catch (_) {}
      }
    }
  } catch (_) {}
}
