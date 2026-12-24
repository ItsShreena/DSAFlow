// Small, dependency-free heuristics for describing a Java submission without
// actually compiling or running it. These back the mock AI assistant's
// code-aware actions (Find Bug, Explain My Code, complexity estimates). A
// real LLM integration would replace all of this with an actual model call —
// nothing here is meant to be a substitute for real static analysis.

export function isPlaceholderCode(code: string): boolean {
  const meaningfulLines = code
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//') && !line.startsWith('*') && !line.startsWith('/*'));

  if (/\b(for|while|if|switch)\s*\(/.test(code)) return false;

  const isStructuralLine = (line: string) => {
    if (line === '{' || line === '}') return true;
    if (/^class\s+\w+/.test(line)) return true;
    if (/\w+\s*\([^)]*\)\s*\{?$/.test(line)) return true;
    return false;
  };

  return meaningfulLines.filter((line) => !isStructuralLine(line)).length <= 1;
}

export function countLoops(code: string): number {
  return (code.match(/\bfor\s*\(/g) ?? []).length + (code.match(/\bwhile\s*\(/g) ?? []).length;
}

export function hasNestedLoops(code: string): boolean {
  let braceDepth = 0;
  const loopOpenDepths: number[] = [];
  let sawNested = false;
  for (const rawLine of code.split('\n')) {
    const line = rawLine.trim();
    if (/\b(for|while)\s*\(/.test(line)) {
      if (loopOpenDepths.length > 0) sawNested = true;
      loopOpenDepths.push(braceDepth);
    }
    for (const ch of line) {
      if (ch === '{') braceDepth += 1;
      if (ch === '}') {
        braceDepth -= 1;
        while (loopOpenDepths.length > 0 && loopOpenDepths[loopOpenDepths.length - 1] >= braceDepth) {
          loopOpenDepths.pop();
        }
      }
    }
  }
  return sawNested;
}

const DATA_STRUCTURE_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bHashMap\b/, label: 'a HashMap' },
  { pattern: /\bTreeMap\b/, label: 'a TreeMap' },
  { pattern: /\bHashSet\b/, label: 'a HashSet' },
  { pattern: /\bArrayList\b/, label: 'an ArrayList' },
  { pattern: /\bLinkedList\b/, label: 'a LinkedList' },
  { pattern: /\bStack\b/, label: 'a Stack' },
  { pattern: /\bArrayDeque\b|\bQueue\b/, label: 'a Queue' },
  { pattern: /\bPriorityQueue\b/, label: 'a PriorityQueue' },
  { pattern: /new\s+int\[\s*\]\s*\[/, label: 'a 2D array' },
  { pattern: /=\s*new\s+int\[/, label: 'an array' },
];

export function detectDataStructures(code: string): string[] {
  return DATA_STRUCTURE_PATTERNS.filter(({ pattern }) => pattern.test(code)).map(({ label }) => label);
}

export function hasRecursiveCall(code: string): boolean {
  const signatureMatch = code.match(/\b(\w+)\s*\([^)]*\)\s*\{/);
  const methodName = signatureMatch?.[1];
  if (!methodName) return false;
  const callSites = code.match(new RegExp(`\\b${methodName}\\s*\\(`, 'g')) ?? [];
  // One occurrence is just the declaration; two or more means it calls itself somewhere.
  return callSites.length > 1;
}

/** Balances of {}, (), [] ignoring string/char literals and line comments. Empty array = balanced. */
export function findBracketImbalance(code: string): string[] {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', '}': '{', ']': '[' };
  const openers = new Set(['(', '{', '[']);
  let inString = false;
  let inChar = false;
  const issues: string[] = [];

  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    const prev = code[i - 1];
    if (inString) { if (ch === '"' && prev !== '\\') inString = false; continue; }
    if (inChar) { if (ch === "'" && prev !== '\\') inChar = false; continue; }
    if (ch === '"') { inString = true; continue; }
    if (ch === "'") { inChar = true; continue; }
    if (ch === '/' && code[i + 1] === '/') {
      const nextNewline = code.indexOf('\n', i);
      i = nextNewline === -1 ? code.length : nextNewline;
      continue;
    }
    if (openers.has(ch)) stack.push(ch);
    else if (ch in pairs) {
      if (stack.pop() !== pairs[ch]) {
        issues.push(`an unexpected "${ch}"`);
      }
    }
  }
  if (stack.length > 0) issues.push(`${stack.length} unclosed ${stack.length === 1 ? 'bracket' : 'brackets'} (${stack.join(' ')})`);
  return issues;
}

/** True if the last meaningful statement before the method's closing brace looks like a return. */
export function likelyMissingFinalReturn(code: string): boolean {
  const isVoid = /\bvoid\s+\w+\s*\(/.test(code);
  if (isVoid) return false;
  const lines = code
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  // Walk backwards past the method/class closing braces to the last real statement.
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i];
    if (line === '}' || line === '') continue;
    return !line.includes('return') && !line.includes('throw');
  }
  return true;
}

export function estimateTimeComplexity(code: string): string {
  if (hasRecursiveCall(code)) return 'exponential/recursive — depends on how the recursion branches (see Explain My Code for specifics)';
  const loops = countLoops(code);
  if (loops === 0) return 'O(1)';
  if (loops === 1) return 'O(n)';
  return hasNestedLoops(code) ? 'O(n^2) or worse' : 'O(n) (multiple sequential passes)';
}

export function estimateSpaceComplexity(code: string): string {
  const structures = detectDataStructures(code);
  if (structures.length === 0) return 'O(1)';
  return 'O(n)';
}
