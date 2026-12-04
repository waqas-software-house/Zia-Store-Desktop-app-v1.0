// electron/devices/deviceManager.ts - Phone scanner device pairing & local HTTP + WebSocket server
import http from 'http';
import log from 'electron-log';
import type { SqlDatabase } from '../db/database';
import { WebSocketServer, WebSocket } from 'ws';
import { getMobileScannerHtml } from './mobileScannerHtml';
import { getNetworkInfo, type NetworkInterfaceInfo } from './networkHelper';

export interface PairedDevice {
  id: string;
  name: string;
  tokenHash: string;
  ipAddress?: string;
  lastSeen?: string;
  revoked: boolean;
}

export class DeviceManager {
  private httpServer: http.Server | null = null;
  private wss: WebSocketServer | null = null;
  private onScanCallback?: (barcode: string, deviceId: string) => void;
  private connectedSockets = new Set<WebSocket>();
  private activePort = 8765;

  private db?: SqlDatabase;

  constructor(db?: SqlDatabase) {
    this.db = db;
    if (this.db) {
      try {
        this.db.prepare(`
          CREATE TABLE IF NOT EXISTS devices (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            token_hash TEXT NOT NULL,
            ip_address TEXT,
            last_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            revoked INTEGER DEFAULT 0
          )
        `).run();
      } catch (err: any) {
        log.warn('[DeviceManager] Error ensuring devices table:', err?.message);
      }
    }
  }

