const GREEN = [0.063, 0.725, 0.506, 1]; // Emerald 500
const WHITE = [1, 1, 1, 1];
const LAST_FRAME = 90;

type Key = [frame: number, value: number[]];

const ease = (dimensions: number) => ({
  i: { x: Array(dimensions).fill(0.3), y: Array(dimensions).fill(1) },
  o: { x: Array(dimensions).fill(0.6), y: Array(dimensions).fill(0) },
});

const still = (k: unknown) => ({ a: 0, k });

const animated = (keys: Key[]) => ({
  a: 1,
  k: keys.map(([t, s], index) => (index === keys.length - 1 ? { t, s } : { t, s, ...ease(s.length) })),
});

const transform = ({ o = still(100), r = still(0), p = still([0, 0, 0]), s = still([100, 100, 100]) }: Record<string, unknown> = {}) => ({
  o, r, p, s, a: still([0, 0, 0]),
});

const groupTransform = () => ({
  ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100), sk: still(0), sa: still(0),
});

const disc = (size: number, color = GREEN) => ({
  ty: "gr",
  it: [
    { ty: "el", d: 1, p: still([0, 0]), s: still([size, size]) },
    { ty: "fl", c: still([...color]), o: still(100), r: 1, bm: 0 },
    groupTransform(),
  ],
});

const stroke = (from: number[], to: number[], drawFrom: number, drawTo: number, color = WHITE, width = 9) => ({
  ty: "gr",
  it: [
    { ty: "sh", ks: still({ i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]], v: [from, to], c: false }) },
    { ty: "tm", s: still(0), e: animated([[drawFrom, [0]], [drawTo, [100]]]), o: still(0), m: 1 },
    { ty: "st", c: still([...color]), o: still(100), w: still(width), lc: 2, lj: 2, bm: 0 },
    groupTransform(),
  ],
});

const layer = (ind: number, nm: string, ks: object, shapes: object[]) => ({
  ddd: 0, ind, ty: 4, nm, parent: 10, sr: 1, ks, ao: 0, shapes, ip: 0, op: LAST_FRAME, st: 0, bm: 0,
});

/** Emerald green circle pops in with celebratory bounce, checkmark draws itself, and pulse ring radiates. */
const bookingConfirmedAnimation = {
  v: "5.7.4",
  fr: 60,
  ip: 0,
  op: LAST_FRAME,
  w: 160,
  h: 160,
  nm: "booking-confirmed",
  ddd: 0,
  assets: [],
  layers: [
    layer(1, "check", transform(), [
      stroke([-17, 1], [-5, 14], 18, 28, WHITE, 9),
      stroke([-5, 14], [20, -13], 26, 42, WHITE, 9),
    ]),
    layer(2, "badge", transform({
      s: animated([
        [0, [0, 0, 100]],
        [18, [118, 118, 100]],
        [26, [96, 96, 100]],
        [34, [104, 104, 100]],
        [42, [100, 100, 100]],
      ]),
    }), [disc(92)]),
    layer(3, "sparks", transform({
      o: animated([[34, [100]], [54, [0]]]),
    }), [
      stroke([-34, -28], [-44, -36], 32, 46, GREEN, 4),
      stroke([34, -28], [44, -36], 34, 48, GREEN, 4),
      stroke([-32, 28], [-42, 36], 36, 50, GREEN, 4),
      stroke([32, 28], [42, 36], 38, 52, GREEN, 4),
    ]),
    layer(4, "pulse", transform({
      o: animated([[12, [50]], [55, [0]]]),
      s: animated([[12, [100, 100, 100]], [55, [170, 170, 100]]]),
    }), [disc(92)]),
    layer(5, "halo", transform({
      o: still(16),
      s: animated([[0, [0, 0, 100]], [24, [100, 100, 100]]]),
    }), [disc(136)]),
    {
      ddd: 0, ind: 10, ty: 3, nm: "bounce", sr: 1, ao: 0, ip: 0, op: LAST_FRAME, st: 0, bm: 0,
      ks: transform({
        p: still([80, 80, 0]),
        s: animated([
          [0, [100, 100, 100]],
          [40, [100, 100, 100]],
          [47, [106, 106, 100]],
          [54, [100, 100, 100]],
        ]),
      }),
    },
  ],
};

export default bookingConfirmedAnimation;
