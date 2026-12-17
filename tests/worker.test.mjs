import test from "node:test";
import assert from "node:assert/strict";

let messageListener;
const calls = [];
const state = Object.create(null);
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
    onUpdated: { addListener: listener => calls.push({ type: "tabs.onUpdated", listener }) }
  },
  storage: {
    session: {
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
    const accepted = messageListener(message, sender, resolve);
    if (!accepted) reject(Error("Worker did not accept message"));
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
