// Kleiner WebGL-Renderer für die Figur im Shop, auf dem Startbildschirm und auf der Seite „Skins“.
// Maße in Minecraft-Pixeln, Füße bei y = 0, die Figur blickt nach +z.
import { random, mix, rgb } from './cosmetics.js';
import { anchor, EDGE, mesh } from './cosmetics-mesh.js';
import { image as propImage } from './emotes.js';

const VERTEX = `attribute vec3 position;attribute vec2 uv;attribute vec3 normal;attribute vec2 look;
uniform vec4 projection;varying vec2 vUv;varying vec3 vNormal;varying vec2 vLook;
void main(){vUv=uv;vNormal=normal;vLook=look;
gl_Position=vec4(position.x*projection.x,position.y*projection.y,position.z*projection.z+projection.w,-position.z);}`;
// look.x: 0 = normal beleuchtet, 1 = leuchtet selbst, 2 = Partikel in Akzentfarbe, 3 und 4 = Körper und Leuchten eines Cosmetics, 5 = Requisite.
// look.y: Deckkraft, beim Körper eines Cosmetics seine Helligkeit.
const FRAGMENT = `precision mediump float;uniform sampler2D atlas;uniform vec3 tint;varying vec2 vUv;varying vec3 vNormal;varying vec2 vLook;
void main(){
  if(vLook.x>2.5){
    vec4 t=texture2D(atlas,vUv);
    if(vLook.x>4.5){if(t.a<.5)discard;gl_FragColor=vec4(t.rgb*(.52+.6*max(dot(normalize(vNormal),normalize(vec3(-.45,.75,.6))),0.)),1.);return;}
    if(vLook.x>3.5){gl_FragColor=t*vLook.y;return;}
    if(t.a<.1)discard;
    vec3 m=normalize(vNormal);if(m.z<0.)m=-m;
    gl_FragColor=vec4(t.rgb*vLook.y*(.6+.75*max(dot(m,normalize(vec3(-.45,.75,.6))),0.)),t.a);return;
  }
  if(vLook.x>1.5){gl_FragColor=vec4(tint*vLook.y,vLook.y);return;}
  vec4 texel=texture2D(atlas,vUv);if(texel.a<.05)discard;
  vec3 n=normalize(vNormal);if(n.z<0.)n=-n;
  float light=.5+.62*max(dot(n,normalize(vec3(-.45,.75,.6))),0.);
  vec3 color=texel.rgb*mix(light,1.12,vLook.x)+tint*pow(1.-n.z,3.)*smoothstep(.12,.4,n.z)*.3*(1.-.9*abs(n.y))*texel.a*(1.-vLook.x);
  gl_FragColor=vec4(color,texel.a)*vLook.y;
}`;
const ATLAS = 256;
const FIELDS = 10; // Zahlen je Eckpunkt
const FOV = Math.tan(Math.PI / 12);

/* ---------- Texturen ---------- */
const atlas = document.createElement('canvas');
atlas.width = atlas.height = ATLAS;
const pen = atlas.getContext('2d');
let shelfX = 0, shelfY = 0, shelfHeight = 0;

function region(width, height, paint) {
  if (shelfX + width > ATLAS) { shelfX = 0; shelfY += shelfHeight + 1; shelfHeight = 0; }
  const x0 = shelfX, y0 = shelfY, inset = 0.02;
  shelfX += width + 1;
  shelfHeight = Math.max(shelfHeight, height);
  if (shelfY + shelfHeight > ATLAS) throw new Error('Textur-Atlas ist voll');
  const draw = (t) => {
    pen.clearRect(x0, y0, width, height);
    paint((x, y, color) => { pen.fillStyle = color; pen.fillRect(x0 + x, y0 + y, 1, 1); }, t);
  };
  // Übernimmt einen Ausschnitt aus einem fertigen Bild.
  const place = (image, sx, sy) => {
    pen.clearRect(x0, y0, width, height);
    pen.drawImage(image, sx, sy, width, height, x0, y0, width, height);
  };
  draw(0);
  return { draw, place, x0, y0, uv: (a, b, c, d) => [(x0 + a + inset) / ATLAS, (y0 + b + inset) / ATLAS, (x0 + c - inset) / ATLAS, (y0 + d - inset) / ATLAS] };
}

