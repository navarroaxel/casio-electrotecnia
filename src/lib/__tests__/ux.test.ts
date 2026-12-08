import { newGfx, newMem, runBasic, type Gfx } from "./casioBasic";
import { POLIARM_LINES } from "../poliarm";
import { POLITRI_LINES } from "../politri";
import { ACOPLADO_LINES } from "../acoplado";
import { RESONAN_LINES } from "../resonan";
import { DIGIT } from "./screens";
import { TRIFAS_LINES } from "../trifas";
import { banco, carga, cargaZ, exit, flow, go, nuevo, solve, tens, vatim, verCarga, type Flow } from "./flows";

// Screens the user reads: the "EXE" in the corner of the last line (columns 19-21) must not sit on top of anything, and no
// text may run off the 21 columns. Every result screen of the three programs is checked, in the typical flows.
const width = (v: number | string) => (typeof v === "string" ? v.length : String(+v.toFixed(2)).length);
const check = (gfx: Gfx) => {
  let hints = 0;
  for (const sc of gfx.screens) {
    const hint = sc.find((x) => x[0] === 19 && x[1] === 7 && x[2] === "EXE");
    for (const [c, , v] of sc) expect(c + width(v) - 1).toBeLessThanOrEqual(21 + 1e-9);
    if (!hint) continue;
    hints++;
    for (const [c, r, v] of sc) if (r === 7 && !(c === 19 && v === "EXE")) expect(c + width(v) - 1).toBeLessThan(19);
  }
  return hints;
};
const run = (lines: string[], inputs: number[], keys?: number[]) => {
  const g = newGfx();
  runBasic(lines, inputs, g, newMem(), keys);
  return g;
};
const FIG = flow(nuevo(), tens(), carga(1, true, 2, [100000, 60])); // TENSIONES usual, star with neutral, symmetric, 100 kVA at 60°

describe("the result screens say EXE and nothing is under it", () => {
  test("TRIFAS: RESOLVER (5 screens, star without neutral), the bank, the wattmeters, the loads", () => {
    const Z3: [number, number][] = [[10, 0], [15, 30], [10, -30]];
    const flows: Flow[] = [
      flow(nuevo(), tens(), cargaZ(2, Z3), solve(), exit()), // star without neutral
      flow(nuevo(), tens(), cargaZ(3, Z3), solve(), exit()), // delta
      flow(FIG, solve(), banco(2, [0, 1]), vatim(3, [2]), exit()), // the bank and the wattmeters
      flow(nuevo(), vatim(1, [2], [220, 10, 2193.93]), exit()), // one wattmeter
      flow(nuevo(), vatim(2, [], [1000, 500]), exit()), // Aron
      flow(nuevo(), tens(), carga(1, true, 4, [2, 40, 0.8, 1.8, 1]), exit()), // several loads
      flow(nuevo(), tens(), carga(1, false, 5, [60, 0.85, 24, 1, 15, 1, 9, 1]), solve(), exit()), // 615
      flow(nuevo(), tens(), carga(1, false, 5, [60, 0.85, 24, 1, 15, 1, 9, 1]), verCarga(), exit()), // the stored load
    ];
    let hints = 0;
    for (const f of flows) hints += check(go(TRIFAS_LINES, f));
    expect(hints).toBeGreaterThan(12);
  });
  test("POLITRI: both modes", () => {
    let hints = check(run(POLITRI_LINES, [1, 2, 2, 1, 0.314, 0, 1, 5, 1, 206.4, 0, 3, 49, 0, 5, 40, 0, 7, 41.3, 0, 9, 9.8, 0, 0]));
    hints += check(run(POLITRI_LINES, [2, 2, 2, 20, 30, 20, -90, 20, 150, 12, 0, 8, 120, 4, -120, 0]));
    expect(hints).toBeGreaterThan(1);
  });
  test("POLIARM: the results screens", () => {
    const ARM = [1, 50, 3, 1, 311, 0, 42.42, 0, 2, 0, 35.35, -30, 3, 0, 14.142, 60];
    const RAM = [2, 10, 17.32, 0, 20, 0, 0];
    const g = run(POLIARM_LINES, [...ARM, ...RAM, 100], [72, 72, 62, 73, 71]); // NUEVOS, then the menu
    expect(check(g)).toBeGreaterThan(0);
  });
});

describe("RESONAN and ACOPLADO: result screens say EXE, nothing is under it and nothing runs off the 21 columns", () => {
  test("RESONAN: the five modes", () => {
    const f0 = 1000 / (2 * Math.PI);
    let hints = 0;
    hints += check(run(RESONAN_LINES, [100, 10, 100, 10, f0], [DIGIT[1], DIGIT[0]]));
    hints += check(run(RESONAN_LINES, [100, 10, 100, 10], [DIGIT[2], DIGIT[0]]));
    hints += check(run(RESONAN_LINES, [f0, 100], [DIGIT[3], DIGIT[1], DIGIT[0]]));
    hints += check(run(RESONAN_LINES, [100, 50, 100, 10, f0], [DIGIT[4], DIGIT[0]]));
    hints += check(run(RESONAN_LINES, [230, 8, 120, 0, 50, 0.95], [DIGIT[5], DIGIT[0]]));
    expect(hints).toBe(8); // series 2 screens, F0 Q 1, C o L 1, parallel 2, coil 2
  });
  test("ACOPLADO: the five modes", () => {
    let hints = 0;
    hints += check(run(ACOPLADO_LINES, [100, 2, 25, 50, 5, 20, 50], [DIGIT[1], DIGIT[0]]));
    hints += check(run(ACOPLADO_LINES, [2, 1, 0, 0], [DIGIT[2], DIGIT[1], DIGIT[0]]));
    hints += check(run(ACOPLADO_LINES, [100, 60, 160], [DIGIT[2], DIGIT[2], DIGIT[0]]));
    hints += check(run(ACOPLADO_LINES, [500, 200, 150], [DIGIT[3], DIGIT[0]]));
    hints += check(run(ACOPLADO_LINES, [1000, 400, 500], [DIGIT[4], DIGIT[0]]));
    hints += check(run(ACOPLADO_LINES, [220, 50, 2, 100, 3, 80, 40, 20, 0], [DIGIT[5], DIGIT[1], DIGIT[0]]));
    expect(hints).toBe(7);
  });
});

