'use strict';

const { Transform } = require('node:stream');
const path = require('node:path');
const stylus = require('stylus');
const PluginError = require('plugin-error');
const applySourceMap = require('vinyl-sourcemaps-apply');

const PLUGIN_NAME = 'gulp-stylus';

function createPluginError(err) {
  return new PluginError(PLUGIN_NAME, err);
}

function replaceExtToCss(filePath) {
  const parsed = path.parse(filePath);
  return path.format({
    dir: parsed.dir,
    name: parsed.name,
    ext: '.css',
  });
}

function gulpStylus(options = {}) {
  return new Transform({
    objectMode: true,
    transform(file, enc, cb) {
      if (file.isStream()) {
        cb(createPluginError('Streaming not supported'));
        return;
      }

      if (file.isNull()) {
        cb(null, file);
        return;
      }

      if (path.extname(file.path) === '.css') {
        cb(null, file);
        return;
      }

      const renderOpts = {
        ...options,
        filename: file.path,
      };

      if (file.sourceMap || options.sourcemap) {
        renderOpts.sourcemap = {
          basePath: file.base,
          ...(typeof options.sourcemap === 'object' ? options.sourcemap : {}),
        };
      }

      if (file.data) {
        renderOpts.define = {
          ...options.define,
          ...file.data,
        };
      }

      const sourceEncoding =
        enc && Buffer.isEncoding(enc) && enc !== 'buffer' ? enc : 'utf8';
      const input = file.contents.toString(sourceEncoding);

      stylus.render(input, renderOpts, (err, css, renderer) => {
        if (err) {
          delete err.input;
          cb(createPluginError(err));
          return;
        }

        file.path = replaceExtToCss(file.path);

        const sourcemap = renderer?.sourcemap;
        if (sourcemap) {
          const cleanCss = css.replace(
            /\/\*[@#][\s\t]+sourceMappingURL=.*?\*\/$/mg,
            ''
          );
          sourcemap.file = file.relative;
          applySourceMap(file, sourcemap);
          file.contents = Buffer.from(cleanCss);
        } else {
          file.contents = Buffer.from(css);
        }

        cb(null, file);
      });
    },
  });
}

gulpStylus.stylus = stylus;

module.exports = gulpStylus;
