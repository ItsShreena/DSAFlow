import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { KNOWN_PROBLEM_IDS } from "../lib/problem-catalog";
import { signUpUser, skipWithoutDatabase, startTestServer, type ApiClient, type TestServer } from "../test-support/harness";

const run = (client: ApiClient, problemId: string, passed: boolean) => client.post("/progress/runs", { problemId, passed });
const today = (state: any) => Object.values<any>(state.activity)[0];

describe("progress API", { skip: skipWithoutDatabase }, () => {
  let server: TestServer;
  before(async () => { server = await startTestServer(); });
  after(async () => { await server.close(); });

  test("both endpoints require a session", async () => {
    const anonymous = server.client();
    assert.equal((await anonymous.get("/progress")).status, 401);
    assert.equal((await run(anonymous, "two-sum", true)).status, 401);
  });

  test("a brand-new account starts completely empty (no demo data)", async () => {
    const client = server.client();
    await signUpUser(client, "empty");
    const response = await client.get("/progress");
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { problems: {}, activity: {} });
  });

  test("rejects malformed runs with a readable 400", async () => {
    const client = server.client();
    await signUpUser(client, "validate");
    for (const body of [{}, { problemId: "two-sum" }, { passed: true }, { problemId: 5, passed: true }, { problemId: "two-sum", passed: "yes" }, { problemId: "", passed: true }]) {
      assert.equal((await client.post("/progress/runs", body)).status, 400, JSON.stringify(body));
    }
  });

  test("only real catalog problems can be recorded; everything else is rejected and stores nothing", async () => {
    const client = server.client();
    await signUpUser(client, "catalog");
    for (const id of ["made-up", "valid-anagram", "TWO-SUM", "two-sum ", "../etc/passwd", "'; DROP TABLE users;--"]) {
      const response = await run(client, id, true);
      assert.equal(response.status, 400, id);
      assert.equal(response.body.error, "UNKNOWN_PROBLEM", id);
    }
    const long = await run(client, "x".repeat(5000), true);
    assert.equal(long.status, 400);
    assert.ok(String(long.body.message).length < 200, "the error message does not echo back a huge input");
    assert.deepEqual((await client.get("/progress")).body, { problems: {}, activity: {} });
  });

  test("every problem in the catalog allowlist is accepted", async () => {
    const client = server.client();
    await signUpUser(client, "allids");
    for (const id of KNOWN_PROBLEM_IDS) assert.equal((await run(client, id, false)).status, 200, id);
    assert.equal(Object.keys((await client.get("/progress")).body.problems).length, KNOWN_PROBLEM_IDS.length);
  });

  test("a failed run is an ATTEMPT; a passing run solves it; a later failure never un-solves it", async () => {
    const client = server.client();
    await signUpUser(client, "lifecycle");
    let state = (await run(client, "two-sum", false)).body;
    assert.equal(state.problems["two-sum"].status, "attempted");
    assert.equal(state.problems["two-sum"].attempts, 1);
    assert.equal(state.problems["two-sum"].solvedAt, null);
    state = (await run(client, "two-sum", false)).body;
    assert.equal(state.problems["two-sum"].attempts, 2);
    state = (await run(client, "two-sum", true)).body;
    assert.equal(state.problems["two-sum"].status, "solved");
    assert.equal(state.problems["two-sum"].attempts, 3);
    const solvedAt = state.problems["two-sum"].solvedAt;
    assert.ok(solvedAt);
    state = (await run(client, "two-sum", false)).body;
    assert.equal(state.problems["two-sum"].status, "solved", "never downgraded");
    assert.equal(state.problems["two-sum"].attempts, 4);
    assert.equal(state.problems["two-sum"].solvedAt, solvedAt, "the first-solve date is kept");
  });

  test("a problem solved on its very first run is solved with 1 attempt", async () => {
    const client = server.client();
    await signUpUser(client, "first");
    const state = (await run(client, "valid-parentheses", true)).body;
    assert.equal(state.problems["valid-parentheses"].status, "solved");
    assert.equal(state.problems["valid-parentheses"].attempts, 1);
  });

  test("daily activity counts every run as an attempt, but counts a problem as SOLVED only the first time it is solved", async () => {
    const client = server.client();
    await signUpUser(client, "activity");
    await run(client, "two-sum", false);
    await run(client, "two-sum", true);            // newly solved -> 1
    await run(client, "two-sum", true);            // re-passing an already-solved problem must NOT count again
    await run(client, "two-sum", true);
    let state = (await client.get("/progress")).body;
    assert.equal(today(state).problemsAttempted, 4, "every run is an attempt");
    assert.equal(today(state).problemsSolved, 1, "but the problem was only solved once");
    await run(client, "edit-distance", true);       // a different problem -> 2
    state = (await client.get("/progress")).body;
    assert.equal(today(state).problemsSolved, 2);
  });

  test("users cannot see each other's progress", async () => {
    const a = server.client(); const b = server.client();
    await signUpUser(a, "iso-a"); await signUpUser(b, "iso-b");
    await run(a, "two-sum", true);
    assert.deepEqual((await b.get("/progress")).body, { problems: {}, activity: {} });
    assert.equal(Object.keys((await a.get("/progress")).body.problems).length, 1);
  });

  test("the run endpoint returns the full refreshed state (no second round trip needed)", async () => {
    const client = server.client();
    await signUpUser(client, "refreshed");
    const response = await run(client, "two-sum", true);
    assert.deepEqual(response.body, (await client.get("/progress")).body);
  });
});
