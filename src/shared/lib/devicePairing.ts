// src/shared/lib/devicePairing.ts — Android Phone Barcode Scanner Pairing & Permissions
export interface PairedDevice {
  id: string;
  name: string;
  token: string;
  ipAddress: string;
  lastSeen: string;
  isOnline: boolean;
  permissions: {
    scanToInvoice: boolean;
    scanToStockTake: boolean;
    productLookup: boolean;
  };
}

export interface PairingSession {
  token: string;
  qrPayload: string;
  serverUrl: string;
  expiresAt: number;
}

/**
 * Generates a one-time pairing session and QR code URL for Android phones.
 */
export function generatePairingSession(localIp = '192.168.1.105', port = 8080): PairingSession {
  const token = `PAIR-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`.toUpperCase();
  const serverUrl = `http://${localIp}:${port}/scan?token=${token}`;

  return {
    token,
    qrPayload: serverUrl,
    serverUrl,
    expiresAt: Date.now() + 15 * 60 * 1000, // 15 mins
  };
}

/** Default mock paired devices */
export const INITIAL_PAIRED_DEVICES: PairedDevice[] = [
  {
    id: 'dev-1',
    name: "Cashier 1's Samsung Galaxy A32",
    token: 'TOK-SAMS-9481',
    ipAddress: '192.168.1.142',
    lastSeen: 'Just now',
    isOnline: true,
    permissions: {
      scanToInvoice: true,
      scanToStockTake: true,
      productLookup: true,
    },
  },
  {
    id: 'dev-2',
    name: "Warehouse Manager's Redmi Note 11",
    token: 'TOK-REDM-2041',
    ipAddress: '192.168.1.155',
    lastSeen: '5 mins ago',
    isOnline: true,
    permissions: {
      scanToInvoice: false,
      scanToStockTake: true,
      productLookup: true,
    },
  },
];
