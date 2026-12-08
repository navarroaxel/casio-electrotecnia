// What the user reads: every "LABEL  value" line of the text screens a run wrote (the label at column 1, the value at column 10
// or 11), the last one winning, and the plain text lines.
import { newGfx, newMem, runBasic, type Gfx } from "./casioBasic";

export const DIGIT = [71, 72, 62, 52, 73, 63, 53, 74, 64, 54]; // the number keys 0-9, as Getkey sees them
export const run = (lines: string[], inputs: number[], keys: number[]): Gfx => {
  const g = newGfx();
  runBasic(lines, inputs, g, newMem(), keys);
  return g;
};
export const values = (g: Gfx): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const sc of g.screens)
    for (const [col, r, label] of sc) {
      if (col !== 1 || typeof label !== "string") continue;
      const v = sc.find((x) => x[1] === r && x[0] >= 10 && typeof x[2] === "number");
      if (v) out[label] = v[2] as number;
    }
  return out;
};
export const texts = (g: Gfx): string[] => g.screens.flatMap((sc) => sc.filter((x) => typeof x[2] === "string").map((x) => x[2] as string));
