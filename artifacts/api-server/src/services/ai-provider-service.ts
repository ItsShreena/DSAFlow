// -----------------------------------------------------------------------
// Real AI provider integration for the DSA Assistant.
//
// This is the implementation that POST /api/ai/assist calls when
// AI_PROVIDER_API_KEY is set (see routes/ai-assist.ts). It talks to the
// Anthropic Messages API directly over `fetch` — no SDK dependency needed
// for a single endpoint. The key is read once from the environment and
// never leaves this process: it is never included in any response sent
// to the client, and the frontend never sees it (see
// artifacts/dsaflow/src/components/ai-assistant/remote-ai-assistant-service.ts,
// which only ever calls this server's own /api/ai/assist route).
// -----------------------------------------------------------------------

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const DEFAULT_MODEL = "claude-sonnet-4-5";
const REQUEST_TIMEOUT_MS = 30_000;
const MAX_TOKENS = 700;
// Only the most recent turns are sent — keeps latency/cost bounded and
// matches the mock assistant's "not persisted, session-only" scope.
const MAX_HISTORY_MESSAGES = 12;

export type AiQuickAction =
  | "explain-problem"
  | "give-hint"
  | "explain-approach"
  | "find-bug"
  | "explain-code"
  | "time-complexity"
  | "space-complexity"
  | "better-approach";

export type AiChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  action?: AiQuickAction;
  createdAt: number;
};

export type ProblemAiContext = {
  problemId: string;
  title: string;
  difficulty: string;
  topic: string;
  statement: string[];
  examples: Array<{ input: string; output: string; explanation?: string }>;
  constraints: string[];
  hints: string[];
  approachSummary: string;
  optimizationTip: string;
  expectedComplexity: { time: string; space: string };
};

export type AiAssistantRequest = {
  action: AiQuickAction | "chat";
  userMessage?: string;
  problem: ProblemAiContext;
  code: string;
  history: AiChatMessage[];
};

export class AiProviderError extends Error {
  constructor(
    message: string,
    public readonly status = 502,
  ) {
    super(message);
    this.name = "AiProviderError";
  }
}

const ACTION_LABELS: Record<AiQuickAction, string> = {
  "explain-problem": "Explain Problem",
  "give-hint": "Give Hint",
  "explain-approach": "Explain Approach",
  "find-bug": "Find Bug",
  "explain-code": "Explain My Code",
  "time-complexity": "Time Complexity",
  "space-complexity": "Space Complexity",
  "better-approach": "Better Approach",
};

const ACTION_INSTRUCTIONS: Record<AiQuickAction, string> = {
  "explain-problem": "Restate the problem in plain, beginner-friendly language and walk through what the first example means. Do not describe or hint at an algorithm yet.",
  "give-hint": "Give exactly ONE hint — the next logical nudge toward a solution, not the whole approach. Look at how many hints (if any) have already been given in this conversation and give a hint that builds on those, progressively closer to the answer, never the full solution in one step.",
  "explain-approach": "Describe the general shape of a good approach in plain language — the technique/pattern involved and why it fits — without writing code.",
  "find-bug": "Read the student's code and point out what's wrong (or confirm it looks structurally sound) without rewriting the whole solution. Reference specific lines/variables where possible.",
  "explain-code": "Explain what the student's code is doing, step by step, in plain language. Do not rewrite or complete it for them.",
  "time-complexity": "Explain the time complexity of the student's current code and walk through the reasoning (loop counts, recursion shape, etc.).",
  "space-complexity": "Explain the space complexity of the student's current code and walk through the reasoning (what extra memory it allocates).",
  "better-approach": "If the student's code works but is suboptimal, name the more efficient technique and why it helps — without writing the optimized code for them.",
};

