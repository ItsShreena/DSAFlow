import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Bot, Loader2, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { createAiAssistantService } from './ai-assistant-service-factory';
import { AI_QUICK_ACTIONS } from './ai-assistant-types';
import type { AiAssistantRequest, AiChatMessage, AiQuickAction, ProblemAiContext } from './ai-assistant-types';
import { useEscapeKey } from '@/hooks/use-escape-key';

const aiService = createAiAssistantService();

function createId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

type AiAssistantPanelProps = {
  problem: ProblemAiContext;
  /** The student's current Java code, read live from the editor. */
  code: string;
};

export function AiAssistantPanel({ problem, code }: AiAssistantPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  useEscapeKey(() => setIsOpen(false), isOpen);
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRequest, setLastRequest] = useState<AiAssistantRequest | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading, error]);

  const quickActionLabel = useMemo(() => {
    const map = new Map<AiQuickAction, string>();
    AI_QUICK_ACTIONS.forEach((item) => map.set(item.action, item.label));
    return map;
  }, []);

  const dispatch = async (request: AiAssistantRequest) => {
    setError(null);
    setLastRequest(request);
    setIsLoading(true);
    try {
      const result = await aiService.sendMessage(request);
      const assistantMessage: AiChatMessage = {
        id: createId(),
        role: 'assistant',
        content: result.message,
        action: request.action === 'chat' ? undefined : request.action,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong reaching the assistant. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const runQuickAction = (action: AiQuickAction) => {
    if (isLoading) return;
    const userMessage: AiChatMessage = {
      id: createId(),
      role: 'user',
      content: quickActionLabel.get(action) ?? action,
      action,
      createdAt: Date.now(),
    };
    const history = messages;
    setMessages((prev) => [...prev, userMessage]);
    void dispatch({ action, problem, code, history });
  };

  const sendFreeform = () => {
    const text = inputValue.trim();
    if (!text || isLoading) return;
    const userMessage: AiChatMessage = { id: createId(), role: 'user', content: text, createdAt: Date.now() };
    const history = messages;
    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    void dispatch({ action: 'chat', userMessage: text, problem, code, history });
  };

  const retryLast = () => {
    if (!lastRequest || isLoading) return;
    void dispatch(lastRequest);
  };

  return (
    <>
      <button
        type="button"
        className="ai-assistant-toggle"
        onClick={() => setIsOpen(true)}
        data-testid="button-open-ai-assistant"
        aria-expanded={isOpen}
      >
        <Sparkles size={16} /> <span>AI Assistant</span>
      </button>

      {isOpen && (
        <div className="ai-assistant-overlay" role="presentation" onClick={() => setIsOpen(false)}>
          <aside
            className="ai-assistant-panel"
            role="dialog"
            aria-label="AI DSA Assistant"
            data-testid="panel-ai-assistant"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="ai-assistant-header">
              <div className="ai-assistant-header-title">
                <Bot size={18} />
                <div>
                  <strong>AI DSA Assistant</strong>
                  <span>{problem.title}</span>
                </div>
              </div>
              <button type="button" className="ai-assistant-close" onClick={() => setIsOpen(false)} data-testid="button-close-ai-assistant" aria-label="Close assistant">
                <X size={16} />
              </button>
            </header>

            <div className="ai-assistant-quick-actions" data-testid="list-ai-quick-actions">
              {AI_QUICK_ACTIONS.map((item) => (
                <button
                  type="button"
                  key={item.action}
                  className="ai-assistant-quick-action"
                  onClick={() => runQuickAction(item.action)}
                  disabled={isLoading}
                  data-testid={`button-ai-action-${item.action}`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="ai-assistant-messages" ref={scrollRef} role="log" aria-live="polite" data-testid="list-ai-messages">
              {messages.length === 0 && !isLoading && (
                <div className="ai-assistant-empty" data-testid="text-ai-assistant-empty">
                  <Bot size={22} />
                  <p>Ask for a hint, an approach, or a review of your code — I'll teach you the idea instead of just handing over the answer.</p>
                </div>
              )}
              {messages.map((message) => (
                <div className={`ai-message ${message.role}`} key={message.id} data-testid={`text-ai-message-${message.id}`}>
                  <div className="ai-message-bubble">{message.content}</div>
                </div>
              ))}
              {isLoading && (
                <div className="ai-message assistant" data-testid="status-ai-loading">
                  <div className="ai-message-bubble ai-message-loading">
                    <Loader2 size={13} className="ai-spin" /> Thinking…
                  </div>
                </div>
              )}
              {error && (
                <div className="ai-assistant-error" data-testid="status-ai-error">
                  <AlertTriangle size={14} />
                  <span>{error}</span>
                  <button type="button" onClick={retryLast} data-testid="button-ai-retry">
                    <RotateCcw size={12} /> Retry
                  </button>
                </div>
              )}
            </div>

            <form
              className="ai-assistant-input-row"
              onSubmit={(event) => {
                event.preventDefault();
                sendFreeform();
              }}
            >
              <input
                type="text"
                placeholder="Ask a question about this problem…"
                aria-label="Ask the AI assistant a question"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                disabled={isLoading}
                data-testid="input-ai-message"
              />
              <button type="submit" disabled={isLoading || !inputValue.trim()} data-testid="button-ai-send" aria-label="Send message">
                <Send size={15} />
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
