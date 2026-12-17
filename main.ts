// main.ts — "First Pour": a tiny, sleepy owl barista in a cozy café apron, one eye
// half-shut and feathers ruffled, carefully pouring steamed milk into a ceramic
// mug to reveal a hilariously crooked latte-art heart. Writes /output/entry.png
// (1024x1024 PNG under 1 MiB). Pure TypeScript, own rasterizer, no network.
import { mkdirSync, writeFileSync } from 'node:fs';
import { Layer, Path, hex, mix, linear, radial, fbm, rng, clamp, smooth } from './src/raster.ts';
import type { RGBA } from './src/raster.ts';
import { encodePNG } from './src/png.ts';
import { textLines, textWidth } from './src/letters.ts';

const SIZE = 1024;
const SS = 3;
const OUT_DIR = process.env.OUT_DIR ?? '/output';
const MAX_BYTES = 1_048_576;
const C = hex;

type Pt = [number, number];
type M = [number, number, number, number, number, number];
const T = (tx: number, ty: number, rot = 0, sx = 1, sy = sx): M => {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [c * sx, s * sx, -s * sy, c * sy, tx, ty];
};
const P = (m?: M) => new Path(m);
const ap = (m: M, x: number, y: number): Pt => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

// ---------------------------------------------------------------- palette
const PAL = {
  wall: C('#ecc699'), wallDeep: C('#c98f5e'), wood: C('#b8794a'), woodLite: C('#dca372'), woodDark: C('#7c4824'),
  owl: C('#b4783f'), owlDark: C('#7d4c22'), owlLite: C('#d9a46a'), belly: C('#f4e2c4'), disc: C('#f1d7b0'),
  iris: C('#f2a91f'), pupil: C('#20140c'), beak: C('#f0b43c'),
  apron: C('#3f6f57'), apronDark: C('#2c5242'), apronLite: C('#5b8f72'),
  mug: C('#7fb3a5'), mugDark: C('#4f8577'), mugLite: C('#b5dbd0'),
  crema: C('#c4823f'), cremaDark: C('#7a431b'), foam: C('#fff8ec'), foamShade: C('#efdcc0'),
  steel: C('#d8dfe4'), steelDark: C('#8a99a4'), steelHi: C('#ffffff'),
  milk: C('#fffaf2'),
};

// ---------------------------------------------------------------- café backdrop
function drawCafe(L: Layer) {
  L.fill(P().rect(0, 0, SIZE, 700), linear(0, 0, 0, 700, [[0, C('#e3b583')], [1, PAL.wall]]));
  // wainscot panels low on the wall
  L.fill(P().rect(0, 470, SIZE, 230), C('#a8693d'));
  for (let x = 20; x < SIZE; x += 150) L.fill(P().roundRect(x, 492, 126, 190, 10), C('#b97c4c'));
  // big arched morning window, left
  const wx = 40, wy = 40, ww = 360, wh = 400;
  L.fill(P().roundRect(wx - 16, wy - 16, ww + 32, wh + 32, 30), C('#8c5a33'));
  L.fill(P().roundRect(wx, wy, ww, wh, 22), radial(wx + ww * 0.4, wy + wh * 0.75, ww, wh, [[0, C('#fff3cf')], [0.5, C('#ffd59a')], [1, C('#f3a978')]]));
  L.fill(P().circle(wx + ww * 0.45, wy + wh * 0.78, 70), C('#fffbe8', 0.9));
  L.fill(P().moveTo(wx, wy + wh * 0.8).cubicTo(wx + 120, wy + wh * 0.68, wx + 240, wy + wh * 0.86, wx + ww, wy + wh * 0.74).lineTo(wx + ww, wy + wh).lineTo(wx, wy + wh), C('#c98b7a'));
  L.fill(P().rect(wx + ww / 2 - 7, wy, 14, wh), C('#8c5a33'));
  L.fill(P().rect(wx, wy + wh * 0.45, ww, 14), C('#8c5a33'));
  // pendant lamps glowing warm
  for (const lx of [520, 760]) {
    L.stroke([[lx, 0], [lx, 90]], 4, C('#4a2e1a'));
    L.fill(P().moveTo(lx - 60, 150).quadTo(lx - 50, 90, lx, 88).quadTo(lx + 50, 90, lx + 60, 150), C('#2f4a3e'));
    L.fill(P().ellipse(lx, 150, 60, 12), C('#ffe7a8'));
  }
  // shelf of mugs on the right wall
  L.fill(P().roundRect(600, 300, 400, 18, 6), PAL.woodDark);
  const cols = ['#e07a5f', '#f2cc8f', '#81b29a', '#f4f1de', '#e07a5f', '#3d405b'];
  for (let i = 0; i < 6; i++) {
    const mx = 625 + i * 64;
    L.fill(P().roundRect(mx, 236, 46, 64, 10), C(cols[i]));
    L.stroke([[mx + 46, 250], [mx + 58, 258], [mx + 46, 280]], 6, C(cols[i]));
  }
  // chalkboard menu
  L.fill(P().roundRect(450, 200, 120, 160, 10), C('#6b4528'));
  L.fill(P().roundRect(458, 208, 104, 144, 6), C('#2d3a33'));
  for (let i = 0; i < 5; i++) L.stroke([[472, 236 + i * 24], [540 - (i % 2) * 20, 236 + i * 24]], 4, C('#e8e2d0', 0.7));
  // espresso machine, glinting chrome, right
  L.fill(P().roundRect(760, 380, 250, 300, 24), linear(760, 0, 1010, 0, [[0, C('#9aa7b0')], [0.4, C('#eef2f4')], [1, C('#7d8b95')]]));
  L.fill(P().roundRect(780, 420, 210, 70, 14), C('#3a3330'));
  L.fill(P().circle(830, 455, 20), C('#e8d9b5'));
  L.fill(P().circle(940, 455, 20), C('#e8d9b5'));
  L.fill(P().roundRect(800, 520, 70, 40, 10), C('#2b2522'));
  // a potted fern
  L.fill(P().moveTo(420, 470).lineTo(500, 470).lineTo(490, 420).lineTo(430, 420), C('#c96f4a'));
  for (let i = 0; i < 9; i++) L.fill(P(T(460, 420, -1.2 + i * 0.3)).ellipse(0, -40, 10, 42), C(i % 2 ? '#5f9b5f' : '#4c874f'));
}

