import {Readable} from 'node:stream';

export const state = {};

export const reset = () => {
  state.failing = false;
  state.localPath = null;
  state.dataLength = 350;
};

class ReadStream extends Readable {
  #failing = false;
  #ptr = 0;

  constructor(failing, opts) {
    super(opts);

    this.#failing = failing;
  }

  _read() {
    if (this.#failing) {
      this.destroy(new Error());
      return;
    }

    while (this.#ptr < state.dataLength) {
      this.#ptr++;

      if (!this.push('\0', 'ascii')) {
        return;
      }
    }

    this.push(null);
  }
}

export const createReadStream = (localPath, options) => {
  state.localPath = localPath;

  return new ReadStream(state.failing, options);
};

export const stat = async () => ({size: state.dataLength});

reset();
