import { originOf, permissionPattern, validateStep, MAX_STEPS } from "./core.mjs";
import { NativeMessagingClient, NATIVE_COMMANDS } from "./native-client.mjs";
import { runWorkflow, validateWorkflow, pattern } from "./runner-v2.mjs";

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

let serial = Promise.resolve();
let activeWorkflowRun = null;
const nativeClient = new NativeMessagingClient(chrome.runtime);
const MAX_RUN_REQUEST_BYTES = 512 * 1024;
const getRecording = async () => (await chrome.storage.session.get("recording")).recording;
const extensionUrl = file => chrome.runtime.getURL(file);

async function inject(tabId, origin, file) {
  if (!Number.isInteger(tabId)) throw Error("شناسه تب نامعتبر است");
  const tab = await chrome.tabs.get(tabId);
  if (originOf(tab.url) !== origin || !await chrome.permissions.contains({ origins: [permissionPattern(origin)] })) {
    throw Error("مجوز یا دامنه تغییر کرده است");
  }
  await chrome.scripting.executeScript({ target: { tabId }, files: [file] });
}

async function recordLegacyEvent(message, sender, recording) {
  if (!Number.isInteger(recording?.tabId) || sender.frameId !== 0 || sender.tab?.id !== recording.tabId ||
      originOf(sender.url) !== recording.origin || !Array.isArray(recording.steps) || recording.steps.length >= MAX_STEPS) {
    throw Error("ضبط یا فرستنده نامعتبر است");
  }
  const step = validateStep({
    ...message.step,
    ...(message.step?.kind === "fill" ? { variable: `v${recording.steps.length + 1}` } : {})
  });
  recording.steps.push(step);
  await chrome.storage.session.set({ recording });
  return { ok: true };
}

async function recordStudioEvent(message, sender, recording) {
  const tab = recording?.tabs?.[sender.tab?.id];
  if (!tab || sender.frameId !== 0 || originOf(sender.url) !== tab.origin ||
      !Array.isArray(recording.steps) || recording.steps.length >= MAX_STEPS) {
    throw Error("ضبط یا فرستنده نامعتبر است");
  }
  const step = message.step;
  if (!step || !["click", "fill", "select", "check"].includes(step.kind) || typeof step.selector !== "string" ||
      !step.selector || step.selector.length > 2048) throw Error("مرحله ضبط نامعتبر است");

  const variable = `v${recording.steps.length + 1}`;
  recording.steps.push({
    kind: step.kind,
    tab: tab.alias,
    selector: step.selector,
    ...(step.kind === "fill" || step.kind === "select" ? { value: { var: variable } } : {}),
    ...(step.kind === "check" ? { checked: { var: variable } } : {}),
    ...(step.kind === "click" ? { post: { selector: "", state: "visible" } } : {})
  });
  await chrome.storage.session.set({ recording });
  return { ok: true };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function waitForDownload(id, timeout, signal) {
  return new Promise((resolve, reject) => {
    let done = false;
    let timer;
    const finish = error => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      chrome.downloads.onChanged.removeListener(change);
      signal.removeEventListener("abort", abort);
      error ? reject(error) : resolve();
    };
    const change = download => {
      if (download.id !== id || !download.state) return;
      if (download.state.current === "complete") finish();
      if (download.state.current === "interrupted") finish(Error("دانلود ناموفق"));
    };
    const abort = () => {
      chrome.downloads.cancel(id).catch(() => {});
      finish(new DOMException("Stopped", "AbortError"));
    };
    chrome.downloads.onChanged.addListener(change);
    signal.addEventListener("abort", abort, { once: true });
    timer = setTimeout(() => {
      chrome.downloads.cancel(id).catch(() => {});
      finish(Error("مهلت دانلود پایان یافت"));
    }, timeout);
    chrome.downloads.search({ id }).then(items => {
      if (items[0]?.state === "complete") finish();
      else if (items[0]?.state === "interrupted") finish(Error("دانلود ناموفق"));
    }, finish);
    if (signal.aborted) abort();
  });
}

