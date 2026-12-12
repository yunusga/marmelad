'use strict';

const fs = require('fs');
const path = require('path');
const { Transform } = require('stream');
const { globSync } = require('glob');
const applySourceMap = require('vinyl-sourcemaps-apply');
const { SourceMapGenerator, SourceMapConsumer } = require('source-map');

const PLUGIN_NAME = 'gulp-include';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';

const INCLUDE_LINE_RE = /^(\s+)?(\/\/|\/\*|#|<!--)(\s+)?=(\s+)?(include|require)(.+$)/gm;

function createPluginError(message) {
  const err = new Error(`[${PLUGIN_NAME}] ${message}`);
  err.plugin = PLUGIN_NAME;
  return err;
}

function stripBomString(value) {
  return value.charCodeAt(0) === 0xfeff ? value.slice(1) : value;
}

function toPosixPath(filePath) {
  return String(filePath).replace(/\\/g, '/');
}

function isExplicitRelativePath(filePath) {
  return filePath.startsWith('./');
}

function removeRelativePathPrefix(filePath) {
  return filePath.replace(/^\.\//, '');
}

function addLeadingWhitespace(whitespace, text) {
  return text
    .split('\n')
    .map((line) => `${whitespace}${line}`)
    .join('\n');
}

function countLines(text) {
  if (!text) return 1;
  return text.split('\n').length;
}

/**
 * Gulp 5 plugin for `=include` and `=require` directives.
 *
 * @param {object} [params]
 * @returns {Transform}
 */
module.exports = function gulpInclude(params = {}) {
  const includePaths = params.includePaths
    ? Array.isArray(params.includePaths)
      ? params.includePaths
      : [params.includePaths]
    : false;

  const separateInputs = Boolean(params.separateInputs);
  const hardFail = params.hardFail !== undefined ? Boolean(params.hardFail) : false;
  const extensions = params.extensions
    ? Array.isArray(params.extensions)
      ? params.extensions
      : [params.extensions]
    : null;

  const globalIncludedFiles = [];

  function reportMissing(includePath) {
    if (hardFail) {
      throw createPluginError(`No files found matching ${includePath}`);
    }
    console.warn(`${YELLOW}WARN: ${CYAN}${PLUGIN_NAME}${RESET} - no files found matching ${includePath}`);
  }

  function inExtensions(filePath) {
    if (!extensions) return true;
    return extensions.some((ext) => filePath.endsWith(ext));
  }

  function findMatches(target, relativeBasePath) {
    if (includePaths && !isExplicitRelativePath(target)) {
      let matches = [];
      for (const dir of includePaths) {
        const candidate = path.posix.join(toPosixPath(dir), toPosixPath(target));
        matches = matches.concat(globSync(candidate, { mark: true, posix: true }));
      }
      return { matches, searchPath: path.posix.join(toPosixPath(includePaths[0]), toPosixPath(target)) };
    }

    const searchPath = path.posix.join(
      toPosixPath(relativeBasePath),
      toPosixPath(removeRelativePathPrefix(target))
    );
    return {
      matches: globSync(searchPath, { mark: true, posix: true }),
      searchPath,
    };
  }

  async function processInclude(content, filePath, sourceMap, includedFiles) {
    const matches = content.match(INCLUDE_LINE_RE);
    const relativeBasePath = path.dirname(filePath);

    if (!matches) {
      return { content, map: null };
    }

    let nextContent = content;
    let map = null;
    let lastMappedLine = 1;
    let currentPos = 0;
    let insertedLines = 0;

    const mapSelf = (currentLine) => {
      if (!map) return;
      const currentOrigLine = currentLine - insertedLines;
      for (let q = currentLine - lastMappedLine; q > 0; q--) {
        map.addMapping({
          generated: {
            line: currentLine - q,
            column: 0,
          },
          original: {
            line: currentOrigLine - q,
            column: 0,
          },
          source: toPosixPath(filePath),
        });
      }
      lastMappedLine = currentLine;
    };

    if (sourceMap) {
      map = new SourceMapGenerator({
        file: toPosixPath(filePath),
      });
    }

    for (const rawMatch of matches) {
      const leadingWhitespaceMatch = rawMatch.match(/^\s*/);
      const hasLeadingNewline = leadingWhitespaceMatch && leadingWhitespaceMatch[0].startsWith('\n');
      const leadingWhitespace = leadingWhitespaceMatch
        ? leadingWhitespaceMatch[0].replace(/\n/g, '')
        : '';

      const includeCommand = rawMatch
        .replace(/\s+/g, ' ')
        .replace(/(\/\/|\/\*|#|<!--)(\s+)?=(\s+)?/, '')
        .replace(/(\*\/|-->)$/, '')
        .replace(/['"]/g, '')
        .trim();

      const [includeType, targetPath] = includeCommand.split(/\s+/);

      let currentLine = 0;
      if (sourceMap) {
        currentPos = nextContent.indexOf(rawMatch, currentPos);
        currentLine =
          currentPos === -1 ? 0 : nextContent.slice(0, currentPos).split('\n').length;
        if (hasLeadingNewline) currentLine++;
        mapSelf(currentLine);
      }

      const { matches: fileMatches, searchPath } = findMatches(targetPath, relativeBasePath);

      if (fileMatches.length < 1) {
        reportMissing(searchPath);
        continue;
      }

      let replaceContent = '';

      for (let y = 0; y < fileMatches.length; y++) {
        const globbedFilePath = fileMatches[y];

        if (includeType === 'require' && includedFiles.includes(globbedFilePath)) {
          continue;
        }

        if (!inExtensions(globbedFilePath)) {
          continue;
        }

        const rawFileText = stripBomString(fs.readFileSync(globbedFilePath, 'utf8'));
        const nested = await processInclude(rawFileText, globbedFilePath, sourceMap, includedFiles);
        let resultContent = nested.content;

        if (sourceMap && map) {
          const lines = countLines(resultContent);
          const colOffset = leadingWhitespace ? leadingWhitespace.length : 0;

          if (nested.map) {
            const parsedMap =
              typeof nested.map === 'string' ? JSON.parse(nested.map) : nested.map;

            if (parsedMap.mappings && parsedMap.mappings.length > 0) {
              const consumer = await new SourceMapConsumer(parsedMap);
              try {
                consumer.eachMapping((mapping) => {
                  if (!mapping.source) return;
                  map.addMapping({
                    generated: {
                      line: mapping.generatedLine + currentLine - 1,
                      column: mapping.generatedColumn + colOffset,
                    },
                    original: {
                      line: mapping.originalLine,
                      column: mapping.originalColumn,
                    },
                    source: mapping.source,
                    name: mapping.name,
                  });
                });

                if (parsedMap.sourcesContent) {
                  parsedMap.sourcesContent.forEach((sourceContent, idx) => {
                    map.setSourceContent(parsedMap.sources[idx], sourceContent);
                  });
                }
              } finally {
                if (typeof consumer.destroy === 'function') {
                  consumer.destroy();
                }
              }
            }
          } else {
            for (let q = 0; q < lines; q++) {
              map.addMapping({
                generated: {
                  line: currentLine + q,
                  column: colOffset,
                },
                original: {
                  line: q + 1,
                  column: 0,
                },
                source: toPosixPath(globbedFilePath),
              });
            }

            if (sourceMap.sourcesContent) {
              map.setSourceContent(toPosixPath(globbedFilePath), resultContent);
            }
          }

          insertedLines += lines;
          currentLine += lines;
          lastMappedLine = currentLine;
        }

        if (!includedFiles.includes(globbedFilePath)) {
          includedFiles.push(globbedFilePath);
        }

        if (!resultContent.trimEnd().endsWith('\n') && y !== fileMatches.length - 1) {
          resultContent += '\n';
        }

        if (leadingWhitespace) {
          resultContent = addLeadingWhitespace(leadingWhitespace, resultContent);
        }

        replaceContent += resultContent;
      }

      if (replaceContent.length > 0) {
        if (hasLeadingNewline) {
          replaceContent = `\n${replaceContent}`;
        }

        nextContent = nextContent.replace(rawMatch, () => replaceContent);
        insertedLines--;
      }
    }

    if (sourceMap && map) {
      mapSelf(countLines(nextContent) + 1);
    }

    return {
      content: nextContent,
      map: map ? map.toString() : null,
    };
  }

  return new Transform({
    objectMode: true,
    async transform(file, enc, cb) {
      if (file.isNull()) {
        cb(null, file);
        return;
      }

      if (file.isStream()) {
        cb(createPluginError('stream not supported'));
        return;
      }

      const includedFiles = separateInputs ? [] : globalIncludedFiles;
      const encoding = enc && enc !== 'buffer' ? enc : 'utf8';

      try {
        const res = await processInclude(
          file.contents.toString(encoding),
          file.path,
          file.sourceMap,
          includedFiles
        );

        file.contents = Buffer.from(res.content);

        if (file.sourceMap && res.map) {
          const parsedMap = typeof res.map === 'string' ? JSON.parse(res.map) : res.map;
          parsedMap.file = path.relative(file.base, parsedMap.file);
          if (Array.isArray(parsedMap.sources)) {
            parsedMap.sources = parsedMap.sources.map((source) =>
              path.relative(file.base, source)
            );
          }
          applySourceMap(file, parsedMap);
        }

        cb(null, file);
      } catch (err) {
        cb(err);
      }
    },
  });
};