let seed = 0;
// Einfarbige Fläche mit leichtem Rauschen, detail(x, y) kann einzelne Pixel umfärben.
function face(width, height, base, noise = 0.12, detail) {
  const id = ++seed;
  return region(width, height, (put) => {
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      put(x, y, rgb((detail?.(x, y) ?? base).map((value) => value * (1 - noise * random(x, y, id)))));
    }
  }).uv(0, 0, width, height);
}

const SKIN = [222, 170, 132], HAIR = [32, 52, 92], HOODIE = [22, 70, 116], HOODIE_DARK = [15, 48, 84], CYAN = [76, 226, 255], TEAL = [34, 232, 186];
const PANTS = [30, 38, 72], SHOES = [222, 240, 250], WHITE = [246, 250, 255], IRIS = [20, 120, 190], SNOW = [226, 240, 252];
const EMBLEM = { '3,5': CYAN, '4,5': CYAN, '2,6': CYAN, '5,6': TEAL, '2,7': CYAN, '3,8': TEAL, '4,8': TEAL, '5,8': TEAL };
const headSide = (flip) => face(8, 8, SKIN, 0.06, (x, y) => {
  const fromBack = flip ? 7 - x : x;
  return y < 2 || (fromBack < 3 && y < 7) || (fromBack < 5 && y < 4) ? HAIR : null;
});
const T = {
  headFront: face(8, 8, SKIN, 0.05, (x, y) => {
    if (y < 2 || (y === 2 && (x < 3 || x > 5)) || (y === 3 && (x === 0 || x === 7))) return HAIR;
    if (y === 4) return { 1: WHITE, 2: IRIS, 5: IRIS, 6: WHITE }[x];
    return y === 6 && (x === 3 || x === 4) ? [176, 112, 88] : null;
  }),
  headBack: face(8, 8, HAIR, 0.16, (x, y) => (y === 7 && x > 1 && x < 6 ? SKIN : null)),
  headLeft: headSide(true),
  headRight: headSide(false),
  headTop: face(8, 8, HAIR, 0.16),
  headBottom: face(8, 8, SKIN),
  bodyFront: face(8, 12, HOODIE, 0.1, (x, y) => {
    if (y === 0 && x > 1 && x < 6) return SKIN;
    if ((x === 2 || x === 5) && y > 0 && y < 4) return WHITE;
    return y > 10 ? HOODIE_DARK : EMBLEM[`${x},${y}`];
  }),
  bodyBack: face(8, 12, HOODIE, 0.1, (x, y) => ((y < 4 && x > 0 && x < 7) || y > 10 ? HOODIE_DARK : null)),
  bodySide: face(4, 12, HOODIE_DARK),
  shoulder: face(8, 4, HOODIE),
  arm: face(4, 12, HOODIE, 0.1, (x, y) => (y > 9 ? SKIN : y === 9 ? HOODIE_DARK : y === 8 ? CYAN : null)),
  armTop: face(4, 4, HOODIE),
  hand: face(4, 4, SKIN),
  leg: face(4, 12, PANTS, 0.14, (x, y) => (y > 9 ? SHOES : y === 9 ? CYAN : null)),
  hip: face(4, 4, PANTS),
  sole: face(4, 4, [150, 170, 190]),
  snow: face(18, 18, SNOW, 0.07),
  ice: face(18, 4, [86, 150, 220], 0.2, (x, y) => (y === 0 || (y === 1 && random(x, 0, 4) > 0.5) ? SNOW : null)),
};