function makeWorkflowAdapter(run) {
  return {
    async execute(target, command, signal) {
      if (signal.aborted) throw new DOMException("Stopped", "AbortError");
      const tabId = run.tabs[target.alias];
      const tab = await chrome.tabs.get(tabId);
      if (originOf(tab.url) !== target.origin ||
          !await chrome.permissions.contains({ origins: [pattern(target.origin)] })) {
        throw Error("تب یا مجوز تغییر کرده است");
      }
      if (command.kind === "saveImage") {
        const file = command.file;
        const id = await chrome.downloads.download({
          url: `data:${file.mime};base64,${file.base64}`,
          filename: `AutoYar/${crypto.randomUUID()}${file.mime === "image/png" ? ".png" : ".jpg"}`,
          conflictAction: "uniquify",
          saveAs: false
        });
        await waitForDownload(id, command.timeout, signal);
        return {};
      }

      await chrome.scripting.executeScript({ target: { tabId }, files: ["content-v2.js"] });
      if (signal.aborted) throw new DOMException("Stopped", "AbortError");
      const requestId = crypto.randomUUID();
      const cancel = () => chrome.tabs.sendMessage(tabId, { type: "autoYarCancel", requestId }, { frameId: 0 }).catch(() => {});
      signal.addEventListener("abort", cancel, { once: true });
      try {
        const result = await chrome.tabs.sendMessage(tabId, {
          type: "autoYarV2", origin: target.origin, requestId, command
        }, { frameId: 0 });
        if (!result?.ok) throw Error(result?.error || "پاسخ نامطمئن");
        return result;
      } finally {
        signal.removeEventListener("abort", cancel);
      }
    }
  };
}

async function executeWorkflowRequest(message) {
  if (activeWorkflowRun) throw Error("یک اجرای پس‌زمینه فعال است");
  const run = { id: crypto.randomUUID(), controller: new AbortController(), tabs: null };
  activeWorkflowRun = run;
  let workflowName = "workflow";
  let operations = 0;
  let state = "failed";
  let started = false;
  let writes = Promise.resolve();
  try {
    if (!isRecord(message.workflow) || !isRecord(message.inputs) || !isRecord(message.tabs)) {
      throw Error("درخواست اجرای فرایند نامعتبر است");
    }
    const encoded = JSON.stringify({ workflow: message.workflow, inputs: message.inputs, tabs: message.tabs });
    if (new TextEncoder().encode(encoded).byteLength > MAX_RUN_REQUEST_BYTES) {
      throw Error("درخواست اجرای فرایند بیش از حد بزرگ است");
    }
    const workflow = validateWorkflow(message.workflow);
    workflowName = workflow.name;
    const aliases = Object.keys(workflow.tabs);
    const suppliedAliases = Object.keys(message.tabs);
    if (aliases.length !== suppliedAliases.length || aliases.some(alias => !Object.hasOwn(message.tabs, alias))) {
      throw Error("تب‌های انتخاب‌شده با فرایند سازگار نیستند");
    }
    const usedTabs = new Set();
    const ids = Object.create(null);
    for (const [alias, origin] of Object.entries(workflow.tabs)) {
      const tabId = message.tabs[alias];
      if (!Number.isSafeInteger(tabId) || tabId <= 0 || usedTabs.has(tabId)) throw Error("شناسه تب نامعتبر یا تکراری است");
      const tab = await chrome.tabs.get(tabId);
      if (originOf(tab.url) !== origin || !await chrome.permissions.contains({ origins: [pattern(origin)] })) {
        throw Error("تب یا مجوز تغییر کرده است");
      }
      ids[alias] = tabId;
      usedTabs.add(tabId);
    }
    if (await getRecording()) throw Error("ابتدا ضبط را متوقف کنید");
    const previous = (await chrome.storage.local.get("studioJournal")).studioJournal;
    if (previous && ["intent", "uncertain", "running", "confirmed"].includes(previous.phase) && message.restartReviewed !== true) {
      throw Error("اجرای قبلی ناتمام است؛ پس از بررسی وضعیت مقصد، شروع از ابتدا را جداگانه تأیید کنید");
    }

    run.tabs = ids;
    const persist = entry => {
      writes = writes.catch(() => {}).then(() => chrome.storage.local.set({
        studioJournal: { runId: run.id, workflowName, ...entry, at: Date.now() }
      }));
      return writes;
    };
    await persist({ phase: "running", operations: 0 });
    started = true;
    const result = await runWorkflow(workflow, {
      inputs: message.inputs,
      adapter: makeWorkflowAdapter(run),
      signal: run.controller.signal,
      journal: entry => persist({ ...entry, operations }),
      onProgress: event => {
        operations = event.operations;
        void persist({ phase: "running", operations, path: event.path, kind: event.kind }).catch(() => {});
      }
    });
    operations = result.operations;
    state = "completed";
    return { runId: run.id, workflowName, operations, state };
  } catch (error) {
    if (error?.name === "UncertainError") state = "uncertain";
    else if (error?.name === "AbortError") state = "stopped";
    throw error;
  } finally {
    if (started) {
      try {
        await writes;
        const prior = (await chrome.storage.local.get("studioJournal")).studioJournal || {};
        await chrome.storage.local.set({ studioJournal: {
          ...prior, runId: run.id, workflowName, phase: state, operations, at: Date.now()
        } });
        const history = (await chrome.storage.local.get("history")).history || [];
        history.push({ runId: run.id, workflowName, state, operations, at: Date.now() });
        await chrome.storage.local.set({ history: history.slice(-100) });
      } catch {
        // A missing final write leaves the last durable phase visible for manual review.
      }
    }
    activeWorkflowRun = null;
  }
}

chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status !== "complete") return;
  serial = serial.catch(() => {}).then(async () => {
    const recording = await getRecording();
    if (recording?.tabId === tabId) await inject(tabId, recording.origin, "content.js");
    else if (recording?.tabs?.[tabId]) await inject(tabId, recording.tabs[tabId].origin, "recorder.js");
  }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || !message || typeof message.type !== "string") return;
  const studio = sender.url === extensionUrl("studio.html");

  if (message.type === "workflowStop") {
    if (!studio) {
      reply({ ok: false, error: "درخواست غیرمجاز" });
      return false;
    }
    if (!activeWorkflowRun) {
      reply({ ok: false, error: "اجرای پس‌زمینه‌ای فعال نیست" });
      return false;
    }
    activeWorkflowRun.controller.abort();
    reply({ ok: true });
    return false;
  }

  if (message.type === "workflowRun") {
    if (!studio) {
      reply({ ok: false, error: "درخواست غیرمجاز" });
      return false;
    }
    executeWorkflowRequest(message).then(
      result => reply({ ok: true, result }),
      error => reply({ ok: false, error: error?.message || "خطای اجرای فرایند" })
    );
    return true;
  }

  const allowedTypes = new Set(["recordStart", "recordStop", "recordEvent", "inject", "nativeStatus", "nativeCall"]);
  if (!allowedTypes.has(message.type)) return;

  serial = serial.catch(() => {}).then(async () => {
    const panel = sender.url === extensionUrl("panel.html");

    if (message.type === "nativeStatus") {
      if (!panel && !studio) throw Error("درخواست غیرمجاز");
      return { ok: true, status: await nativeClient.request("GET_STATUS") };
    }

    if (message.type === "nativeCall") {
      if (!panel && !studio) throw Error("درخواست غیرمجاز");
      if (!NATIVE_COMMANDS.includes(message.command) || ["HELLO", "GET_STATUS"].includes(message.command)) throw Error("فرمان Native Messaging مجاز نیست");
      if (message.payload !== undefined && (!message.payload || typeof message.payload !== "object" || Array.isArray(message.payload))) throw Error("ساختار درخواست نامعتبر است");
      return { ok: true, result: await nativeClient.request(message.command, message.payload || {}) };
    }

    if (message.type === "recordEvent") {
      const recording = await getRecording();
      if (recording?.tabId !== undefined) return recordLegacyEvent(message, sender, recording);
      return recordStudioEvent(message, sender, recording);
    }

    if (message.type === "recordStop") {
      if (!panel && !studio) throw Error("درخواست غیرمجاز");
      const recording = await getRecording();
      if (recording?.tabId !== undefined && !panel) throw Error("این ضبط از پنل سازگاری شروع شده است");
      if (recording?.tabs && !studio) throw Error("این ضبط از استودیو شروع شده است");
      await chrome.storage.session.remove("recording");
      return { ok: true, recording };
    }

    if (message.type === "recordStart") {
      if (!panel && !studio) throw Error("درخواست غیرمجاز");
      if (activeWorkflowRun) throw Error("تا پایان اجرای پس‌زمینه ضبط جدید آغاز نمی‌شود");
      if (await getRecording()) throw Error("ضبط دیگری فعال است");

      if (panel) {
        const tab = await chrome.tabs.get(message.tabId);
        const origin = originOf(tab.url);
        await inject(tab.id, origin, "content.js");
        await chrome.storage.session.set({ recording: { tabId: tab.id, origin, steps: [] } });
        return { ok: true };
      }

      if (!message.ids || typeof message.ids !== "object" || Array.isArray(message.ids)) throw Error("تب لازم است");
      const tabs = Object.create(null);
      const usedIds = new Set();
      for (const [alias, tabId] of Object.entries(message.ids)) {
        if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(alias) || ["__proto__", "prototype", "constructor"].includes(alias) ||
            !Number.isInteger(tabId) || usedIds.has(tabId)) throw Error("نام تب یا شناسه نامعتبر است");
        const tab = await chrome.tabs.get(tabId);
        const origin = originOf(tab.url);
        await inject(tab.id, origin, "recorder.js");
        tabs[tab.id] = { origin, alias };
        usedIds.add(tab.id);
      }
      if (!usedIds.size) throw Error("تب لازم است");
      await chrome.storage.session.set({ recording: { tabs, steps: [] } });
      return { ok: true };
    }

    if (!panel) throw Error("درخواست غیرمجاز");
    await inject(message.tabId, message.origin, "content.js");
    return { ok: true };
  }).then(reply, error => reply({ ok: false, error: error?.message || "خطای داخلی" }));

  return true;
});
