// Baupläne der Cosmetics: Aus einem Teil und der Zeit werden Flächen im Raum. Maße in Minecraft-Pixeln, Füße bei y = 0,
// Blick nach +z. Der Mod hat dieselben Baupläne in CosmeticShapes.java, Änderungen immer an beiden Stellen machen.
// put(points, [u0, v0, u1, v1], leuchtet, stärke): Ecken links oben, rechts oben, rechts unten, links unten.
// solid(form, place, stärke, gespiegelt): ein fertiger Körper aus cosmetics-forms.js. place legt einen Bildpunkt [x, y, z] in den Raum.
import { FORMS } from './cosmetics-forms.js';

const { sin, cos, PI } = Math;
export const EDGE = 0.09; // So weit liegt das Leuchten vor dem Körper
const THICK = 0.9; // Umhang

const numbers = (text) => { const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)); return new Int16Array(bytes.buffer); };
const unpacked = new Map();
export function form(art) {
  if (!unpacked.has(art)) {
    const { e, f, licht } = FORMS[art], corners = Float32Array.from(numbers(e), (value) => value / 10);
    unpacked.set(art, { corners, faces: numbers(f), licht });
  }
  return unpacked.get(art);
}

export function mesh(entry, set, { t, beat, energy, lean = 0.16 }, put, solid) {
  const size = set.groesse, speed = set.tempo;
  const pulse = 0.86 + 0.14 * sin(t * 1.9 * Math.max(0.4, speed));
  // Beide Lagen: Körper und auf jeder Seite das Leuchten
  const plate = (points, normal, uv, strength = pulse) => {
    put(points, uv, false, 1);
    for (const side of [EDGE, -EDGE]) put(points.map((p) => p.map((value, axis) => value + normal[axis] * side)), uv, true, strength);
  };
  const forms = {
    // Zehn Spalten biegen sich beim Schlag, die Körper der Federn folgen ihnen. In der Mitte liegt der Schein, der über die Ränder hinausgeht.
    wings() {
      const columns = 10, width = 27 * size, step = width / columns, root = 20.5 + set.hoehe, top = root + width * 0.57, bottom = root - width * 0.43, unit = width / 256, own = form(entry.art);
      for (const side of [-1, 1]) {
        const xs = [side * 0.9], zs = [-2.5], angles = [];
        for (let i = 0; i < columns; i++) {
          const k = i / columns, angle = 0.36 + 0.26 * sin(beat - k * 1.5) + 0.42 * k + 0.12 * k * sin(beat * 2 - k * 2);
          angles.push(angle);
          xs.push(xs[i] + side * step * cos(angle));
          zs.push(zs[i] - step * sin(angle));
          put([[xs[i], top, zs[i]], [xs[i + 1], top, zs[i + 1]], [xs[i + 1], bottom, zs[i + 1]], [xs[i], bottom, zs[i]]], [k, 0, k + 1 / columns, 1], true, pulse * (0.92 + 0.08 * sin(t * 3 - k * 5)));
        }
        const joints = [angles[0], ...angles.slice(1).map((angle, i) => (angle + angles[i]) / 2), angles[columns - 1]];
        solid(own, (x, y, z) => {
          const at = x / 25.6, i = Math.min(columns - 1, Math.max(0, Math.floor(at))), k = at - i, angle = joints[i] + (joints[i + 1] - joints[i]) * Math.min(1, Math.max(0, k)), out = z * unit;
          return [xs[i] + (xs[i + 1] - xs[i]) * k + side * sin(angle) * out, top - y * unit, zs[i] + (zs[i + 1] - zs[i]) * k + cos(angle) * out];
        }, pulse, side < 0);
      }
    },
    cape() {
      const columns = 6, rows = 16, wide = 10 / columns, grid = [];
      for (let c = 0; c <= columns; c++) {
        const line = [];
        let y = 24, z = -2.35;
        for (let r = 0; r <= rows; r++) {
          const k = r / rows, angle = lean * (0.55 + 0.75 * k) + (0.03 + k * (0.13 + energy * 0.2)) * speed * sin(t * 2.3 - r * 0.42 + c * 0.4);
          line.push([-5 + c * wide, y, z, sin(angle), cos(angle)]);
          y -= cos(angle);
          z -= sin(angle);
        }
        grid.push(line);
      }
      const at = ([x, y, z, s, c], out) => [x, y + out * s, z - out * c];
      for (let c = 0; c < columns; c++) for (let r = 0; r < rows; r++) {
        const a = grid[c][r], b = grid[c + 1][r], d = grid[c + 1][r + 1], e = grid[c][r + 1];
        const uv = [(1 - (c + 1) / columns) * 0.625, r / rows, (1 - c / columns) * 0.625, (r + 1) / rows];
        put([at(b, THICK), at(a, THICK), at(e, THICK), at(d, THICK)], uv, false, 1);
        put([at(b, THICK + EDGE), at(a, THICK + EDGE), at(e, THICK + EDGE), at(d, THICK + EDGE)], uv, true, pulse);
        put([at(a, 0), at(b, 0), at(d, 0), at(e, 0)], uv, false, 0.45);
        if (c === 0) put([at(a, THICK), at(a, 0), at(e, 0), at(e, THICK)], uv, false, 0.6);
        if (c === columns - 1) put([at(b, 0), at(b, THICK), at(d, THICK), at(d, 0)], uv, false, 0.6);
        if (r === rows - 1) put([at(e, THICK), at(e, 0), at(d, 0), at(d, THICK)], uv, false, 0.6);
      }
    },
    // Um den Ursprung, Vorderseite nach +z. Wer ihn hält, legt ihn an die richtige Stelle.
    shield() {
      const half = 15 * size, unit = half / 128;
      const z = -3 * unit;
      put([[-half, half, z], [half, half, z], [half, -half, z], [-half, -half, z]], [0, 0, 1, 1], true, pulse);
      solid(form(entry.art), (x, y, z) => [(x - 128) * unit, (128 - y) * unit, z * unit], pulse, false);
    },
    // Scheibe hinter dem Kopf
    disc() {
      const half = 11.5 * size, unit = half / 128, y = 29 + set.hoehe, turn = t * 0.35 * speed, c = cos(turn), s = sin(turn), own = form(entry.art);
      const at = (a, b, z) => [a * c - b * s, y + a * s + b * c, -6.6 + z];
      for (const [z, strength] of [[-1.1, 0.35], [0, 1], [1.1, 0.35]]) put([at(-half, half, z), at(half, half, z), at(half, -half, z), at(-half, -half, z)], [0, 0, 1, 1], true, pulse * strength);
      solid(own, (x, v, z) => at((x - 128) * unit, (128 - v) * unit, z * unit), own.licht ? pulse * 0.6 : pulse, false);
    },
    crown() {
      const radius = 4.75 * size, unit = radius / 32, low = 30.3 + set.hoehe + 0.25 * sin(t * 1.6 * speed), high = low + 8.4 * size, corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
      const at = (x, y, z) => {
        const i = Math.min(3, Math.floor(x / 64)), k = x / 64 - i, [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4], reach = radius + z * unit;
        return [(ax + (bx - ax) * k) * reach, high - (y / 96) * 8.4 * size, (az + (bz - az) * k) * reach];
      };
      for (let i = 0; i < 4; i++) {
        const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4], reach = radius + 0.5;
        put([[ax * reach, high, az * reach], [bx * reach, high, bz * reach], [bx * reach, low, bz * reach], [ax * reach, low, az * reach]], [i / 4, 0, (i + 1) / 4, 0.375], true, pulse * 0.7);
      }
      solid(form(entry.art), at, pulse, false);
    },
    horns() {
      const width = 9.5 * size, unit = width / 128, y = 30.5 + set.hoehe, tilt = 0.22;
      for (const side of [-1, 1]) {
        const at = (a, b, z) => { const up = width * 0.81 - b * unit; return [side * (3.2 + a * unit), y + up, 0.6 - up * tilt + z * unit]; };
        put([at(0, 0, 0), at(128, 0, 0), at(128, 128, 0), at(0, 128, 0)], [0, 0, 1, 1], true, pulse);
        solid(form(entry.art), at, pulse, side < 0);
      }
    },
    halo() {
      const half = 7 * size, unit = half / 128, y = 36 + set.hoehe + 0.4 * sin(t * 1.6 * speed), turn = t * 0.5 * speed, c = cos(turn), s = sin(turn);
      const at = (a, b, up) => { const x = a * c - b * s, z = a * s + b * c; return [x, y + up - z * 0.14, z]; };
      put([at(-half, half, 0), at(half, half, 0), at(half, -half, 0), at(-half, -half, 0)], [0, 0, 1, 1], true, pulse);
      solid(form(entry.art), (x, v, z) => at((x - 128) * unit, (v - 128) * unit, z * unit), pulse * 0.7, false);
    },
    circle() {
      const half = 17 * size;
      for (const [y, way, strength] of [[0.3, 1, 1], [1.1, 1, 0.4], [1.9, 1, 0.18]]) {
        const turn = t * 0.4 * speed * way, corner = (a, b) => [half * (a * cos(turn) - b * sin(turn)), y, half * (a * sin(turn) + b * cos(turn))];
        put([corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)], [0, 0, 1, 1], true, pulse * strength);
      }
    },
    embers() { sparks(34, [0, 0, 0.25, 0.25], (k, life) => [k * 6.283 + sin(life * 5 + k * 40) * 0.5 + t * 0.3 * speed, (6 + 11 * chance(k, 1)) * size * (1 - life * 0.25), life * 40, 0.7 + chance(k, 2) * 0.9]); },
    stars() { sparks(26, [0.25, 0, 0.5, 0.25], (k, life) => [k * 6.283 + t * (0.4 + chance(k, 4) * 0.6) * speed, (9 + 7 * chance(k, 1)) * size, 4 + 30 * chance(k, 3) + 2.5 * sin(t * speed + k * 30), (1.2 + chance(k, 2) * 1.6) * (0.75 + 0.25 * sin(t * 5 + k * 60))]); },
  };
  // Funken: drei gekreuzte Flächen, so sieht man sie von überall
  function sparks(count, uv, place) {
    for (let i = 0; i < count; i++) {
      const k = i / count, life = (chance(k, 5) + t * (0.12 + chance(k, 6) * 0.14) * Math.max(speed, 0.05)) % 1, [angle, radius, y, s] = place(k, life);
      const x = cos(angle) * radius, z = sin(angle) * radius, strength = Math.min(1, 6 * life, 3 * (1 - life));
      put([[x - s, y + s, z], [x + s, y + s, z], [x + s, y - s, z], [x - s, y - s, z]], uv, true, strength);
      put([[x, y + s, z - s], [x, y + s, z + s], [x, y - s, z + s], [x, y - s, z - s]], uv, true, strength);
      put([[x - s, y, z - s], [x + s, y, z - s], [x + s, y, z + s], [x - s, y, z + s]], uv, true, strength);
    }
  }
  forms[entry.form]();
}
export const chance = (k, n) => { const value = sin(k * 1271 + n * 311.7) * 43758.5453; return value - Math.floor(value); };
// Wohin ein Teil gehört: an den Körper, an den Kopf, auf den Boden oder an den Arm.
export const anchor = (entry) => ({ head: 'head', aura: 'ground', shield: 'arm' })[entry.slot] ?? 'body';
