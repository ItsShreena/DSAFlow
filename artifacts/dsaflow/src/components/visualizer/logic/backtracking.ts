// Pure step-generation logic for the backtracking visualizer — no React, no DOM.
// The page (`pages/backtracking-visualizer.tsx`) renders these frames; `backtracking.test.ts` verifies them.

export type QueensStatus = 'Ready' | 'Trying' | 'Conflict' | 'Placed' | 'Backtracking' | 'Solved' | 'No solution';

export type QueensFrame = {
  size: number;
  queens: number[]; // queens[row] = column, for rows placed so far
  cursor: [number, number] | null; // square currently being tried
  attacker: [number, number] | null; // queen that makes the cursor square unsafe
  status: QueensStatus;
  message: string;
  attempts: number;
  backtracks: number;
};

export const SIZES = [3, 4, 5, 6];
export const JAVA_SNIPPET = [
  'boolean solve(int row, int[] cols, int n) {',
  '    if (row == n) return true;          // all queens placed',
  '    for (int c = 0; c < n; c++) {',
  '        if (isSafe(cols, row, c)) {',
  '            cols[row] = c;              // choose',
  '            if (solve(row + 1, cols, n)) return true;',
  '            // un-choose: loop tries the next column',
  '        }',
  '    }',
  '    return false;                       // dead end: backtrack',
  '}',
].join('\n');

export const idleFrame = (size: number): QueensFrame => ({
  size, queens: [], cursor: null, attacker: null, status: 'Ready', attempts: 0, backtracks: 0,
  message: `Place ${size} queens so none attack each other — one per row, trying columns left to right.`,
});

export function findAttacker(queens: number[], row: number, col: number): [number, number] | null {
  for (let r = 0; r < row; r += 1) {
    if (queens[r] === col || Math.abs(queens[r] - col) === row - r) return [r, queens[r]];
  }
  return null;
}

export function makeQueensFrames(size: number): QueensFrame[] {
  const frames: QueensFrame[] = [idleFrame(size)];
  const queens: number[] = [];
  let attempts = 0;
  let backtracks = 0;
  const push = (patch: Partial<QueensFrame>) =>
    frames.push({ size, queens: [...queens], cursor: null, attacker: null, status: 'Trying', message: '', attempts, backtracks, ...patch });

  const solve = (row: number): boolean => {
    if (row === size) return true;
    for (let col = 0; col < size; col += 1) {
      attempts += 1;
      const attacker = findAttacker(queens, row, col);
      if (attacker) {
        const sameColumn = attacker[1] === col;
        push({ cursor: [row, col], attacker, status: 'Conflict', message: `Row ${row + 1}, column ${col + 1} is attacked by the queen at row ${attacker[0] + 1} (${sameColumn ? 'same column' : 'same diagonal'}) — try the next column` });
        continue;
      }
      queens.push(col);
      push({ cursor: [row, col], status: 'Placed', message: `Row ${row + 1}, column ${col + 1} is safe — place a queen${row === size - 1 ? ' — that was the last row' : ` and move on to row ${row + 2}`}` });
      if (solve(row + 1)) return true;
      queens.pop();
      backtracks += 1;
      push({ cursor: [row, col], status: 'Backtracking', message: `Row ${row + 2} has no safe square — remove the queen at row ${row + 1}, column ${col + 1} and try its next column` });
    }
    return false;
  };

  const solved = solve(0);
  frames.push({
    size, queens: [...queens], cursor: null, attacker: null, attempts, backtracks,
    status: solved ? 'Solved' : 'No solution',
    message: solved ? `Solved after ${attempts} squares tried and ${backtracks} backtrack${backtracks === 1 ? '' : 's'}` : `Every column of row 1 was tried and led to a dead end — ${size} queens cannot be placed on a ${size}×${size} board (${attempts} squares tried, ${backtracks} backtracks)`,
  });
  return frames;
}
