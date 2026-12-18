import test from "node:test";
import assert from "node:assert/strict";

let messageListener;
const calls = [];
const state = Object.create(null);
let holdContentResponse = false;
let releaseContentResponse;
const tabData = new Map([
  [11, { id: 11, url: "https://example.test/form" }],
  [22, { id: 22, url: "https://other.test/search" }]
]);

globalThis.chrome = {
  runtime: {
    id: "autoyar-test-extension",
    getURL: path => `chrome-extension://autoyar-test-extension/${path}`,
    connectNative: () => { calls.push({ type: "connectNative" }); throw Error("Native host is not configured in this test"); },
    onMessage: { addListener: listener => { messageListener = listener; } }
  },
  sidePanel: { setPanelBehavior: async () => {} },
  tabs: {
    get: async id => {
      const tab = tabData.get(id);
      if (!tab) throw Error("No such tab");
      return tab;
    },
    sendMessage: async (id, message) => {
      calls.push({ type: "tabs.sendMessage", id, message });
      if (message.type === "autoYarCancel") return { ok: true };
      if (holdContentResponse) await new Promise(resolve => { releaseContentResponse = resolve; });
      return { ok: true, matched: true };
    },
    onUpdated: { addListener: listener => calls.push({ type: "tabs.onUpdated", listener }) }
  },
  storage: {
    session: {
      get: async key => ({ [key]: state[key] }),
      set: async values => Object.assign(state, values),
      remove: async key => { delete state[key]; }
    },
    local: {
      get: async key => ({ [key]: state[key] }),
      set: async values => Object.assign(state, values),
      remove: async key => { delete state[key]; }
    }
  },
  permissions: { contains: async () => true },
  scripting: { executeScript: async details => { calls.push({ type: "executeScript", details }); } }
};

await import(`../extension/worker.mjs?test=${Date.now()}`);

function send(message, sender) {
  return new Promise((resolve, reject) => {
    if (!messageListener) return reject(Error("Worker listener was not registered"));
    let replied = false;
    const accepted = messageListener(message, sender, value => { replied = true; resolve(value); });
    if (!accepted && !replied) reject(Error("Worker did not accept message"));
  });
}

const panel = { id: chrome.runtime.id, url: chrome.runtime.getURL("panel.html") };
const studio = { id: chrome.runtime.id, url: chrome.runtime.getURL("studio.html") };

test("version 1 recording remains available and drops captured values", async () => {
  assert.deepEqual(await send({ type: "recordStart", tabId: 11 }, panel), { ok: true });
  const recorded = await send({
    type: "recordEvent",
    step: {
      kind: "fill",
      selector: "#search",
      fingerprint: { tag: "input", type: "text", role: "" },
      value: "private test value"
    }
  }, { id: chrome.runtime.id, url: "https://example.test/form", tab: { id: 11 }, frameId: 0 });
  assert.deepEqual(recorded, { ok: true });
  assert.deepEqual(state.recording.steps, [{
    kind: "fill",
    selector: "#search",
    fingerprint: { tag: "input", type: "text", role: "" },
    variable: "v1"
  }]);
  assert(!JSON.stringify(state.recording).includes("private test value"));
  assert(calls.some(call => call.type === "executeScript" && call.details.files[0] === "content.js"));
  const stopped = await send({ type: "recordStop" }, panel);
  assert.equal(stopped.recording.steps.length, 1);
  assert.equal(state.recording, undefined);
});

test("version 2 recording accepts only its selected tab and origin", async () => {
  assert.deepEqual(await send({ type: "recordStart", ids: { source: 11, target: 22 } }, studio), { ok: true });
  assert.deepEqual(await send({
    type: "recordEvent",
    step: { kind: "click", selector: "button[data-testid=search]" }
  }, { id: chrome.runtime.id, url: "https://example.test/form", tab: { id: 11 }, frameId: 0 }), { ok: true });
  assert.deepEqual(state.recording.steps[0], {
    kind: "click",
    tab: "source",
    selector: "button[data-testid=search]",
    post: { selector: "", state: "visible" }
  });
  for (const [kind, field, raw] of [
    ["select", "value", "private option"],
    ["check", "checked", true],
    ["fill", "value", "private text"]
  ]) {
    assert.deepEqual(await send({
      type: "recordEvent",
      step: { kind, selector: `#${kind}`, [field]: raw }
    }, { id: chrome.runtime.id, url: "https://example.test/form", tab: { id: 11 }, frameId: 0 }), { ok: true });
  }
  assert.deepEqual(state.recording.steps.slice(1), [
    { kind: "select", tab: "source", selector: "#select", value: { var: "v2" } },
    { kind: "check", tab: "source", selector: "#check", checked: { var: "v3" } },
    { kind: "fill", tab: "source", selector: "#fill", value: { var: "v4" } }
  ]);
  assert(!JSON.stringify(state.recording).includes("private option"));
  assert(!JSON.stringify(state.recording).includes("private text"));
  const invalid = await send({ type: "recordEvent", step: { kind: "script", selector: "#bad" } }, {
    id: chrome.runtime.id, url: "https://example.test/form", tab: { id: 11 }, frameId: 0
  });
  assert.equal(invalid.ok, false);
  assert.equal(state.recording.steps.length, 4);
  const rejected = await send({
    type: "recordEvent",
    step: { kind: "click", selector: "#save" }
  }, { id: chrome.runtime.id, url: "https://evil.test/form", tab: { id: 11 }, frameId: 0 });
  assert.equal(rejected.ok, false);
  assert.equal(state.recording.steps.length, 4);
  assert(calls.some(call => call.type === "executeScript" && call.details.files[0] === "recorder.js"));
  await send({ type: "recordStop" }, studio);
});

