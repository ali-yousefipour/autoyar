export const NATIVE_HOST_NAME = 'com.autoyar.native';
export const NATIVE_COMMANDS = Object.freeze([
  'HELLO', 'PING', 'GET_VERSION', 'GET_STATUS', 'LIST_WORKFLOWS',
  'IMPORT_WORKFLOW', 'EXPORT_WORKFLOW', 'GET_DIAGNOSTICS'
]);

const COMMANDS = new Set(NATIVE_COMMANDS);
const PROTOCOL_VERSION = 1;

export class NativeMessagingClient {
  constructor(runtime, { timeoutMs = 5000, retries = 3, delay = ms => new Promise(resolve => setTimeout(resolve, ms)), makeId } = {}) {
    if (!runtime || typeof runtime.connectNative !== 'function') throw new TypeError('Native messaging runtime is required');
    this.runtime = runtime;
    this.timeoutMs = timeoutMs;
    this.retries = Math.max(1, Math.min(5, retries));
    this.delay = delay;
    this.makeId = makeId || (() => `ay-${Date.now()}-${++this.sequence}`);
    this.sequence = 0;
    this.port = null;
    this.pending = new Map();
    this.connecting = null;
  }

  async request(command, payload = {}) {
    if (!COMMANDS.has(command)) throw new Error('Unsupported Native Messaging command');
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Native Messaging payload must be an object');
    const encoded = JSON.stringify(payload);
    if (new TextEncoder().encode(encoded).byteLength > 512 * 1024) throw new Error('Native Messaging payload is too large');
    await this.#ensureConnected();
    return this.#send(command, payload);
  }

  disconnect() {
    const port = this.port;
    if (!port) return;
    this.#drop(port, new Error('Native host disconnected'));
    try { port.disconnect(); } catch { /* already disconnected */ }
  }

  async #ensureConnected() {
    if (this.port) return;
    if (!this.connecting) {
      this.connecting = this.#connectWithRetry().finally(() => { this.connecting = null; });
    }
    return this.connecting;
  }

  async #connectWithRetry() {
    let lastError;
    for (let attempt = 0; attempt < this.retries; attempt++) {
      try {
        const port = this.runtime.connectNative(NATIVE_HOST_NAME);
        if (!port?.onMessage?.addListener || !port?.onDisconnect?.addListener || typeof port.postMessage !== 'function') {
          throw new Error('Native host returned an invalid port');
        }
        this.port = port;
        port.onMessage.addListener(message => this.#onMessage(port, message));
        port.onDisconnect.addListener(() => {
          const reason = this.runtime.lastError?.message || 'Native host disconnected';
          this.#drop(port, new Error(reason));
        });
        const hello = await this.#send('HELLO', {});
        if (hello?.protocolVersion !== PROTOCOL_VERSION) throw new Error('Native host protocol version mismatch');
        return;
      } catch (error) {
        lastError = error;
        if (this.port) {
          const port = this.port;
          this.#drop(port, error);
          try { port.disconnect(); } catch { /* handshake already closed */ }
        }
        if (attempt + 1 < this.retries) await this.delay(Math.min(250 * (2 ** attempt), 2000));
      }
    }
    throw new Error(`Native host is unavailable: ${lastError?.message || 'connection failed'}`);
  }

  #send(command, payload) {
    const port = this.port;
    if (!port) return Promise.reject(new Error('Native host is disconnected'));
    const id = this.makeId();
    if (typeof id !== 'string' || !/^[A-Za-z0-9._:-]{1,128}$/.test(id)) return Promise.reject(new Error('Invalid request ID'));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Native host request timed out: ${command}`));
      }, this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer, port });
      try {
        port.postMessage({ protocolVersion: PROTOCOL_VERSION, id, command, payload });
      } catch (error) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(error);
      }
    });
  }

  #onMessage(port, message) {
    if (!message || typeof message.id !== 'string') return;
    const pending = this.pending.get(message.id);
    if (!pending || pending.port !== port) return;
    clearTimeout(pending.timer);
    this.pending.delete(message.id);
    if (message.protocolVersion !== PROTOCOL_VERSION) {
      pending.reject(new Error('Native host protocol version mismatch'));
    } else if (message.ok === true) {
      pending.resolve(message.result);
    } else {
      const code = typeof message.error?.code === 'string' ? message.error.code : 'request_failed';
      const reason = typeof message.error?.message === 'string' ? message.error.message : 'Native host request failed';
      const error = new Error(reason);
      error.code = code;
      pending.reject(error);
    }
  }

  #drop(port, reason) {
    if (this.port === port) this.port = null;
    for (const [id, pending] of this.pending) {
      if (pending.port !== port) continue;
      clearTimeout(pending.timer);
      this.pending.delete(id);
      pending.reject(reason);
    }
  }
}
