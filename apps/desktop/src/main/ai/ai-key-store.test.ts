import { createLogger } from '@roastpilot/core';
import type { LogEntry } from '@roastpilot/shared';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AiKeyStore, keyFileName, type KeyCipher } from './ai-key-store';
import { last4FileName, type KeyFiles } from './ai-key-files';

const DIR = join('user-data');
const missing = () => Object.assign(new Error('missing'), { code: 'ENOENT' });

interface FileFaults {
  /** Every write throws; or, as text, writes to a path ending in it. */
  failWrite?: boolean | string;
  failRemove?: boolean;
}

/** Files in memory; `failWrite` and `failRemove` make those calls throw. */
function memoryFiles(options: FileFaults = {}) {
  const files = new Map<string, Buffer>();
  const api: KeyFiles = {
    read: (path) => {
      const data = files.get(path);
      return data ? Promise.resolve(data) : Promise.reject(missing());
    },
    write: (path, data) => {
      const { failWrite } = options;
      if (failWrite === true || (typeof failWrite === 'string' && path.endsWith(failWrite)))
        return Promise.reject(new Error('disk full'));
      files.set(path, data);
      return Promise.resolve();
    },
    rename: (from, to) => {
      const data = files.get(from);
      if (!data) return Promise.reject(missing());
      files.set(to, data);
      files.delete(from);
      return Promise.resolve();
    },
    remove: (path) => {
      if (options.failRemove) return Promise.reject(new Error('locked'));
      return files.delete(path) ? Promise.resolve() : Promise.reject(missing());
    },
  };
  return { files, api };
}

/** Keys are ASCII; reversed as code units, so a test can tell a stored key from a typed one. */
const reversed = (text: string) =>
  Array.from(text, (c) => c)
    .reverse()
    .join('');

/** "Encrypts" by reversing; counts each decrypt, the call that can wait on the keychain. */
function cipher(available = true) {
  const used = { decrypts: 0 };
  const api: KeyCipher = {
    isEncryptionAvailable: () => available,
    encryptString: (plain) => Buffer.from(reversed(plain)),
    decryptString: (data) => {
      used.decrypts += 1;
      const text = data.toString();
      if (text.startsWith('BAD')) throw new Error('not this keychain');
      return reversed(text);
    },
  };
  return { used, api };
}

function setup(options: { available?: boolean } & FileFaults = {}) {
  const entries: LogEntry[] = [];
  const logger = createLogger({ write: (e) => entries.push(e) }, 'ai');
  const { files, api } = memoryFiles(options);
  const keychain = cipher(options.available);
  const store = new AiKeyStore({
    dir: DIR,
    providers: ['claude', 'jev'],
    cipher: keychain.api,
    files: api,
    logger,
  });
  return { store, files, entries, used: keychain.used };
}

const keyPath = (provider: 'claude' | 'jev') => join(DIR, keyFileName(provider));
const last4Path = (provider: 'claude' | 'jev') => join(DIR, last4FileName(provider));

const none = { saved: false, last4: null };

