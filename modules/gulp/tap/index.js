'use strict';

const { Transform } = require('stream');

/**
 * Taps into the pipeline and allows user to easily route data through
 * another stream or change content.
 *
 * @param {Function} lambda
 * @returns {Transform}
 */
module.exports = function tap(lambda) {
  function createUtils(tapStream, file) {
    return {
      /**
       * Routes through another stream. The filter must not be
       * created. This will create the filter as needed.
       *
       * @param {Function} filter
       * @param {Array} [args] Array containing arguments to apply to filter.
       * @returns {object}
       *
       * @example
       *   t.through(coffee, [{ bare: true }])
       */
      through(filter, args = []) {
        const stream = filter.apply(null, args);

        if (stream && typeof stream.on === 'function') {
          stream.on('error', (err) => {
            tapStream.emit('error', err);
          });
        }

        if (stream && typeof stream.write === 'function') {
          stream.write(file);
        }

        return stream;
      },
    };
  }

  return new Transform({
    objectMode: true,
    transform(file, _enc, cb) {
      const inst = { file };
      let settled = false;

      const done = (err) => {
        if (settled) return;
        settled = true;

        if (err) {
          cb(err);
          return;
        }

        this.push(file);
        cb();
      };

      let result;
      try {
        result = lambda(inst.file, createUtils(this, inst.file), inst);
      } catch (err) {
        cb(err);
        return;
      }

      const isStream = result && typeof result.on === 'function' && typeof result.pipe === 'function';

      if (isStream && !result.readableEnded && !result.destroyed) {
        const onData = () => {
          cleanup();
          done();
        };

        const onEnd = () => {
          cleanup();
          done();
        };

        const onError = (err) => {
          cleanup();
          done(err);
        };

        const cleanup = () => {
          result.removeListener('data', onData);
          result.removeListener('end', onEnd);
          result.removeListener('error', onError);
        };

        result.on('data', onData);
        result.on('end', onEnd);
        result.on('error', onError);
      } else {
        done();
      }
    },
  });
};