function drawCounter(L: Layer) {
  const top = 690;
  L.fill(P().rect(0, top, SIZE, SIZE - top), (x, y) => {
    const g = fbm(x * 0.005, y * 0.05, 4, 4);
    return mix(PAL.woodLite, PAL.wood, clamp((y - top) / 330) * 0.6 + g * 0.4);
  });
  L.fill(P().rect(0, top, SIZE, 8), C('#6a3a18', 0.4));
}

// ---------------------------------------------------------------- the mug and its crooked heart
const MUG = { cx: 650, cy: 736, rx: 210, ry: 112 };

function heartPoint(t: number): Pt {
  // the textbook heart (x right, y up)...
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [x, y];
}
/** ...poured by a drowsy owl: one lobe ballooned, the other shrunk and slumped,
 * the point dragged off sideways into a wobbly tail. Returns surface coords. */
function crookedHeart(): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < 160; i++) {
    const t = (i / 160) * Math.PI * 2;
    let [x, y] = heartPoint(t);
    if (x < 0) { x *= 1.24; y = y * 1.12 + 1; } else { x *= 0.8; y = y * 0.84 - 1.2; }
    // drag the bottom point sideways into a wobbly tail
    const tip = smooth(-6, -17, y);
    x += tip * 8 + Math.sin(y * 0.8) * tip * 1.5;
    y -= tip * 2.5;
    pts.push([x, y]);
  }
  return pts;
}
/** surface (u right, v up, ~-20..20) → screen, seen from above at an angle */
function onSurface(u: number, v: number, k = 6.6, rot = 0.2): Pt {
  const c = Math.cos(rot), s = Math.sin(rot);
  const x = u * c - v * s, y = u * s + v * c;
  // the foam is drawn a touch less foreshortened than the rim, so the gag reads
  return [MUG.cx - 26 + x * k, MUG.cy + 2 - y * k * 0.7];
}

