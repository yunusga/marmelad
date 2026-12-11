const { join } = require('path');
const { readFileSync } = require('fs');

const del = require('del');

const getSettings = require('../modules/get-settings');

const glob = require('glob');
const postcss = require('postcss');
const stylelint = require('stylelint');

module.exports = () => {
  process.env.BROWSERSLIST_CONFIG = join(process.cwd(), '.browserslistrc');

  const settings = getSettings();

  glob(`${settings.paths.dist}/**/*.css`, {}, (err, files) => {
    files.forEach((file) => {
      const code = readFileSync(file, 'utf8');

      postcss([
        stylelint(),
        require('postcss-reporter')({ clearReportedMessages: true }),
      ])
        .process(code, {
          from: file,
        })
        .then(() => { })
        .catch((error) => console.error(error.stack));
    });
  });
};
