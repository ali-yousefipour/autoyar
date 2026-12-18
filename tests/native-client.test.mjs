import test from 'node:test';
import assert from 'node:assert/strict';
import { NativeMessagingClient } from '../extension/native-client.mjs';

class EventHook {
  listeners = [];
  addListener(listener) { this.listeners.push(listener); }
  emit(value) { for (const listener of this.listeners) listener(value); }
}

class FakePort {
  onMessage = new EventHook();
  onDisconnect = new EventHook();
  sent = [];
  disconnected = false;
  postMessage(message) {
    this.sent.push(message);
    if (message.command === 'IMPORT_WORKFLOW') return;
    const result = message.command === 'HELLO' ? { protocolVersion: 1 }
      : message.command === 'PING' ? { pong: true }
        : { version: '0.6.0' };
    queueMicrotask(() => this.onMessage.emit({ protocolVersion: 1, id: message.id, ok: true, result }));
  }
  disconnect() { this.disconnected = true; this.onDisconnect.emit(); }
}

function clientWithPorts() {
  const ports = [];
  const runtime = {
    connectNative(name) {
      assert.equal(name, 'com.autoyar.native');
      const port = new FakePort();
      ports.push(port);
      return port;
    }
  };
  return { client: new NativeMessagingClient(runtime, { timeoutMs: 100, delay: async () => {} }), ports };
}

test('handshakes once and correlates concurrent native requests', async () => {
  const { client, ports } = clientWithPorts();
  const values = await Promise.all([client.request('PING'), client.request('GET_VERSION')]);
  assert.deepEqual(values, [{ pong: true }, { version: '0.6.0' }]);
  assert.equal(ports.length, 1);
  assert.deepEqual(ports[0].sent.map(message => message.command).sort(), ['GET_VERSION', 'HELLO', 'PING']);
  assert.equal(new Set(ports[0].sent.map(message => message.id)).size, 3);
});

test('rejects unsupported commands before connecting', async () => {
  const { client, ports } = clientWithPorts();
  await assert.rejects(client.request('RUN_SHELL'), /Unsupported/);
  assert.equal(ports.length, 0);
});

test('does not retry a write after disconnect; reconnects on the next request', async () => {
  const { client, ports } = clientWithPorts();
  const write = client.request('IMPORT_WORKFLOW', { workflow: { name: 'test' } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(ports.length, 1);
  ports[0].disconnect();
  await assert.rejects(write, /disconnected/i);
  assert.equal(ports.length, 1);
  assert.deepEqual(await client.request('PING'), { pong: true });
  assert.equal(ports.length, 2);
});

test('rejects oversized payloads without posting them', async () => {
  const { client, ports } = clientWithPorts();
  await assert.rejects(client.request('IMPORT_WORKFLOW', { text: 'x'.repeat(600 * 1024) }), /too large/);
  assert.equal(ports.length, 0);
});

test('bounds connection retries and applies increasing delays after a bad handshake', async () => {
  let attempts = 0;
  const waits = [];
  const runtime = {
    connectNative() {
      attempts++;
      const port = new FakePort();
      port.postMessage = message => queueMicrotask(() => port.onMessage.emit({
        protocolVersion: 1, id: message.id, ok: true, result: { protocolVersion: 99 }
      }));
      return port;
    }
  };
  const client = new NativeMessagingClient(runtime, {
    retries: 3,
    timeoutMs: 100,
    delay: async ms => { waits.push(ms); }
  });
  await assert.rejects(client.request('PING'), /protocol version mismatch/);
  assert.equal(attempts, 3);
  assert.deepEqual(waits, [250, 500]);
});
