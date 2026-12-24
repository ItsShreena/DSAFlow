// A small, dependency-free re-indenter for the editor's "Format code" button.
// It does not parse Java into an AST — it re-indents based on brace/paren
// depth and normalizes whitespace, which is enough to clean up a submission
// without pulling in a full formatter toolchain for a single language.
export function formatJavaCode(source: string, indentSize = 4): string {
  const indentUnit = ' '.repeat(indentSize);
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const formatted: string[] = [];
  let depth = 0;

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (line.length === 0) {
      formatted.push('');
      continue;
    }

    // Lines that start by closing a block dedent before being printed.
    const leadingClosers = line.match(/^[)}\]]+/)?.[0].length ?? 0;
    const dedentForThisLine = leadingClosers > 0 ? Math.min(depth, countNetCloses(line)) : 0;
    const printDepth = Math.max(0, depth - dedentForThisLine);

    formatted.push(indentUnit.repeat(printDepth) + line);

    depth += netBracketDelta(line);
    depth = Math.max(0, depth);
  }

  return formatted.join('\n');
}

/** Net change in nesting depth contributed by a single line's brackets, ignoring string/char literals. */
function netBracketDelta(line: string): number {
  let delta = 0;
  let inString = false;
  let inChar = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    const prev = line[i - 1];
    if (inString) {
      if (ch === '"' && prev !== '\\') inString = false;
      continue;
    }
    if (inChar) {
      if (ch === "'" && prev !== '\\') inChar = false;
      continue;
    }
    if (ch === '"') { inString = true; continue; }
    if (ch === "'") { inChar = true; continue; }
    if (ch === '/' && line[i + 1] === '/') break; // rest of line is a comment
    if (ch === '{' || ch === '(') delta += 1;
    if (ch === '}' || ch === ')') delta -= 1;
  }
  return delta;
}

/** How many leading closers at the very start of the line should dedent it. */
function countNetCloses(line: string): number {
  const match = line.match(/^[)}\]]+/);
  return match ? match[0].length : 0;
}
