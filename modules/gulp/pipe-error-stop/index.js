'use strict';

const { Transform } = require('stream');

/**
 * Buffers Vinyl files until the upstream finishes without errors,
 * then flushes them downstream and invokes successCallback.
 *
 * @param {object} [config]
 * @param {Function} [config.errorCallback]
 * @param {Function} [config.successCallback]
 * @returns {Transform}
 */
function pipeErrorStop(config) {
  let errorInPipe = false;
  const files = [];

  const options = {
    errorCallback() {},
    successCallback() {},
    ...config,
  };

  const stream = new Transform({
    objectMode: true,
    transform(file, _enc, done) {
      if (!errorInPipe) {
        files.push(file);
      }
      done();
    },
    flush(done) {
      if (!errorInPipe) {
        for (const file of files) {
          this.push(file);
        }
        options.successCallback();
      }
      done();
    },
  });

  function encounteredError(err) {
    if (errorInPipe) {
      return;
    }
    errorInPipe = true;
    files.length = 0;
    options.errorCallback(err);
    stream.destroy();
  }

  stream.once('pipe', (source) => {
    if (source && typeof source.on === 'function') {
      source.on('error', encounteredError);
    }
  });

  return stream;
}

module.exports = pipeErrorStop;
