/**
 * Result of an upload
 */
declare class Event {
  /** Local file path */
  filename: string;
  /** Sequence number of the current chunk, `null` if the failure is not related to a chunk */
  chunkNo: number | null;
  /** Event reason, `null` on success */
  message: string | null;
  /** Whether the upload was successful */
  complete: boolean;
  /** HTTP response code, if the upload failed. `null` on success or if the server could not be reached */
  httpErrorCode: number | null;
  /** HTTP response body, if the upload failed. `null` on success or if the server could not be reached */
  httpErrorMessage: string | null;

  toString(): string;
}

export type {Event};

export default class Upload {
  /**
   * @param url URL to WebDav API, e.g. `https://example.com/remote.php/dav`
   * @param userspace User key on the filesystem on the server (usually the same as username)
   * @param username Credentials: Username
   * @param password Credentials: Password
   */
  constructor(url: string, userspace: string, username: string, password: string);

  /**
   * Uploads a file in chunks.
   *
   * @param localPath Path of file on local machine
   * @param remotePath Path the file should be placed on the server
   * @param chunkSize The max size of chunks in bytes (default: 2 MB)
   * @param retryChunks Number of retry attempts for uploading a chunk (default: 5)
   * @param createDirsRecursively Create sub directories of upload path recursively (default: `true`)
   * @param deleteChunksOnFailure Delete uploaded chunk files when the upload operation failed (default: `true`)
   * @returns Resolves with an {@link Event} on success, rejects with an {@link Event} on failure
   */
  uploadFile(
    localPath: string,
    remotePath: string,
    chunkSize?: number,
    retryChunks?: number,
    createDirsRecursively?: boolean,
    deleteChunksOnFailure?: boolean,
  ): Promise<Event>;
}