describe('AiKeyStore', () => {
  it('has no keys at first', async () => {
    const { store } = setup();
    expect(await store.status()).toEqual({ claude: none, jev: none });
    expect(await store.read('claude')).toBeUndefined();
  });

  it('saves a key encrypted, and shows only its last four characters', async () => {
    const { store, files } = setup();
    expect(await store.save('claude', 'sk-ant-abcd1234')).toEqual({
      ok: true,
      value: { claude: { saved: true, last4: '1234' }, jev: none },
    });
    const stored = files.get(join(DIR, keyFileName('claude')))?.toString();
    expect(stored).toBe('4321dcba-tna-ks');
    expect(await store.read('claude')).toBe('sk-ant-abcd1234');
    expect([...files.keys()].some((path) => path.endsWith('.tmp'))).toBe(false);
  });

  it('keeps each provider apart, and replaces a key on save', async () => {
    const { store } = setup();
    await store.save('claude', 'first-key-1111');
    await store.save('jev', 'jev-key-2222');
    await store.save('claude', 'second-key-3333');
    expect(await store.status()).toEqual({
      claude: { saved: true, last4: '3333' },
      jev: { saved: true, last4: '2222' },
    });
  });

  it('refuses to save where the keychain cannot encrypt, writing nothing', async () => {
    const { store, files, entries } = setup({ available: false });
    expect(await store.save('claude', 'sk-ant-abcd1234')).toEqual({
      ok: false,
      error: { kind: 'unsafe-storage' },
    });
    expect(files.size).toBe(0);
    expect(entries.map((e) => e.event)).toContain('ai.key-not-saved');
  });

  it('says why a write failed, leaves no temp file and logs no key', async () => {
    const { store, files, entries } = setup({ failWrite: true });
    const saved = await store.save('jev', 'ts-secret-key');
    expect(saved).toMatchObject({ ok: false, error: { kind: 'storage-failed' } });
    expect(files.size).toBe(0);
    expect(JSON.stringify(entries)).not.toContain('ts-secret-key');
  });

  it('removes a key, and a key that is not there is already removed', async () => {
    const { store } = setup();
    await store.save('claude', 'sk-ant-abcd1234');
    expect(await store.remove('claude')).toEqual({ ok: true, value: { claude: none, jev: none } });
    expect(await store.remove('claude')).toEqual({ ok: true, value: { claude: none, jev: none } });
  });

  it('keeps the last four characters beside the key, and removes them with it', async () => {
    const { store, files } = setup();
    await store.save('claude', 'sk-ant-abcd1234');
    expect(JSON.parse(files.get(last4Path('claude'))?.toString() ?? '')).toEqual({ last4: '1234' });
    expect(JSON.stringify([...files.values()].map(String))).not.toContain('sk-ant-abcd1234');
    await store.remove('claude');
    expect([...files.keys()]).toEqual([]);
  });

  it('says whether a key is saved without the keychain', async () => {
    const { store, used } = setup();
    await store.save('claude', 'sk-ant-abcd1234');
    expect(await store.status()).toEqual({ claude: { saved: true, last4: '1234' }, jev: none });
    expect(used.decrypts).toBe(0);
  });

  it('shows a saved key without its last four when they were never kept beside it', async () => {
    const { store, files, used } = setup();
    files.set(keyPath('jev'), Buffer.from('BAD-or-good, never decrypted'));
    expect(await store.status()).toEqual({ claude: none, jev: { saved: true, last4: null } });
    files.set(last4Path('jev'), Buffer.from('not json'));
    expect(await store.status()).toEqual({ claude: none, jev: { saved: true, last4: null } });
    expect(used.decrypts).toBe(0);
  });

  it('saves the key even when its last four cannot be kept, logged', async () => {
    const { store, files, entries } = setup({ failWrite: '.json.tmp' });
    expect(await store.save('claude', 'sk-ant-abcd1234')).toEqual({
      ok: true,
      value: { claude: { saved: true, last4: null }, jev: none },
    });
    expect(await store.read('claude')).toBe('sk-ant-abcd1234');
    expect([...files.keys()]).toEqual([keyPath('claude')]);
    expect(entries.map((e) => e.event)).toContain('ai.key-last4-not-saved');
  });

  it('never shows an old key’s last four after a new key’s could not be kept', async () => {
    const { store, files } = setup({ failWrite: '.json.tmp' });
    files.set(keyPath('claude'), Buffer.from('1111-yek-tsrif'));
    files.set(last4Path('claude'), Buffer.from(JSON.stringify({ last4: '1111' })));
    expect(await store.save('claude', 'second-key-3333')).toEqual({
      ok: true,
      value: { claude: { saved: true, last4: null }, jev: none },
    });
  });

  it('says why a remove failed', async () => {
    const { store } = setup({ failRemove: true });
    expect(await store.remove('jev')).toMatchObject({
      ok: false,
      error: { kind: 'storage-failed' },
    });
  });

  it('treats a key it cannot decrypt as none, logged, until a new one is saved', async () => {
    const { store, files, entries } = setup();
    files.set(join(DIR, keyFileName('claude')), Buffer.from('BAD-from-another-computer'));
    expect(await store.read('claude')).toBeUndefined();
    expect(entries.map((e) => e.event)).toContain('ai.key-unreadable');
    await store.save('claude', 'sk-ant-new-9999');
    expect(await store.read('claude')).toBe('sk-ant-new-9999');
  });

  it('treats an empty key file as no key', async () => {
    const { store, files } = setup();
    files.set(join(DIR, keyFileName('jev')), Buffer.from(''));
    expect(await store.status()).toEqual({ claude: none, jev: none });
  });

  it('refuses a key for a provider that is not registered, writing nothing', async () => {
    const { store, files } = setup();
    expect(await store.save('other', 'sk-12345678')).toEqual({
      ok: false,
      error: { kind: 'unknown-provider' },
    });
    expect(await store.remove('other')).toEqual({ ok: false, error: { kind: 'unknown-provider' } });
    expect(await store.read('other')).toBeUndefined();
    expect(files.size).toBe(0);
  });

  it('runs a quick save then remove in order', async () => {
    const { store } = setup();
    const saving = store.save('jev', 'jev-key-2222');
    const removing = store.remove('jev');
    await saving;
    expect(await removing).toEqual({ ok: true, value: { claude: none, jev: none } });
  });
});

describe('AiKeyStore.checkKeychain', () => {
  it('opens each saved key once at launch, and keeps a missing last four', async () => {
    const { store, files, entries, used } = setup();
    await store.save('claude', 'sk-ant-abcd1234');
    files.delete(last4Path('claude'));
    await store.checkKeychain();
    expect(used.decrypts).toBe(1);
    expect(await store.status()).toEqual({ claude: { saved: true, last4: '1234' }, jev: none });
    const checked = entries.filter((e) => e.event === 'ai.keychain-checked');
    expect(checked.map((e) => e.context)).toEqual([{ provider: 'claude', ok: true }]);
    expect(JSON.stringify(entries)).not.toContain('sk-ant-abcd1234');
  });

  it('asks nothing of the keychain with no key saved', async () => {
    const { store, entries, used } = setup();
    await store.checkKeychain();
    expect(used.decrypts).toBe(0);
    expect(entries.map((e) => e.event)).not.toContain('ai.keychain-checked');
  });

  it('logs a key it cannot open, and keeps no last four for it', async () => {
    const { store, files, entries } = setup();
    files.set(keyPath('jev'), Buffer.from('BAD-from-another-computer'));
    await store.checkKeychain();
    const checked = entries.filter((e) => e.event === 'ai.keychain-checked');
    expect(checked.map((e) => e.context)).toEqual([{ provider: 'jev', ok: false }]);
    expect(files.has(last4Path('jev'))).toBe(false);
  });

  it('leaves a kept last four as it is', async () => {
    const { store, files } = setup();
    await store.save('claude', 'sk-ant-abcd1234');
    const kept = files.get(last4Path('claude'));
    await store.checkKeychain();
    expect(files.get(last4Path('claude'))).toBe(kept);
  });
});
