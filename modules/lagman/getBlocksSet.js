const { Parser } = require('htmlparser2');

/**
 * Return array of paths to blocks.
 * @param {string} blocksPath path to _blocks directory
 * @returns {array} array of paths to blocks
 */
module.exports = (file, cb) => {
  try {
    const html = file.contents.toString();
    const blocksSet = new Set();

    const parser = new Parser(
      {
        onattribute(name, value) {
          if (name === 'block') {
            blocksSet.add(value);
          }
        },
      },
      { decodeEntities: false }
    );

    parser.write(html);
    parser.end();

    cb(false, blocksSet);
  } catch (error) {
    cb(error, false);
  }
};
