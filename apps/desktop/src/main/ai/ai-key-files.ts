import { serializeError, type Logger } from '@roastpilot/core';
import type { AiProviderId } from '@roastpilot/shared';
import { z } from 'zod';

/** The files the keys live in, so tests can keep them in memory. */
export interface KeyFiles {
  read(path: string): Promise<Buffer>;
  /** Written readable by you alone. */
  write(path: string, data: Buffer): Promise<void>;
  rename(from: string, to: string): Promise<void>;
  remove(path: string): Promise<void>;
}

export const isMissing = (error: unknown) =>
  (error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT';

/**
 * The file beside a provider's key with its last four characters, not secret, so Settings can
 * show them without opening the keychain (docs/spec/ai-helpers.md, Turning it on).
 */
export const last4FileName = (provider: AiProviderId): string => `ai-key-${provider}.json`;

const Last4Schema = z.object({ last4: z.string().max(4) });

/** The last four kept in `path`; null when none were kept or the file is unreadable. */
export async function readLast4(files: KeyFiles, path: string): Promise<string | null> {
  try {
    const parsed = Last4Schema.safeParse(JSON.parse((await files.read(path)).toString()));
    return parsed.success ? parsed.data.last4 : null;
  } catch {
    // Missing, or not JSON: the key shows without its last four until it is saved again.
    return null;
  }
}

/** The last four as `last4FileName` keeps them. */
export const last4Data = (key: string): Buffer =>
  Buffer.from(JSON.stringify({ last4: key.slice(-4) }));

/** Writes to a temp file, then moves it over `path`; on failure the temp file is removed. */
export async function writeReplacing(
  files: KeyFiles,
  path: string,
  data: Buffer,
  logger: Logger,
): Promise<void> {
  const temporary = `${path}.tmp`;
  try {
    await files.write(temporary, data);
    await files.rename(temporary, path);
  } catch (error) {
    await files.remove(temporary).catch((removeError: unknown) => {
      if (!isMissing(removeError))
        logger.warn('files.temp-not-removed', { error: serializeError(removeError) });
    });
    throw error;
  }
}
