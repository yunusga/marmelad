const {
  existsSync,
  readdirSync,
  mkdirSync,
  cpSync,
} = require('node:fs');

const {
  resolve,
} = require('node:path');

const {
  log,
  error,
} = console;

module.exports = (directory, options) => {

  directory = directory || '';

  // Target directory determination: passed parameter or current folder
  const targetDir = resolve(directory);

  // Create directory if no exists
  if (!existsSync(targetDir)) {
    log(`[marmelad:create] info: "${directory}" not exist`);

    mkdirSync(targetDir, { recursive: true });

    log(`[marmelad:create] info: "${directory}" created in ${targetDir}`);
  }

  // Check if directory not empty (has files)
  const hasFiles = readdirSync(targetDir).length;

  if (hasFiles) {
    error(`[marmelad:create] error: directory contains (${hasFiles}) files ${targetDir}`);
    process.exit(1);
  }

  const sourceDir = resolve(__dirname, '../boilerplates/default');

  try {
    cpSync(sourceDir, targetDir, { recursive: true });
    log(`[marmelad:create] info: templates from "${sourceDir}" copied to "${targetDir}".`);
    process.exit(0);
  } catch (error) {
    error('Failed to copy files:', error.message);
    process.exit(1);
  }
};
