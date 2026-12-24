import { Router, type IRouter } from "express";

// -----------------------------------------------------------------------
// POST /api/ai/assist
//
// This is the intended landing spot for a real AI DSA Assistant backend.
// The frontend's `RemoteAiAssistantService` (see
// artifacts/dsaflow/src/components/ai-assistant/remote-ai-assistant-service.ts)
// already knows how to call an endpoint shaped like this one — point
// VITE_AI_ASSISTANT_ENDPOINT at this route (once deployed) and the whole
// app switches over to it with no frontend code changes.
//
// No provider is wired up yet, so this currently just reports that it
// isn't configured rather than pretending to answer. When a provider is
// added, read its key from an environment variable here — e.g.
// `process.env["AI_PROVIDER_API_KEY"]` — and never send that key to the
// client. The request body is already exactly what the real provider call
// would need: the quick action (or free-form message), the current
// problem's context, the student's code, and prior chat turns.
// -----------------------------------------------------------------------

const router: IRouter = Router();

router.post("/ai/assist", (_req, res) => {
  const providerConfigured = Boolean(process.env["AI_PROVIDER_API_KEY"]);

  if (!providerConfigured) {
    res.status(501).json({
      error: "AI_PROVIDER_NOT_CONFIGURED",
      message:
        "No AI provider is configured on this server yet. Set AI_PROVIDER_API_KEY (and add the provider call in this route) to enable real responses.",
    });
    return;
  }

  // TODO: forward `req.body` (an AiAssistantRequest) to the configured
  // provider and map its reply back to `{ message: string }`.
  res.status(501).json({
    error: "AI_PROVIDER_NOT_IMPLEMENTED",
    message: "An AI_PROVIDER_API_KEY is set, but no provider call has been implemented in this route yet.",
  });
});

export default router;
