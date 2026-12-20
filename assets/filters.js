// Photo filters ("parallels"), used by the Home portrait and the rookie card maker (card.js).
// Each filter maps one pixel: px(data, index, x, y) -> [r, g, b]. `size` = draw at this width, then scale up with hard pixels.
window.photoFilters = (originalSwatch) => {
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // Smooth gradient map through a list of stops
  const ramp = (stops) => { const c = stops.map(hex); return (t) => {
    const x = Math.min(0.9999, Math.max(0, t)) * (c.length - 1), k = Math.floor(x), f = x - k;
    return [0, 1, 2].map((j) => c[k][j] + (c[k + 1][j] - c[k][j]) * f);
  }; };
  const contrast = (l, k) => Math.min(255, Math.max(0, (l - 128) * k + 128)) / 255;
  return [
    { id: 'original', name: 'Original', swatch: originalSwatch },
    { id: 'crypt', name: "Crypt '98", size: 150, swatch: 'linear-gradient(135deg,#0a5bd0,#e6d6a8,#ff7c01)',
      px(d, i, x, y) { // Game Boy-style 4 tones in the Collector Crypt logo colours, ordered dither
        const pal = this.pal || (this.pal = ['#050b1a', '#0a5bd0', '#f1b862', '#fff3d6'].map(hex));
        const t = contrast(lum(d, i), 1.2) * 3 + (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.5);
        return pal[Math.max(0, Math.min(3, Math.round(t)))];
      } },
    { id: 'prism', name: 'Prism', swatch: 'linear-gradient(135deg,#ff3b3b,#ff9d1c,#ffe14a,#2ef098,#2f7bff,#8a3ffc)',
      px(d, i) { // Dark Side of the Moon bands: shadows to black, then violet → red
        const r = this.r || (this.r = ramp(['#000000', '#2a0f52', '#6a2cf5', '#2f7bff', '#2ef098', '#ffe14a', '#ff9d1c', '#ff3b3b']));
        return r(Math.round(contrast(lum(d, i), 1.15) * 9) / 9);
      } },
    { id: 'noir', name: 'Noir', swatch: 'linear-gradient(135deg,#fff,#111)',
      px(d, i) { const v = Math.pow(contrast(lum(d, i), 1.35), 1.1) * 255; return [v, v, v]; } },
    { id: 'amber', name: 'Amber', swatch: 'linear-gradient(135deg,#ffe2b3,#ff9d1c,#1a0d00)',
      px(d, i) { const r = this.r || (this.r = ramp(['#0b0500', '#6b3300', '#ff9d1c', '#fff1d6'])); return r(contrast(lum(d, i), 1.15)); } },
    { id: 'riso', name: 'Riso', size: 258, swatch: 'radial-gradient(circle,#ff2e88 30%,#0b1f4a 32%)',
      px(d, i, x, y) { // risograph pink dots on navy
        const t = contrast(lum(d, i), 1.2) + (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.5) * 0.6;
        return t > 0.5 ? (t > 0.9 ? [255, 236, 244] : [255, 46, 136]) : [11, 31, 74];
      } },
  ];
};
