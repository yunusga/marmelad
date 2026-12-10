const {
  existsSync,
} = require('node:fs');

const { normalizeMarmeladPaths } = require('./normalize-path');

module.exports = () => {
  const mmdSettingsPath = `${process.cwd()}/marmelad/settings.marmelad`;

  if (!existsSync(`${mmdSettingsPath}.js`)) {
    console.log('[startup error] settings.marmelad.js не найден. Возможно marmelad запускается в директории без проекта.');
    process.exit(1);
  }

  const settings = require(mmdSettingsPath);

  normalizeMarmeladPaths(settings);

  return settings;
};
