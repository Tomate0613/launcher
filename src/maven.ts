import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';

import { HttpError } from './errors';
import type { Fetch } from './fetch';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export async function getMavenMetadata(url: string, fetch: Fetch) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new HttpError(`Failed to get maven metadata`, response);
  }

  const xmlData = await response.text();

  const { metadata } = new (await import('fast-xml-parser')).XMLParser().parse(
    xmlData
  );
  return metadata;
}

export async function download(url: string, filePath: string, fetch: Fetch) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });

  const response = await fetch(url);

  if (!response.ok) {
    throw new HttpError('Failed to download', response);
  }

  if (!response.body) {
    throw new Error('Empty response');
  }

  const writer = fsSync.createWriteStream(filePath);
  await pipeline(Readable.fromWeb(response.body), writer);
}
