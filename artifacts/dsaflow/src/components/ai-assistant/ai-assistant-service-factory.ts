import type { AiAssistantService } from './ai-assistant-types';
import { MockAiAssistantService } from './mock-ai-assistant-service';
import { RemoteAiAssistantService } from './remote-ai-assistant-service';

let hasWarned = false;

/**
 * The single place that decides which `AiAssistantService` the app uses.
 *
 * `VITE_AI_ASSISTANT_ENDPOINT` is a public, non-secret URL (not an API key)
 * pointing at a backend endpoint — e.g. a route on `@workspace/api-server`
 * that holds the real provider key server-side. It is unset in this
 * environment, so the app falls back to the mock automatically. Nothing
 * about the Assistant UI needs to change when a real endpoint is added —
 * only this factory does.
 */
export function createAiAssistantService(): AiAssistantService {
  const endpoint = import.meta.env.VITE_AI_ASSISTANT_ENDPOINT as string | undefined;
  if (endpoint && endpoint.trim().length > 0) {
    return new RemoteAiAssistantService(endpoint);
  }
  if (!hasWarned) {
    hasWarned = true;
    // eslint-disable-next-line no-console
    console.info('[ai-assistant] VITE_AI_ASSISTANT_ENDPOINT is not set — using MockAiAssistantService.');
  }
  return new MockAiAssistantService();
}
