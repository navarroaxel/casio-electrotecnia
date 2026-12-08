import { RESONAN_LINES } from "../resonan";
import { abs, add, arg, c, div, mul, sub, type C } from "./complex";
import { DIGIT, run, values } from "./screens";

// The user: the menu key of the program, the typed values, then 0 to leave. Every value is compared with a model written
// from the circuit laws (complex impedances), not with the formulas of the listing.
const near = (a: number, b: number, d = 2) => expect(a).toBeCloseTo(b, d);
const W = (f: number) => 2 * Math.PI * f;
const seriesZ = (R: number, L: number, C_: number, f: number): C => {
  const w = W(f);
  return add(add(c(R), c(0, w * L)), C_ > 0 ? c(0, -1 / (w * C_)) : c(0));
};

describe("RESONAN 1: series branch", () => {
  test("at resonance (R = 10, L = 100 mH, C = 10 µF, ω0 = 1000 rad/s): I = U/R, U_L = U_C = 10·U, φ = 0, FP = 1", () => {
    const f0 = 1000 / (2 * Math.PI);
    const v = values(run(RESONAN_LINES, [100, 10, 100, 10, f0], [DIGIT[1], DIGIT[0]]));
    near(v["Z OHM"], 10);
    near(v["I A"], 10);
    near(v["FI GRAD"], 0);
    near(v["UR V"], 100);
    near(v["UL V"], 1000);
    near(v["UC V"], 1000);
    near(v["FP"], 1);
    near(v["P W"], 1000);
    near(v["Q VAR"], 0);
    near(v["S VA"], 1000);
    near(v["F0 HZ"], f0);
    near(v["Q FACTOR"], 10);
    near(v["ANCHO HZ"], 10 / (2 * Math.PI * 0.1));
  });
  test.each([
    [230, 22, 150, 47, 50], // below resonance: capacitive
    [230, 22, 450, 47, 50], // above resonance: inductive
    [100, 5, 20, 0, 60], // no capacitor
  ])("U = %d, R = %d, L = %d mH, C = %d µF, f = %d Hz against the complex impedance", (U, R, L, Cuf, f) => {
    const v = values(run(RESONAN_LINES, [U, R, L, Cuf, f], [DIGIT[1], DIGIT[0]]));
    const Z = seriesZ(R, L / 1000, Cuf * 1e-6, f);
    const I = U / abs(Z);
    near(v["Z OHM"], abs(Z));
    near(v["I A"], I);
    near(v["FI GRAD"], arg(Z));
    near(v["UR V"], I * R);
    near(v["UL V"], I * W(f) * (L / 1000));
    near(v["UC V"], Cuf > 0 ? I / (W(f) * Cuf * 1e-6) : 0);
    near(v["P W"], I * I * R);
    near(v["Q VAR"], I * I * Z[1]);
    near(v["S VA"], U * I);
    near(v["FP"], R / abs(Z), 2);
  });
});

describe("RESONAN 2: series resonance", () => {
  test("f0, Q, bandwidth, half-power frequencies (|Z| = √2·R there) and the voltages at resonance", () => {
    const [U, R, L, Cuf] = [100, 10, 100, 10];
    const v = values(run(RESONAN_LINES, [U, R, L, Cuf], [DIGIT[2], DIGIT[0]]));
    const f0 = 1000 / (2 * Math.PI);
    near(v["F0 HZ"], f0);
    near(v["Q FACTOR"], 10);
    near(v["ANCHO HZ"], f0 / 10);
    near(v["F2 HZ"] - v["F1 HZ"], f0 / 10, 1);
    near(Math.sqrt(v["F1 HZ"] * v["F2 HZ"]), f0, 1); // f0 is the geometric mean of f1 and f2
    for (const f of [v["F1 HZ"], v["F2 HZ"]]) near(abs(seriesZ(R, L / 1000, Cuf * 1e-6, f)), Math.SQRT2 * R, 1);
    near(v["I0 A"], 10);
    near(v["UL=UC V"], 1000);
  });
});

describe("RESONAN 3: the C or the L that resonates", () => {
  test("C for L = 100 mH at 159,155 Hz is 10 µF, with X = 100 Ω", () => {
    const v = values(run(RESONAN_LINES, [1000 / (2 * Math.PI), 100], [DIGIT[3], DIGIT[1], DIGIT[0]]));
    near(v["C µF"], 10);
    near(v["X OHM"], 100);
  });
  test("L for C = 47 µF at 50 Hz, and the series circuit with that L is purely resistive", () => {
    const g = run(RESONAN_LINES, [50, 47], [DIGIT[3], DIGIT[2], DIGIT[0]]);
    const L = values(g)["L MH"];
    near(L, 215.58, 2);
    near(seriesZ(10, L / 1000, 47e-6, 50)[1], 0, 2);
  });
  test("EXIT in the submenu does nothing", () => {
    const v = values(run(RESONAN_LINES, [], [DIGIT[3], 47, DIGIT[0]]));
    expect(v["C µF"]).toBeUndefined();
  });
});

