import { serializeError, type Logger } from '@roastpilot/core';
import {
  err,
  ok,
  type AiKeyError,
  type AiKeyStatus,
  type AiProviderId,
  type Result,
} from '@roastpilot/shared';
import { join } from 'node:path';
import {
  isMissing,
  last4Data,
  last4FileName,
  readLast4,
  writeReplacing,
  type KeyFiles,
} from './ai-key-files';

/** Electron's `safeStorage`, as the store uses it: the computer's keychain. */
export interface KeyCipher {
  isEncryptionAvailable(): boolean;
  encryptString(plain: string): Buffer;
  decryptString(encrypted: Buffer): string;
}

/** Each registered provider's key status, by id. */
export type AiKeys = Readonly<Record<AiProviderId, AiKeyStatus>>;

/** The file a provider's key lives in (docs/spec/ai-helpers.md, Turning it on). */
export const keyFileName = (provider: AiProviderId): string => `ai-key-${provider}.bin`;

/**
 * The AI providers' keys, each encrypted with the computer's keychain in its own file in the
 * user-data folder. A key only ever leaves here to its reader: the screen learns whether one is
 * saved and its last four characters, kept beside it so that never waits on the keychain. Writes
 * run one at a time and go to a temp file first.
 */
export class AiKeyStore {
  readonly #dir: string;
  readonly #cipher: KeyCipher;
  readonly #files: KeyFiles;
  readonly #logger: Logger;
  /** The registered providers' ids: a key for any other is refused. */
  readonly #providers: readonly AiProviderId[];
  #writing: Promise<unknown> = Promise.resolve();

  constructor(deps: {
    dir: string;
    providers: readonly AiProviderId[];
    cipher: KeyCipher;
    files: KeyFiles;
    logger: Logger;
  }) {
    this.#dir = deps.dir;
    this.#providers = deps.providers;
    this.#cipher = deps.cipher;
    this.#files = deps.files;
    this.#logger = deps.logger;
  }

  /** The key, or undefined when none is saved or it can't be read (logged); opens the keychain. */
  async read(provider: AiProviderId): Promise<string | undefined> {
    const data = await this.#encrypted(provider);
    if (data === undefined) return undefined;
    return this.#decrypt(provider, data);
  }

  /**
   * Whether each provider has a key, and its last four characters: from the files alone, never
   * the keychain, which can ask for your password and hold main up mid-roast.
   */
  async status(): Promise<AiKeys> {
    const entries = await Promise.all(
      this.#providers.map(async (provider) => {
        const saved = (await this.#encrypted(provider)) !== undefined;
        const last4 = saved ? await readLast4(this.#files, this.#last4Path(provider)) : null;
        return [provider, { saved, last4 }] as const;
      }),
    );
    return Object.fromEntries(entries);
  }

  /**
   * At launch, before you can roast: opens each saved key once, so the keychain asks now if it
   * will (after an update, say), and keeps the last four of a key saved before they were kept.
   */
  checkKeychain(): Promise<void> {
    return this.#queue(async () => {
      for (const provider of this.#providers) {
        const data = await this.#encrypted(provider);
        if (data === undefined) continue;
        const key = this.#decrypt(provider, data);
        this.#logger.info('ai.keychain-checked', { provider, ok: key !== undefined });
        const last4Path = this.#last4Path(provider);
        if (key !== undefined && (await readLast4(this.#files, last4Path)) === null)
          await this.#keepLast4(provider, key);
      }
    });
  }

  /** Saves the key, replacing the one there; refused where the keychain can't encrypt it. */
  save(provider: AiProviderId, key: string): Promise<Result<AiKeys, AiKeyError>> {
    return this.#queue(async () => {
      if (!this.#providers.includes(provider)) return err({ kind: 'unknown-provider' });
      if (!this.#cipher.isEncryptionAvailable()) {
        this.#logger.warn('ai.key-not-saved', { provider, reason: 'unsafe-storage' });
        return err({ kind: 'unsafe-storage' });
      }
      try {
        await writeReplacing(
          this.#files,
          this.#path(provider),
          this.#cipher.encryptString(key),
          this.#logger,
        );
      } catch (error) {
        this.#logger.warn('ai.key-not-saved', { provider, error: serializeError(error) });
        return err({ kind: 'storage-failed', message: 'The key could not be saved' });
      }
      await this.#keepLast4(provider, key);
      this.#logger.info('ai.key-saved', { provider });
      return ok(await this.status());
    });
  }

  /** Removes the key; one that isn't there is already removed. */
  remove(provider: AiProviderId): Promise<Result<AiKeys, AiKeyError>> {
    return this.#queue(async () => {
      if (!this.#providers.includes(provider)) return err({ kind: 'unknown-provider' });
      try {
        await this.#files.remove(this.#path(provider));
      } catch (error) {
        if (!isMissing(error)) {
          this.#logger.warn('ai.key-not-removed', { provider, error: serializeError(error) });
          return err({ kind: 'storage-failed', message: 'The key could not be removed' });
        }
      }
      await this.#forgetLast4(provider);
      this.#logger.info('ai.key-removed', { provider });
      return ok(await this.status());
    });
  }

  #path(provider: AiProviderId): string {
    return join(this.#dir, keyFileName(provider));
  }

  #last4Path(provider: AiProviderId): string {
    return join(this.#dir, last4FileName(provider));
  }

  /** The key file's encrypted bytes; undefined when none is saved, empty or unreadable (logged). */
  async #encrypted(provider: AiProviderId): Promise<Buffer | undefined> {
    try {
      const data = await this.#files.read(this.#path(provider));
      return data.length > 0 ? data : undefined;
    } catch (error) {
      if (!isMissing(error))
        this.#logger.warn('ai.key-unreadable', { provider, error: serializeError(error) });
      return undefined;
    }
  }

  /** The only call that opens the keychain: macOS may ask for your password and wait. */
  #decrypt(provider: AiProviderId, data: Buffer): string | undefined {
    try {
      const key = this.#cipher.decryptString(data);
      return key.length > 0 ? key : undefined;
    } catch (error) {
      // Another computer's or user's keychain: as good as no key. Saving a new one replaces it.
      this.#logger.warn('ai.key-unreadable', { provider, error: serializeError(error) });
      return undefined;
    }
  }

  /** Keeps the key's last four beside it; failing that, shows none rather than an old key's. */
  async #keepLast4(provider: AiProviderId, key: string): Promise<void> {
    try {
      await writeReplacing(this.#files, this.#last4Path(provider), last4Data(key), this.#logger);
    } catch (error) {
      this.#logger.warn('ai.key-last4-not-saved', { provider, error: serializeError(error) });
      await this.#forgetLast4(provider);
    }
  }

  /** Removes the kept last four; the key file is what counts, so a failure is only logged. */
  async #forgetLast4(provider: AiProviderId): Promise<void> {
    await this.#files.remove(this.#last4Path(provider)).catch((error: unknown) => {
      if (!isMissing(error))
        this.#logger.warn('ai.key-last4-not-removed', { provider, error: serializeError(error) });
    });
  }

  /** One write at a time, so a quick Save then Remove never race over the files. */
  #queue<T>(write: () => Promise<T>): Promise<T> {
    const next = this.#writing.then(write, write);
    this.#writing = next.catch(() => undefined);
    return next;
  }
}
