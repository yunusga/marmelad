const {
  readFileSync,
  writeFileSync,
  mkdirSync,
} = require('node:fs');

const {
  basename,
  dirname,
  parse,
  join,
  relative,
} = require('node:path');

const {
  log,
} = console;

const {
  red,
  blue,
  green,
} = require('picocolors');

const {
  globSync,
} = require('fast-glob');

const fs = require('fs-extra');
const Nunjucks = require('nunjucks');
const chokidar = require('chokidar');

const { normalizeMarmeladPaths } = require('../normalize-path');

class RamLoader extends Nunjucks.Loader {

  constructor(options) {
    super();

    this.options = options;
    this.cacheRam = new Map();

    this.globs =  {
      pages: `${this.options.pages}/**/*.{html,njk}`,
      blocks: `${this.options.blocks}/**/*.{html,njk}`,
    }

    const files = globSync([
      this.globs.pages,
      this.globs.blocks,
    ]).map(normalizeMarmeladPaths);

    for (const filePath of files) {
      this.makeCache(filePath);
    }

    if (this.options.watch) {
      const watchOpts = {
        ignoreInitial: true,
        usePolling: false,
        cwd: process.cwd(),
      };

      /* NunJucks Pages */
      const watchPages = chokidar.watch(this.options.pages, {
        ignoreInitial: true,
        ignored: (filePath, stats) => {
          if (!stats || stats.isDirectory()) return false;

          return !filePath.endsWith('.html') && !filePath.endsWith('.njk');
        },
      });

      watchPages
        .on('add', (pagePath) => {
          pagePath = normalizeMarmeladPaths(pagePath);

          this.makeCache(pagePath);

          log(green('[page] created ') + pagePath);
        })
        .on('change', (pagePath) => {
          pagePath = normalizeMarmeladPaths(pagePath);

          this.makeCache(pagePath);

          log(blue(`[page] updated `) + pagePath);
        })
        .on('unlink', (pagePath) => {
          pagePath = normalizeMarmeladPaths(pagePath);

          this.removeCache(pagePath);

          log(red('[page] deleted ') + pagePath);
        });

      const watchBlocks = chokidar.watch(this.options.blocks, {
        ignoreInitial: true,
        ignored: (filePath, stats) => {
          if (!stats || stats.isDirectory()) return false;

          return !filePath.endsWith('.html') && !filePath.endsWith('.njk');
        },
      });

      /* NunJucks Blocks */
      watchBlocks
        .on('add', (blockPath) => {
          blockPath = normalizeMarmeladPaths(blockPath);

          this.makeCache(blockPath);

          log(green('[block] created ') + blockPath);
        })
        .on('change', (blockPath) => {
          blockPath = normalizeMarmeladPaths(blockPath);

          this.makeCache(blockPath);

          log(blue(`[block] updated `) + blockPath);
        })
        .on('unlink', (blockPath) => {
          blockPath = normalizeMarmeladPaths(blockPath);

          this.removeCache(blockPath);

          log(`${red('[block] deleted')} ${blockPath}`);
        });
    }
  }

  getTemplatePath(filePath) {
    return parse(filePath).base;
  }

  makeCache(filePath) {
    try {
      let content = readFileSync(filePath, 'utf-8');

      if (!content || content.trim() === '') {
        content = '';
      }

      let templatePath = this.getTemplatePath(filePath);

      this.cacheRam.set(templatePath, content);
    } catch (error) {
      console.error(`\n[ ⚠️  Syntax Error] in: ${filePath}`);
      console.error(`Message: ${error.message}\n`);
    }
  }

  removeCache(filePath) {
    let templatePath = this.getTemplatePath(filePath);

    this.cacheRam.delete(templatePath);

    log(red('[cache] cleared ') + templatePath);
  }

  getSource(name) {
    return {
      src: this.cacheRam.get(name),
      path: name,
      noCache: true,
    };
  }
}

class Templater {
  constructor() {
    this.store = {};
    this.env = null;
    this.templatePaths = null;
    this.templaterLoader = null;
    this.Nunjucks = Nunjucks;
  }

  init(settings, store) {
    const templatePaths = settings.paths._blocks;

    this.templatePaths = fs.readdirSync(templatePaths).map((blockPath) => join(templatePaths, blockPath));

    // this.templaterLoader = new this.Nunjucks.FileSystemLoader(this.templatePaths, {
    //   watch: true,
    //   noCache: false,
    // });

    const ramLoader = new RamLoader({
      watch: !settings.cliOpts.build,
      source: settings.folders.marmelad,
      pages: settings.paths._pages,
      blocks: settings.paths._blocks,
    });

    this.env = new this.Nunjucks.Environment([ramLoader], {
      autoescape: false
    });

    this.env.addFilter('translit', require('./filters/translit'));
    this.env.addFilter('bodyClass', require('./filters/bodyclass'));

    this.env.addGlobal('_icon', settings.iconizer.icon);
    this.env.addGlobal('_fns', settings._fns);
    this.env.addGlobal('inlineSvgSprite', require('./globals/inlineSvgSprite'));

    const Incw = require('./globals/incw');

    this.env.addExtension('incw', new Incw(this.env, store, settings));
  }
}

module.exports = Templater;