function drawMug(L: Layer) {
  const { cx, cy, rx, ry } = MUG;
  const bottom = 930;
  // saucer
  L.fill(P().ellipse(cx, bottom + 6, rx + 74, 62), C('#c9a27e'));
  L.fill(P().ellipse(cx, bottom, rx + 70, 58), linear(0, bottom - 60, 0, bottom + 60, [[0, C('#fffaf1')], [1, C('#e8d6bd')]]));
  L.fill(P().ellipse(cx, bottom - 4, rx - 10, 34), C('#e2ccad'));
  // handle
  L.stroke([[cx + rx - 10, cy + 40], [cx + rx + 60, cy + 50], [cx + rx + 70, cy + 120], [cx + rx - 6, cy + 160]], 30, PAL.mugDark);
  L.stroke([[cx + rx - 10, cy + 38], [cx + rx + 56, cy + 48], [cx + rx + 64, cy + 116], [cx + rx - 6, cy + 156]], 20, PAL.mug);
  // body: a slightly tapering bowl
  const body = P().moveTo(cx - rx, cy).cubicTo(cx - rx, cy + 120, cx - rx + 30, bottom - 30, cx - rx + 70, bottom - 10)
    .quadTo(cx, bottom + 20, cx + rx - 70, bottom - 10).cubicTo(cx + rx - 30, bottom - 30, cx + rx, cy + 120, cx + rx, cy);
  L.fill(body, linear(cx - rx, 0, cx + rx, 0, [[0, PAL.mugDark], [0.28, PAL.mug], [0.45, PAL.mugLite], [0.7, PAL.mug], [1, PAL.mugDark]]));
  // a hand-thrown glaze drip band
  L.fill(P().moveTo(cx - rx, cy + 30).quadTo(cx, cy + 30 + ry, cx + rx, cy + 30).lineTo(cx + rx, cy + 4).quadTo(cx, cy + ry + 4, cx - rx, cy + 4), C('#e8e0cc'));
  // rim and coffee surface
  L.fill(P().ellipse(cx, cy, rx, ry), PAL.mugLite);
  L.fill(P().ellipse(cx, cy + 3, rx - 14, ry - 10), radial(cx - 10, cy + 6, rx - 14, ry - 10, [[0, PAL.crema], [0.75, C('#b06f33')], [1, PAL.cremaDark]]));
  // a ring of microfoam round the edge
  L.stroke(P().ellipse(cx, cy + 3, rx - 24, ry - 18).polys[0], 6, C('#f0dcc0', 0.6), 1, true);
  // the crooked heart: shadow, foam, inner sheen
  const heart = crookedHeart();
  L.fill(P().poly(heart.map(([u, v]) => onSurface(u + 0.4, v - 0.5))), C('#8a4d22', 0.5));
  L.fill(P().poly(heart.map(([u, v]) => onSurface(u, v))), PAL.foam);
  L.fill(P().poly(heart.map(([u, v]) => onSurface(u * 0.8 - 1.2, v * 0.8 + 1))), C('#ffffff', 0.55));
  // rim highlight
  L.stroke(P().ellipse(cx, cy, rx - 4, ry - 4, 0, Math.PI * 1.05, Math.PI * 1.6).polys[0], 4, C('#ffffff', 0.7));
}

