import type { Logger, ProfileRepository } from '@roastpilot/core';
import { listSerialPorts } from '@roastpilot/drivers';
import { isRoastRunning } from '@roastpilot/shared';
import { dialog, shell } from 'electron';
import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { aiWiring } from './ai/ai-wiring';
import type { AppServices } from './app-services-types';
import { makeTasteProfile, oneAtATime } from './profiles/make-taste-profile';
import { openBeanLink } from './beans/open-bean-link';
import { openSupplierWebsite } from './beans/open-supplier-website';
import { makeBeanProfile } from './beans/make-bean-profile';
import { connectWiring } from './connect-wiring';
import { pathChoosers } from './files/file-dialogs';
import { createLibraryFileActions } from './files/library-file-actions';
import { createLibraryKinds } from './files/library-wiring';
import { createRoastFiles } from './history/roast-files';
import type { IpcDeps } from './ipc-deps';
import { listLogDays, readLogDay } from './logging/log-reader';
import { makeProfileFromRoast } from './profiles/make-profile';
import type { SimulatorBeans } from './simulator-beans';
import { systemClock } from './system-clock';
import type { Updates } from './updates/update-wiring';

/** The file you picked, as files/picked-file.ts reads and writes it. */
const pickedFiles = {
  readText: (path: string) => readFile(path, 'utf8'),
  writeText: (path: string, text: string) => writeFile(path, text, 'utf8'),
  sizeOf: async (path: string) => (await stat(path)).size,
  rename,
  remove: (path: string) => rm(path, { force: true }),
};

/** Everything the IPC handlers call, made from main's services (docs/spec/architecture.md). */
export function buildIpcDeps({
  services,
  profileStore,
  simulatorBeans,
  updates,
  logDir,
  userDataDir,
  openLogFolder,
  logger,
}: {
  services: AppServices;
  profileStore: ProfileRepository;
  simulatorBeans: SimulatorBeans;
  updates: Updates;
  logDir: string;
  /** Where the AI keys are kept, encrypted. */
  userDataDir: string;
  openLogFolder: () => Promise<void>;
  logger: Logger;
}): IpcDeps {
  const { session, roast, history, profiles, roasters, beans, suppliers } = services;
  const filesLogger = logger.child('files');
  const beansLogger = logger.child('beans');
  const newProfileId = () => `custom-${randomUUID()}`;
  // One file dialog at a time, whichever screen asks.
  const choosers = pathChoosers({ dialogs: dialog, now: () => new Date(), logger: filesLogger });
  return {
    session,
    roast,
    setOutputByHand: services.setOutputByHand,
    coach: services.coachActions,
    settings: services.settings,
    history,
    roastFiles: createRoastFiles({
      history,
      files: services.roastFiles,
      ...choosers,
      ...pickedFiles,
      logger: logger.child('history'),
    }),
    libraryFiles: createLibraryFileActions({
      kinds: createLibraryKinds({
        beans,
        profiles,
        profileStore,
        roasters,
        newProfileId,
        now: () => new Date(),
        logger: filesLogger,
      }),
      ...choosers,
      ...pickedFiles,
      logger: filesLogger,
    }),
    pilot: services.pilot,
    profiles,
    roasters,
    beans,
    makeProfile: (request) =>
      makeProfileFromRoast(request, {
        history,
        profiles,
        activeRoaster: () => roasters.active(),
        newId: newProfileId,
      }),
    makeBeanProfile: (request) =>
      makeBeanProfile(request, { beans, profiles, logger: beansLogger }),
    makeTasteProfile: oneAtATime((request) =>
      makeTasteProfile(request, {
        history,
        profiles,
        beans,
        activeRoaster: () => roasters.active(),
        roaster: (id) => roasters.all.find((r) => r.id === id),
        newId: newProfileId,
        logger: logger.child('history'),
      }),
    ),
    ai: aiWiring({
      dir: userDataDir,
      settings: async () => (await services.settings.get()).ai,
      roasting: () => isRoastRunning(services.roast.state),
      chooseImportPath: choosers.chooseImportPath,
      logger: logger.child('ai'),
    }),
    openBeanLink: (id) =>
      openBeanLink(id, {
        beans,
        openExternal: (url) => shell.openExternal(url),
        logger: beansLogger,
      }),
    suppliers,
    openSupplierWebsite: (id) =>
      openSupplierWebsite(id, {
        suppliers,
        openExternal: (url) => shell.openExternal(url),
        logger: logger.child('suppliers'),
      }),
    nowMs: () => systemClock.now(),
    snapshot: services.snapshot,
    listPorts: () => listSerialPorts(),
    // Connect uses the active roaster (docs/spec/roasters.md): its model picks the driver.
    ...connectWiring({
      roasters,
      session,
      roast,
      attach: (driver) => simulatorBeans.attach(driver),
      clock: systemClock,
      logger,
    }),
    updates,
    logs: {
      listDays: () => listLogDays(logDir),
      readDay: (day) => readLogDay(logDir, day),
      openFolder: openLogFolder,
    },
  };
}
