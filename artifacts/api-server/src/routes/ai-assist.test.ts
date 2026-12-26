delete process.env["AI_PROVIDER_API_KEY"]; // start with NO key: the default, mock-friendly configuration
process.env["RATE_LIMIT_SCALE"] = "1"; // this file tests the real AI limit (20 requests / 10 minutes / user)

import { after, afterEach, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { signUpUser, skipWithoutDatabase, startTestServer, type ApiClient, type TestServer } from "../test-support/harness";

const problem = (overrides: Record<string, unknown> = {}) => ({
  problemId: "two-sum", title: "Two Sum", difficulty: "Easy", topic: "Arrays", statement: ["Find two numbers that add up to target."],
  examples: [{ input: "[2,7,11,15], 9", output: "[0,1]" }], constraints: ["2 <= nums.length"], hints: ["Use a hash map."],
  approachSummary: "Use a hash map.", optimizationTip: "Avoid nested loops.", expectedComplexity: { time: "O(n)", space: "O(n)" }, ...overrides,
});
const body = (overrides: Record<string, unknown> = {}) => ({ action: "give-hint", code: "int x;", history: [], problem: problem(), ...overrides });
const ask = (client: ApiClient, payload: unknown) => client.post("/ai/assist", payload);

describe("AI assistant route", { skip: skipWithoutDatabase }, () => {
  let server: TestServer;
  const realFetch = globalThis.fetch;
  before(async () => { server = await startTestServer(); });
  after(async () => { globalThis.fetch = realFetch; delete process.env["AI_PROVIDER_API_KEY"]; await server.close(); });
  afterEach(() => { globalThis.fetch = realFetch; delete process.env["AI_PROVIDER_API_KEY"]; delete process.env["AI_PROVIDER_MODEL"]; });

  /** Replaces fetch ONLY for the provider's URL; everything else (the tests' own calls to the app) is untouched. */
  const stubProvider = (respond: (init: RequestInit) => Response | Promise<Response>) => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    globalThis.fetch = (async (input: any, init?: RequestInit) => {
      const url = String(input?.url ?? input);
      if (url.startsWith("https://api.anthropic.com/")) { calls.push({ url, init: init ?? {} }); return respond(init ?? {}); }
      return realFetch(input, init);
    }) as typeof fetch;
    return calls;
  };

  test("requires a signed-in user", async () => {
    assert.equal((await ask(server.client(), body())).status, 401);
  });

  test("validates the request: shape, known problem, and size limits", async () => {
    const client = server.client();
    await signUpUser(client, "ai-validate");
    assert.equal((await ask(client, {})).status, 400);
    assert.equal((await ask(client, body({ problem: problem({ problemId: "not-a-problem" }) }))).status, 400);
    assert.equal((await ask(client, body({ code: "x".repeat(20_001) }))).status, 413);
    assert.equal((await ask(client, body({ action: "chat", userMessage: "m".repeat(1_001) }))).status, 413);
    assert.equal((await ask(client, body({ history: Array.from({ length: 31 }, () => ({ role: "user", content: "hi" })) }))).status, 413);
    assert.equal((await ask(client, body({ history: [{ role: "user", content: "h".repeat(4_001) }] }))).status, 413);
  });

  test("with no API key configured it answers 501 (a clear 'not configured'), never crashes, and the server stays healthy", async () => {
    const client = server.client();
    await signUpUser(client, "ai-nokey");
    const response = await ask(client, body());
    assert.equal(response.status, 501);
    assert.equal(response.body.error, "AI_PROVIDER_NOT_CONFIGURED");
    assert.equal((await client.get("/healthz")).status, 200);
  });

  test("with a key: forwards a teaching-focused prompt to the provider and returns ONLY the reply text (never the key)", async () => {
    process.env["AI_PROVIDER_API_KEY"] = "sk-test-secret-key";
    const calls = stubProvider(() => new Response(JSON.stringify({ content: [{ type: "text", text: "Try thinking about what you need to remember." }] }), { status: 200 }));
    const client = server.client();
    await signUpUser(client, "ai-ok");
    const response = await ask(client, body({ history: [{ id: "1", role: "assistant", content: "earlier hint", action: "give-hint", createdAt: 1 }] }));
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { message: "Try thinking about what you need to remember." });
    assert.equal(JSON.stringify(response.body).includes("sk-test-secret-key"), false);

    assert.equal(calls.length, 1);
    const headers = calls[0].init.headers as Record<string, string>;
    assert.equal(headers["x-api-key"], "sk-test-secret-key");
    const sent = JSON.parse(String(calls[0].init.body));
    assert.match(sent.system, /Never provide a complete/i, "the system prompt forbids handing over full solutions");
    assert.match(sent.system, /progressively/i);
    assert.match(sent.messages.at(-1).content, /Two Sum/);
    assert.match(sent.messages.at(-1).content, /already received 1 hint/, "hint progression is tracked from the history");
    assert.ok(sent.max_tokens > 0 && sent.max_tokens <= 1000);
  });

  test("the model is configurable with AI_PROVIDER_MODEL", async () => {
    process.env["AI_PROVIDER_API_KEY"] = "sk-test-secret-key";
    process.env["AI_PROVIDER_MODEL"] = "claude-custom-model";
    const calls = stubProvider(() => new Response(JSON.stringify({ content: [{ type: "text", text: "ok" }] }), { status: 200 }));
    const client = server.client();
    await signUpUser(client, "ai-model");
    await ask(client, body());
    assert.equal(JSON.parse(String(calls[0].init.body)).model, "claude-custom-model");
  });

  test("provider failures become a clean 502 that does not leak the provider's response", async () => {
    process.env["AI_PROVIDER_API_KEY"] = "sk-test-secret-key";
    const client = server.client();
    await signUpUser(client, "ai-fail");
    stubProvider(() => new Response(JSON.stringify({ error: { message: "secret provider internals: account 123" } }), { status: 500 }));
    const serverError = await ask(client, body());
    assert.equal(serverError.status, 502);
    assert.equal(JSON.stringify(serverError.body).includes("secret provider internals"), false);
    stubProvider(() => new Response(JSON.stringify({ content: [] }), { status: 200 }));
    assert.equal((await ask(client, body())).status, 502, "a reply with no text");
    stubProvider(() => { throw new Error("network down"); });
    assert.equal((await ask(client, body())).status, 502, "the network failing");
    assert.equal((await client.get("/healthz")).status, 200, "the server survived all of that");
  });

  test("each user is limited to 20 requests per 10 minutes; one user's limit doesn't affect another", async () => {
    const heavy = server.client(); const other = server.client();
    await signUpUser(heavy, "ai-heavy"); await signUpUser(other, "ai-other");
    for (let i = 0; i < 20; i += 1) assert.equal((await ask(heavy, body())).status, 501, `request ${i + 1}`);
    const limited = await ask(heavy, body());
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get("retry-after")) > 0);
    assert.equal((await ask(other, body())).status, 501, "the other user is not throttled");
  });
});
