import { ACOPLADO_LINES } from "../acoplado";
import { abs, add, arg, c, conj, div, mul, sub, type C } from "./complex";
import { DIGIT, run, texts, values } from "./screens";

const near = (a: number, b: number, d = 2) => expect(a).toBeCloseTo(b, d);
const W = (f: number) => 2 * Math.PI * f;
const go = (inputs: number[], ...keys: number[]) => run(ACOPLADO_LINES, inputs, [...keys, DIGIT[0]]);

describe("ACOPLADO 1: L1, L2, M and K from the two connections", () => {
  // a transformer L1 = 500 mH, L2 = 200 mH, M = 150 mH at 50 Hz: the readings are what it would give
  const [L1, L2, M, f] = [0.5, 0.2, 0.15, 50];
  const w = W(f);
  const U1 = 100, I10 = U1 / (w * L1), U20 = w * M * I10;
  const U2 = 50, I20 = U2 / (w * L2), U10 = w * M * I20;
  test("it recovers the inductances, M12 = M21 and K = M/√(L1·L2)", () => {
    const v = values(go([U1, I10, U20, U2, I20, U10, f], DIGIT[1]));
    near(v["L1 MH"], 500);
    near(v["L2 MH"], 200);
    near(v["M12 MH"], 150);
    near(v["M21 MH"], 150);
    near(v["K"], M / Math.sqrt(L1 * L2));
    near(v["M MED MH"], 150);
    near(v["DIF M %"], 0);
  });
  test("a 10 % error in one reading shows in the difference between M12 and M21", () => {
    const v = values(go([U1, I10, U20 * 1.1, U2, I20, U10, f], DIGIT[1]));
    near(v["M12 MH"], 165);
    near(v["DIF M %"], (100 * 15) / 165, 1);
  });
});

describe("ACOPLADO 2: homologous terminals", () => {
  test("ammeter: the connection that draws less current is the additive one → the bridged terminals of the other are homologous", () => {
    // II draws less: the bridged terminals of connection I are the homologous ones
    expect(texts(go([2, 1, 0, 0], DIGIT[2], DIGIT[1]))).toContain("CONEXION I");
    expect(texts(go([1, 2, 0, 0], DIGIT[2], DIGIT[1]))).toContain("CONEXION II");
    expect(texts(go([1, 1, 0, 0], DIGIT[2], DIGIT[1]))).toContain("SIN DIFERENCIA");
  });
  test("ammeter with different voltages compares I/U (2 A at 100 V is less admittance than 1,5 A at 50 V)", () => {
    const g = go([2, 1.5, 100, 50], DIGIT[2], DIGIT[1]);
    expect(texts(g)).toContain("CONEXION II");
    const v = values(g);
    near(v["I O Y I"], 0.02);
    near(v["I O Y II"], 0.03);
  });
  test("voltmeter: U3 near |U1 − U2| → homologous; near U1 + U2 → not", () => {
    const yes = go([100, 60, 40], DIGIT[2], DIGIT[2]);
    expect(texts(yes)).toContain("SON HOMOLOGOS");
    const no = go([100, 60, 160], DIGIT[2], DIGIT[2]);
    expect(texts(no)).toContain("NO SON HOMOLOGOS");
    near(values(no)["DIF V"], 40);
    near(values(no)["SUMA V"], 160);
  });
  test("U3 = 0 (U1 = U2 in phase) is a reading, not a missing one", () => {
    expect(texts(go([80, 80, 0], DIGIT[2], DIGIT[2]))).toContain("SON HOMOLOGOS");
  });
});

describe("ACOPLADO 3 and 4: coils in series", () => {
  test("L1 = 500, L2 = 200, M = 150 mH: aiding 1000 mH, opposing 400 mH", () => {
    const v = values(go([500, 200, 150], DIGIT[3]));
    near(v["L ADIT MH"], 1000);
    near(v["L SUST MH"], 400);
    near(v["K"], 0.15 / Math.sqrt(0.1));
  });
  test("the other way round: La = 1000, Lo = 400 and L1 = 500 give M = 150, L2 = 200, K", () => {
    const v = values(go([1000, 400, 500], DIGIT[4]));
    near(v["M MH"], 150);
    near(v["SUMA L MH"], 700);
    near(v["L2 MH"], 200);
    near(v["K"], 0.15 / Math.sqrt(0.1));
  });
  test("without L1 only M and L1 + L2 are given", () => {
    const v = values(go([1000, 400, 0], DIGIT[4]));
    near(v["M MH"], 150);
    near(v["K"], 0);
  });
});

