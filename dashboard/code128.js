// Code 128 barcodes as SVG, drawn in the browser (Code Set B: letters, digits and punctuation). For the business's
// printable sign and downloads (commercial launch, 2027-01-01). The symbol table is Code 128's standard one, as in
// JsBarcode 3.12.3 (MIT, vendor/jsbarcode-3.12.3-LICENSE.txt). Any USB or Bluetooth scanner that reads Code 128 reads it.
const BARS = [
  11011001100, 11001101100, 11001100110, 10010011000, 10010001100, 10001001100, 10011001000, 10011000100, 10001100100, 11001001000,
  11001000100, 11000100100, 10110011100, 10011011100, 10011001110, 10111001100, 10011101100, 10011100110, 11001110010, 11001011100,
  11001001110, 11011100100, 11001110100, 11101101110, 11101001100, 11100101100, 11100100110, 11101100100, 11100110100, 11100110010,
  11011011000, 11011000110, 11000110110, 10100011000, 10001011000, 10001000110, 10110001000, 10001101000, 10001100010, 11010001000,
  11000101000, 11000100010, 10110111000, 10110001110, 10001101110, 10111011000, 10111000110, 10001110110, 11101110110, 11010001110,
  11000101110, 11011101000, 11011100010, 11011101110, 11101011000, 11101000110, 11100010110, 11101101000, 11101100010, 11100011010,
  11101111010, 11001000010, 11110001010, 10100110000, 10100001100, 10010110000, 10010000110, 10000101100, 10000100110, 10110010000,
  10110000100, 10011010000, 10011000010, 10000110100, 10000110010, 11000010010, 11001010000, 11110111010, 11000010100, 10001111010,
  10100111100, 10010111100, 10010011110, 10111100100, 10011110100, 10011110010, 11110100100, 11110010100, 11110010010, 11011011110,
  11011110110, 11110110110, 10101111000, 10100011110, 10001011110, 10111101000, 10111100010, 11110101000, 11110100010, 10111011110,
  10111101110, 11101011110, 11110101110, 11010000100, 11010010000, 11010011100, 1100011101011,
];
const START_B = 104;

// The modules (1 = bar, 0 = space) for text in Code Set B, with its check symbol and the stop symbol.
export function code128Modules(text) {
  const s = String(text);
  if (!s.length || !/^[\x20-\x7E]+$/.test(s)) throw new Error('Code 128 here takes letters, digits and punctuation only.');
  const values = [...s].map((ch) => ch.charCodeAt(0) - 32);
  const check = (START_B + values.reduce((sum, v, i) => sum + v * (i + 1), 0)) % 103;
  return [START_B, ...values, check].map((v) => String(BARS[v])).join('') + String(BARS[106]);
}

// An SVG barcode: quiet zone of 10 modules each side, optional text under it.
export function code128Svg(text, { module = 2, height = 80, label = true, title = 'Barcode' } = {}) {
  const m = code128Modules(text);
  const quiet = 10;
  const w = (m.length + quiet * 2) * module;
  const textH = label ? 22 : 0;
  let rects = '';
  for (let i = 0; i < m.length;) {
    if (m[i] === '1') { let j = i; while (j < m.length && m[j] === '1') j++; rects += `<rect x="${(quiet + i) * module}" y="0" width="${(j - i) * module}" height="${height}"/>`; i = j; } else i++;
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${height + textH}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>`
    + `<rect width="100%" height="100%" fill="#fff"/><g fill="#000">${rects}</g>`
    + (label ? `<text x="${w / 2}" y="${height + 17}" font-family="Menlo, Consolas, monospace" font-size="14" text-anchor="middle" fill="#000">${esc(text)}</text>` : '')
    + '</svg>';
}