/* ---------- Echter Skin ---------- */
const skinSpot = region(64, 64, () => {}), capeSpot = region(10, 16, () => {});
// Eine Textur im üblichen Würfelnetz von Minecraft: Ecke u, v und die Maße des Körperteils.
function net(u, v, width, height, depth) {
  const part = (x, y, w, h) => skinSpot.uv(u + x, v + y, u + x + w, v + y + h);
  const [left, top, right, bottom] = part(depth + width, 0, width, depth);
  return {
    top: part(depth, 0, width, depth), bottom: [left, bottom, right, top],
    right: part(0, depth, depth, height), front: part(depth, depth, width, height),
    left: part(depth + width, depth, depth, height), back: part(2 * depth + width, depth, width, height),
  };
}
// Je Körperteil der Körper selbst und die zweite Schicht darüber. arm ist die Breite der Arme.
const layers = (arm) => ({
  head: [net(0, 0, 8, 8, 8), net(32, 0, 8, 8, 8)],
  body: [net(16, 16, 8, 12, 4), net(16, 32, 8, 12, 4)],
  rightArm: [net(40, 16, arm, 12, 4), net(40, 32, arm, 12, 4)],
  leftArm: [net(32, 48, arm, 12, 4), net(48, 48, arm, 12, 4)],
  rightLeg: [net(0, 16, 4, 12, 4), net(0, 32, 4, 12, 4)],
  leftLeg: [net(16, 48, 4, 12, 4), net(0, 48, 4, 12, 4)],
});
const WIDE = layers(4), SLIM = layers(3);
let worn = null;
// Bestimmt das Aussehen der Figur: { image, slim, cape } oder null für die Beispielfigur.
export function wear(look) {
  if (look?.image && look.image !== worn?.image) skinSpot.place(look.image, 0, 0);
  if (look?.cape && look.cape !== worn?.cape) capeSpot.place(look.cape, 0, 0);
  const changed = look && (look.image !== worn?.image || (look.cape ?? null) !== (worn?.cape ?? null));
  worn = look;
  if (changed) upload();
}

// Der Skin-Editor malt immer in dasselbe Bild, wear merkt das nicht von selbst.
export function refreshSkin(image) {
  if (worn?.image !== image) return;
  skinSpot.place(image, 0, 0);
  upload();
}

/* ---------- Geometrie ---------- */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rotateX = ([x, y, z], angle) => [x, y * Math.cos(angle) - z * Math.sin(angle), y * Math.sin(angle) + z * Math.cos(angle)];
const rotateY = ([x, y, z], angle) => [x * Math.cos(angle) + z * Math.sin(angle), y, -x * Math.sin(angle) + z * Math.cos(angle)];
const rotateZ = ([x, y, z], angle) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), z];
const spin = ([x, y, z], [a, b, c, w]) => {
  const p = 2 * (b * z - c * y), q = 2 * (c * x - a * z), r = 2 * (a * y - b * x);
  return [x + w * p + b * r - c * q, y + w * q + c * p - a * r, z + w * r + a * q - b * p];
};
// Gelenke der Emotes: so weit unter dem Drehpunkt sitzen Taille, Ellbogen und Knie. SOFT Pixel darüber und darunter biegt es sich.
const JOINTS = { body: 7, ra: 4, la: 4, rl: 6, ll: 6 }, SOFT = 2, SLICES = 4;
// Biegt einen Punkt, gemessen vom Drehpunkt des Körperteils. Dieselbe Rechnung steht im Mod (Bend.java).
function bend([x, y, z], joint, [a, b, c, w]) {
  const s = (-y - joint + SOFT) / (2 * SOFT);
  if (s <= 0) return [x, y, z];
  const k = Math.min(1, s), long = Math.hypot(a * k, b * k, c * k, 1 - k + w * k), part = k < 1 ? [a * k / long, b * k / long, c * k / long, (1 - k + w * k) / long] : [a, b, c, w];
  const end = spin([0, -SOFT, 0], [a, b, c, w]), e = k * k, m = [end[0] * e, -joint + SOFT * (1 - k) ** 2 + end[1] * e, end[2] * e];
  return add(m, spin([x, s > 1 ? y + joint + SOFT : 0, z], part));
}
const around = (pivot, turn) => (point) => add(turn(sub(point, pivot)), pivot);

