export const BRAND_COLORS = [
  { hex: '#F1E1E1', name: '淡粉', isDark: false },
  { hex: '#C8EFFC', name: '冰藍', isDark: false },
  { hex: '#FADE62', name: '明黃', isDark: false },
  { hex: '#341200', name: '深啡', isDark: true },
  { hex: '#D54231', name: '朱紅', isDark: true },
  { hex: '#D1E8CD', name: '薄荷綠', isDark: false },
  { hex: '#CBCBCB', name: '灰銀', isDark: false },
  { hex: '#F6F5F5', name: '紙白', isDark: false },
  { hex: '#211815', name: '炭黑', isDark: true },
];

export function hexToRgb(hex) {
  const clean = (hex || '#F6F5F5').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastTextColor(hex) {
  const match = BRAND_COLORS.find((c) => c.hex.toUpperCase() === (hex || '').toUpperCase());
  if (match) {
    return match.isDark ? '#FFFFFF' : '#020309';
  }
  return getRelativeLuminance(hex) < 0.35 ? '#FFFFFF' : '#020309';
}

export function pickRandomBrandColor(excludeHex = '') {
  const norm = (excludeHex || '').toUpperCase();
  const pool = BRAND_COLORS.filter((c) => c.hex.toUpperCase() !== norm);
  const chosen = pool[Math.floor(Math.random() * pool.length)] || BRAND_COLORS[0];
  return chosen.hex;
}

// RGB [0..255] -> CIE Lab for perceptual nearest-color matching
function rgbToLab(r, g, b) {
  let sr = r / 255;
  let sg = g / 255;
  let sb = b / 255;
  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  const x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
  const y = (sr * 0.2126729 + sg * 0.7151522 + sb * 0.072175) / 1.0;
  const z = (sr * 0.0193339 + sg * 0.119192 + sb * 0.9503041) / 1.08883;

  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

const PRECOMPUTED_BRAND_LAB = BRAND_COLORS.map((entry) => {
  const { r, g, b } = hexToRgb(entry.hex);
  return {
    ...entry,
    lab: rgbToLab(r, g, b),
  };
});

/**
 * Samples the uploaded image/video onto a 48x48 canvas and votes for the
 * closest color from the 9 fixed brand colors using CIE Lab perceptual distance.
 */
export function findClosestBrandColorFromMedia(mediaEl) {
  if (!mediaEl) return BRAND_COLORS[0];

  const size = 48;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(mediaEl, 0, 0, size, size);

  const { data } = ctx.getImageData(0, 0, size, size);
  const scores = new Float64Array(PRECOMPUTED_BRAND_LAB.length);

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 24) continue;

    const lab = rgbToLab(data[i], data[i + 1], data[i + 2]);
    const chroma = Math.hypot(lab.a, lab.b);
    const weight = 1 + 0.015 * chroma;

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let k = 0; k < PRECOMPUTED_BRAND_LAB.length; k++) {
      const ref = PRECOMPUTED_BRAND_LAB[k].lab;
      const dL = lab.L - ref.L;
      const da = lab.a - ref.a;
      const db = lab.b - ref.b;
      const dist = dL * dL + da * da + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = k;
      }
    }
    scores[bestIdx] += weight;
  }

  let winnerIdx = 0;
  for (let k = 1; k < scores.length; k++) {
    if (scores[k] > scores[winnerIdx]) {
      winnerIdx = k;
    }
  }
  return BRAND_COLORS[winnerIdx];
}
