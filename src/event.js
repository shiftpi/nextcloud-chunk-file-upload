export default class Event {
  constructor(filename, chunkNo, message = null, complete = false, httpErrorCode, httpErrorMessage) {
    this.filename = filename;
    this.chunkNo = chunkNo;
    this.message = message;
    this.complete = complete;
    this.httpErrorCode = httpErrorCode ?? null;
    this.httpErrorMessage = httpErrorMessage ?? null;
  }

  toString() {
    return `${this.filename} (chunk ${this.chunkNo}, complete = ${this.complete}): ${this.message || '<No message>'}`;
  }
}
