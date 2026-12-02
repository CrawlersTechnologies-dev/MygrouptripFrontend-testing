const RED = [0.937, 0.267, 0.267, 1];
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

// lottie-web mutates animation data, so every shape needs its own objects.
const groupTransform = () => ({
  ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100), sk: still(0), sa: still(0),
});

const disc = (size: number) => ({
  ty: "gr",
  it: [
    { ty: "el", d: 1, p: still([0, 0]), s: still([size, size]) },
    { ty: "fl", c: still([...RED]), o: still(100), r: 1, bm: 0 },
    groupTransform(),
  ],
});

const stroke = (from: number[], to: number[], drawFrom: number, drawTo: number) => ({
  ty: "gr",
  it: [
    { ty: "sh", ks: still({ i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]], v: [from, to], c: false }) },
    { ty: "tm", s: still(0), e: animated([[drawFrom, [0]], [drawTo, [100]]]), o: still(0), m: 1 },
    { ty: "st", c: still([...WHITE]), o: still(100), w: still(9), lc: 2, lj: 2, bm: 0 },
    groupTransform(),
  ],
});

const layer = (ind: number, nm: string, ks: object, shapes: object[]) => ({
  ddd: 0, ind, ty: 4, nm, parent: 10, sr: 1, ks, ao: 0, shapes, ip: 0, op: LAST_FRAME, st: 0, bm: 0,
});

/** Red circle pops in, the cross draws itself, then the badge shakes once. */
const paymentFailedAnimation = {
  v: "5.7.4",
  fr: 60,
  ip: 0,
  op: LAST_FRAME,
  w: 160,
  h: 160,
  nm: "payment-failed",
  ddd: 0,
  assets: [],
  layers: [
    layer(1, "cross", transform(), [
      stroke([-17, -17], [17, 17], 24, 38),
      stroke([17, -17], [-17, 17], 32, 46),
    ]),
    layer(2, "badge", transform({
      s: animated([[0, [0, 0, 100]], [18, [112, 112, 100]], [28, [100, 100, 100]]]),
    }), [disc(92)]),
    layer(3, "pulse", transform({
      o: animated([[12, [45]], [60, [0]]]),
      s: animated([[12, [100, 100, 100]], [60, [168, 168, 100]]]),
    }), [disc(92)]),
    layer(4, "halo", transform({
      o: still(14),
      s: animated([[0, [0, 0, 100]], [24, [100, 100, 100]]]),
    }), [disc(132)]),
    {
      ddd: 0, ind: 10, ty: 3, nm: "shake", sr: 1, ao: 0, ip: 0, op: LAST_FRAME, st: 0, bm: 0,
      ks: transform({
        p: still([80, 80, 0]),
        r: animated([[46, [0]], [52, [-10]], [58, [9]], [64, [-6]], [70, [4]], [76, [0]]]),
      }),
    },
  ],
};

export default paymentFailedAnimation;
