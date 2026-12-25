// Macht aus den Ebenen eines Bildes (siehe Werkzeuge/cosmetics-zeichnen.mjs) und den gewählten Farben zwei fertige Bilder:
// den Körper, den das Licht der Umgebung beleuchtet, und das Leuchten darüber. Der Mod rechnet in CosmeticArt.java genauso.
import { parts } from './cosmetics.js';
import { t } from './sprache.js';

const layers = new Map(), baked = new Map();
export const SIZE = 256;

export function load(art) {
  if (!layers.has(art)) {
    layers.set(art, new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const pen = canvas.getContext('2d', { willReadFrequently: true });
        pen.drawImage(image, 0, 0);
        resolve(pen.getImageData(0, 0, image.width, image.height));
      };
      image.onerror = () => reject(new Error(t`Bild ${art} fehlt`));
      image.src = `assets/cosmetics/${art}.png`;
    }));
  }
  return layers.get(art);
}
export function bake({ width: whole, height, data }, color, accent, metal, strength) {
  const width = whole / 2, size = width > 128 || height > 128 ? SIZE : 128, body = new ImageData(size, size), glow = new ImageData(size, size), A = parts(color), B = parts(accent);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const from = (y * whole + x) * 4, second = from + width * 4, to = (y * size + x) * 4;
    const lum = data[from] / 255, shine = (data[from + 1] / 255) * strength, core = (data[from + 2] / 255) * Math.min(1, strength), alpha = data[second] / 255, light = data[second + 1] / 255, solid = data[second + 2] / 255;
    const white = metal ? [255, 255, 255] : B, share = Math.min(1, core * 0.9);
    for (let c = 0; c < 3; c++) {
      const cloth = lum * (A[c] * 0.55 + 22), steel = Math.min(255, B[c] * light * 1.15 + 300 * Math.max(0, light - 0.75));
      body.data[to + c] = cloth + (steel - cloth) * solid;
      glow.data[to + c] = A[c] + (white[c] - A[c]) * share;
    }
    body.data[to + 3] = Math.max(alpha, solid) * 255;
    glow.data[to + 3] = Math.min(1, shine + core * 0.6) * 255;
  }
  return { body, glow };
}
// Fertige Bilder als Canvas. Die letzten Farben bleiben gemerkt, damit das Ziehen am Farbregler nicht alles füllt.
export async function picture(entry, set) {
  const key = [entry.art, set.farbe, set.akzent, set.leuchten, Boolean(entry.metall)].join();
  if (!baked.has(key)) {
    const pair = load(entry.art).then((image) => {
      const { body, glow } = bake(image, set.farbe, set.akzent, entry.metall, set.leuchten);
      const [a, b] = [body, glow].map((data) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = data.width;
        canvas.getContext('2d').putImageData(data, 0, 0);
        return canvas;
      });
      return { key, body: a, glow: b, width: image.width / 2, height: image.height };
    });
    pair.catch(() => baked.delete(key));
    baked.set(key, pair);
    if (baked.size > 60) baked.delete(baked.keys().next().value);
  }
  return baked.get(key);
}
