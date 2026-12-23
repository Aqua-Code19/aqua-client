// Die Figur aus dem Shop des Launchers. Die Dateien in figur/ und assets/ kopiert Werkzeuge/webseite-bauen.mjs aus src/.
import { find, mix, parts, settings } from './figur/cosmetics.js';
import { picture } from './figur/cosmetics-bake.js';
import { findEmote, ready, sample, seconds } from './figur/emotes.js';
import { render } from './figur/preview3d.js';
import { fit, turntable } from './figur/turntable.js';

export const OUTFITS = {
  nordlicht: ['lichtfalter', 'krone', 'runen'],
  drache: ['drachen', 'hoerner', 'glut'],
  galaxie: ['galaxie', 'finsternis', 'sternenstaub'],
  winter: ['winternacht', 'heiligenschein'],
  ohne: [],
};
const PAUSE = 0.9; // Ruhe zwischen zwei Durchläufen eines Emotes, der nicht im Kreis läuft

export async function start(canvas, calm) {
  const probe = document.createElement('canvas');
  if (!probe.getContext('webgl')) throw new Error('kein WebGL');
  await ready;
  const view = { yaw: -0.45, target: -0.45, velocity: 0, tint: [76, 226, 255], height: 52, center: 18.5 };
  let emote = null, playing = 0, worn = [], frame = 0, last = 0, turn = 0;
  const table = turntable(canvas, view, () => { if (calm) draw(0, 0); });

  function draw(t, delta) {
    if (!fit(canvas)) return;
    table.move(t, calm ? 0 : delta);
    playing += delta;
    const prop = emote?.art === 'requisite', shape = emote?.vorschau;
    // Bei Requisiten wären Flügel im Weg, genau wie im Launcher.
    const visible = prop ? [] : worn, wide = prop ? Math.max(shape.weit + 8, 72) : visible.some(({ entry }) => entry.slot === 'wings') ? 68 : 46;
    const goal = Math.max(emote ? shape.weit + 4 : 52, (wide * canvas.height) / canvas.width), soft = calm ? 1 : 1 - Math.exp(-delta * 6);
    view.height += (goal - view.height) * soft;
    view.center += ((emote ? shape.mitte : 18.5) - view.center) * soft;
    view.tint = mix(view.tint, parts(worn[0]?.set.farbe ?? 0x4ce2ff), soft);
    render(canvas, { yaw: view.yaw, pitch: 0.16, centerY: view.center, height: view.height }, view.tint, (scene) => {
      scene.platform(prop ? 24 : 13);
      const pose = emote && sample(emote, emote.einmal ? playing % (seconds(emote) + PAUSE) : playing);
      const figure = scene.character(t, 0, [Math.sin(t * 0.6) * 0.18, Math.sin(t * 0.9) * 0.05], pose ?? undefined);
      for (const { entry, set, image } of visible) scene.item(entry, set, image, { t, beat: t * 2, energy: 0, lean: 0.16 + 0.06 * Math.sin(t * 0.9) }, figure);
      if (pose) scene.props(pose);
    });
  }
  function loop(now) {
    const t = now / 1000;
    draw(t, Math.min(0.05, Math.max(0, t - last)));
    last = t;
    frame = requestAnimationFrame(loop);
  }
  const figure = {
    async wear(name) {
      const own = ++turn;
      const next = await Promise.all(OUTFITS[name].map(async (id) => {
        const entry = find(id), set = settings(entry);
        return { entry, set, image: await picture(entry, set) };
      }));
      if (own !== turn) return; // inzwischen wurde etwas anderes gewählt
      worn = next;
      if (calm) draw(0, 0);
      else table.spin();
    },
    play(id) {
      emote = findEmote(id) ?? null;
      playing = calm && emote ? emote.vorschau.bild / 24 : 0;
      if (calm) draw(0, 0);
    },
  };
  await figure.wear('nordlicht');
  draw(0, 0);
  // Gezeichnet wird nur, solange die Figur zu sehen ist.
  if (!calm) new IntersectionObserver(([{ isIntersecting }]) => {
    cancelAnimationFrame(frame);
    if (isIntersecting) frame = requestAnimationFrame(loop);
  }).observe(canvas);
  else addEventListener('resize', () => draw(0, 0));
  return figure;
}
