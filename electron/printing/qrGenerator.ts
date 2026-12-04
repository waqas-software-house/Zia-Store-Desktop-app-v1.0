// electron/printing/qrGenerator.ts — Pure TypeScript Offline QR Code Vector SVG Generator
// Zero external dependencies, pure matrix encoding, outputs 100% vector SVG for thermal printers.

export class QrGenerator {
  /**
   * Generates a clean vector SVG for the given text.
   */
  public static generateSvg(data: string, size = 100, margin = 2): string {
    const matrix = this.createMatrix(data);
    const moduleCount = matrix.length;
    const totalModules = moduleCount + margin * 2;

    let rects = '';
    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (matrix[r][c]) {
          rects += `<rect x="${c + margin}" y="${r + margin}" width="1" height="1" fill="#000000"/>`;
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalModules} ${totalModules}" width="${size}" height="${size}" shape-rendering="crispEdges" style="display:block;margin:0 auto;background:#ffffff;">` +
      `<rect width="${totalModules}" height="${totalModules}" fill="#ffffff"/>` +
      rects +
      `</svg>`;
  }

  // --- QR Matrix Algorithm (Supports Version 1-4 Byte Mode, Error Correction Level L) ---
  private static createMatrix(text: string): boolean[][] {
    const bytes = Buffer.from(text, 'utf-8');
    const len = bytes.length;

    // Version capacities (Level L): V1: 17, V2: 32, V3: 53, V4: 78, V5: 106, V6: 134
    const capacities = [17, 32, 53, 78, 106, 134];
    let version = 1;
    for (let i = 0; i < capacities.length; i++) {
      if (len <= capacities[i]) {
        version = i + 1;
        break;
      }
      version = i + 1;
    }

    const size = 21 + (version - 1) * 4;
    const matrix: (boolean | null)[][] = Array.from({ length: size }, () => Array(size).fill(null));

    // Place Finder Patterns
    this.placeFinder(matrix, 0, 0);
    this.placeFinder(matrix, size - 7, 0);
    this.placeFinder(matrix, 0, size - 7);

    // Place Alignment Patterns for V2+
    if (version >= 2) {
      const alignPos: Record<number, number> = { 2: 18, 3: 22, 4: 26, 5: 30, 6: 34 };
      const p = alignPos[version] || 18;
      this.placeAlignment(matrix, p, p);
    }

    // Place Timing Patterns
    for (let i = 8; i < size - 8; i++) {
      const val = i % 2 === 0;
      if (matrix[6][i] === null) matrix[6][i] = val;
      if (matrix[i][6] === null) matrix[i][6] = val;
    }

    // Dark Module
    matrix[4 * version + 9][8] = true;

    // Reserve format information areas
    for (let i = 0; i < 9; i++) {
      if (matrix[8][i] === null) matrix[8][i] = false;
      if (matrix[i][8] === null) matrix[i][8] = false;
    }
    for (let i = size - 8; i < size; i++) {
      if (matrix[8][i] === null) matrix[8][i] = false;
      if (matrix[i][8] === null) matrix[i][8] = false;
    }

    // Data Bit Stream: Byte Mode (0100) + 8-bit count + bytes + terminator
    let bitStr = '0100';
    bitStr += len.toString(2).padStart(8, '0');
    for (let i = 0; i < len; i++) {
      bitStr += bytes[i].toString(2).padStart(8, '0');
    }

    // Total data capacity bits for version L
    const totalDataBits: Record<number, number> = {
      1: 19 * 8,
      2: 34 * 8,
      3: 55 * 8,
      4: 80 * 8,
      5: 108 * 8,
      6: 136 * 8,
    };
    const maxBits = totalDataBits[version] || 19 * 8;

    // Terminator (up to 4 zeros)
    const termLen = Math.min(4, maxBits - bitStr.length);
    bitStr += '0'.repeat(termLen);

    // Byte align
    while (bitStr.length % 8 !== 0) bitStr += '0';

    // Pad bytes: 11101100 (236) and 00010001 (17)
    const padBytes = ['11101100', '00010001'];
    let padIdx = 0;
    while (bitStr.length < maxBits) {
      bitStr += padBytes[padIdx % 2];
      padIdx++;
    }

    // Convert bit stream to codewords
    const dataCodewords: number[] = [];
    for (let i = 0; i < bitStr.length; i += 8) {
      dataCodewords.push(parseInt(bitStr.substring(i, i + 8), 2));
    }

    // Error correction codewords count (Level L)
    const ecCounts: Record<number, number> = { 1: 7, 2: 10, 3: 15, 4: 20, 5: 26, 6: 36 };
    const numEc = ecCounts[version] || 7;
    const ecCodewords = this.calculateReedSolomon(dataCodewords, numEc);

    // Combine data + EC into all codewords
    const allCodewords = [...dataCodewords, ...ecCodewords];

    // Convert all codewords back to bit string
    let allBits = '';
    for (const cw of allCodewords) {
      allBits += cw.toString(2).padStart(8, '0');
    }

    // Fill data into matrix in zigzag 2-column paths
    let bitIdx = 0;
    let upward = true;
    for (let right = size - 1; right > 0; right -= 2) {
      if (right === 6) right--; // Skip vertical timing column
      const cols = [right, right - 1];

      const rows: number[] = [];
      for (let r = 0; r < size; r++) rows.push(upward ? size - 1 - r : r);
      upward = !upward;

      for (const row of rows) {
        for (const col of cols) {
          if (matrix[row][col] === null) {
            const bit = bitIdx < allBits.length ? allBits[bitIdx] === '1' : false;
            // Apply Mask 0: (row + col) % 2 === 0
            const mask = (row + col) % 2 === 0;
            matrix[row][col] = bit !== mask;
            bitIdx++;
          }
        }
      }
    }

    // Apply Format Information for Mask 0, Level L: 111011111000100 (0x7774)
    // Precalculated format string for Level L + Mask 0
    const formatBits = '111011111000100';
    for (let i = 0; i < 15; i++) {
      const bit = formatBits[i] === '1';
      // Around top-left finder
      if (i <= 5) matrix[8][i] = bit;
      else if (i === 6) matrix[8][7] = bit;
      else if (i === 7) matrix[8][8] = bit;
      else if (i === 8) matrix[7][8] = bit;
      else matrix[14 - i][8] = bit;

      // Around bottom-left / top-right
      if (i < 8) matrix[size - 1 - i][8] = bit;
      else matrix[8][size - 15 + i] = bit;
    }

    // Convert nulls to false
    return matrix.map((row) => row.map((cell) => cell ?? false));
  }

