import path from 'path';

import type { LaunchConfig, ModLoaderPlatformInfo } from '..';
import { InvalidVersionError } from '../errors';
import { download, getMavenMetadata as mGetMavenMetadata } from '../maven';
import type { Fetch } from '../fetch';

export const id = 'forge';
export const url = 'https://files.minecraftforge.net/';

export function downloadForge(
  forgeFilePath: string,
  loaderVersion: string,
  fetch: Fetch = globalThis.fetch
) {
  return download(getDownloadLink(loaderVersion), forgeFilePath, fetch);
}

export async function getMavenMetadata(fetch: Fetch = globalThis.fetch) {
  return mGetMavenMetadata(
    'https://maven.minecraftforge.net/net/minecraftforge/forge/maven-metadata.xml',
    fetch
  );
}

/**
 * Returns all loader versions. Note that these might not be available for all game versions
 * On forge they are structured like this: `${gameVersion}-${loaderVersion}`
 */
export async function listAllLoaderVersions(fetch: Fetch = globalThis.fetch): Promise<
  `${string}-${string}`[]
> {
  const metadata = await getMavenMetadata(fetch);
  return metadata.versioning.versions.version;
}

/**
 * Returns all loader versions that are available for a given game version.
 * On forge they are structured like this: `${gameVersion}-${loaderVersion}`
 */
export async function listLoaderVersions(gameVersion: string, fetch: Fetch = globalThis.fetch) {
  const versions = await listAllLoaderVersions(fetch);
  const filteredVersions = versions.filter((version) =>
    version.includes(gameVersion + '-')
  );

  return filteredVersions.reverse();
}

function getDownloadLink(loaderVersion: string) {
  const split = loaderVersion.split('.');
  const minor = split[1];
  const t = split.pop();

  if (
    minor &&
    parseInt(minor) <= 12 &&
    (loaderVersion.split('-')[0] !== '1.12.2' || (t && parseInt(t) <= 2847))
  ) {
    return `https://maven.minecraftforge.net/net/minecraftforge/forge/${loaderVersion}/forge-${loaderVersion}-universal.jar`;
  } else {
    return `https://maven.minecraftforge.net/net/minecraftforge/forge/${loaderVersion}/forge-${loaderVersion}-installer.jar`;
  }
}

/**
 * Downloads the latest version json and returns a partial MCLC config
 */
export async function getMCLCLaunchConfig(config: LaunchConfig, fetch: Fetch = globalThis.fetch) {
  if (!config.loaderVersion) {
    const [loaderVersion] = await listLoaderVersions(config.gameVersion, fetch);
    config.loaderVersion = loaderVersion;
  }

  if (!config.loaderVersion) {
    throw new InvalidVersionError(config.gameVersion);
  }

  const custom = `forge-${config.gameVersion}-${config.loaderVersion}`;

  const versionPath = path.join(
    config.rootPath,
    'versions',
    custom,
    'forge.jar'
  );

  await downloadForge(versionPath, config.loaderVersion, fetch);

  return {
    root: config.rootPath,
    clientPackage: null as never,
    version: {
      number: config.gameVersion,
      type: 'release',
      custom,
    },
    forge: versionPath,
  };
}

/**
 * Returns all game versions a loader supports
 */
export async function listSupportedGameVersions(fetch: Fetch = globalThis.fetch) {
  const metadata = await getMavenMetadata(fetch);
  const versions: string[] = metadata.versioning.versions.version;

  const supportedVersions = new Set<string>();

  for (let i = 0; i < versions.length; i++) {
    const version = versions[i].split('-')[0];
    supportedVersions.add(version);
  }

  return Array.from(supportedVersions).map((v) => ({
    version: v,
    stable: true,
  })).reverse();
}

/**
 * The loader config for the 'tomate-mods' package
 */
export const tomateModsModLoader = {
  overrideMods: {},
  modrinthCategories: ['forge'],
  curseforgeCategory: '1',
} satisfies ModLoaderPlatformInfo & Record<string, unknown>;