function buildSystemPrompt(): string {
  return [
    "You are the DSA Assistant inside DSAFlow, a Java-focused data structures and algorithms learning platform for students preparing for coding interviews.",
    "Your job is to teach, not to solve. You are talking to a student who is actively working on a practice problem in a Java code editor.",
    "Hard rules, follow them on every turn:",
    "- Never provide a complete, ready-to-submit solution, even if asked directly. Redirect toward the next concept or hint instead.",
    "- Give hints progressively — one step at a time, never the whole approach at once.",
    "- Use beginner-friendly language; explain any jargon you use.",
    "- When reviewing the student's code, comment on it without rewriting it wholesale — point at specific issues or ideas instead.",
    "- Explain time/space complexity with the actual reasoning (what loops/recursion/data structures drive it), not just the final Big-O.",
    "- Keep responses concise: a few short paragraphs at most, plain text (no markdown headers or code fences unless quoting a single short line).",
    "- Stay strictly on the current problem and Java/DSA topics. If asked something unrelated, gently redirect back to the problem.",
  ].join("\n");
}

function buildProblemContext(problem: ProblemAiContext): string {
  const examples = problem.examples
    .map((example, index) => `  Example ${index + 1}: input ${example.input} -> output ${example.output}${example.explanation ? ` (${example.explanation})` : ""}`)
    .join("\n");
  return [
    `Problem: ${problem.title} (${problem.difficulty}, topic: ${problem.topic})`,
    problem.statement.join(" "),
    examples ? `Examples:\n${examples}` : "",
    problem.constraints.length ? `Constraints: ${problem.constraints.join("; ")}` : "",
    `Typical complexity: ${problem.expectedComplexity.time} time, ${problem.expectedComplexity.space} space.`,
    `Internal notes for you only, do not quote verbatim — approach: ${problem.approachSummary} | optimization: ${problem.optimizationTip} | hint sequence available to draw from: ${problem.hints.map((hint, index) => `(${index + 1}) ${hint}`).join(" ")}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function buildTurnPrompt(request: AiAssistantRequest): string {
  const codeBlock = request.code.trim() ? `\n\nThe student's current Java code:\n${request.code}` : "\n\nThe student has not written any code yet.";

  if (request.action === "chat") {
    return `${buildProblemContext(request.problem)}${codeBlock}\n\nThe student asks: "${request.userMessage ?? ""}"\n\nRespond helpfully, following your rules above.`;
  }

  const hintsGivenSoFar = request.history.filter((message) => message.role === "assistant" && message.action === "give-hint").length;
  return [
    buildProblemContext(request.problem),
    codeBlock,
    `\n\nThe student pressed "${ACTION_LABELS[request.action]}".`,
    request.action === "give-hint" ? `They have already received ${hintsGivenSoFar} hint(s) in this session.` : "",
    ACTION_INSTRUCTIONS[request.action],
  ]
    .filter(Boolean)
    .join(" ");
}

export async function generateAiAssistantReply(request: AiAssistantRequest): Promise<string> {
  const apiKey = process.env["AI_PROVIDER_API_KEY"];
  if (!apiKey) {
    throw new AiProviderError("AI_PROVIDER_API_KEY is not configured.", 501);
  }

  const model = process.env["AI_PROVIDER_MODEL"] || DEFAULT_MODEL;
  const recentHistory = request.history.slice(-MAX_HISTORY_MESSAGES);
  const messages = [
    ...recentHistory.map((message) => ({ role: message.role, content: message.content })),
    { role: "user" as const, content: buildTurnPrompt(request) },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model,
        max_tokens: MAX_TOKENS,
        system: buildSystemPrompt(),
        messages,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new AiProviderError("The AI provider took too long to respond.", 504);
    }
    throw new AiProviderError(`Could not reach the AI provider: ${err instanceof Error ? err.message : "unknown error"}.`, 502);
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    // Never forward the raw provider body (could echo back request details) —
    // just enough to explain what went wrong.
    throw new AiProviderError(`AI provider returned an error (HTTP ${response.status}).`, 502);
  }

  const data = (await response.json()) as { content?: Array<{ type: string; text?: string }> };
  const textBlock = data.content?.find((block) => block.type === "text" && typeof block.text === "string");
  if (!textBlock?.text) {
    throw new AiProviderError("AI provider response did not contain a text reply.", 502);
  }

  return textBlock.text;
}
