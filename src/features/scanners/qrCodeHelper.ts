// src/features/scanners/qrCodeHelper.ts — Pure Client-Side Offline Vector SVG QR Code Generator
// Zero external network calls. 100% local, instant rendering for phone camera pairing.

export class QrCodeHelper {
  public static generateSvg(data: string, size = 200, margin = 2): string {
    const matrix = this.createMatrix(data);
    const moduleCount = matrix.length;
    const totalModules = moduleCount + margin * 2;

    let rects = '';
    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (matrix[r][c]) {
          rects += `<rect x="${c + margin}" y="${r + margin}" width="1" height="1" fill="#0f172a"/>`;
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalModules} ${totalModules}" width="${size}" height="${size}" shape-rendering="crispEdges" style="display:block;margin:0 auto;background:#ffffff;border-radius:12px;">` +
      `<rect width="${totalModules}" height="${totalModules}" fill="#ffffff"/>` +
      rects +
      `</svg>`;
  }

  private static createMatrix(text: string): boolean[][] {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(text);
    const len = bytes.length;

    // Version capacities (Level L): V1: 17, V2: 32, V3: 53, V4: 78, V5: 106, V6: 134, V7: 154, V8: 192
    const capacities = [17, 32, 53, 78, 106, 134, 154, 192];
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
      const alignPos: Record<number, number> = { 2: 18, 3: 22, 4: 26, 5: 30, 6: 34, 7: 22, 8: 24 };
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
      7: 156 * 8,
      8: 194 * 8,
    };
    const maxBits = totalDataBits[version] || 19 * 8;

    // Terminator (up to 4 zeros)
    const termLen = Math.min(4, maxBits - bitStr.length);
    bitStr += '0'.repeat(termLen);

    // Pad to multiple of 8
    while (bitStr.length % 8 !== 0) {
      bitStr += '0';
    }

    // Pad bytes 236 and 17 (0xEC and 0x11)
    const padBytes = ['11101100', '00010001'];
    let padIdx = 0;
    while (bitStr.length < maxBits) {
      bitStr += padBytes[padIdx % 2];
      padIdx++;
    }

    // Convert bit stream to data codewords
    const dataCodewords: number[] = [];
    for (let i = 0; i < bitStr.length; i += 8) {
      dataCodewords.push(parseInt(bitStr.substring(i, i + 8), 2));
    }

    // Number of EC Codewords for Level L
    const ecCodewordsCount: Record<number, number> = {
      1: 7, 2: 10, 3: 15, 4: 20, 5: 26, 6: 36, 7: 40, 8: 48,
    };
    const numEc = ecCodewordsCount[version] || 7;
    const ecCodewords = this.calculateReedSolomon(dataCodewords, numEc);

    const allCodewords = [...dataCodewords, ...ecCodewords];

    // Convert all codewords to a continuous bit stream
    let finalBits = '';
    for (const b of allCodewords) {
      finalBits += b.toString(2).padStart(8, '0');
    }

    // Place bits into matrix (interleaved upward/downward snake)
    let bitIdx = 0;
    let up = true;
    for (let right = size - 1; right > 0; right -= 2) {
      if (right === 6) right--; // Skip vertical timing pattern column

      const rows = up
        ? Array.from({ length: size }, (_, i) => size - 1 - i)
        : Array.from({ length: size }, (_, i) => i);

      for (const r of rows) {
        for (const col of [right, right - 1]) {
          if (matrix[r][col] === null) {
            const bit = bitIdx < finalBits.length ? finalBits[bitIdx] === '1' : false;
            bitIdx++;

            // Apply Mask 0: (row + col) % 2 === 0
            const mask = (r + col) % 2 === 0;
            matrix[r][col] = mask ? !bit : bit;
          }
        }
      }
      up = !up;
    }

    // Apply Format Information (Level L, Mask 0: 111011111000100)
    const formatBits = '111011111000100';
    for (let i = 0; i < 6; i++) matrix[8][i] = formatBits[i] === '1';
    matrix[8][7] = formatBits[6] === '1';
    matrix[8][8] = formatBits[7] === '1';
    matrix[7][8] = formatBits[8] === '1';
    for (let i = 9; i < 15; i++) matrix[14 - i][8] = formatBits[i] === '1';

    for (let i = 0; i < 8; i++) matrix[size - 1 - i][8] = formatBits[i] === '1';
    for (let i = 8; i < 15; i++) matrix[8][size - 15 + i] = formatBits[i] === '1';

    return matrix as boolean[][];
  }

  private static placeFinder(matrix: (boolean | null)[][], row: number, col: number) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
          matrix[row + r][col + c] = true;
        } else {
          matrix[row + r][col + c] = false;
        }
      }
    }
  }

  private static placeAlignment(matrix: (boolean | null)[][], row: number, col: number) {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        if (Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0)) {
          matrix[row + r][col + c] = true;
        } else {
          matrix[row + r][col + c] = false;
        }
      }
    }
  }

  // Reed-Solomon Error Correction Code Calculation over GF(256)
  private static calculateReedSolomon(data: number[], numEc: number): number[] {
    const gfExp = new Array(512);
    const gfLog = new Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      gfExp[i] = x;
      gfExp[i + 255] = x;
      gfLog[x] = i;
      x = (x << 1) ^ (x >= 128 ? 0x11d : 0);
    }

    const gfMul = (a: number, b: number) => {
      if (a === 0 || b === 0) return 0;
      return gfExp[gfLog[a] + gfLog[b]];
    };

    let poly = [1];
    for (let i = 0; i < numEc; i++) {
      const nextPoly = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        nextPoly[j] ^= gfMul(poly[j], gfExp[i]);
        nextPoly[j + 1] ^= poly[j];
      }
      poly = nextPoly;
    }

    const res = new Array(numEc).fill(0);
    for (let i = 0; i < data.length; i++) {
      const coef = data[i] ^ res[0];
      for (let j = 0; j < numEc - 1; j++) {
        res[j] = res[j + 1] ^ gfMul(poly[numEc - 1 - j], coef);
      }
      res[numEc - 1] = gfMul(poly[0], coef);
    }

    return res;
  }
}
