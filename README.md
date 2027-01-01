[ci-img]:  https://travis-ci.org/solversgroup/marmelad.svg
[ci]:      https://travis-ci.org/solversgroup/marmelad

# marmelad

[![npm](https://img.shields.io/npm/v/marmelad.svg)](https://www.npmjs.com/package/marmelad) [![npm](https://img.shields.io/npm/dt/marmelad.svg)](https://www.npmjs.com/package/marmelad) [![License](https://img.shields.io/github/license/solversgroup/marmelad)](https://github.com/solversgroup/marmelad/blob/main/LICENSE) ![since Wed Feb 24 08:39:42 2016 +0500](https://img.shields.io/badge/since-Wed%20Feb%2024%2008%3A39%3A42%202016%20%2B0500-blue)

<img src="marmelad.svg?sanitize=true" align="right" title="Marmelad logo made by Jelly beans from www.flaticon.com is licensed by CC 3.0 BY" width="100" height="100">

EN, [RU](README-RU.md), [UZ](README-UZ.md)

A frontend project boilerplate for both experienced developers and beginners 🤘. It works well for maintaining a consistent project structure across a team and easily reusing ready-made blocks between projects, thanks to a BEM approach to organizing file structure and project data.

Marmelad dependencies are installed once and only updated later—so there is no need to install a pile of npm dependencies for every project. As a result, you save disk space and can create and work on projects offline.

## Table of Contents

- [Installation](#installation)
  - [Global Module Installation Issues on macOS and Linux](#global-module-installation-issues-on-macos-and-linux)
  - [From npm](#from-npm)
  - [For Developers](#for-developers)
  - [For a Specific Project](#for-a-specific-project)
- [Marmelad CLI](#marmelad-cli)
  - [`init [options]` initialization](#init-options-initialization)
  - [`dev [options]` start build](#dev-options-start-build)
  - [`cp <name>` create page](#cp-name-create-page)
  - [`cb <name> [options]` create block](#cb-name-options-create-block)
  - [`mv <oldName> <newName> [options]` rename block](#mv-oldname-newname-options-rename-block)
  - [`lint`](#lint)
  - [`dist` release tasks](#dist-release-tasks)
  - [`pack [name] [options]` archive project](#pack-name-options-archive-project)
- [Marmelad TCI](#marmelad-tci)
- [Project Structure](#project-structure)
- [Templates/Blocks](#templatesblocks)
  - [Lagman](#lagman)
- [Data for Templates/Blocks](#data-for-templatesblocks)
  - [`incw` extension](#incw-extension)
- [Style Builds](#style-builds)
  - [PostCSS Plugins](#postcss-plugins)
- [Iconizer](#iconizer)
- [Server Response Delay (`latencyRoutes`)](#server-response-delay-latencyroutes)
- [License](#license)
- [Code of Conduct](#code-of-conduct)

## Installation

> Do not try to install marmelad by copying build tool files from Windows to Linux. Different operating systems install different dependencies. Use the supported installation methods.

### Global Module Installation Issues on macOS and Linux

By default, **npm** installs packages locally in your projects. You can also install packages globally (for example, `npm install -g <package>`), which is useful for command-line tools. However, the downside is that you need **root privileges** (or `sudo`) to perform a global installation.

See the **npm** guide on global installs: [Resolving EACCES permissions errors when installing packages globally](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally).

### From npm

```bash
npm i marmelad -g
```

### For Developers

```bash
git clone https://github.com/solversgroup/marmelad.git
cd marmelad
npm i
npm link # sudo npm link on Linux
```

### For a Specific Project

This installation type fits when a client requires a specific file layout or the build tool needs to be adapted to project requirements. Anything can happen there 😱.

Installation for a specific project is the same as [For Developers](#for-developers); only the way you run it differs.

To initialize or run **marmelad**, specify the path to the **marmelad** executable.

```bash
# node C:\marmelad\bin\marmelad.js
node <path to cloned directory>\bin\marmelad.js
```

## Marmelad CLI

After installing [from npm](#from-npm) or [for developers](#for-developers), **marmelad** will be available in your system command line/terminal as `marmelad` and `mmd`.

To view help for **marmelad** commands, run in your console/terminal:

```bash
# without arguments
marmelad # or mmd
# or
marmelad --help # or mmd --help

Usage: marmelad [options] [command]

Frontend project boilerplate for experienced developers and beginners 🤘

Options:
  -v, --version                     output the version number
  -h, --help                        display help for command

Commands:
  init [options] [dir]              initialize new project
  dev [options]                     run development server
  cp <name>                         create new page
  cb [options] <name>               create new block
  mv [options] <oldName> <newName>  rename block
  lint                              lint project
  dist                              Release tasks for project
  pack [options] [name]             Archive project source code (default:tar.gz)
  help [command]                    display help for command

Commands help:
  marmelad [command] --help
  mmd [command] --help

Source files:
  <marmelad installed directory>\marmelad\bin\marmelad.js
Version:
  <marmelad version>
```

### `init [options]` initialization

Initialization runs in 3 steps:

1. Copying the base boilerplate according to the passed arguments
2. Copying helper files into the root of the new project
3. Initializing a Git repository in the new project

To initialize a new project, use `mmd init [options] [dir]`.

If no directory argument is provided, the project is initialized in the current directory open in the terminal.

`-c, --css` — replaces the value of `app.css` in `settings.marmelad.js` when copying the new project boilerplate. Later, `mmd cb` uses this key to create CSS preprocessor files with the extension set in `settings.marmelad.js`. To add support to an existing project after updating **marmelad**, add a `css` property to the `app` object in `settings.marmelad.js` with the required CSS preprocessor value/extension.

`-t, --test` — used only for testing; it has no purpose in project development.

`[dir]` — initializes the project in the specified folder. For example, `mmd init new-and-awesome -t scss`.

### `dev [options]` start build

> **Warning:** If you see `code: 'MODULE_NOT_FOUND'` when starting the build, **marmelad** is most likely running in a directory without an [initialized (`mmd init`)](#init-options-initialization) empty **marmelad** project.

- `dev` — standard start
- `dev -a` — start the server with password protection (username and password are generated automatically)
- `dev -a <login>@<password>` — start the server with password protection (username and password are set manually)
- `dev --build` — one-time project build without watching for changes or rebuilding
- `dev --proxy-mod` — static build mode + proxying a live site while copying required assets (CSS, JS) into a specified target site directory

> `dev --proxy-mod` error **Error: Missing positive glob** means you haven't configured the directories to copy in the config; they are commented out by default.

### `cp <name>` create page

The page file is created in `marmelad/_pages`; do not include a file extension in the name.

### `cb <name> [options]` create block

Block files are created in `marmelad/_blocks`.

```bash
#.tci
cb new-block --t html,js
```

This creates a block of the same name with the requested technologies.

```bash
# marmelad/_blocks
new-block
  ├─ new-block.html  # template
  └─ new-block.js    # scripts
```

The `--t` option lets you specify exactly which technologies to generate. You can pass any comma-separated list of formats.

You don't have to specify a style format—if omitted, the command creates a style file matching `settings.marmelad.js -> app.css`.

### `mv <oldName> <newName> [options]` rename block

Rename a block and, if needed, all occurrences of the block name inside its files. Available in the `.tci` file.

```bash
# rename block files
mv old-block-name new-block-name

# rename block files and all occurrences inside them
mv old-block-name new-block-name --hard

# dry run previewing planned changes in files
mv old-block-name new-block-name --dry --hard
```

### `dist` release tasks

> Experimental command; no options can be passed yet. Works only on the built output files—source files are not modified.

- Formatting HTML pages in the build folder (`static`)
- Minifying JS/CSS files and replacing references to them in HTML templates (files without `.min` in their name are minified)
- Appending hashes to linked assets for cache busting
- Sorting HTML element attributes

```bash
mmd dev --build && mmd dist
```

### `pack [name] [options]` archive project

Packages project files into a **tgz** or **zip** archive.

- `pack` — **tgz** archive
- `pack -z, --zip` — **zip** archive
- `pack -f, --folders [marmelad,static]` — include only specific directories in the archive
- `pack --nodt` — do not append creation date and time to the archive name (disabled by default)
- `pack custom-name` — custom archive name; otherwise the root project folder name is used

```bash
pack           # project_11072019-153012.tgz
pack my-name   # my-name_11072019-153012.tgz
pack -z        # project_11072019-153012.zip
pack -f static # project_11072019-153012.tgz only static directory
pack --nodt    # project.tgz without date and time in the name (disabled by default)
```

## Marmelad TCI

TCI (text command interface) is included in the markup template and mirrors **marmelad** CLI commands (`cp`, `cb`), so you don't need to switch to another console/terminal to run extra actions.

Use the **.tci** file for this—all commands are entered without the `mmd` or `marmelad` prefix.

## Project Structure

```bash
├─ marmelad
│  ├─ _blocks                   # blocks
│  │   └─ some-block            # example block
│  │       ├─ some-block.html   # block template
│  │       ├─ some-block.js     # block scripts
│  │       ├─ some-block.styl   # block styles
│  │       └─ some-block.json   # block data
│  ├─ _pages                    # pages
│  ├─ iconizer                  # SVG icons for SVG sprite
│  │   ├─ colored               # colored SVG icons
│  │   └─ icons                 # monochrome SVG icons
│  ├─ snippets                  # BEML snippets for editors
│  ├─ static                    # static markup assets
│  ├─ styles                    # styles, styl or scss
│  ├─ .editorconfig             # editor config
│  ├─ .tci                      # marmelad TCI commands
│  ├─ data.marmelad.js          # global data
│  └─ settings.marmelad.js      # build settings
└─ static                       # final build output
```

## Templates/Blocks

- Template engine: [nunjucks](https://mozilla.github.io/nunjucks/)
- BEM naming in HTML is provided by [posthtml-bem](https://www.npmjs.com/package/posthtml-bem)

### Lagman

Designed to optimize HTML template builds in large projects with many pages.

**Lagman** tracks relationships/dependencies between pages and blocks (and blocks and pages), allowing the template engine to know which pages are affected when a block changes and rebuild only the HTML for those pages.

For this module to work properly, strictly follow the block and page build rules.

**A block must** contain BEM markup with a required `block` attribute:

```html
<div block="block-name" mods="red">
  ...
</div>
```

This attribute links the page and the block. If it is missing from a block's markup, the block is automatically excluded from change tracking and no longer triggers rebuilds for pages that use it.

## Data for Templates/Blocks

Block data is available in templates under the block's key (if a block data file exists and is non-empty) or from `data.marmelad.js` (global data). Block-specific data keys are converted to **camelCase**.

### `incw` extension

`incw` is an extension that lets you include block templates while passing dedicated data to them, without specifying the block file extension.

```nunjucks
{# manual data passing to template #}
{% incw 'template name without extension', {title: 'Example', subtitle: 'An example component'} %}

{# passing data from a variable to template #}
{% incw 'template name without extension', app.lang %}
```

Data passed to `incw` is available inside the template under `_ctx`.

```nunjucks
{# including a template #}
{% incw 'avatar', { image: 'IMAGE URL', name: 'USERNAME'} %}

{# inside the template #}
<div block="incw-template">
  <img src="{{ _ctx.image }}" alt="">
  <span>{{ _ctx.name }}</span>
</div><!-- incw-template -->
```

> Nested `incw` calls do not inherit the parent block's `_ctx`, only global data. To pass specific data into a nested `incw`, pass it explicitly.

## Style Builds

The build supports `stylus`, `scss`, and `sass`.

### PostCSS Plugins

- [autoprefixer](https://www.npmjs.com/package/autoprefixer)
- [postcss-easing-gradients](https://www.npmjs.com/package/postcss-easing-gradients)
- [postcss-flexbugs-fixes](https://www.npmjs.com/package/postcss-flexbugs-fixes)
- [postcss-inline-svg](https://www.npmjs.com/package/postcss-inline-svg)
- [postcss-momentum-scrolling](https://www.npmjs.com/package/postcss-momentum-scrolling)
- [postcss-sort-media-queries](https://github.com/solversgroup/postcss-sort-media-queries)

## Iconizer

Iconizer has changed in how it is configured and used in templates.

### Using Iconizer

**In a template**

```HTML+Django
{{ _icon('marmelad', { tag: 'span' }) }}
```

**Output**

```HTML
<span class="svg-icon svg-icon--marmelad colored" aria-hidden="true" focusable="false">
  <svg class="svg-icon__link">
    <use xlink:href="#marmelad"></use>
  </svg>
</span>
```

### Iconizer Options

```HTML+Django
{{ _icon('<name>', {
  tag: 'div',
  type: 'icons',
  class: '',
  mode: 'inline',
  url: '',
}) }}
```

The `icon` function from `settings.marmelad.js -> iconizer` is exposed to **nunjucks** as `_icon`.

### SVG Sprite Types

- `icons` — monochrome icons; extra styling attributes are stripped
- `colored` — colored icons; only the `title` tag is stripped

### Colored SVG Icon Example

To include a colored icon, add `type="colored"`:

```HTML+Django
{{ _icon('marmelad', { type: 'colored' }) }}
```

### SVG Sprite Modes

- `inline` — the sprite is injected into the page HTML
- `external` — served as a separate file referenced by its URL

### Migration for Iconizer 5+

In `settings.marmelad.js`, remove:

- `paths.iconizer`
- `app.svgSprite`

```js
const paths = {
  // remove
  iconizer: {
    ...
  },
};

const app = {
  // remove
  svgSprite: {
    ...
  },
};
```

Add a new object to `settings.marmelad.js`:

```js
const iconizer = {
  cssClass: 'main-svg-sprite',
  mode: 'inline', // external standalone sprite file (default: inline)
  dest: path.join(paths.dist, 'img'), // output path for built sprites
  url: 'img', // sprite URL path relative to iconizer.dest without paths.dist
  srcIcons: path.join(folders.marmelad, folders.iconizer.src, 'icons'),
  srcColored: path.join(folders.marmelad, folders.iconizer.src, 'colored'),
  icon: (name, opts) => {
    opts = Object.assign({
      tag: 'div',
      type: 'icons',
      class: '',
      mode: 'inline',
      url: '',
    }, opts);

    let external = '';
    let typeClass = '';

    if (opts.mode === 'external') {
      external = `${opts.url}/sprite.${opts.type}.svg`;
    }

    if (opts.type !== 'icons') {
      typeClass = ` svg-icon--${opts.type}`;
    }

    opts.class = opts.class ? ` ${opts.class}` : '';

    return `
      <${opts.tag} class="svg-icon svg-icon--${name}${typeClass}${opts.class}" aria-hidden="true" focusable="false">
        <svg class="svg-icon__link">
          <use xlink:href="${external}#${name}"></use>
        </svg>
      </${opts.tag}>
    `;
  },
  plugin: {
    mode: {
      symbol: { // symbol mode to build the SVG
        example: false, // Build sample page
      },
    },
    svg: {
      xmlDeclaration: false, // strip out the XML attribute
      doctypeDeclaration: false, // don't include the !DOCTYPE declaration
    },
  },
};
```

and don't forget to include it in the exported settings:

```js
module.exports = {
  // add
  iconizer,
};
```

## Server Response Delay (`latencyRoutes`)

In `settings.marmelad.js` under `app.bsSp`, add settings to delay server responses:

```js
// example; new projects default to a delay for /api
latencyRoutes: [
  {
    route: '/css',
    latency: 3000,
    active: true,
  },
],
```

## License

[MIT](LICENSE)

## Code of Conduct

Read the [Code of Conduct](CODE_OF_CONDUCT)

*The logo was adapted from an icon pack by <a href="https://www.flaticon.com/authors/freepik" title="Jelly beans">Jelly beans</a>, licensed under <a href="http://creativecommons.org/licenses/by/3.0/" title="Creative Commons BY 3.0" target="_blank">CC 3.0 BY</a> from <a href="https://www.flaticon.com/" title="Flaticon">www.flaticon.com</a>*

[Back to top 🔝](#marmelad)