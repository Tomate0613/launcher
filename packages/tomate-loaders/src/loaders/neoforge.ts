import path from 'node:path';

import type { LaunchConfig, ModLoaderPlatformInfo } from '..';
import { InvalidVersionError } from '../errors';
import type { Fetch } from '../fetch';
import { download, getMavenMetadata as mGetMavenMetadata } from '../maven';

export const id = 'neoforge';

export const url = 'https://neoforged.net/';

const oldVersionFormatVersions = [
  '1.21.11',
  '1.21.10',
  '1.21.8',
  '1.21.5',
  '1.21.4',
  '1.21.3',
  '1.21.1',
  '1.21.0',
  '1.20.6',
  '1.20.4',
  '1.20.2',
];

export async function downloadNeoForge(
  neoForgeFilePath: string,
  loaderVersion: string,
  fetch: Fetch = globalThis.fetch
) {
  return download(
    `https://maven.neoforged.net/releases/net/neoforged/neoforge/${loaderVersion}/neoforge-${loaderVersion}-installer.jar`,
    neoForgeFilePath,
    fetch
  );
}

export async function getMavenMetadata(fetch: Fetch = globalThis.fetch) {
  return mGetMavenMetadata(
    'https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml',
    fetch
  );
}

/**
 * Returns all loader versions. Note that these might not be available for all game versions
 * On forge they are structured like this: `${gameVersion.minor}.${gameVersion.patch}.${loaderVersion}`
 */
export async function listAllLoaderVersions(
  fetch: Fetch = globalThis.fetch
): Promise<`${string}.${string}.${string}`[]> {
  const metadata = await getMavenMetadata(fetch);
  return metadata.versioning.versions.version;
}

/**
 * Returns all loader versions that are available for a given game version.
 * On forge they are structured like this: `${gameVersion.minor}.${gameVersion.patch}.${loaderVersion}`
 */
export async function listLoaderVersions(
  gameVersion: string,
  fetch: Fetch = globalThis.fetch
) {
  const [a, b, c] = gameVersion.split('.');
  const versions = await listAllLoaderVersions(fetch);

  // neoforged used to name their versions e.g. 21.1.x for the 1.21.1 version
  if (oldVersionFormatVersions.includes(gameVersion)) {
    return versions
      .filter(
        (version) =>
          !version.includes('-beta') && version.startsWith(`${b}.${c}.`)
      )
      .reverse();
  }

  return versions
    .filter(
      (version) =>
        !version.includes('-beta') &&
        version.startsWith(c === undefined ? `${a}.${b}.0` : gameVersion)
    )
    .reverse();
}

/**
 * Downloads the latest version json and returns a partial MCLC config
 */
export async function getMCLCLaunchConfig(
  config: LaunchConfig,
  fetch: Fetch = globalThis.fetch
) {
  if (!config.loaderVersion) {
    const [loaderVersion] = await listLoaderVersions(config.gameVersion, fetch);
    config.loaderVersion = loaderVersion;
  }

  if (!config.loaderVersion) {
    throw new InvalidVersionError(config.gameVersion);
  }

  const versionPath = path.join(
    config.rootPath,
    'versions',
    `neoforge-${config.gameVersion}-${config.loaderVersion}`,
    'neoforge.jar'
  );

  await downloadNeoForge(versionPath, config.loaderVersion, fetch);

  return {
    root: config.rootPath,
    clientPackage: null as never,
    version: {
      number: config.gameVersion,
      type: 'release',
      custom: `neoforge-${config.gameVersion}-${config.loaderVersion}`,
    },
    forge: versionPath,
  };
}

/**
 * Returns all game versions a loader supports
 */
export async function listSupportedGameVersions(
  fetch: Fetch = globalThis.fetch
) {
  const metadata = await getMavenMetadata(fetch);
  const versions: string[] = metadata.versioning.versions.version;

  const supportedVersions = new Set<string>();

  for (let i = 0; i < versions.length; i++) {
    const version = versions[i];

    // Filter out beta versions
    if (version.includes('-beta')) {
      continue;
    }

    const [a, b, c, d] = version.split('.');

    if (d === undefined) {
      supportedVersions.add(`1.${a}.${b}`);
    } else if (c === '0') {
      supportedVersions.add(`${a}.${b}`);
    } else {
      supportedVersions.add(`${a}.${b}.${c}`);
    }
  }

  return Array.from(supportedVersions)
    .map((v) => ({
      version: v,
      stable: true,
    }))
    .reverse();
}

/**
 * The loader config for the 'tomate-mods' package
 */
export const tomateModsModLoader = {
  /**
   * @deprecated
   */
  overrideMods: {},
  modrinthCategories: ['neoforge'],
  curseforgeCategory: '6',
} satisfies ModLoaderPlatformInfo & Record<string, unknown>;