// ---------------------------------------------------------------- the owl
function drawOwl(L: Layer, rnd: () => number) {
  const ox = 300, feet = 868;
  // tail and feet
  L.fill(P().moveTo(ox - 40, feet - 30).lineTo(ox - 10, feet + 10).lineTo(ox + 20, feet - 30), PAL.owlDark);
  for (const dx of [-44, 30]) {
    for (let k = -1; k <= 1; k++) L.fill(P().ellipse(ox + dx + k * 12, feet + 4, 8, 12, k * 0.3), C('#e59b2e'));
  }
  // body: a round egg of tawny feathers
  const body = P().blob([[ox - 130, feet - 70], [ox - 150, feet - 200], [ox - 120, feet - 330], [ox, feet - 400], [ox + 120, feet - 330], [ox + 150, feet - 200], [ox + 130, feet - 70], [ox, feet - 10]]);
  L.fill(body, radial(ox - 40, feet - 300, 220, 300, [[0, PAL.owlLite], [0.6, PAL.owl], [1, PAL.owlDark]]));
  // belly with chevron feather marks
  L.fill(P().ellipse(ox, feet - 150, 100, 130), PAL.belly);
  for (let r = 0; r < 4; r++) for (let c = -2; c <= 2; c++) {
    const x = ox + c * 34 + (r % 2) * 17, y = feet - 230 + r * 34;
    if (Math.hypot((x - ox) / 90, (y - feet + 150) / 120) > 0.95) continue;
    L.stroke([[x - 9, y - 4], [x, y + 4], [x + 9, y - 4]], 3.5, C('#c89a68'));
  }
  // the café apron: deep green, a neck strap, a pocket, a TRAINEE badge
  const apron = P().moveTo(ox - 96, feet - 230).lineTo(ox + 96, feet - 230).cubicTo(ox + 112, feet - 150, ox + 112, feet - 70, ox + 96, feet - 30)
    .quadTo(ox, feet - 10, ox - 96, feet - 30).cubicTo(ox - 112, feet - 70, ox - 112, feet - 150, ox - 96, feet - 230);
  L.fill(apron, linear(ox - 110, 0, ox + 110, 0, [[0, PAL.apronDark], [0.4, PAL.apron], [0.7, PAL.apronLite], [1, PAL.apronDark]]));
  L.stroke([[ox - 80, feet - 228], [ox - 40, feet - 320]], 10, PAL.apronDark);
  L.stroke([[ox + 80, feet - 228], [ox + 40, feet - 320]], 10, PAL.apronDark);
  L.fill(P().roundRect(ox - 50, feet - 140, 100, 60, 10), PAL.apronDark);
  L.stroke([[ox - 44, feet - 134], [ox + 44, feet - 134]], 2, C('#8fc0a5', 0.8));
  L.fill(P().ellipse(ox, feet - 112, 12, 16, 0.4), C('#6b3f1e'));
  L.stroke([[ox - 4, feet - 124], [ox + 4, feet - 100]], 2.5, C('#c08a5a'));
  // the badge
  const bw = textWidth('TRAINEE', 15) + 22;
  L.fill(P().roundRect(ox - 20 - bw / 2, feet - 212, bw, 30, 8), C('#fff6e4'));
  L.stroke(P().roundRect(ox - 20 - bw / 2, feet - 212, bw, 30, 8).polys[0], 3, C('#d2453a'), 1, true);
  for (const ln of textLines('TRAINEE', ox - 20 - bw / 2 + 11, feet - 205, 15)) L.stroke(ln, 3, C('#d2453a'));

  // head: the facial disc, ruffled tufts
  const hy = feet - 330;
  for (const [dx, a, len] of [[-70, -0.55, 70], [-46, -0.2, 54], [62, 0.5, 72], [86, 0.95, 50], [10, -0.05, 46]] as [number, number, number][]) {
    L.fill(P(T(ox + dx, hy - 50, a)).moveTo(-14, 10).quadTo(-10, -len * 0.6, 0, -len).quadTo(10, -len * 0.6, 14, 10), PAL.owlDark);
    L.fill(P(T(ox + dx, hy - 50, a)).moveTo(-8, 6).quadTo(-6, -len * 0.5, 0, -len * 0.85).quadTo(6, -len * 0.5, 8, 6), PAL.owl);
  }
  // cheek ruffles poking out of the outline
  for (const [x, y, a] of [[ox - 150, hy + 30, -2.2], [ox - 156, hy + 70, -1.9], [ox + 150, hy + 40, 2.3]] as [number, number, number][]) {
    L.fill(P(T(x, y, a)).moveTo(-10, 0).quadTo(0, -34, 10, 0), PAL.owl);
  }
  // and a few rumpled feathers sticking out along the body: bed-head, all over
  for (const [x, y, a, l] of [[ox - 146, feet - 210, -1.75, 30], [ox - 150, feet - 160, -1.5, 24], [ox - 138, feet - 262, -2.1, 26], [ox + 118, feet - 312, 0.9, 26]] as [number, number, number, number][]) {
    L.fill(P(T(x, y, a)).moveTo(-11, 2).quadTo(-2, -l * 0.7, 4, -l).quadTo(6, -l * 0.5, 11, 2), PAL.owlDark);
    L.fill(P(T(x, y, a)).moveTo(-6, 2).quadTo(-1, -l * 0.55, 3, -l * 0.8).quadTo(4, -l * 0.4, 6, 2), PAL.owl);
  }
  L.fill(P().ellipse(ox - 58, hy, 78, 74), PAL.disc);
  L.fill(P().ellipse(ox + 58, hy, 78, 74), PAL.disc);
  L.fill(P().ellipse(ox, hy + 20, 60, 50), PAL.disc);
  // eyes: the left wide open (if bleary), the right one half-shut
  const eye = (ex: number, ey: number, lid: number) => {
    L.fill(P().circle(ex, ey, 44), C('#5a351a'));
    L.fill(P().circle(ex, ey, 40), C('#fffaf0'));
    L.fill(P().circle(ex + 8, ey + 10, 29), PAL.iris);
    L.fill(P().circle(ex + 10, ey + 13, 17), PAL.pupil);
    L.fill(P().circle(ex + 2, ey + 2, 7), C('#ffffff'));
    if (lid > 0) {
      // the heavy eyelid: the part of the eye circle above a gently sagging line
      const R = 42, ly = ey - R + 2 * R * lid;
      const phi = Math.asin(clamp((ly - ey) / R, -1, 1));
      const lidP = P().ellipse(ex, ey, R, R, 0, Math.PI - phi, Math.PI * 2 + phi);
      const xr = ex + Math.cos(phi) * R, xl = ex - Math.cos(phi) * R;
      lidP.quadTo(ex, ly + 14, xl, ly);
      L.fill(lidP, linear(ex, ey - R, ex, ly + 10, [[0, PAL.owlLite], [1, PAL.owl]]));
      const lash: Pt[] = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12, u = 1 - t;
        lash.push([u * u * xr + 2 * u * t * ex + t * t * xl, u * u * ly + 2 * u * t * (ly + 14) + t * t * ly]);
      }
      L.stroke(lash, (t) => 3 + 3 * Math.sin(Math.PI * t), C('#4a2a12'));
    }
  };
  eye(ox - 58, hy, 0.16);
  eye(ox + 58, hy, 0.6);
  // beak
  L.fill(P().moveTo(ox - 14, hy + 30).quadTo(ox, hy + 22, ox + 14, hy + 30).quadTo(ox + 4, hy + 60, ox, hy + 66).quadTo(ox - 4, hy + 60, ox - 14, hy + 30), PAL.beak);
  // sleepy blush
  L.fill(P().ellipse(ox - 100, hy + 54, 22, 12), C('#ff9a8a', 0.55));
  L.fill(P().ellipse(ox + 100, hy + 54, 22, 12), C('#ff9a8a', 0.55));
  void rnd;
}