function createScene(view) {
  const opaque = [], translucent = [], bodies = new Map(), glows = new Map();
  const toView = (point) => {
    const [x, y, z] = rotateX(rotateY([point[0], point[1] - view.centerY, point[2]], view.yaw), view.pitch);
    return [x, y, z - view.distance];
  };
  // Ecken im Uhrzeigersinn ab links oben, von außen gesehen.
  function quad(points, [u0, v0, u1, v1], { glow = 0, alpha = 1, clear = false } = {}) {
    const corners = points.map(toView);
    push(corners, cross(sub(corners[1], corners[0]), sub(corners[3], corners[0])), [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], glow, alpha, clear);
  }
  function push(corners, normal, uv, glow, alpha, clear) {
    const target = clear ? translucent : opaque;
    for (const i of [0, 1, 2, 0, 2, 3]) target.push(...corners[i], ...uv[i], ...normal, glow, alpha);
  }
  function box([x0, y0, z0], [x1, y1, z1], faces, move = (point) => point) {
    const c = (x, y, z) => move([x, y, z]);
    quad([c(x0, y1, z1), c(x1, y1, z1), c(x1, y0, z1), c(x0, y0, z1)], faces.front);
    quad([c(x1, y1, z0), c(x0, y1, z0), c(x0, y0, z0), c(x1, y0, z0)], faces.back ?? faces.front);
    quad([c(x1, y1, z1), c(x1, y1, z0), c(x1, y0, z0), c(x1, y0, z1)], faces.left ?? faces.side ?? faces.front);
    quad([c(x0, y1, z0), c(x0, y1, z1), c(x0, y0, z1), c(x0, y0, z0)], faces.right ?? faces.side ?? faces.front);
    quad([c(x0, y1, z0), c(x1, y1, z0), c(x1, y1, z1), c(x0, y1, z1)], faces.top);
    quad([c(x0, y0, z1), c(x1, y0, z1), c(x1, y0, z0), c(x0, y0, z0)], faces.bottom);
  }

  // Zeichnet die Figur und liefert die Bewegungen von Körper und Kopf für angezogene Teile zurück. emote (aus sample) ersetzt die Haltung.
  // still: gerade Haltung, zum Bemalen.
  function character(t, lift, look, emote, still) {
    const straight = box;
    // Wie box, aber am Gelenk in Scheiben zerlegt und gebogen
    const bent = (name) => ([x0, y0, z0], [x1, y1, z1], faces) => {
      const { at, q, knick } = emote.bones[name], joint = JOINTS[name], pivot = { body: [0, 24, 0], ra: [-5, 22, 0], la: [5, 22, 0], rl: [-2, 12, 0], ll: [2, 12, 0] }[name];
      const cuts = [y1, ...Array.from({ length: SLICES + 1 }, (_, i) => pivot[1] - joint + SOFT - i * 2 * SOFT / SLICES), y0], c = (x, y, z) => add(spin(bend(sub([x, y, z], pivot), joint, knick), q), at);
      const wall = (points, [u0, v0, u1, v1], top, low) => { const v = (y) => v0 + (v1 - v0) * (y1 - y) / (y1 - y0); quad(points, [u0, v(top), u1, v(low)]); };
      for (let i = 0; i + 1 < cuts.length; i++) {
        const a = cuts[i], b = cuts[i + 1];
        wall([c(x0, a, z1), c(x1, a, z1), c(x1, b, z1), c(x0, b, z1)], faces.front, a, b);
        wall([c(x1, a, z0), c(x0, a, z0), c(x0, b, z0), c(x1, b, z0)], faces.back ?? faces.front, a, b);
        wall([c(x1, a, z1), c(x1, a, z0), c(x1, b, z0), c(x1, b, z1)], faces.left ?? faces.side ?? faces.front, a, b);
        wall([c(x0, a, z0), c(x0, a, z1), c(x0, b, z1), c(x0, b, z0)], faces.right ?? faces.side ?? faces.front, a, b);
      }
      quad([c(x0, y1, z0), c(x1, y1, z0), c(x1, y1, z1), c(x0, y1, z1)], faces.top);
      quad([c(x0, y0, z1), c(x1, y0, z1), c(x1, y0, z0), c(x0, y0, z0)], faces.bottom);
    };
    const breath = still ? -0.05 : Math.sin(t * 1.7) * 0.025;
    const swing = Math.sin(t * 1.1) * 0.06 + lift * 0.09;
    const bone = (name, pivot) => (point) => add(spin(sub(point, pivot), emote.bones[name].q), emote.bones[name].at);
    const body = emote ? bone('body', [0, 24, 0]) : (point) => [point[0], point[1] + lift, point[2]];
    const limb = (pivot, rx, rz) => {
      if (emote) return bone((pivot[0] < 0 ? 'r' : 'l') + (pivot[1] > 12 ? 'a' : 'l'), pivot);
      const move = around(pivot, (point) => rotateZ(rotateX(point, rx), rz));
      return (point) => body(move(point));
    };
    const turnHead = around([0, 24, 0], (point) => rotateY(rotateX(point, look[1]), look[0]));
    const head = emote ? bone('head', [0, 24, 0]) : (point) => body(turnHead(point));
    const arm = { front: T.arm, top: T.armTop, bottom: T.hand }, leg = { front: T.leg, top: T.hip, bottom: T.sole };
    const width = worn?.slim ? 3 : 4;
    const SHORT = { rightLeg: 'rl', leftLeg: 'll', rightArm: 'ra', leftArm: 'la', body: 'body' };
    const part = (name, from, to, example, move) => {
      const box = emote && SHORT[name] ? bent(SHORT[name]) : straight;
      if (!worn) return box(from, to, example, move);
      const [base, over] = (worn.slim ? SLIM : WIDE)[name], grow = name === 'head' ? 0.5 : 0.25;
      box(from, to, base, move);
      if (worn.bare) return; // nur der Körper, ohne die zweite Schicht
      box(from.map((value) => value - grow), to.map((value) => value + grow), over, move);
    };
    part('rightLeg', [-4, 0, -2], [0, 12, 2], leg, limb([-2, 12, 0], swing, 0));
    part('leftLeg', [0, 0, -2], [4, 12, 2], leg, limb([2, 12, 0], -swing, 0));
    part('body', [-4, 12, -2], [4, 24, 2], { front: T.bodyFront, back: T.bodyBack, side: T.bodySide, top: T.shoulder, bottom: T.shoulder }, body);
    part('rightArm', [-4 - width, 12, -2], [-4, 24, 2], arm, limb([-5, 22, 0], -swing * 1.3, -0.05 - breath - lift * 0.12));
    part('leftArm', [4, 12, -2], [4 + width, 24, 2], arm, limb([5, 22, 0], swing * 1.3, 0.05 + breath + lift * 0.12));
    part('head', [-4, 24, -4], [4, 32, 4], { front: T.headFront, back: T.headBack, left: T.headLeft, right: T.headRight, top: T.headTop, bottom: T.headBottom }, head);
    // Der Schild hängt am linken Arm und zeigt nach schräg vorn.
    const arm2 = limb([5, 22, 0], swing * 1.3, 0.05 + breath + lift * 0.12);
    return { body, head, ground: (point) => point, arm: (point) => arm2(add(rotateY(point, 0.75), [10, 14.5, 3])) };
  }
  function platform(size = 9) {
    box([-size, -4, -size], [size, 0, size], { front: T.ice, top: T.snow, bottom: T.snow });
  }

  // Umhang als Stoffgitter: jede Reihe hängt an der vorigen, die Welle läuft nach unten.
  function cape(texture, glow, t, energy, move) {
    const columns = 5, rows = 16, width = 10 / columns, thickness = 0.8;
    const grid = [];
    for (let column = 0; column <= columns; column++) {
      const x = -5 + column * width, line = [];
      let y = 24, z = -2.3;
      for (let row = 0; row <= rows; row++) {
        const k = row / rows;
        const angle = 0.16 + 0.1 * Math.sin(t * 0.9) + energy * 0.5 * (0.4 + k) + k * (0.2 + energy * 0.2) * Math.sin(t * 2.3 - row * 0.42 + column * 0.45);
        line.push({ inner: move([x, y, z]), outer: move([x, y + thickness * Math.sin(angle), z - thickness * Math.cos(angle)]) });
        y -= Math.cos(angle);
        z -= Math.sin(angle);
      }
      grid.push(line);
    }
    for (let column = 0; column < columns; column++) for (let row = 0; row < rows; row++) {
      const a = grid[column][row], b = grid[column + 1][row], c = grid[column + 1][row + 1], d = grid[column][row + 1];
      const uv = texture.uv(10 - (column + 1) * width, row, 10 - column * width, row + 1);
      quad([b.outer, a.outer, d.outer, c.outer], uv, { glow });
      quad([a.inner, b.inner, c.inner, d.inner], uv, { glow });
      if (column === 0) quad([a.outer, a.inner, d.inner, d.outer], uv);
      if (column === columns - 1) quad([b.inner, b.outer, c.outer, c.inner], uv);
      if (row === 0) quad([a.inner, a.outer, b.outer, b.inner], uv);
      if (row === rows - 1) quad([d.outer, d.inner, c.inner, c.outer], uv);
    }
  }
  function particle(position, size, alpha) {
    const [x, y, z] = toView(position);
    push([[x - size, y + size, z], [x + size, y + size, z], [x + size, y - size, z], [x - size, y - size, z]], [0, 0, 1], [[0, 0], [0, 0], [0, 0], [0, 0]], 2, alpha, true);
  }
  // Zeichnet ein Cosmetic. image kommt aus cosmetics-bake.js, pose: t, beat (Flügelschlag), energy (Wirbel) und lean (Umhang).
  function item(entry, set, image, pose, figure) {
    const move = figure[anchor(entry)];
    mesh(entry, set, pose, (points, [u0, v0, u1, v1], shines, strength) => {
      const corners = points.map((point) => toView(move(point))), normal = cross(sub(corners[1], corners[0]), sub(corners[3], corners[0]));
      const group = shines ? glows : bodies, key = shines ? image.glow : image.body;
      let list = group.get(key);
      if (!list) group.set(key, list = []);
      const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      for (const i of [0, 1, 2, 0, 2, 3]) list.push(...corners[i], ...uv[i], ...normal, shines ? 4 : 3, strength);
    }, (form, place, strength, mirrored) => {
      const { corners, faces, licht } = form, count = corners.length / 5, seen = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) seen.set(toView(move(place(corners[i * 5], corners[i * 5 + 1], corners[i * 5 + 2]))), i * 3);
      const open = (map, key) => map.get(key) ?? map.set(key, []).get(key);
      const body = open(bodies, image.body), glow = open(glows, image.glow), wide = 1 / image.body.width, sides = faces.length / 4, normals = new Float32Array(sides * 3), edge = new Float32Array(count * 3);
      for (let at = 0; at < faces.length; at += 4) {
        const a = faces[at] * 3, b = faces[at + 1] * 3, c = faces[at + 2] * 3, d = faces[at + 3] * 3;
        const ex = seen[c] - seen[a], ey = seen[c + 1] - seen[a + 1], ez = seen[c + 2] - seen[a + 2], fx = seen[d] - seen[b], fy = seen[d + 1] - seen[b + 1], fz = seen[d + 2] - seen[b + 2];
        let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
        const long = (mirrored ? -1 : 1) * (Math.hypot(nx, ny, nz) || 1);
        nx /= long; ny /= long; nz /= long;
        normals.set([nx, ny, nz], at / 4 * 3);
        for (let i = 0; i < 4; i++) { const p = faces[at + i] * 3; edge[p] += nx; edge[p + 1] += ny; edge[p + 2] += nz; }
      }
      for (let i = 0; i < edge.length; i += 3) { // Das Leuchten rückt an gemeinsamen Ecken gleich weit heraus, sonst klaffen Nähte
        const long = Math.hypot(edge[i], edge[i + 1], edge[i + 2]), by = long > 0.3 ? EDGE / long : 0;
        edge[i] *= by; edge[i + 1] *= by; edge[i + 2] *= by;
      }
      for (let at = 0; at < faces.length; at += 4) {
        const a = faces[at] * 3, [nx, ny, nz] = normals.subarray(at / 4 * 3, at / 4 * 3 + 3);
        if (nx * seen[a] + ny * seen[a + 1] + nz * seen[a + 2] >= 0) continue; // zeigt weg
        for (const i of faces[at + 2] === faces[at + 3] ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) {
          const n = faces[at + i], p = n * 3, u = corners[n * 5 + 3] * wide, v = corners[n * 5 + 4] * wide;
          if (!licht) body.push(seen[p], seen[p + 1], seen[p + 2], u, v, nx, ny, nz, 3, 1);
          glow.push(seen[p] + edge[p], seen[p + 1] + edge[p + 1], seen[p + 2] + edge[p + 2], u, v, nx, ny, nz, 4, strength);
        }
      }
    });
  }
  // Requisiten eines Emotes, siehe sample in emotes.js
  function props(emote) {
    let list = bodies.get(propImage);
    if (!list) bodies.set(propImage, list = []);
    for (const { at, q, size, tall, light, faces } of emote.parts) {
      if (size < 0.01) continue;
      for (let i = 0; i < faces.length; i += 20) {
        const corners = [0, 5, 10, 15].map((n) => toView(add(spin([faces[i + n] / 64 * size, faces[i + n + 1] / 64 * size * tall, faces[i + n + 2] / 64 * size], q), at)));
        const normal = cross(sub(corners[3], corners[0]), sub(corners[1], corners[0]));
        for (const n of [0, 1, 2, 0, 2, 3]) list.push(...corners[n], faces[i + n * 5 + 3] / 32767, faces[i + n * 5 + 4] / 32767, ...normal, light ? 1 : 5, 1);
      }
    }
  }
  const ownCape = (t, energy, figure) => cape(capeSpot, 0, t, energy, figure.body);
  return { opaque, translucent, bodies, glows, character, platform, particle, item, props, ownCape };
}

