import path from 'node:path';
import fs from 'node:fs';
import { is } from '@electron-toolkit/utils';
import { ensureDirectoryExistsSync } from './utils';
import { log } from '../common/logging/log';

const logger = log('paths');

function getBaseDataPath() {
  if (process.env.XDG_DATA_HOME) {
    return process.env.XDG_DATA_HOME;
  }

  if (process.env.APPDATA) {
    return process.env.APPDATA;
  }

  if (process.env.HOME) {
    return path.join(
      process.env.HOME,
      process.platform === 'darwin'
        ? 'Library/Application Support'
        : '.local/share',
    );
  }

  throw new Error('No suitable data directory found');
}

const appData = fs.realpathSync(getBaseDataPath());
const rawBasePath = path.join(
  appData,
  is.dev ? 'tomate-launcher-dev' : 'tomate-launcher',
);

export const basePath = fs.existsSync(rawBasePath)
  ? fs.realpathSync(rawBasePath)
  : rawBasePath;

export const modpacksPath = path.join(basePath, 'modpacks/');
export const logsPath = path.join(basePath, 'logs/');
export const storePath = path.join(basePath, 'store/');
export const stashesPath = path.join(basePath, 'stash/');
export const tempPaths = path.join(basePath, 'temp/');
export const minecraftRootPath = path.join(basePath, 'minecraft/');
export const minecraftLibrariesPath = path.join(
  minecraftRootPath,
  'libraries/',
);
export const minecraftAssetRootPath = path.join(minecraftRootPath, 'assets/');
export const minecraftAssetSkinsPath = path.join(
  minecraftAssetRootPath,
  'skins/',
);
export const minecraftVersionDirectoryPath = path.join(
  minecraftRootPath,
  'versions/',
);
export const javaInstallationsPath = path.join(basePath, 'java/');
export const skinCachePath = path.join(basePath, 'skin-cache/');
export const downloadPath = path.join(basePath, 'java/');
export const defaultsPath = path.join(basePath, 'defaults/');
export const themesPath = path.join(basePath, 'themes/');
export const screenshotsPath = path.join(basePath, 'screenshots/');
export const persistentPath = path.join(basePath, 'persistent/');
export const sandboxPath = path.join(basePath, 'sandbox/');
export const toolsPath = path.join(basePath, 'tools/');
export const unsupPath = path.join(toolsPath, 'unsup/');
export const accountsPath = path.join(basePath, 'accounts.json');
export const settingsPath = path.join(basePath, 'settings.json');
export const statePath = path.join(basePath, 'state.json');
export const tokensPath = path.join(basePath, 'tokens.json');
export const log4jConfigPath = path.join(basePath, 'log4j.xml');
export const socketsStatePath = path.join(basePath, 'sockets-state.json');

export function ensureAppDirectoriesExist() {
  logger.verbose('Creating app directories');

  ensureDirectoryExistsSync(basePath);
  ensureDirectoryExistsSync(modpacksPath);
  ensureDirectoryExistsSync(storePath);
  ensureDirectoryExistsSync(logsPath);
  ensureDirectoryExistsSync(tempPaths);
  ensureDirectoryExistsSync(minecraftRootPath);
  ensureDirectoryExistsSync(minecraftLibrariesPath);
  ensureDirectoryExistsSync(minecraftAssetRootPath);
  ensureDirectoryExistsSync(minecraftVersionDirectoryPath);
  ensureDirectoryExistsSync(downloadPath);
  ensureDirectoryExistsSync(defaultsPath);
  ensureDirectoryExistsSync(themesPath);
  ensureDirectoryExistsSync(skinCachePath);
  ensureDirectoryExistsSync(javaInstallationsPath);
  ensureDirectoryExistsSync(screenshotsPath);
  ensureDirectoryExistsSync(persistentPath);
  ensureDirectoryExistsSync(sandboxPath);
  ensureDirectoryExistsSync(toolsPath);
  ensureDirectoryExistsSync(minecraftAssetSkinsPath);
}
