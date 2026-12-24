import type { AiAssistantRequest, AiAssistantResponse, AiAssistantService, AiChatMessage, ProblemAiContext } from './ai-assistant-types';
import {
  detectDataStructures,
  estimateSpaceComplexity,
  estimateTimeComplexity,
  findBracketImbalance,
  hasNestedLoops,
  hasRecursiveCall,
  isPlaceholderCode,
  likelyMissingFinalReturn,
} from './java-code-heuristics';

// -----------------------------------------------------------------------
// MockAiAssistantService
//
// There is no real LLM behind this yet. It stands in for one so the whole
// Assistant workflow (quick actions, chat, loading, errors) can be built
// and tested end to end. Responses are template + heuristic based, not
// generated — but they're genuinely grounded in the current problem's
// content and the student's actual code, and they deliberately teach
// rather than hand over full solutions.
//
// Swap this out later by writing a class that implements
// `AiAssistantService` against a real model (typically by calling a
// backend endpoint that holds the API key) — see
// ai-assistant-service-factory.ts for where that plugs in.
// -----------------------------------------------------------------------
export class MockAiAssistantService implements AiAssistantService {
  constructor(private readonly artificialDelayMs = 700) {}

  async sendMessage(request: AiAssistantRequest): Promise<AiAssistantResponse> {
    await delay(this.artificialDelayMs + Math.random() * 400);

    if (request.action === 'chat') {
      return { message: routeFreeformMessage(request) };
    }

    return { message: buildActionResponse(request) };
  }
}

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function buildActionResponse(request: AiAssistantRequest): string {
  const { problem, code, action, history } = request;
  switch (action) {
    case 'explain-problem':
      return explainProblem(problem);
    case 'give-hint':
      return giveHint(problem, history);
    case 'explain-approach':
      return explainApproach(problem);
    case 'find-bug':
      return findBug(problem, code);
    case 'explain-code':
      return explainCode(problem, code);
    case 'time-complexity':
      return explainTimeComplexity(problem, code);
    case 'space-complexity':
      return explainSpaceComplexity(problem, code);
    case 'better-approach':
      return betterApproach(problem, code);
    default:
      return "I'm not sure how to help with that yet — try one of the quick actions above.";
  }
}

function explainProblem(problem: ProblemAiContext): string {
  const firstExample = problem.examples[0];
  const lines = [
    `Let's break "${problem.title}" down in plain language.`,
    problem.statement.join(' '),
  ];
  if (firstExample) {
    lines.push(
      `Take the first example — input ${firstExample.input}, output ${firstExample.output}${firstExample.explanation ? `. That's because ${firstExample.explanation.replace(/\.$/, '')}.` : '.'}`,
    );
  }
  lines.push("Before jumping to code, try restating the goal in your own words — what has to be true about your answer for it to count as correct? Ask me for a hint whenever you're ready to think about *how* to solve it.");
  return lines.join('\n\n');
}

function giveHint(problem: ProblemAiContext, history: AiChatMessage[]): string {
  const hintsAlreadyGiven = history.filter((message) => message.role === 'assistant' && message.action === 'give-hint').length;
  if (hintsAlreadyGiven >= problem.hints.length) {
    return `You've seen all ${problem.hints.length} hints I have for "${problem.title}". At this point, try "Explain Approach" for the bigger picture, or write out your idea in a sentence and ask me about it directly — I can tell you if you're on the right track.`;
  }
  const hint = problem.hints[hintsAlreadyGiven];
  return `Hint ${hintsAlreadyGiven + 1} of ${problem.hints.length}: ${hint}\n\nTry sketching this out before writing Java — pseudocode or even a quick example by hand often makes the next step obvious.`;
}

function explainApproach(problem: ProblemAiContext): string {
  return [
    `Here's the general shape of a good approach, without writing the code for you:`,
    problem.approachSummary,
    `Try translating that idea into pseudocode first — what variables do you need, and what happens on each step through the input? Once you've written some Java, I can look it over with "Explain My Code" or "Find Bug".`,
  ].join('\n\n');
}

function findBug(problem: ProblemAiContext, code: string): string {
  if (isPlaceholderCode(code)) {
    return `I don't see an attempt yet — the method still just returns its placeholder value. Write your first pass at the logic (even a rough, unoptimized version is fine) and I'll take a look. If you're not sure where to start, try "Explain Approach" first.`;
  }

  const issues: string[] = [];
  const bracketIssues = findBracketImbalance(code);
  if (bracketIssues.length > 0) {
    issues.push(`Your braces/parentheses/brackets don't look balanced — I noticed ${bracketIssues.join(' and ')}. Double-check every "{" has a matching "}" (and likewise for "(" / ")" and "[" / "]").`);
  }
  if (likelyMissingFinalReturn(code)) {
    issues.push(`The last line of your method doesn't look like a return statement. In Java, a non-void method needs to return a value on every path — check whether there's a case (like an empty input, or falling through a loop with no match) where your method wouldn't hit a return.`);
  }

  if (issues.length === 0) {
    return [
      `Structurally your code looks reasonable — I can't spot an obvious syntax issue from a static read (I'm not compiling or running it in this preview).`,
      `The most common bugs at this stage are logical rather than structural: an off-by-one in a loop bound, forgetting to update a variable before the next iteration, or handling the "no answer found" case incorrectly. Press Run to check it against the test cases — if a specific one fails, tell me which and I can help you reason through why.`,
    ].join('\n\n');
  }

  return [`Here's what stands out when I read through your code:`, ...issues.map((issue) => `• ${issue}`)].join('\n\n');
}