/** The steel pitcher, tipped by both wings, and the steamed milk stream. */
function drawPour(L: Layer) {
  const pm = T(520, 560, 0.86, 0.85);
  // far wing, under the pitcher
  L.fill(P(T(440, 690, -0.5)).ellipse(0, 0, 36, 80), PAL.owlDark);
  // pitcher body
  L.fill(P(pm).moveTo(-70, -80).lineTo(70, -80).lineTo(88, 90).quadTo(0, 110, -88, 90), linear(...ap(pm, -90, 0), ...ap(pm, 90, 0), [[0, PAL.steelDark], [0.35, PAL.steel], [0.5, PAL.steelHi], [0.8, PAL.steel], [1, PAL.steelDark]]));
  L.fill(P(pm).moveTo(70, -80).quadTo(110, -110, 128, -104).quadTo(100, -80, 76, -50), PAL.steel);
  L.fill(P(pm).ellipse(0, -80, 70, 14), C('#b7c2ca'));
  // handle
  L.stroke([ap(pm, -70, -50), ap(pm, -120, -30), ap(pm, -118, 40), ap(pm, -80, 60)], 18, PAL.steelDark);
  // the milk: a smooth ribbon from the spout to the heart's tail
  const spout = ap(pm, 124, -104);
  const land = onSurface(6.5, -19);
  const stream: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    stream.push([spout[0] + (land[0] - spout[0]) * t + Math.sin(t * Math.PI) * 44, spout[1] + (land[1] - spout[1]) * t * t * 0.9 + (land[1] - spout[1]) * 0.1 * t]);
  }
  L.stroke(stream, (t) => 16 - t * 7, PAL.milk);
  L.stroke(stream.map(([x, y]) => [x - 3, y] as Pt), (t) => 4 - t * 2, C('#ffffff'));
  // a little foam splash where it lands
  for (let k = 0; k < 6; k++) L.fill(P().circle(land[0] - 18 + k * 7, land[1] - 6 - (k % 2) * 5, 4), C('#fffaf2', 0.9));
  // near wing, gripping the handle
  const wm = T(420, 640, -1.25, 0.85);
  L.fill(P(wm).blob([[-36, -90], [30, -84], [44, 20], [10, 96], [-30, 60]]), PAL.owl);
  for (let k = 0; k < 4; k++) L.stroke([ap(wm, -20 + k * 14, -40), ap(wm, -16 + k * 12, 60)], 3, C('#8c5a2c', 0.7));
  // wing-tip feathers curled carefully round the pitcher's base
  for (let k = 0; k < 3; k++) {
    const [fx, fy] = ap(pm, -44 + k * 26, 96);
    L.fill(P(T(fx, fy, 0.86 + 0.2 - k * 0.1)).ellipse(0, -6, 13, 26), PAL.owlDark);
    L.fill(P(T(fx, fy, 0.86 + 0.2 - k * 0.1)).ellipse(-1, -8, 9, 21), PAL.owl);
  }
}