describe("RESONAN 4: R, L, C in parallel", () => {
  test("at resonance (U = 100, R = 50, L = 100 mH, C = 10 µF, ω0 = 1000): I_L = I_C = 1 A, I = I_R = 2 A, φ = 0", () => {
    const f0 = 1000 / (2 * Math.PI);
    const v = values(run(RESONAN_LINES, [100, 50, 100, 10, f0], [DIGIT[4], DIGIT[0]]));
    near(v["IR A"], 2);
    near(v["IL A"], 1);
    near(v["IC A"], 1);
    near(v["I A"], 2);
    near(v["FI GRAD"], 0);
    near(v["FP"], 1);
    near(v["P W"], 200);
    near(v["Q VAR"], 0);
    near(v["F0 HZ"], f0);
    near(v["Q FACTOR"], 0.5); // R/(ω0 L) = ω0·R·C
    near(v["ANCHO HZ"], 1 / (2 * Math.PI * 50 * 10e-6)); // 1/(2π·R·C)
  });
  test.each([
    [230, 40, 120, 30, 50],
    [230, 40, 120, 90, 50],
    [48, 0, 20, 0, 50], // only the coil
  ])("U = %d, R = %d, L = %d mH, C = %d µF, f = %d Hz against the admittance", (U, R, L, Cuf, f) => {
    const v = values(run(RESONAN_LINES, [U, R, L, Cuf, f], [DIGIT[4], DIGIT[0]]));
    const w = W(f);
    let Y: C = c(R > 0 ? 1 / R : 0);
    Y = add(Y, c(0, -1 / (w * (L / 1000))));
    if (Cuf > 0) Y = add(Y, c(0, w * Cuf * 1e-6));
    const I = U * abs(Y);
    near(v["I A"], I);
    near(v["FI GRAD"], -arg(Y)); // positive when the current lags
    near(v["P W"], U * U * Y[0]);
    near(v["Q VAR"], -U * U * Y[1]);
    near(v["S VA"], U * I);
    near(v["FP"], Y[0] / abs(Y), 2);
  });
});

describe("RESONAN 5: real coil in parallel with a capacitor", () => {
  const coil = (R: number, L: number, Cuf: number, f: number) => {
    const w = W(f);
    const Ycoil = div(c(1), c(R, w * L));
    const Yc = c(0, w * Cuf * 1e-6);
    return { Ycoil, Yc, Y: add(Ycoil, Yc) };
  };
  test.each([
    [230, 8, 0.12, 0, 50],
    [230, 8, 0.12, 50, 50],
    [230, 8, 0.12, 400, 50],
  ])("U = %d, R = %d, L = %d H, C = %d µF, f = %d Hz against the admittances", (U, R, L, Cuf, f) => {
    const v = values(run(RESONAN_LINES, [U, R, L * 1000, Cuf, f, 0], [DIGIT[5], DIGIT[0]]));
    const { Ycoil, Yc, Y } = coil(R, L, Cuf, f);
    near(v["I BOB A"], U * abs(Ycoil));
    near(v["I C A"], U * abs(Yc));
    near(v["I TOT A"], U * abs(Y));
    near(v["FI GRAD"], -arg(Y));
    near(v["FP"], Y[0] / abs(Y), 2);
    near(v["P W"], U * U * Y[0]);
    near(v["Q VAR"], -U * U * Y[1]);
    near(v["S VA"], U * U * abs(Y));
  });
  test("the anti-resonance frequency makes the admittance real (C = 100 µF), and Z there is (R² + X²)/R", () => {
    const [U, R, L, Cuf] = [100, 5, 0.01, 100];
    const f0 = Math.sqrt(1 / (L * Cuf * 1e-6) - (R / L) ** 2) / (2 * Math.PI);
    const v = values(run(RESONAN_LINES, [U, R, L * 1000, Cuf, 50, 0], [DIGIT[5], DIGIT[0]]));
    near(v["F0 HZ"], f0, 1);
    near(coil(R, L, Cuf, f0).Y[1], 0, 6);
    // Z at that point: the circuit with the capacitor that gives FP = 1 at f0 (what the listing prints is for the C that does so at f)
    const f = 80;
    const w = W(f);
    const Xl = w * L;
    const out = values(run(RESONAN_LINES, [U, R, L * 1000, 0, f, 0], [DIGIT[5], DIGIT[0]]));
    near(out["Z RES"], (R * R + Xl * Xl) / R);
    near(out["C NEC µF"], (Xl / (R * R + Xl * Xl) / w) * 1e6, 1);
  });
  test("the capacitor the program asks for brings the power factor to the target (and to 1 when 0 is typed)", () => {
    const [U, R, L, f] = [230, 8, 0.12, 50];
    for (const target of [0, 0.95, 0.85]) {
      const v = values(run(RESONAN_LINES, [U, R, L * 1000, 0, f, target], [DIGIT[5], DIGIT[0]]));
      const { Y } = coil(R, L, v["C NEC µF"], f);
      near(Y[0] / abs(Y), target === 0 ? 1 : target, 2);
      expect(arg(Y)).toBeLessThanOrEqual(0.05); // never overcompensated: the circuit is still inductive (Y has a negative imaginary part)
    }
  });
});