/* ---------- WebGL ---------- */
const surface = document.createElement('canvas');
const gl = surface.getContext('webgl', { alpha: true, antialias: true });
let uniforms, atlasTexture, sharp;

function setup() {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  uniforms = { projection: gl.getUniformLocation(program, 'projection'), tint: gl.getUniformLocation(program, 'tint') };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  let offset = 0;
  for (const [name, size] of [['position', 3], ['uv', 2], ['normal', 3], ['look', 2]]) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, FIELDS * 4, offset * 4);
    offset += size;
  }
  sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  atlasTexture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
if (gl) setup();
upload();

// Bilder der Cosmetics als eigene Texturen, die letzten 24 bleiben im Speicher der Grafikkarte.
const loaded = new Map();
function bind(canvas) {
  let texture = loaded.get(canvas);
  if (!texture) {
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    if (canvas === propImage) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); // Pixel bleiben Pixel
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  loaded.delete(canvas);
  loaded.set(canvas, texture);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [old, name] of loaded) {
    if (loaded.size <= 24) break;
    gl.deleteTexture(name);
    loaded.delete(old);
  }
}
function upload() {
  if (!gl) return;
  gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
}

// Welcher Bildpunkt des Skins an der Stelle px, py von target liegt: { x, y, outline } oder null. outline sind seine vier Ecken in target.
// wanted(x, y) sagt, ob dieser Bildpunkt zählt. Gerechnet wird mit denselben Flächen, die render zeichnet.
export function pick(target, view, px, py, build, wanted) {
  const { width, height } = target, distance = view.height / 2 / FOV, scene = createScene({ ...view, distance }), list = scene.opaque;
  build(scene);
  const ray = [(px / width * 2 - 1) * FOV * width / height, (1 - py / height * 2) * FOV, -1];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let best = null, near = Infinity;
  for (let at = 0; at < list.length; at += FIELDS * 6) { // je Viereck die Ecken 0, 1, 2, 0, 2, 3
    const corner = (n) => list.slice(at + n * FIELDS, at + n * FIELDS + 5), a = corner(0), b = corner(1), d = corner(5);
    const right = sub(b, a), down = sub(d, a), normal = cross(right, down), along = dot(normal, ray);
    if (Math.abs(along) < 1e-9) continue;
    const away = dot(normal, a) / along;
    if (away <= 0 || away >= near) continue;
    const point = sub(ray.map((value) => value * away), a), s = dot(point, right) / dot(right, right), t = dot(point, down) / dot(down, down);
    if (s < 0 || s >= 1 || t < 0 || t >= 1) continue;
    const u = (a[3] + (b[3] - a[3]) * s) * ATLAS - skinSpot.x0, v = (a[4] + (d[4] - a[4]) * t) * ATLAS - skinSpot.y0, x = Math.floor(u), y = Math.floor(v);
    if (x < 0 || y < 0 || x > 63 || y > 63 || !wanted(x, y)) continue;
    near = away;
    const wide = Math.round((b[3] - a[3]) * ATLAS), high = Math.round((d[4] - a[4]) * ATLAS);
    const column = Math.min(Math.abs(wide) - 1, Math.floor(s * Math.abs(wide))), row = Math.min(Math.abs(high) - 1, Math.floor(t * Math.abs(high)));
    best = {
      x, y, outline: [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, k]) => {
        const p = add(a, add(right.map((value) => value * (column + i) / Math.abs(wide)), down.map((value) => value * (row + k) / Math.abs(high))));
        return [(p[0] / -p[2] / FOV * height / width + 1) / 2 * width, (1 - p[1] / -p[2] / FOV) / 2 * height];
      }),
    };
  }
  return best;
}

