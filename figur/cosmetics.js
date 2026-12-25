// Alle Cosmetics. Diese Liste gilt für Shop und Spiel: Werkzeuge/cosmetics-zeichnen.mjs schreibt sie auch für den Mod.
// art = Bild in assets/cosmetics, form = Bauplan in cosmetics-mesh.js, farbe/akzent = Startfarben, beides änderbar.
// metall: Die zweite Farbe färbt Metall, sonst Funken und den hellen Kern der Linien.
import { t } from './sprache.js';
export const SLOTS = {
  wings: { name: t('Flügel'), sliders: ['groesse', 'leuchten', 'tempo', 'hoehe'] },
  cape: { name: t('Umhang'), sliders: ['leuchten', 'tempo'] },
  shield: { name: t('Schild'), sliders: ['groesse', 'leuchten'] },
  head: { name: t('Kopf'), sliders: ['groesse', 'leuchten', 'tempo', 'hoehe'] },
  aura: { name: 'Aura', sliders: ['groesse', 'leuchten', 'tempo'] },
};
export const SLIDERS = {
  groesse: { name: t('Größe'), min: 0.6, max: 1.4, step: 0.05, start: 1 },
  leuchten: { name: t('Leuchten'), min: 0, max: 1.5, step: 0.05, start: 1 },
  tempo: { name: t('Tempo'), min: 0, max: 2.5, step: 0.1, start: 1 },
  hoehe: { name: t('Höhe'), min: -6, max: 6, step: 0.5, start: 0 },
};
const item = (slot, id, name, text, farbe, akzent, more) => ({ id, slot, name, text, farbe, akzent, art: id, form: slot, ...more });
export const ITEMS = [
  item('wings', 'drachen', t('Drachenschwingen'), t('Rissige Splitter voller Glut an einem goldenen Rückgrat.'), 0xff2424, 0xf2b545, { metall: true }),
  item('wings', 'galaxie', t('Sternenschwingen'), t('Zwei Paar Federn, in denen eine ganze Galaxie steckt.'), 0xa24bff, 0xffffff),
  item('wings', 'klingen', t('Kristallklingen'), t('Geschliffene Klingen, an denen Ketten schwingen.'), 0x2f9dff, 0xa9b6c9, { metall: true }),
  item('wings', 'flammen', t('Flammenzungen'), t('Lodern bei jedem Schlag auf.'), 0xff5a14, 0xffe9a0),
  item('wings', 'serafin', 'Seraph', t('Rauchglas-Federn mit hellem Rand.'), 0xc4ceff, 0xffffff),
  item('wings', 'nachtmahr', t('Nachtmahr'), t('Dunkle Haut, in der es noch glimmt.'), 0xff2b52, 0xffb0a0),
  item('wings', 'lichtfalter', t('Lichtfalter'), t('Leuchtende Adern und zwei wachsame Augen.'), 0x1fe0c0, 0xffffff),
  item('cape', 'planet', t('Ferner Planet'), t('Ein Riese, sein Mond und sehr viel Platz.'), 0xff7a30, 0xffffff),
  item('cape', 'magma', t('Magmarisse'), t('Unter der Kruste fließt es noch.'), 0xff4718, 0xffd890),
  item('cape', 'spirale', t('Spiralgalaxie'), t('Hundert Milliarden Sterne auf dem Rücken.'), 0xa050ff, 0xffffff),
  item('cape', 'nordlicht', t('Nordlicht'), t('Grüne Vorhänge über stillen Bergen.'), 0x1ff0ae, 0xffffff),
  item('cape', 'gewitter', t('Gewitter'), t('Der Blitz schlägt nie zweimal ein. Dieser bleibt.'), 0x6a7cff, 0xffffff),
  item('cape', 'drachenauge', t('Drachenauge'), t('Sieht jeden, der hinter dir steht.'), 0xffb020, 0xffffff),
  item('cape', 'tiefsee', t('Tiefsee'), t('Das Aqua-Zeichen zwischen Lichtreflexen.'), 0x00c8f0, 0xffffff),
  item('cape', 'winternacht', t('Winternacht'), t('Vollmond, Tannen und frischer Schnee.'), 0x8cc8ff, 0xffffff),
  item('shield', 'schlange', t('Schlangenschild'), t('Zerbrochen, aber gut bewacht.'), 0x2de060, 0xf2c245, { metall: true }),
  item('shield', 'waechter', t('Flügelwächter'), t('Vier kleine Flügel tragen den Sternenhimmel.'), 0x9a50ff, 0xffffff),
  item('shield', 'kristall', t('Kristallschild'), t('Aus einem einzigen Stein geschliffen.'), 0x40d8ff, 0xffffff),
  item('head', 'feuerring', t('Feuerring'), t('Brennt hinter deinem Kopf und dreht sich.'), 0xff2a18, 0xffd0a0, { form: 'disc' }),
  item('head', 'finsternis', t('Sonnenfinsternis'), t('Ein dunkler Stern mit glühendem Rand.'), 0xffa030, 0xffffff, { form: 'disc' }),
  item('head', 'krone', t('Königskrone'), t('Gold und Steine in deiner Farbe.'), 0x30a0ff, 0xf4c445, { metall: true, form: 'crown' }),
  item('head', 'hoerner', t('Dämonenhörner'), t('Geriffelt, mit glühenden Spitzen.'), 0xff3a30, 0xffe0b0, { form: 'horns' }),
  item('head', 'heiligenschein', t('Heiligenschein'), t('Schwebt über dir, auch wenn du es nicht verdient hast.'), 0xffd860, 0xffffff, { form: 'halo' }),
  item('aura', 'runen', t('Runenkreis'), t('Alte Zeichen drehen sich unter deinen Füßen.'), 0x30e0c0, 0xffffff, { form: 'circle' }),
  item('aura', 'feuerkreis', t('Feuerkreis'), t('Du stehst mittendrin, dir macht das nichts.'), 0xff5a1c, 0xffe0a0, { art: 'feuerring', form: 'circle' }),
  item('aura', 'glut', t('Glutregen'), t('Funken steigen um dich auf.'), 0xff7a20, 0xffe8b0, { art: 'funken', form: 'embers' }),
  item('aura', 'sternenstaub', t('Sternenstaub'), t('Kleine Sterne kreisen um dich.'), 0x9ac8ff, 0xffffff, { art: 'funken', form: 'stars' }),
];
export const find = (id) => ITEMS.find((entry) => entry.id === id);
// Fertige Einstellungen eines Teils: gespeicherte Werte, sonst die Startwerte.
export const settings = (entry, saved = {}) => ({
  id: entry.id, farbe: saved.farbe ?? entry.farbe, akzent: saved.akzent ?? entry.akzent,
  ...Object.fromEntries(Object.entries(SLIDERS).map(([key, slider]) => [key, saved[key] ?? slider.start])),
});
export const hex = (color) => `#${color.toString(16).padStart(6, '0')}`;
export const parts = (color) => [(color >> 16) & 255, (color >> 8) & 255, color & 255];

export const random = (x, y = 0, seed = 0) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
};
export const rgb = (color) => `rgb(${color.map((value) => Math.round(value)).join(' ')})`;
export const mix = (a, b, amount) => a.map((value, i) => value + (b[i] - value) * amount);
