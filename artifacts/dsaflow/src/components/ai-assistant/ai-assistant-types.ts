// Contract between the AI Assistant UI and whatever actually answers
// questions. Today `MockAiAssistantService` (see mock-ai-assistant-service.ts)
// implements this with teaching-oriented canned/heuristic responses. Later,
// `createAiAssistantService()` (see ai-assistant-service-factory.ts) can
// return a real implementation — e.g. one that calls a backend endpoint
// which holds the actual API key server-side — without any component in
// this folder or the Practice page needing to change.

/** The eight guided actions the assistant offers, plus free-form chat. */
export type AiQuickAction =
  | 'explain-problem'
  | 'give-hint'
  | 'explain-approach'
  | 'find-bug'
  | 'explain-code'
  | 'time-complexity'
  | 'space-complexity'
  | 'better-approach';

export const AI_QUICK_ACTIONS: Array<{ action: AiQuickAction; label: string; needsCode: boolean }> = [
  { action: 'explain-problem', label: 'Explain Problem', needsCode: false },
  { action: 'give-hint', label: 'Give Hint', needsCode: false },
  { action: 'explain-approach', label: 'Explain Approach', needsCode: false },
  { action: 'find-bug', label: 'Find Bug', needsCode: true },
  { action: 'explain-code', label: 'Explain My Code', needsCode: true },
  { action: 'time-complexity', label: 'Time Complexity', needsCode: true },
  { action: 'space-complexity', label: 'Space Complexity', needsCode: true },
  { action: 'better-approach', label: 'Better Approach', needsCode: true },
];

export type AiChatRole = 'user' | 'assistant';

export type AiChatMessage = {
  id: string;
  role: AiChatRole;
  content: string;
  action?: AiQuickAction;
  createdAt: number;
};

/** Everything about the current problem the assistant is allowed to see. */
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
  action: AiQuickAction | 'chat';
  /** Free-form question text; present when action === 'chat'. */
  userMessage?: string;
  problem: ProblemAiContext;
  /** The student's current Java code from the editor. */
  code: string;
  /** Prior turns in this session, oldest first — for continuity, not persisted anywhere. */
  history: AiChatMessage[];
};

export type AiAssistantResponse = {
  message: string;
};

/** Implement this against a real LLM backend to replace the mock. */
export interface AiAssistantService {
  sendMessage(request: AiAssistantRequest): Promise<AiAssistantResponse>;
}
