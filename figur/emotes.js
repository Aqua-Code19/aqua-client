// Emotes: Bewegungen und Requisiten aus assets/emotes. Werkzeuge/emotes-schreiben.mjs erklärt das Format und schreibt dieselben
// Dateien für den Mod, dort liest sie Emotes.java. Maße in Skin-Pixeln, Füße bei y = 0, Blick nach +z.
const BONES = ['head', 'body', 'ra', 'la', 'rl', 'll'], LIMBS = ['body', 'ra', 'la', 'rl', 'll'], POSE = 7, PART = 9;
const ROW = BONES.length * POSE + LIMBS.length * 4; // je Bild: Lagen, dann Knicke
let takt = 24;
export const image = new Image();
export const EMOTES = [];

const numbers = (text) => {
  const raw = atob(text), bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Int16Array(bytes.buffer);
};
// Die Zahlen eines Emotes werden erst entpackt, wenn er gezeigt wird.
const unpack = (emote) => {
  if (emote.data) return emote.data;
  return (emote.data = { bones: numbers(emote.bahnen), parts: emote.teile.map((part) => ({ light: part.licht, track: numbers(part.bahn), faces: numbers(part.flaechen) })) });
};
export const ready = (async () => {
  image.src = 'assets/emotes/requisiten.png';
  const [file] = await Promise.all([fetch('assets/emotes/emotes.json').then((answer) => answer.json()), image.decode()]);
  takt = file.takt;
  EMOTES.push(...file.emotes);
})();
export const findEmote = (id) => EMOTES.find((emote) => emote.id === id);
export const seconds = (emote) => emote.bilder / takt;
export const pictureTime = (emote) => emote.vorschau.bild / takt;

// Zwei Bilder und wie weit es dazwischen ist. Nach dem Vorspiel läuft der Rest im Kreis.
function frame(emote, t) {
  const { start, bilder, einmal } = emote, f = t * takt;
  if (einmal) { const i = Math.min(bilder - 1, Math.floor(f)); return [i, Math.min(bilder - 1, i + 1), f - Math.floor(f)]; }
  const at = f < bilder ? f : start + ((f - start) % (bilder - start)), i = Math.floor(at);
  return [i, i + 1 < bilder ? i + 1 : start, at - i];
}
function spin(list, a, b, k) {
  let same = 0;
  for (let i = 0; i < 4; i++) same += list[a + i] * list[b + i];
  const q = [0, 1, 2, 3].map((i) => list[a + i] * (1 - k) + list[b + i] * k * Math.sign(same || 1)), length = Math.hypot(...q);
  return q.map((value) => value / length);
}
const spot = (list, a, b, k) => ({ at: [0, 1, 2].map((i) => (list[a + i] + (list[b + i] - list[a + i]) * k) / 64), q: spin(list, a + 3, b + 3, k) });
// Haltung zum Zeitpunkt t: Körperteile und Requisiten mit Ort und Drehung.
export function sample(emote, t) {
  const data = unpack(emote), [i, j, k] = frame(emote, Math.max(0, t)), bones = {}, knick = BONES.length * POSE;
  BONES.forEach((name, n) => { bones[name] = spot(data.bones, i * ROW + n * POSE, j * ROW + n * POSE, k); });
  LIMBS.forEach((name, n) => { bones[name].knick = spin(data.bones, i * ROW + knick + n * 4, j * ROW + knick + n * 4, k); });
  // Requisiten springen am Anfang auf
  const back = Math.min(1, t / 0.3) - 1, grow = 1 + 2.7 * back ** 3 + 1.7 * back ** 2;
  const parts = data.parts.map(({ light, track, faces }) => {
    const [a, b] = track.length > PART ? [i * PART, j * PART] : [0, 0], part = spot(track, a, b, k), size = (n) => (track[a + n] + (track[b + n] - track[a + n]) * k) / 256;
    return { ...part, at: part.at.map((value) => value * grow), size: size(7) * grow, tall: size(8), light, faces };
  });
  return { bones, parts };
}