// Zeichnet eine Szene und kopiert sie in das 2D-Canvas target.
// view: yaw, pitch, centerY und height (sichtbare Höhe). build(scene) füllt die Szene.
export function render(target, view, tint, build) {
  const { width, height } = target;
  if (!gl || !width || !height) return;
  if (surface.width < width || surface.height < height) {
    surface.width = Math.max(surface.width, width);
    surface.height = Math.max(surface.height, height);
  }
  const distance = view.height / 2 / FOV, near = 4, far = 400;
  const scene = createScene({ ...view, distance });
  build(scene);
  gl.viewport(0, 0, width, height);
  gl.clearColor(0, 0, 0, 0);
  gl.depthMask(true);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(uniforms.projection, height / width / FOV, 1 / FOV, (far + near) / (near - far), (2 * far * near) / (near - far));
  gl.uniform3fv(uniforms.tint, mix(tint, [255, 255, 255], 0.15).map((value) => value / 255));
  const paint = (vertices, writeDepth) => {
    if (!vertices.length) return;
    gl.depthMask(writeDepth);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / FIELDS);
  };
  gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
  paint(scene.opaque, true);
  for (const [group, writeDepth] of [[scene.bodies, true], [scene.glows, false]]) {
    for (const [canvas, vertices] of group) {
      bind(canvas);
      paint(vertices, writeDepth);
    }
  }
  gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
  paint(scene.translucent, false);
  const context = target.getContext('2d');
  context.clearRect(0, 0, width, height);
  context.drawImage(surface, 0, surface.height - height, width, height, 0, 0, width, height);
}
