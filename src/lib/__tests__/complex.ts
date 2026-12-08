// A tiny complex-number kit for the tests: the models of RESONAN and ACOPLADO are written with it, from the circuit laws
// (impedances, admittances, loop equations), independently of the formulas of the listings.
export type C = [number, number];
export const c = (re: number, im = 0): C => [re, im];
export const add = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: C, b: C): C => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: C, b: C): C => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const div = (a: C, b: C): C => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
export const abs = (a: C) => Math.hypot(a[0], a[1]);
export const arg = (a: C) => (Math.atan2(a[1], a[0]) * 180) / Math.PI;
export const conj = (a: C): C => [a[0], -a[1]];