test("extension pages from another extension cannot start recording", async () => {
  let replied = false;
  const accepted = messageListener({ type: "recordStart", tabId: 11 }, {
    id: "other-extension",
    url: "chrome-extension://other/panel.html"
  }, () => { replied = true; });
  assert.equal(accepted, undefined);
  assert.equal(replied, false);
});

test("Native Messaging requests are limited to AutoYar extension pages", async () => {
  const rejected = await send({ type: "nativeCall", command: "PING" }, {
    id: chrome.runtime.id,
    url: "https://example.test/"
  });
  assert.equal(rejected.ok, false);
  assert.match(rejected.error, /غیرمجاز/);
  assert.equal(calls.some(call => call.type === "connectNative"), false);
});

const testWorkflow = {
  version: 2,
  name: "synthetic-background-run",
  tabs: { page: "https://example.test" },
  steps: [{ kind: "wait", tab: "page", selector: "#ready", condition: { selector: "#ready", state: "visible" } }]
};

test("runs version 2 from the service worker and persists metadata without inputs", async () => {
  const result = await send({
    type: "workflowRun",
    workflow: testWorkflow,
    inputs: { privateValue: "synthetic private input" },
    tabs: { page: 11 }
  }, studio);
  assert.equal(result.ok, true, result.error);
  assert.equal(result.result.state, "completed");
  assert.equal(result.result.operations, 1);
  assert.equal(state.studioJournal.phase, "completed");
  assert.equal(state.studioJournal.workflowName, "synthetic-background-run");
  assert.equal(state.history.at(-1).state, "completed");
  assert(!JSON.stringify({ studioJournal: state.studioJournal, history: state.history }).includes("synthetic private input"));
  assert(calls.some(call => call.type === "executeScript" && call.details.files[0] === "content-v2.js"));
  assert(calls.some(call => call.type === "tabs.sendMessage" && call.message.type === "autoYarV2"));
});

test("blocks origins and senders outside the prepared Studio run", async () => {
  const external = await send({ type: "workflowRun", workflow: testWorkflow, inputs: {}, tabs: { page: 11 } }, {
    id: chrome.runtime.id, url: "https://example.test/form"
  });
  assert.equal(external.ok, false);
  assert.match(external.error, /غیرمجاز/);
  const badTab = await send({ type: "workflowRun", workflow: testWorkflow, inputs: {}, tabs: { page: 22 } }, studio);
  assert.equal(badTab.ok, false);
  assert.match(badTab.error, /تب یا مجوز/);
});

test("stop interrupts an active background run and records its final state", async () => {
  holdContentResponse = true;
  const running = send({ type: "workflowRun", workflow: testWorkflow, inputs: {}, tabs: { page: 11 } }, studio);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(typeof releaseContentResponse, "function");
  assert.deepEqual(await send({ type: "workflowStop" }, studio), { ok: true });
  assert(calls.some(call => call.type === "tabs.sendMessage" && call.message.type === "autoYarCancel"));
  holdContentResponse = false;
  releaseContentResponse();
  const result = await running;
  assert.equal(result.ok, false);
  assert.match(result.error, /Stopped/);
  assert.equal(state.studioJournal.phase, "stopped");
  assert.equal(state.history.at(-1).state, "stopped");
});

test("rejects a second concurrent service worker run", async () => {
  holdContentResponse = true;
  const running = send({ type: "workflowRun", workflow: testWorkflow, inputs: {}, tabs: { page: 11 } }, studio);
  await new Promise(resolve => setTimeout(resolve, 0));
  const second = await send({ type: "workflowRun", workflow: testWorkflow, inputs: {}, tabs: { page: 11 } }, studio);
  assert.equal(second.ok, false);
  assert.match(second.error, /فعال است/);
  const stopped = await send({ type: "workflowStop" }, studio);
  assert.equal(stopped.ok, true);
  holdContentResponse = false;
  releaseContentResponse();
  await running;
});