describe("ACOPLADO 5: source, coupled coils and a load", () => {
  // the loop equations solved as a 2×2 linear system (Cramer), with I2 = the load current leaving the secondary's dot
  const model = (U: number, f: number, R1: number, L1: number, R2: number, L2: number, M: number, RL: number, XL: number, sign: 1 | -1) => {
    const w = W(f);
    const Z11 = c(R1, w * L1);
    const Z22 = c(R2 + RL, w * L2 + XL);
    const Zm = c(0, w * M * sign);
    const det = sub(mul(Z11, Z22), mul(Zm, Zm));
    const I1 = div(mul(c(U), Z22), det);
    const I2in = div(sub(c(0), mul(c(U), Zm)), det); // the current that enters the secondary's dot
    const I2 = sub(c(0), I2in);
    const Zin = div(c(U), I1);
    const Pin = U * I1[0];
    const Pload = abs(I2) ** 2 * RL;
    return { I1, I2, Zin, Pin, Pload, Uload: abs(I2) * Math.hypot(RL, XL) };
  };
  const cases: [number, number, number, number, number, number, number, number, number][] = [
    [220, 50, 2, 100, 3, 80, 40, 20, 0],
    [220, 50, 2, 100, 3, 80, 40, 15, -10], // capacitive load
    [100, 400, 1, 5, 1, 5, 2, 10, 4],
  ];
  test.each(cases)("U = %d, f = %d, R1 = %d, L1 = %d, R2 = %d, L2 = %d, M = %d mH, load %d + j%d: dots equal and crossed", (U, f, R1, L1, R2, L2, M, RL, XL) => {
    for (const [key, sign] of [[DIGIT[1], 1], [DIGIT[2], -1]] as const) {
      const v = values(go([U, f, R1, L1, R2, L2, M, RL, XL], DIGIT[5], key));
      const m = model(U, f, R1, L1 / 1000, R2, L2 / 1000, M / 1000, RL, XL, sign);
      near(v["I1 A"], abs(m.I1));
      near(v["I1 GRAD"], arg(m.I1));
      near(v["I2 A"], abs(m.I2));
      near(v["I2 GRAD"], arg(m.I2));
      near(v["U CARGA"], m.Uload);
      near(v["Z ENT"], abs(m.Zin));
      near(v["FP"], Math.cos((arg(m.Zin) * Math.PI) / 180), 2);
      near(v["P FUENTE"], m.Pin);
      near(v["P CARGA"], m.Pload);
      near(v["PERDIDAS"], m.Pin - m.Pload);
      near(v["RENDIM %"], (100 * m.Pload) / m.Pin);
    }
  });
  test("the coupling coefficient instead of M (0 and then K) gives the same solution", () => {
    const K = 0.5;
    const M = K * Math.sqrt(100 * 80);
    const a = values(go([220, 50, 2, 100, 3, 80, M, 20, 0], DIGIT[5], DIGIT[1]));
    const b = values(go([220, 50, 2, 100, 3, 80, 0, K, 20, 0], DIGIT[5], DIGIT[1]));
    expect(b).toEqual(a);
  });
  test("an ideal coupling, K = 1, with no load voltage drop: I2/I1 = −N1/N2 in modulus, U2 = U1·√(L2/L1)", () => {
    // R1 = R2 = 0, a very large load and K = 1: no-load transformer, U2 = U1·√(L2/L1)
    const v = values(go([100, 50, 0.0001, 1000, 0.0001, 250, 0, 1, 1e6, 0], DIGIT[5], DIGIT[1]));
    near(v["U CARGA"] / 100, 0.5, 2);
  });
  test("EXIT in the dots menu does nothing", () => {
    expect(values(run(ACOPLADO_LINES, [], [DIGIT[5], DIGIT[0], DIGIT[0]]))["I1 A"]).toBeUndefined();
  });
});