function drawSteamAndZ(L: Layer) {
  const soft = new Layer(SIZE, SIZE, 1);
  for (const [dx, ph] of [[-80, 0], [30, 2], [120, 4]] as Pt[]) {
    const pts: Pt[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      pts.push([MUG.cx + dx + Math.sin(t * 6 + ph) * 18, MUG.cy - 70 - t * 200]);
    }
    soft.stroke(pts, (t) => 18 * Math.sin(Math.PI * t), C('#ffffff', 0.6));
  }
  soft.blur(5);
  L.draw(soft);
  // drowsy little z's drifting up from the owl
  const z = (x: number, y: number, s: number, a: number) => L.stroke([[x, y], [x + s, y], [x, y + s], [x + s, y + s]], s * 0.18, C('#ffffff', a));
  z(410, 330, 30, 0.95);
  z(450, 270, 22, 0.85);
  z(478, 226, 15, 0.75);
  // a stray ruffled feather floating down
  const fm = T(150, 330, 0.9);
  L.fill(P(fm).moveTo(0, -34).cubicTo(18, -20, 16, 18, 0, 34).cubicTo(-16, 18, -18, -20, 0, -34), PAL.owlLite);
  for (let k = -2; k <= 2; k++) L.stroke([ap(fm, 0, k * 10), ap(fm, (k % 2 ? 14 : -14), k * 10 - 8)], 2, C('#b4783f'));
  L.stroke([ap(fm, 0, -34), ap(fm, 0, 44)], 2.5, PAL.owlDark);
}

function drawShadows(L: Layer) {
  const sh = new Layer(SIZE, SIZE, 0.5);
  sh.fill(P().ellipse(300, 876, 150, 22), C('#3a1d08', 0.5));
  sh.fill(P().ellipse(MUG.cx + 20, 950, 290, 50), C('#3a1d08', 0.45));
  sh.blur(10);
  L.draw(sh);
}

function drawBeans(L: Layer, rnd: () => number) {
  for (let i = 0; i < 7; i++) {
    const x = 60 + rnd() * 140, y = 930 + rnd() * 60, a = rnd() * 3;
    L.fill(P(T(x, y, a)).ellipse(0, 0, 14, 10), C('#4a2a14'));
    L.stroke([ap(T(x, y, a), -10, 0), ap(T(x, y, a), 10, 0)], 2.5, C('#24130a'));
  }
}

function drawLight(L: Layer) {
  const glow = new Layer(SIZE, SIZE, 0.5);
  glow.fill(P().poly([[40, 40], [400, 40], [900, 1000], [250, 1000]]), C('#fff1c4', 0.13));
  glow.fill(P().circle(520, 160, 90), C('#ffe2a0', 0.5));
  glow.fill(P().circle(760, 160, 90), C('#ffe2a0', 0.5));
  glow.blur(36);
  L.draw(glow, 1, 'screen');
}

function grade(L: Layer) {
  L.grade((r, g, b, x, y) => {
    const d = Math.hypot((x - 480) / 640, (y - 560) / 640);
    const v = 1 - smooth(0.55, 1.15, d) * 0.4;
    return [r * v * 1.02, g * v, b * v * 0.95];
  });
}

function render(): Buffer {
  const L = new Layer(SIZE, SIZE, SS, C('#e9c39a'));
  const rnd = rng(1217);
  drawCafe(L);
  drawCounter(L);
  L.blur(4);
  drawLight(L);
  drawShadows(L);
  drawBeans(L, rnd);
  drawMug(L);
  drawOwl(L, rnd);
  drawPour(L);
  drawSteamAndZ(L);
  grade(L);
  return encodePNG(L.toRGB8(), SIZE, SIZE);
}

const t0 = Date.now();
const png = render();
if (png.length > MAX_BYTES) throw new Error(`entry.png is ${png.length} bytes, over the 1 MiB cap`);
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(`${OUT_DIR}/entry.png`, png);
console.log(`wrote ${OUT_DIR}/entry.png: ${png.length} bytes in ${Date.now() - t0} ms`);
