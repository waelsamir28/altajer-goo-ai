const L_PATTERNS = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
];

const G_PATTERNS = [
  '0100111', '0110011', '0011011', '0100001', '0011101',
  '0111001', '0000101', '0010001', '0001001', '0010111',
];

const R_PATTERNS = [
  '1110010', '1100110', '1101100', '1000010', '1011100',
  '1001110', '1010000', '1000100', '1001000', '1110100',
];

const PARITY_MAP = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
];

export function generateUniqueEan13(seedId: number): string {
  let base12 = `200${String(Math.abs(Math.floor(seedId))).padStart(9, '0')}`;
  if (base12.length > 12) base12 = base12.slice(-12);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const d = base12.charCodeAt(i) - 48;
    sum += i % 2 === 0 ? d : d * 3;
  }
  const check = (10 - (sum % 10)) % 10;
  return base12 + String(check);
}

export function encodeBarcodeBits(code: string): string {
  const digits = code.replace(/\D/g, '');
  if (digits.length === 13) {
    const first = Number(digits[0]);
    const parity = PARITY_MAP[first];
    let bits = '101';
    for (let i = 1; i <= 6; i++) {
      const val = Number(digits[i]);
      bits += parity[i - 1] === 'L' ? L_PATTERNS[val] : G_PATTERNS[val];
    }
    bits += '01010';
    for (let i = 7; i <= 12; i++) {
      bits += R_PATTERNS[Number(digits[i])];
    }
    bits += '101';
    return bits;
  }

  const safe = code.trim() || '000000';
  let bits = '1010';
  for (let i = 0; i < safe.length; i++) {
    const b = safe.charCodeAt(i) & 0xff;
    for (let bit = 7; bit >= 0; bit--) {
      bits += (b >> bit) & 1 ? '110' : '100';
    }
  }
  bits += '101';
  return bits;
}

export function bitsToRects(bits: string, width: number, height: number): Array<{ x: number; w: number; h: number }> {
  const barWidth = width / bits.length;
  const rects: Array<{ x: number; w: number; h: number }> = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === '1') {
      const start = i;
      while (i < bits.length && bits[i] === '1') i++;
      rects.push({ x: start * barWidth, w: (i - start) * barWidth + 0.15, h: height });
    } else {
      i++;
    }
  }
  return rects;
}
