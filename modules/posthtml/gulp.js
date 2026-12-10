'use strict';

const path = require('path');
const { Transform } = require('stream');
const posthtml = require('posthtml');
const posthtmlrc = require('posthtml-load-config');

const PLUGIN_NAME = 'gulp-posthtml';

function createPluginError(message, cause) {
  const err = new Error(`[${PLUGIN_NAME}] ${message}`);
  err.plugin = PLUGIN_NAME;

  if (cause && cause.stack) {
    err.stack = `${err.stack.split('\n')[0]}\n${cause.stack.split('\n').slice(1).join('\n')}`;
  }

  return err;
}

function createConfigLoader(plugins, options) {
  if (Array.isArray(plugins)) {
    return () => Promise.resolve({ plugins, options });
  }

  if (typeof plugins === 'function') {
    return (file) => Promise.resolve(plugins(file));
  }

  const ctx = plugins || {};

  return (file) => {
    const configPath = ctx.config ? path.resolve(ctx.config) : file.dirname;
    const configCtx = { file, options: ctx };

    return posthtmlrc(configCtx, configPath);
  };
}

/**
 * PostHTML Plugin for Gulp 5.
 *
 * @param {Array|Function|object} [plugins] PostHTML plugins array, resolver function, or options
 * @param {object} [options] PostHTML options when passing an array of plugins
 * @returns {Transform}
 */
function gulpPosthtml(plugins, options) {
  const loadConfig = createConfigLoader(plugins, options);

  return new Transform({
    objectMode: true,
    transform(file, enc, cb) {
      if (file.isNull()) {
        cb(null, file);
        return;
      }

      if (file.isStream()) {
        cb(createPluginError('Streams are not supported'));
        return;
      }

      loadConfig(file)
        .then((config = {}) => {
          const posthtmlOptions = {
            from: file.path,
            to: file.path,
            ...config.options,
          };

          const encoding = enc && enc !== 'buffer' ? enc : 'utf8';

          return posthtml(config.plugins || [])
            .process(file.contents.toString(encoding), posthtmlOptions)
            .then((result) => {
              file.contents = Buffer.from(result.html);
              cb(null, file);
            });
        })
        .catch((err) => {
          // Passing the error object directly can break plugins like posthtml-expressions
          // https://github.com/posthtml/posthtml-expressions/issues/89
          cb(createPluginError(err.message, err));
        });
    },
  });
}

module.exports = gulpPosthtml;
