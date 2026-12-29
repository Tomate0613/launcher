import path from 'path';
import fs from 'fs';

import type { LaunchConfig, ModLoaderPlatformInfo } from '..';
import { HttpError, InvalidVersionError } from '../errors';
import type { Fetch } from '../fetch';

const baseURL = 'https://meta.quiltmc.org/v3';

export const id = 'quilt';
export const url = 'https://quiltmc.org/';

export type LoaderVersion = {
  separator: string;
  build: number;
  maven: string;
  version: string;
};

export async function listLoaders(fetch: Fetch = globalThis.fetch) {
  const response = await fetch(`${baseURL}/versions/loader`);
  const loaders = (await response.json()) as LoaderVersion[];

  if (!response.ok) {
    throw new HttpError(`Failed to list ${id} loaders`, response);
  }

  if (loaders.length <= 0) {
    throw new Error(
      `Error while fetching ${id} metadata; Loader length is zero`
    );
  }

  return loaders;
}

/**
 * Returns all loader versions.
 */
export async function listAllLoaderVersions(fetch: Fetch = globalThis.fetch) {
  const loaders = await listLoaders(fetch);
  return loaders.map((loader) => loader.version);
}

/**
 * Returns all loader versions that are available for a given game version.
 * This returns the same as listAllLoaderVersions on quilt
 */
export async function listLoaderVersions(
  _gameVersion: string,
  fetch: Fetch = globalThis.fetch
) {
  return listAllLoaderVersions(fetch);
}

export async function getProfile(
  gameVersion: string,
  loaderVersion: string,
  fetch: Fetch = globalThis.fetch
) {
  const response = await fetch(
    `${baseURL}/versions/loader/${gameVersion}/${loaderVersion}/profile/json`
  );

  if (response.status === 404) {
    throw new InvalidVersionError(gameVersion);
  }

  if (!response.ok) {
    throw new HttpError(`Failed to get ${id} profile`, response);
  }

  return response.json();
}

/**
 * Downloads the latest version json and returns a partial MCLC config
 */
export async function getMCLCLaunchConfig(
  config: LaunchConfig,
  fetch: Fetch = globalThis.fetch
) {
  if (!config.loaderVersion) {
    const [loader] = await listLoaders(fetch);
    config.loaderVersion = loader.version;
  }

  if (!config.loaderVersion) {
    throw new InvalidVersionError(config.gameVersion);
  }

  const profile = await getProfile(
    config.gameVersion,
    config.loaderVersion,
    fetch
  );

  const custom = `${id}-${config.gameVersion}-${config.loaderVersion}`;

  const versionPath = path.join(
    config.rootPath,
    'versions',
    custom,
    `${custom}.json`
  );

  fs.mkdirSync(path.dirname(versionPath), { recursive: true });
  fs.writeFileSync(versionPath, JSON.stringify(profile));

  return {
    root: config.rootPath,
    version: {
      number: config.gameVersion,
      type: 'release',
      custom,
    },
  };
}

/**
 * Returns all game versions a loader supports
 */
export async function listSupportedGameVersions(
  fetch: Fetch = globalThis.fetch
) {
  const response = await fetch(`${baseURL}/versions/game`);

  if (!response.ok) {
    throw new HttpError(`Failed to list supported game versions`, response);
  }

  return response.json() as Promise<{ version: string; stable: boolean }[]>;
}

/**
 * The loader config for the 'tomate-mods' package
 */
export const tomateModsModLoader = {
  /**
   * @deprecated
   */
  overrideMods: {
    P7dR8mSH: 'qvIfYCYJ', // Fabric Api -> QFAPI
    '308769': '634179', // Fabric Api -> QFAPI

    Ha28R6CL: 'lwVhp9o5', // Fabric Language Kotlin -> QKL
    '306612': '720410', // Fabric Language Kotlin -> QKL
  },
  modrinthCategories: ['quilt', 'fabric'],
  curseforgeCategory: '5',
} satisfies ModLoaderPlatformInfo & Record<string, unknown>;
