// The movements of the prayer in the congregation, calm and exact: standing, bowing, prostration, sitting, the greeting to both sides.
// Every posture is a list of numbers, a movement is the way between two of them. Pure numbers, tested by tests/city-inside.test.cjs.
const { max } = Math;
export const ease = u => u * u * u * (u * (u * 6 - 15) + 10);
// lengths in metres of a grown man, they grow and shrink with the legs of the body. y, z: hips over the floor and before the feet; tilt: the pelvis,
// back: the spine, neck: the head, turn: to the left or right; h: wrists to the side, up, forward; fold: hands laid on each other; flat: palms down;
// e: where the elbows point; kneel: the knees are on the floor and the shins lie behind them; toe: left foot laid down; open: knees apart
const S = { y: .95, z: 0, tilt: 0, back: .03, neck: .3, turn: 0, hx: .23, hy: .8, hz: .03, fold: 0, flat: 0, ex: .45, ey: -.3, ez: -1, fx: .1, kneel: 0, toe: 0, open: .1 };
export const POSE = {
  stand: { ...S, hx: .075, hy: 1.1, hz: .19, fold: 1, ex: 1, ey: -.6, ez: -.4 },
  rise: { ...S, neck: .16 },
  raise: { ...S, neck: .08, hx: .225, hy: 1.49, hz: .03, ex: .55, ey: -1, ez: -.1 },
  bow: { ...S, y: .935, z: -.11, tilt: 1.27, back: .28, neck: .22, hx: .135, hy: .545, hz: .035, ex: 1, ey: .1, ez: -.25 },
  down: { ...S, y: .5, z: .43, tilt: 1.86, back: .36, neck: .2, hx: .23, hy: .04, hz: .86, flat: 1, ex: 1, ey: .8, ez: -.5, kneel: 1, open: .22 },
  sit: { ...S, y: .235, z: .115, tilt: .03, back: .1, neck: .3, hx: .125, hy: .262, hz: .34, flat: .75, ex: .9, ey: -.2, ez: -.9, kneel: 1, toe: 1, open: .3 },
};
const KEYS = Object.keys(S); POSE.right = { ...POSE.sit, turn: -1.1, neck: .12 }; POSE.left = { ...POSE.sit, turn: 1.1, neck: .12 };
// a prayer as a list of [posture, seconds to come into it, seconds in it]
const START = [['raise', .9, .3], ['stand', .8, 3.4]], ONE = [['bow', 1.35, 2.2], ['rise', 1.15, .9], ['down', 1.75, 2.6]], TWO = [['sit', 1.15, 1.1], ['down', 1.05, 2.1]], END = [['sit', 1.15, 3], ['right', .75, .85], ['left', 1.35, .85], ['sit', .7, .8]];
export const PRAYER = { first: [...START, ...ONE], last: [['down', 0, 1.2], ...END], friday: [...START, ...ONE, ...TWO, ['stand', 1.9, 2.3], ['bow', 1.25, 1.7], ['rise', 1.05, .7], ['down', 1.6, 1.8], ['sit', 1.05, .8], ['down', 1.1, 1.4], ...END] };
export const length = L => L.reduce((s, p) => s + p[1] + p[2], 0);
// the numbers of the posture after t seconds; from: the posture before the first movement
export function posture(L, t, from = 'rise', out = {}) { let a = from; for (const [p, go, stay] of L) { if (t < go) return mix(POSE[a], POSE[p], ease(max(0, t) / go), out); if ((t -= go) < stay) return mix(POSE[p], POSE[p], 0, out); t -= stay; a = p; } return mix(POSE[a], POSE[a], 0, out); }
export const mix = (a, b, u, o = {}) => { for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * u; return o; };
