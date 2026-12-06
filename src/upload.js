import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import path from 'node:path';
import Event from './event.js';

const RESOURCE_EXISTS_MESSAGE = '<s:message>The resource you tried to create already exists</s:message>';

export default class Upload {
  #uploadUrl;
  #filesUrl;
  #defaultHeaders;

  constructor(url, userspace, username, password) {
    const baseUrl = url.replace(/\/+$/, '');

    this.#uploadUrl = `${baseUrl}/uploads/${userspace}`;
    this.#filesUrl = `${baseUrl}/files/${userspace}`;
    this.#defaultHeaders = {
      Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
    };
  }

  async #request(url, method, {headers = {}, body} = {}) {
    let response;

    try {
      response = await fetch(url, {
        method,
        headers: {...this.#defaultHeaders, ...headers},
        body,
      });
    } catch {
      return {ok: false, status: null, body: null};
    }

    if (response.ok) {
      await response.body?.cancel();
      return {ok: true, status: response.status, body: null};
    }

    let responseBody = null;

    try {
      responseBody = await response.text();
    } catch {
      // Body not readable, keep null
    }

    return {ok: false, status: response.status, body: responseBody};
  }

  async #createDir(url) {
    const result = await this.#request(url, 'MKCOL');

    if (!result.ok && result.body?.includes(RESOURCE_EXISTS_MESSAGE)) {
      return {...result, ok: true};
    }

    return result;
  }

  async #createDirsRecursively(remotePath) {
    // Remove root path from list of dirs to check
    const dirs = remotePath.split('/').filter(Boolean);
    let currentPath = '';

    for (const dir of dirs) {
      currentPath += `/${dir}`;

      const result = await this.#createDir(`${this.#filesUrl}${currentPath}`);

      if (!result.ok) {
        return result;
      }
    }

    return {ok: true};
  }

  async #deleteChunks(chunkPath) {
    // Delete errors are ignored
    await this.#request(chunkPath, 'DELETE');
  }

  async #uploadChunk(url, chunk, retryChunks) {
    let result;

    for (let attempt = 0; attempt <= retryChunks; attempt++) {
      result = await this.#request(url, 'PUT', {body: chunk});

      if (result.ok) {
        break;
      }
    }

    return result;
  }

  async uploadFile(localPath, remotePath, chunkSize = 2 * 1024 * 1024, retryChunks = 5, createDirsRecursively = true, deleteChunksOnFailure = true) {
    let fileSize;

    try {
      ({size: fileSize} = await stat(localPath));
    } catch {
      throw new Event(localPath, null, 'Failed reading the local file');
    }

    const chunkPath = `${this.#uploadUrl}/${randomBytes(32).toString('hex')}`;
    const fail = async (chunkNo, message, result = {}) => {
      if (deleteChunksOnFailure) {
        await this.#deleteChunks(chunkPath);
      }

      return new Event(localPath, chunkNo, message, false, result.status, result.body);
    };

    const createResult = await this.#createDir(chunkPath);

    if (!createResult.ok) {
      throw new Event(localPath, null, 'Failed creating temporary upload directory', false, createResult.status, createResult.body);
    }

    const identifierLength = String(fileSize).length;
    const stream = createReadStream(localPath, {highWaterMark: chunkSize});
    let chunkNo = 0;
    let chunkOffset = 0;
    let failedChunkResult = null;

    try {
      for await (const chunk of stream) {
        const offsetIdentifier = String(chunkOffset).padStart(identifierLength, '0');
        const limitIdentifier = String(chunkOffset + chunk.length - 1).padStart(identifierLength, '0');
        chunkOffset += chunk.length;

        const result = await this.#uploadChunk(`${chunkPath}/${offsetIdentifier}-${limitIdentifier}`, chunk, retryChunks);

        if (!result.ok) {
          failedChunkResult = result;
          break;
        }

        chunkNo++;
      }
    } catch {
      throw new Event(localPath, chunkNo, 'Failed reading the local file');
    }

    if (failedChunkResult) {
      throw await fail(chunkNo, 'Failed uploading chunk, max retries reached', failedChunkResult);
    }

    if (createDirsRecursively) {
      const remoteDir = path.dirname(remotePath);
      const result = await this.#createDirsRecursively(remoteDir);

      if (!result.ok) {
        throw await fail(null, `Failed creating remote directory ${remoteDir}`, result);
      }
    }

    const moveResult = await this.#request(`${chunkPath}/.file`, 'MOVE', {
      headers: {
        Destination: `${this.#filesUrl}/${remotePath.replace(/^\/+/, '')}`,
      },
    });

    if (!moveResult.ok) {
      throw await fail(chunkNo, 'Failed to glue the chunks together', moveResult);
    }

    return new Event(localPath, chunkNo, null, true);
  }
}
