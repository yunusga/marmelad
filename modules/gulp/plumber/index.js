'use strict';

const { Transform } = require('stream');

const CYAN = '\x1b[36m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';

function removeDefaultHandler(stream, event) {
  let found = false;
  for (const listener of stream.listeners(event)) {
    if (listener.name === `on${event}`) {
      found = listener;
      stream.removeListener(event, listener);
    }
  }
  return found;
}

function defaultErrorHandler(error) {
  if (this.listenerCount('error') < 2) {
    const message = error && error.stack ? error.stack : String(error);
    console.error(`${CYAN}Plumber${RESET} ${RED}found unhandled error:${RESET}\n${message}`);
  }
}

function createObjectPassThrough() {
  return new Transform({
    objectMode: true,
    transform(chunk, _encoding, callback) {
      callback(null, chunk);
    },
  });
}

function plumber(opts = {}) {
  if (typeof opts === 'function') {
    opts = { errorHandler: opts };
  }

  const stream = createObjectPassThrough();
  stream._plumber = true;

  if (opts.errorHandler !== false) {
    stream.errorHandler =
      typeof opts.errorHandler === 'function' ? opts.errorHandler : defaultErrorHandler;
  }

  function patchPipe(target) {
    if (target && typeof target.pipe2 === 'function') {
      target._pipe = target._pipe || target.pipe;
      target.pipe = target.pipe2;
      target._plumbed = true;
    }
  }

  stream.pipe2 = function pipe2(dest, ...pipeArgs) {
    if (!dest) {
      throw new Error("[plumber] Can't pipe to undefined");
    }

    this._pipe(dest, ...pipeArgs);

    if (dest._unplumbed) {
      return dest;
    }

    removeDefaultHandler(this, 'error');

    if (dest._plumber) {
      return dest;
    }

    dest.pipe2 = pipe2;

    if (opts.inherit !== false) {
      patchPipe(dest);
    }

    if (this.errorHandler) {
      dest.errorHandler = this.errorHandler;
      dest.on('error', this.errorHandler.bind(dest));
    }

    dest._plumbed = true;

    return dest;
  };

  patchPipe(stream);

  return stream;
}

plumber.stop = function stop() {
  const stream = createObjectPassThrough();
  stream._unplumbed = true;
  return stream;
};

module.exports = plumber;