function explainCode(problem: ProblemAiContext, code: string): string {
  if (isPlaceholderCode(code)) {
    return `There's not much to walk through yet — your method currently just returns its starter placeholder. Once you've written some logic, come back and I'll explain it back to you step by step.`;
  }

  const structures = detectDataStructures(code);
  const recursive = hasRecursiveCall(code);
  const nested = hasNestedLoops(code);
  const loopCount = (code.match(/\b(for|while)\s*\(/g) ?? []).length;

  const parts: string[] = [`Here's my read of what your code is doing, in plain language:`];

  if (recursive) {
    parts.push(`Your method calls itself, so this is a recursive solution. Make sure you can point to exactly where the base case is (the condition that stops the recursion) and what smaller subproblem each recursive call is working on.`);
  } else if (loopCount === 0) {
    parts.push(`I don't see a loop or recursive call — right now this looks like it handles things directly without scanning through the input. If ${problem.title} needs to examine multiple elements, double-check whether that's intentional.`);
  } else if (nested) {
    parts.push(`You have loops nested inside each other, which usually means you're comparing pairs (or more) of elements directly — that works, but it's worth checking "Better Approach" to see if there's a faster way.`);
  } else {
    parts.push(`You're scanning through the input with ${loopCount === 1 ? 'a single loop' : `${loopCount} separate loops`}, which is a good sign for keeping this efficient.`);
  }

  if (structures.length > 0) {
    parts.push(`You're also using ${structures.join(' and ')} to keep track of state as you go — that's often exactly what's needed to avoid rescanning the input.`);
  }

  parts.push(`Want me to go deeper on a specific part? Ask a follow-up question in the chat below and mention the line or variable you mean.`);
  return parts.join('\n\n');
}

function explainTimeComplexity(problem: ProblemAiContext, code: string): string {
  if (isPlaceholderCode(code)) {
    return `Write an attempt first and I can reason about its time complexity. As a target: a typical solution to "${problem.title}" runs in ${problem.expectedComplexity.time} time — try "Explain Approach" for the idea behind that.`;
  }
  const estimate = estimateTimeComplexity(code);
  return [
    `Based on the structure of your code, this looks like roughly ${estimate} time.`,
    `The way to reason about it yourself: count how many times the innermost line of work runs, in terms of the input size n. One loop over n elements is O(n). A loop inside a loop, each going over n elements, is O(n^2). A recursive call that branches into two smaller calls tends toward exponential unless something (like memoization) cuts down repeated work.`,
  ].join('\n\n');
}

function explainSpaceComplexity(problem: ProblemAiContext, code: string): string {
  if (isPlaceholderCode(code)) {
    return `Write an attempt first and I can reason about its space usage. In general, ask yourself: does the extra memory I'm using grow with the input size, or does it stay fixed no matter how big the input is?`;
  }
  const estimate = estimateSpaceComplexity(code);
  const structures = detectDataStructures(code);
  const reason = structures.length > 0
    ? `You're allocating ${structures.join(' and ')}, and if the size of that grows with the input, that's what drives the space complexity.`
    : `I don't see any extra data structures that grow with the input — a handful of fixed variables usually means O(1) extra space.`;
  return [`This looks like roughly ${estimate} extra space (not counting the input itself).`, reason].join('\n\n');
}

function betterApproach(problem: ProblemAiContext, code: string): string {
  if (isPlaceholderCode(code)) {
    return `Get a working version first — even a brute-force one. Once something passes (or at least runs), come back here and I'll help you spot where it can be optimized. For reference, the general idea to aim for: ${problem.approachSummary}`;
  }
  return [problem.optimizationTip, `If you're already using that technique, take another look at "Explain My Code" — sometimes the approach is right but there's a smaller inefficiency (like an unnecessary extra pass) worth trimming.`].join('\n\n');
}

// --- Free-form chat: no real NLU here, just keyword routing onto the same
// teaching responses the quick actions use, with an honest fallback. ---
function routeFreeformMessage(request: AiAssistantRequest): string {
  const text = (request.userMessage ?? '').toLowerCase();

  const routed = (action: AiAssistantRequest['action']) => buildActionResponse({ ...request, action });

  if (/\bhint\b/.test(text)) return routed('give-hint');
  if (/\bbug|wrong answer|not working|fails?\b|error\b/.test(text)) return routed('find-bug');
  if (/\btime complexity|big[\s-]?o\b.*time|how fast\b/.test(text)) return routed('time-complexity');
  if (/\bspace complexity|memory\b/.test(text)) return routed('space-complexity');
  if (/\bbetter|optimi[sz]e|faster\b/.test(text)) return routed('better-approach');
  if (/\bapproach|strategy|how (do|should) i (start|solve)\b/.test(text)) return routed('explain-approach');
  if (/\bexplain (my|the) code\b|what does (my|this) code do\b/.test(text)) return routed('explain-code');
  if (/\bwhat is (this|the) problem|explain the problem|don'?t understand\b/.test(text)) return routed('explain-problem');

  return [
    "I can help most reliably through the quick-action buttons above — try \"Give Hint\" or \"Explain Approach\" to get started.",
    "In this preview, free-form understanding is limited (there's no real language model behind it yet), but I did pick up on keywords like \"hint\", \"bug\", \"complexity\", and \"approach\" if you mention them.",
  ].join('\n\n');
}
