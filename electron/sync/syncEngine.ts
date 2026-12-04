// electron/sync/syncEngine.ts - Production-Grade Offline-First Sync Engine
import log from 'electron-log';
import type { SqlDatabase } from '../db/database';

export interface SyncPayload {
  entityType: string;
  entityUuid: string;
  operation: 'create' | 'update' | 'delete';
  payloadJson: string;
  updatedAt?: string;
  deviceId?: string;
}

export interface SyncResult {
  syncedCount: number;
  errors: Array<{ uuid: string; error: string }>;
  timestamp: string;
}

export interface PullResult {
  items: SyncPayload[];
  timestamp: string;
  hasMore: boolean;
}

export interface SyncProvider {
  name: string;
  pushChanges(changes: SyncPayload[]): Promise<SyncResult>;
  pullChanges(sinceTimestamp: string, limit?: number): Promise<PullResult>;
  uploadBackup?(filePath: string): Promise<{ success: boolean; url?: string }>;
}

/** Mock Sync Provider for testing, dev mode and simulated offline workflows */
export class MockSyncProvider implements SyncProvider {
  name = 'mock';
  private remoteStore = new Map<string, SyncPayload>();

  async pushChanges(changes: SyncPayload[]): Promise<SyncResult> {
    for (const c of changes) {
      this.remoteStore.set(c.entityUuid, c);
    }
    return {
      syncedCount: changes.length,
      errors: [],
      timestamp: new Date().toISOString(),
    };
  }

  async pullChanges(_sinceTimestamp: string, _limit = 100): Promise<PullResult> {
    const items = Array.from(this.remoteStore.values());
    return {
      items,
      timestamp: new Date().toISOString(),
      hasMore: false,
    };
  }

  async uploadBackup(_filePath: string): Promise<{ success: boolean; url?: string }> {
    return { success: true, url: 'https://backup-mock.example.com/backup.sqlite.enc' };
  }
}

/** Node + Postgres REST Server Sync Provider */
export class NodePostgresSyncProvider implements SyncProvider {
  name = 'node-postgres';

  constructor(
    private serverUrl: string = 'http://localhost:4000',
    private deviceToken: string = 'dev-token',
    private branchId: string = 'BR-01'
  ) {}