  private static placeFinder(matrix: (boolean | null)[][], startX: number, startY: number) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const y = startY + r;
        const x = startX + c;
        if (y < 0 || y >= matrix.length || x < 0 || x >= matrix.length) continue;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          matrix[y][x] = false; // Quiet border around finder
        } else if (r === 0 || r === 6 || c === 0 || c === 6) {
          matrix[y][x] = true;
        } else if (r === 1 || r === 5 || c === 1 || c === 5) {
          matrix[y][x] = false;
        } else {
          matrix[y][x] = true; // Center 3x3
        }
      }
    }
  }

  private static placeAlignment(matrix: (boolean | null)[][], centerX: number, centerY: number) {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const y = centerY + r;
        const x = centerX + c;
        if (Math.abs(r) === 2 || Math.abs(c) === 2) matrix[y][x] = true;
        else if (Math.abs(r) === 1 || Math.abs(c) === 1) matrix[y][x] = false;
        else matrix[y][x] = true;
      }
    }
  }

  // Galois Field GF(256) arithmetic for Reed-Solomon Error Correction
  private static calculateReedSolomon(data: number[], numEc: number): number[] {
    const gfExp = new Array(512);
    const gfLog = new Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      gfExp[i] = x;
      gfLog[x] = i;
      x <<= 1;
      if (x & 256) x ^= 0x11d; // GF(256) primitive polynomial 285
    }
    for (let i = 255; i < 512; i++) {
      gfExp[i] = gfExp[i - 255];
    }

    const gfMul = (a: number, b: number): number => {
      if (a === 0 || b === 0) return 0;
      return gfExp[gfLog[a] + gfLog[b]];
    };

    // Generator polynomial of degree numEc
    let poly = [1];
    for (let i = 0; i < numEc; i++) {
      const nextPoly = new Array(poly.length + 1).fill(0);
      const factor = gfExp[i];
      for (let j = 0; j < poly.length; j++) {
        nextPoly[j] ^= gfMul(poly[j], factor);
        nextPoly[j + 1] ^= poly[j];
      }
      poly = nextPoly;
    }

    // Synthetic division of data by generator polynomial
    const result = new Array(numEc).fill(0);
    for (let i = 0; i < data.length; i++) {
      const feedback = data[i] ^ result[0];
      for (let j = 0; j < numEc - 1; j++) {
        result[j] = result[j + 1] ^ gfMul(poly[numEc - 1 - j], feedback);
      }
      result[numEc - 1] = gfMul(poly[0], feedback);
    }

    return result.reverse();
  }
}
