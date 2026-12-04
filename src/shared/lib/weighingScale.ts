// src/shared/lib/weighingScale.ts — Digital Weighing Scale RS-232 / USB / Bluetooth Web Serial Driver & Parser

export interface ScaleReading {
  weightKg: number;
  unit: 'kg' | 'g';
  stable: boolean;
  raw: string;
  timestamp: number;
}

export interface SerialScaleConfig {
  baudRate: 2400 | 4800 | 9600 | 19200;
  dataBits?: 7 | 8;
  stopBits?: 1 | 2;
  parity?: 'none' | 'even' | 'odd';
}

/**
 * Parses common RS-232 / USB-Serial digital weighing scale ASCII frames:
 * - CAS / Toledo:  "ST,GS,+001.450kg", "US,NT,+  2.350 kg", "ST,NT,  0.500kg"
 * - Gram frames:   "ST,GS,+00500g", "WN00750g"
 * - Simple frames: "1.250 kg", "+0.850", "0.000"
 */
export function parseScaleFrame(rawLine: string): ScaleReading | null {
  const cleaned = rawLine.replace(/[\r\n\0]/g, '').trim();
  if (!cleaned) return null;

  const upper = cleaned.toUpperCase();
  const isUnstable =
    upper.startsWith('US') || upper.includes('UNSTABLE') || upper.includes('MOTION');
  const isStable = !isUnstable;

  // Match optional sign + numeric value + optional unit (kg / g)
  const match = cleaned.match(/([+-]?\s*\d+(?:\.\d+)?)\s*(kg|g|gm|grams?)?/i);
  if (!match) return null;

  const numericStr = match[1].replace(/\s+/g, '');
  const value = parseFloat(numericStr);
  if (isNaN(value) || value < 0) return null;

  const rawUnit = (match[2] || '').toLowerCase();
  const isGrams = rawUnit === 'g' || rawUnit === 'gm' || rawUnit.startsWith('gram');
  const weightKg = isGrams ? Number((value / 1000).toFixed(4)) : Number(value.toFixed(4));

  return {
    weightKg,
    unit: isGrams ? 'g' : 'kg',
    stable: isStable,
    raw: cleaned,
    timestamp: Date.now(),
  };
}

/**
 * Calculates integer minor-unit (paisa) line total for a weighted product.
 */
export function calculateWeightedPriceMinor(weightKg: number, ratePerKgMinor: number): number {
  if (!weightKg || weightKg <= 0 || !ratePerKgMinor || ratePerKgMinor <= 0) return 0;
  return Math.round(weightKg * ratePerKgMinor);
}

/**
 * Check if Chromium Web Serial API is available in this Electron renderer.
 */
export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

export interface ScaleConnectionHandle {
  disconnect: () => Promise<void>;
}

/**
 * Connects to an RS-232 / USB-to-Serial / Bluetooth SPP weighing scale via Web Serial API.
 */
export async function connectSerialScale(
  config: SerialScaleConfig,
  onReading: (reading: ScaleReading) => void,
  onError?: (err: Error) => void
): Promise<ScaleConnectionHandle> {
  if (!isWebSerialSupported()) {
    throw new Error('Web Serial API is not available in this environment.');
  }

  const serial = (navigator as any).serial;
  const port = await serial.requestPort();
  await port.open({
    baudRate: config.baudRate || 9600,
    dataBits: config.dataBits || 8,
    stopBits: config.stopBits || 1,
    parity: config.parity || 'none',
  });

  let closed = false;
  const decoder = new TextDecoderStream();
  const readableStreamClosed = port.readable.pipeTo(decoder.writable).catch(() => {});
  const reader = decoder.readable.getReader();

  let buffer = '';

  const readLoop = async () => {
    try {
      while (!closed) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          buffer += value;
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || '';
          for (const line of lines) {
            const parsed = parseScaleFrame(line);
            if (parsed) onReading(parsed);
          }
        }
      }
    } catch (err: any) {
      if (!closed && onError) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  readLoop();

  return {
    disconnect: async () => {
      closed = true;
      try {
        await reader.cancel();
      } catch {}
      try {
        await readableStreamClosed;
      } catch {}
      try {
        await port.close();
      } catch {}
    },
  };
}