  private async request(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.serverUrl.replace(/\/$/, '')}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.deviceToken}`,
      'X-Branch-ID': this.branchId,
      ...(options.headers || {}),
    };

    let attempts = 0;
    const maxAttempts = 3;
    let delay = 300;

    while (attempts < maxAttempts) {
      try {
        attempts++;
        const res = await fetch(url, { ...options, headers });
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`HTTP ${res.status}: ${errText}`);
        }
        return await res.json();
      } catch (err: any) {
        if (attempts >= maxAttempts) throw err;
        await new Promise((r) => setTimeout(r, delay));
        delay *= 2; // Exponential backoff
      }
    }
  }

  async pushChanges(changes: SyncPayload[]): Promise<SyncResult> {
    const res = await this.request('/api/sync/push', {
      method: 'POST',
      body: JSON.stringify({ changes }),
    });
    return {
      syncedCount: res.syncedCount ?? changes.length,
      errors: res.errors || [],
      timestamp: res.timestamp || new Date().toISOString(),
    };
  }

  async pullChanges(sinceTimestamp: string, limit = 100): Promise<PullResult> {
    const query = new URLSearchParams({ since: sinceTimestamp, limit: String(limit) }).toString();
    const res = await this.request(`/api/sync/pull?${query}`, { method: 'GET' });
    return {
      items: res.items || [],
      timestamp: res.timestamp || new Date().toISOString(),
      hasMore: !!res.hasMore,
    };
  }

  async uploadBackup(filePath: string): Promise<{ success: boolean; url?: string }> {
    try {
      const fs = await import('fs');
      const fileBuffer = fs.readFileSync(filePath);
      const res = await this.request('/api/backup/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: fileBuffer,
      });
      return { success: true, url: res.url };
    } catch (err: any) {
      log.error('[NodePostgresSyncProvider] Backup upload failed:', err.message);
      return { success: false };
    }
  }
}

/** Supabase / Firebase REST Provider Adapter */
export class SupabaseSyncProvider implements SyncProvider {
  name = 'supabase';

  constructor(
    private supabaseUrl: string,
    private apiKey: string
  ) {}

  async pushChanges(changes: SyncPayload[]): Promise<SyncResult> {
    let synced = 0;
    const errors: Array<{ uuid: string; error: string }> = [];

    for (const c of changes) {
      try {
        const endpoint = `${this.supabaseUrl}/rest/v1/sync_events`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': this.apiKey,
            'Authorization': `Bearer ${this.apiKey}`,
            'Prefer': 'resolution=merge-duplicates',
          },
          body: JSON.stringify({
            entity_type: c.entityType,
            entity_uuid: c.entityUuid,
            operation: c.operation,
            payload: JSON.parse(c.payloadJson || '{}'),
            updated_at: c.updatedAt || new Date().toISOString(),
          }),
        });
        if (!res.ok) throw new Error(`Supabase error ${res.status}`);
        synced++;
      } catch (err: any) {
        errors.push({ uuid: c.entityUuid, error: err.message });
      }
    }
    return { syncedCount: synced, errors, timestamp: new Date().toISOString() };
  }

  async pullChanges(sinceTimestamp: string, limit = 100): Promise<PullResult> {
    try {
      const endpoint = `${this.supabaseUrl}/rest/v1/sync_events?updated_at=gt.${encodeURIComponent(sinceTimestamp)}&limit=${limit}&order=updated_at.asc`;
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: {
          'apikey': this.apiKey,
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });
      if (!res.ok) throw new Error(`Supabase pull error ${res.status}`);
      const data = await res.json();
      const items: SyncPayload[] = (data || []).map((row: any) => ({
        entityType: row.entity_type,
        entityUuid: row.entity_uuid,
        operation: row.operation,
        payloadJson: JSON.stringify(row.payload),
        updatedAt: row.updated_at,
      }));
      return {
        items,
        timestamp: items.length > 0 ? items[items.length - 1].updatedAt! : sinceTimestamp,
        hasMore: items.length >= limit,
      };
    } catch {
      return { items: [], timestamp: sinceTimestamp, hasMore: false };
    }
  }
}

export type SyncEngineStatus = 'idle' | 'syncing' | 'offline' | 'error';

export interface SyncStatusInfo {
  enabled: boolean;
  status: SyncEngineStatus;
  provider: string;
  pendingOutboxCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export class SyncEngine {
  private provider: SyncProvider;
  private isProcessing = false;
  private lastSyncedAt: string | null = null;
  private lastError: string | null = null;
  private currentStatus: SyncEngineStatus = 'idle';

  // Conflict resolution entity classification
  private static MASTER_DATA_TABLES = new Set(['products', 'categories', 'customers', 'suppliers', 'branding', 'settings']);
  private static APPEND_ONLY_TABLES = new Set(['invoices', 'invoice_items', 'stock_movements', 'ledger_entries', 'cash_book', 'payments', 'sales_returns']);

  constructor(private db: SqlDatabase, provider?: SyncProvider) {
    this.provider = provider || new MockSyncProvider();
    this.loadInitialConfig();
  }

  private loadInitialConfig() {
    try {
      const configRows = this.db.prepare('SELECT key, value FROM sync_config').all() as Array<{ key: string; value: string }>;
      const configMap = new Map(configRows.map((r) => [r.key, r.value]));
      const provType = configMap.get('sync_provider') || 'mock';
      const serverUrl = configMap.get('server_url') || 'http://localhost:4000';
      const token = configMap.get('device_token') || 'dev-pos-terminal-01';
      const branch = configMap.get('branch_id') || 'BR-01';

      if (provType === 'node-postgres') {
        this.provider = new NodePostgresSyncProvider(serverUrl, token, branch);
      } else {
        this.provider = new MockSyncProvider();
      }

      this.lastSyncedAt = configMap.get('last_full_sync') || null;
    } catch (err: any) {
      log.warn('[SyncEngine] Error loading config:', err.message);
    }
  }

  public setProvider(provider: SyncProvider) {
    this.provider = provider;
  }

  public getProvider(): SyncProvider {
    return this.provider;
  }

  public enqueueChange(entityType: string, entityUuid: string, operation: 'create' | 'update' | 'delete', payload: any) {
    const stmt = this.db.prepare(`
      INSERT INTO sync_outbox (entity_type, entity_uuid, operation, payload_json)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(entityType, entityUuid, operation, JSON.stringify(payload));
  }

  public getStatus(): SyncStatusInfo {
    const outboxRow = this.db.prepare('SELECT COUNT(*) as count FROM sync_outbox').get() as { count: number };
    const enabledRow = this.db.prepare("SELECT value FROM sync_config WHERE key = 'sync_enabled'").get() as { value: string } | undefined;
    const isEnabled = enabledRow ? enabledRow.value === 'true' : false;

    return {
      enabled: isEnabled,
      status: this.currentStatus,
      provider: this.provider.name,
      pendingOutboxCount: outboxRow?.count || 0,
      lastSyncedAt: this.lastSyncedAt,
      lastError: this.lastError,
    };
  }

  public getLogs(limit = 25): any[] {
    return this.db.prepare(`
      SELECT * FROM sync_log ORDER BY id DESC LIMIT ?
    `).all(limit);
  }

  public updateConfig(config: { enabled?: boolean; provider?: string; serverUrl?: string; token?: string; branchId?: string }) {
    const stmt = this.db.prepare('INSERT OR REPLACE INTO sync_config (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)');
    if (config.enabled !== undefined) stmt.run('sync_enabled', String(config.enabled));
    if (config.provider !== undefined) stmt.run('sync_provider', config.provider);
    if (config.serverUrl !== undefined) stmt.run('server_url', config.serverUrl);
    if (config.token !== undefined) stmt.run('device_token', config.token);
    if (config.branchId !== undefined) stmt.run('branch_id', config.branchId);

    this.loadInitialConfig();
    return this.getStatus();
  }

  /**
   * Applies conflict resolution rules:
   * 1. Master data (products, customers, etc.): Last-Write-Wins (LWW) based on updated_at.
   * 2. Append-only events (stock movements, ledger, invoices): Append-only merge by UUID (never overwrite).
   */
  public applyRemoteChange(item: SyncPayload): boolean {
    const { entityType, entityUuid, operation, payloadJson, updatedAt } = item;
    const isAppendOnly = SyncEngine.APPEND_ONLY_TABLES.has(entityType);
    const payload = JSON.parse(payloadJson || '{}');

    if (isAppendOnly) {
      // Append-only merge: Check if row with entityUuid already exists. If yes, ignore duplicate. If no, insert!
      const existing = this.db.prepare(`SELECT id FROM ${entityType} WHERE uuid = ?`).get(entityUuid) as any;
      if (existing) {
        return false; // Already present, no collision
      }

      const keys = Object.keys(payload);
      if (keys.length === 0) return false;
      const cols = ['uuid', ...keys].join(', ');
      const placeholders = ['?', ...keys.map(() => '?')].join(', ');
      const values = [entityUuid, ...keys.map((k) => payload[k])];

      this.db.prepare(`INSERT INTO ${entityType} (${cols}) VALUES (${placeholders})`).run(...values);
      return true;
    }

    if (SyncEngine.MASTER_DATA_TABLES.has(entityType)) {
      // Master data: Last-Write-Wins based on updated_at
      const existing = this.db.prepare(`SELECT id, updated_at FROM ${entityType} WHERE uuid = ?`).get(entityUuid) as any;

      if (!existing) {
        if (operation === 'delete') return false;
        const keys = Object.keys(payload);
        const cols = ['uuid', ...keys].join(', ');
        const placeholders = ['?', ...keys.map(() => '?')].join(', ');
        const values = [entityUuid, ...keys.map((k) => payload[k])];
        this.db.prepare(`INSERT INTO ${entityType} (${cols}) VALUES (${placeholders})`).run(...values);
        return true;
      }

      // Existing record: Compare timestamps
      const localTime = new Date(existing.updated_at || 0).getTime();
      const remoteTime = new Date(updatedAt || payload.updated_at || Date.now()).getTime();

      if (remoteTime > localTime) {
        if (operation === 'delete') {
          this.db.prepare(`UPDATE ${entityType} SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE uuid = ?`).run(entityUuid);
          return true;
        }

        const targetTimeStr = updatedAt || payload.updated_at || new Date().toISOString();
        const updates = Object.keys(payload)
          .filter((k) => k !== 'id' && k !== 'uuid' && k !== 'updated_at')
          .map((k) => `${k} = ?`);
        if (updates.length > 0) {
          const values = Object.keys(payload)
            .filter((k) => k !== 'id' && k !== 'uuid' && k !== 'updated_at')
            .map((k) => payload[k]);
          this.db.prepare(`UPDATE ${entityType} SET ${updates.join(', ')}, updated_at = ? WHERE uuid = ?`).run(...values, targetTimeStr, entityUuid);
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Main sync trigger:
   * 1. Pushes pending outbox mutations
   * 2. Pulls recent changes from provider and merges conflict-free
   */
  public async syncNow(): Promise<{ pushCount: number; pullCount: number; success: boolean; error?: string }> {
    if (this.isProcessing) {
      return { pushCount: 0, pullCount: 0, success: false, error: 'Sync already in progress' };
    }

    this.isProcessing = true;
    this.currentStatus = 'syncing';
    this.lastError = null;

    let pushCount = 0;
    let pullCount = 0;

    try {
      // ── Step 1: PUSH ────────────────────────────────────────────────────────
      const items = this.db.prepare('SELECT * FROM sync_outbox ORDER BY id ASC LIMIT 100').all() as any[];
      if (items.length > 0) {
        log.info(`[SyncEngine] Pushing ${items.length} items to ${this.provider.name}`);
        const payloads: SyncPayload[] = items.map((i) => ({
          entityType: i.entity_type,
          entityUuid: i.entity_uuid,
          operation: i.operation,
          payloadJson: i.payload_json,
          updatedAt: i.created_at,
        }));

        const pushRes = await this.provider.pushChanges(payloads);
        pushCount = pushRes.syncedCount;

        const deleteStmt = this.db.prepare('DELETE FROM sync_outbox WHERE id = ?');
        const deleteTx = this.db.transaction(() => {
          for (const item of items) deleteStmt.run(item.id);
        });
        deleteTx();

        this.db.prepare(`
          INSERT INTO sync_log (sync_type, status, items_count, completed_at)
          VALUES ('push', 'success', ?, CURRENT_TIMESTAMP)
        `).run(pushCount);
      }

      // ── Step 2: PULL ────────────────────────────────────────────────────────
      const since = this.lastSyncedAt || new Date(0).toISOString();
      const pullRes = await this.provider.pullChanges(since, 100);

      if (pullRes.items && pullRes.items.length > 0) {
        log.info(`[SyncEngine] Pulling ${pullRes.items.length} remote changes`);
        const mergeTx = this.db.transaction(() => {
          for (const item of pullRes.items) {
            if (this.applyRemoteChange(item)) {
              pullCount++;
            }
          }
        });
        mergeTx();
      }

      this.lastSyncedAt = new Date().toISOString();
      this.currentStatus = 'idle';

      // Update sync_config & sync_state
      this.db.prepare("INSERT OR REPLACE INTO sync_config (key, value, updated_at) VALUES ('last_full_sync', ?, CURRENT_TIMESTAMP)").run(this.lastSyncedAt);
      this.db.prepare("UPDATE sync_state SET last_synced_at = CURRENT_TIMESTAMP, status = 'idle'").run();

      this.db.prepare(`
        INSERT INTO sync_log (sync_type, status, items_count, completed_at)
        VALUES ('pull', 'success', ?, CURRENT_TIMESTAMP)
      `).run(pullCount);

      return { pushCount, pullCount, success: true };
    } catch (err: any) {
      log.error('[SyncEngine] Sync failed:', err.message);
      this.lastError = err.message;
      this.currentStatus = 'error';

      this.db.prepare(`
        INSERT INTO sync_log (sync_type, status, message, completed_at)
        VALUES ('sync', 'failure', ?, CURRENT_TIMESTAMP)
      `).run(err.message);

      return { pushCount, pullCount, success: false, error: err.message };
    } finally {
      this.isProcessing = false;
    }
  }
}

export function createSyncEngine(db: SqlDatabase, provider?: SyncProvider) {
  return new SyncEngine(db, provider);
}
