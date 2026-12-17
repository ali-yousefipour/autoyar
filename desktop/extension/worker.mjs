import { originOf, permissionPattern, validateStep, MAX_STEPS } from "./core.mjs";
import { NativeMessagingClient, NATIVE_COMMANDS } from "./native-client.mjs";

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

let serial = Promise.resolve();
const nativeClient = new NativeMessagingClient(chrome.runtime);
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

chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status !== "complete") return;
  serial = serial.catch(() => {}).then(async () => {
    const recording = await getRecording();
    if (recording?.tabId === tabId) await inject(tabId, recording.origin, "content.js");
    else if (recording?.tabs?.[tabId]) await inject(tabId, recording.tabs[tabId].origin, "recorder.js");
  }).catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const allowedTypes = new Set(["recordStart", "recordStop", "recordEvent", "inject", "nativeStatus", "nativeCall"]);
  if (sender.id !== chrome.runtime.id || !message || !allowedTypes.has(message.type)) return;

  serial = serial.catch(() => {}).then(async () => {
    const panel = sender.url === extensionUrl("panel.html");
    const studio = sender.url === extensionUrl("studio.html");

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
