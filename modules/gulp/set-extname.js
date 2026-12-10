'use strict';

const { Transform } = require('stream');
const gulp = require('gulp');

function setExtname(extname) {
  const normalizedExt = extname.startsWith('.') ? extname : `.${extname}`;

  return new Transform({
    objectMode: true,
    transform(file, _enc, cb) {
      if (!file.isNull()) {
        file.extname = normalizedExt;
      }
      cb(null, file);
    },
  });
}

module.exports = setExtname;
