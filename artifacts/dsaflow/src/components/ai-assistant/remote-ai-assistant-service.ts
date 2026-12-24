import type { AiAssistantRequest, AiAssistantResponse, AiAssistantService } from './ai-assistant-types';

/**
 * A real implementation of `AiAssistantService`. It never talks to an LLM
 * provider directly — it calls a backend endpoint (e.g. the existing
 * `@workspace/api-server` package) that holds the actual API key server-side
 * and forwards the request to whatever model is configured there. No key
 * ever touches the frontend bundle.
 *
 * This class isn't wired up by default (see ai-assistant-service-factory.ts)
 * because no such endpoint is deployed yet in this environment. Once one
 * exists, pointing `VITE_AI_ASSISTANT_ENDPOINT` at it is enough to switch
 * the whole app over — no UI component needs to change.
 */
export class RemoteAiAssistantService implements AiAssistantService {
  constructor(private readonly endpoint: string) {}

  async sendMessage(request: AiAssistantRequest): Promise<AiAssistantResponse> {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      throw new Error(`AI assistant request failed (${response.status})`);
    }

    const data = (await response.json()) as Partial<AiAssistantResponse>;
    if (typeof data.message !== 'string') {
      throw new Error('AI assistant returned an unexpected response shape.');
    }
    return { message: data.message };
  }
}