  public getDevices(): PairedDevice[] {
    if (!this.db) return [];
    try {
      const rows = this.db.prepare('SELECT * FROM devices ORDER BY created_at DESC').all() as any[];
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        tokenHash: r.token_hash,
        ipAddress: r.ip_address,
        lastSeen: r.last_seen,
        revoked: Boolean(r.revoked),
      }));
    } catch (err: any) {
      log.warn('[DeviceManager] Error reading devices:', err?.message);
      return [];
    }
  }

  public registerDevice(id: string, name: string, tokenHash: string, ipAddress?: string) {
    if (!this.db) return { changes: 1 };
    try {
      const stmt = this.db.prepare(`
        INSERT INTO devices (id, name, token_hash, ip_address, last_seen, revoked)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, 0)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          token_hash = excluded.token_hash,
          ip_address = excluded.ip_address,
          last_seen = CURRENT_TIMESTAMP,
          revoked = 0
      `);
      return stmt.run(id, name, tokenHash, ipAddress || null);
    } catch (err: any) {
      log.warn('[DeviceManager] Error registering device:', err?.message);
      return { changes: 0 };
    }
  }

  public revokeDevice(id: string) {
    if (!this.db) return { changes: 1 };
    try {
      return this.db.prepare('UPDATE devices SET revoked = 1 WHERE id = ?').run(id);
    } catch (err: any) {
      log.warn('[DeviceManager] Error revoking device:', err?.message);
      return { changes: 0 };
    }
  }

  public onScan(callback: (barcode: string, deviceId: string) => void) {
    this.onScanCallback = callback;
  }

  public triggerScan(barcode: string, deviceId = 'desktop-test') {
    if (this.onScanCallback) {
      this.onScanCallback(barcode, deviceId);
    }
    this.broadcast({
      type: 'scan',
      barcode,
      deviceId,
      time: new Date().toLocaleTimeString(),
    });
  }

  public getConnectedCount(): number {
    return this.connectedSockets.size;
  }

  public getNetworkInterfaces(): { primaryIp: string; allIps: NetworkInterfaceInfo[] } {
    return getNetworkInfo();
  }

  public startScannerServer(port = 8765): number {
    if (this.httpServer && this.wss) {
      return this.activePort;
    }

    try {
      this.activePort = port;
      const network = getNetworkInfo();

      // Create HTTP Server to serve mobile scanner web-app and REST endpoints
      this.httpServer = http.createServer((req, res) => {
        // Handle CORS
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        const url = req.url || '/';

        // 1. Mobile Scanner Web App UI
        if (url === '/' || url === '/scanner' || url.startsWith('/scanner?')) {
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache',
          });
          res.end(getMobileScannerHtml(network.primaryIp, this.activePort));
          return;
        }

        // 2. Health & Status endpoint
        if (url === '/api/status') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              running: true,
              port: this.activePort,
              localIp: network.primaryIp,
              connectedCount: this.connectedSockets.size,
              allIps: network.allIps,
              devices: this.getDevices(),
            })
          );
          return;
        }

        // 3. HTTP Scan Ingestion fallback (if WebSocket is blocked on phone network)
        if (url === '/api/scan' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const data = JSON.parse(body);
              const barcode = (data.barcode || '').trim();
              const deviceId = data.deviceId || 'mobile-http';

              if (barcode && this.onScanCallback) {
                this.onScanCallback(barcode, deviceId);
                this.broadcast({ type: 'scan', barcode, deviceId });
              }

              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: true, barcode }));
            } catch {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ ok: false, error: 'Invalid JSON' }));
            }
          });
          return;
        }

        // 404 for other routes
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found. Open /scanner to access the mobile scanner.');
      });

      // Attach WebSocketServer to the exact same HTTP server
      this.wss = new WebSocketServer({ server: this.httpServer });

      this.wss.on('error', (err: any) => {
        log.warn('[DeviceManager] WebSocketServer error:', err?.message);
      });

      this.wss.on('connection', (ws: WebSocket, req) => {
        const clientIp = req.socket.remoteAddress || 'unknown';
        this.connectedSockets.add(ws);
        log.info(`[DeviceManager] Mobile client connected from ${clientIp}. Total connected: ${this.connectedSockets.size}`);

        ws.on('message', (message: string) => {
          try {
            const data = JSON.parse(message.toString());

            // Registration / Handshake from mobile
            if (data.type === 'register' && data.name) {
              const deviceId = `phone_${data.name.replace(/\\s+/g, '_').toLowerCase()}`;
              this.registerDevice(deviceId, data.name, 'ws-token', clientIp);
              ws.send(JSON.stringify({ type: 'registered', ok: true, deviceId }));
              return;
            }

            // Barcode scan from mobile
            if (data.type === 'scan' && data.barcode) {
              const barcode = data.barcode.trim();
              const deviceId = data.deviceId || clientIp;

              // Update last seen in DB
              const cleanId = `phone_${deviceId.replace(/\\s+/g, '_').toLowerCase()}`;
              this.registerDevice(cleanId, deviceId, 'ws-token', clientIp);

              // Notify desktop listeners (Electron / POS)
              if (this.onScanCallback) {
                this.onScanCallback(barcode, deviceId);
              }

              // Send ack back to phone
              ws.send(JSON.stringify({ type: 'scan_ack', barcode }));

              // Broadcast to other desktop/browser clients
              this.broadcast({ type: 'scan', barcode, deviceId }, ws);
              return;
            }
          } catch {
            // Raw text fallback
            const barcode = message.toString().trim();
            if (this.onScanCallback && barcode) {
              this.onScanCallback(barcode, 'phone-scanner');
              this.broadcast({ type: 'scan', barcode, deviceId: 'phone-scanner' }, ws);
            }
          }
        });

        ws.on('close', () => {
          this.connectedSockets.delete(ws);
          log.info(`[DeviceManager] Client disconnected. Total connected: ${this.connectedSockets.size}`);
        });

        ws.on('error', (err) => {
          log.warn('[DeviceManager] WebSocket client error:', err.message);
          this.connectedSockets.delete(ws);
        });
      });

      this.httpServer.on('error', (err: any) => {
        if (err.code === 'EADDRINUSE') {
          log.info(`[DeviceManager] Port ${this.activePort} is already in use by another instance or dev server.`);
        } else {
          log.warn('[DeviceManager] HTTP server error:', err?.message);
        }
      });

      this.httpServer.listen(this.activePort, '0.0.0.0', () => {
        log.info(`[DeviceManager] Scanner HTTP & WebSocket server online at http://${network.primaryIp}:${this.activePort}/scanner`);
      });

      return this.activePort;
    } catch (err: any) {
      log.warn('[DeviceManager] Could not start Scanner server:', err?.message);
      return 0;
    }
  }

  public broadcast(payload: any, exceptWs?: WebSocket) {
    const json = JSON.stringify(payload);
    for (const client of this.connectedSockets) {
      if (client !== exceptWs && client.readyState === WebSocket.OPEN) {
        try {
          client.send(json);
        } catch {}
      }
    }
  }

  public stopScannerServer() {
    if (this.wss) {
      this.wss.close();
      this.wss = null;
    }
    if (this.httpServer) {
      this.httpServer.close();
      this.httpServer = null;
    }
    this.connectedSockets.clear();
  }
}

export function createDeviceManager(db?: SqlDatabase) {
  return new DeviceManager(db);
}
