# BeelineJS

A small, data-driven JavaScript framework for building pages and single page applications from reusable components.

You describe a page as data: **models** hold the values, **views** say which component goes where, and **components** are plain HTML, CSS and JavaScript. BeelineJS puts the components on the page and keeps them up to date when the models change.

- **Plain code**: HTML in `.html` files, JavaScript in `.js` files, styles in `.scss` files. No JSX or template language to learn.
- **Small**: about 9 KB minified and gzipped, with no runtime dependencies.
- **Central events**: events are delegated, so 1,000 buttons can share a single listener.
- **Testable**: pass in your own `window` and run the whole app in Node with JSDOM.

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [Loading data](#loading-data)
- [Components](#components)
- [Events](#events)
- [Context](#context)
- [Requests and history](#requests-and-history)
- [Testing](#testing)
- [Examples](#examples)
- [Development](#development)
- [Upgrading from the old version](#upgrading-from-the-old-version)

## Install

```
npm install beelinejs
```

The package is an ES module for modern browsers (ES2022). `beelinejs/min` is the minified build.

## Quick start

A button that counts its clicks:

```js
import BeelineJs, { events } from 'beelinejs';

const Counter = {
  template: '<button data-key="value"></button>',
  events: {
    user: [events.click(onClick)]
  }
};

function onClick(ctx) {
  ctx.view.update({ count: ctx.values.count + 1 });
}

const app = new BeelineJs({
  // the folder name is the component's type
  components: { './Counter/Counter.js': { default: Counter } }
});

app.load({
  models: [{ key: 'count', value: 0 }],
  views: [{ type: 'Counter', path: 'body', keys: { value: 'count' } }]
});
```

How the parts are linked:

1. `data-key="value"` in the template refers to `value` in the view's `keys`.
2. `keys: { value: 'count' }` links it to the model with the key `count`.
3. `update({ count: ... })` changes the model, and every view that uses it is updated.

With Vite, load all the components from a folder in one line:

```js
const components = import.meta.glob('./components/**/*.js', { eager: true });
```

## Loading data

Everything on the page is loaded with `app.load(data)`, the first time and every time after. The data can have models, views or both.

```js
app.load({
  models: [
    { key: 'title', value: 'Welcome' },
    { key: 'user', value: { first: 'Ann', last: 'Lee' } }
  ],
  views: [
    { type: 'Title', path: '#content', keys: { text: 'title' } }
  ]
});
```

A **model** has a `key` and a `value`. The value can be text, a number, a boolean, an array or an object.

A **view** has:

| Property | Description |
| --- | --- |
| `type` | The component's name |
| `path` | CSS selector of the target element |
| `action` | `append` (default) adds the component inside the target, `replace` replaces the target |
| `keys` | Links the component's keys to model keys (optional) |
| `data` | Fixed values for this view, such as `${title}` in the template or `request` (optional) |

On each load, BeelineJS:

1. Stores the models.
2. Inserts the new views, and runs their `init`.
3. Removes views that are no longer on the page.
4. Updates the views linked to the loaded models: `render`, then `compute`.
5. Adds or removes event listeners to match the components in use.

A layout is a component like any other. Load it first, then use its elements as the `path` of other views. They can all be in the same load.

## Components

Each component has its own folder, and the folder name is its type:

```
MyButton/
  MyButton.html
  MyButton.js
  MyButton.scss
  MyButton.spec.js
```

```html
<!-- MyButton.html -->
<button data-key="name"></button>
```

```js
// MyButton.js
import template from './MyButton.html?raw';

export default { template };
```

`?raw` is a Vite feature that imports the file as text.

A component can have any of these, and all of them are optional:

| Property | When it runs |
| --- | --- |
| `template` | The component's HTML, with one root element |
| `init(ctx)` | Once, after the component is added to the page |
| `render(ctx)` | When a linked model is loaded or updated. Use it to change the element |
| `compute(ctx)` | After `render`. Use it to calculate other model values |
| `events` | See [Events](#events) |

Hooks must declare the `ctx` parameter. A hook without parameters is treated as empty and doesn't run.

### Values in templates

- `data-key="name"` shows a model value, and is updated when the model changes.
- `data-key="user.first"` shows a property of a model that is an object. The view needs `keys: { user: 'user' }`.
- `${title}` is filled once from the view's `data`, and is not updated.

`${...}` values are inserted as HTML and are not escaped, so don't use them for text that comes from users. They also need `unsafe-eval` if your site has a Content Security Policy.

### Components inside components

Use `data-type` to put a component inside another component's template. It uses the parent's `keys` and `data`:

```html
<div>
  <input data-type="TextInput" data-key="user.first" />
  <input data-type="TextInput" data-key="user.last" />
</div>
```

## Events

Create events with the `events` object. There are three groups:

```js
import { events } from 'beelinejs';

export default {
  template,
  events: {
    user: [
      events.click('save', onSave),   // the element with data-key="save"
      events.input(onInput)           // anywhere in the component
    ],
    document: [events.click(onDocumentClick)],
    window: [events.resize(onResize)]
  }
};
```

- **user**: events inside the component.
- **document**: events outside any component.
- **window**: window events, such as `resize` and `scroll`.

The listeners are on the document and the window, so you don't need to add or remove them yourself. Use `focusin` and `focusout` in `user` events, because `focus` and `blur` don't bubble.

### Messages between components

```js
function init(ctx) {
  ctx.view.subscribe('saved', onSaved);
}

function onSaved(ctx) {
  console.log(ctx.data);
}

function onClick(ctx) {
  ctx.view.notify('saved', { id: 1 });
}
```

Subscriptions are removed together with their view.

## Context

Hooks and event handlers all receive the same context, `ctx`:

| Property | Description |
| --- | --- |
| `ctx.values` | The linked models' values, by model key |
| `ctx.models` | The linked models, with `value`, `dbValue` (as loaded) and `isDirty` (changed since loaded) |
| `ctx.view` | The view, see below |
| `ctx.e` | The browser event, or the name of the hook or message |
| `ctx.data` | The data sent with `notify` |
| `ctx.request(models)` | Sends the view's request |
| `ctx.history` | `get()` and `set(path)` for the page's URL |
| `ctx.utility` | Helper functions, such as `clone` and `distinct` |

`values` and `models` are copies, so changing them doesn't change the page. Use `ctx.view.update`. In `render`, they only include the models that changed.

`ctx.view` includes:

| Property | Description |
| --- | --- |
| `el` | The component's element |
| `find(path)`, `findAll(path)` | Search inside the component |
| `update(values)` | Updates models by key: `update({ count: 1 })` or `update({ 'user.first': 'Ann' })` |
| `subscribe(name, handler)`, `notify(name, data)` | Messages between components |
| `state` | An object for the view's own values |
| `keys`, `data`, `type`, `id` | The view's settings |
| `doc`, `win` | The document and window. Use these instead of the globals, so the component can be tested |

## Requests and history

BeelineJS doesn't choose how you talk to the server. You provide a `request` object, and it calls `onLoad` with the data to load:

```js
// request.js
export default { create };

function create(onLoad, onError) {
  return { send, onUrlChange };

  // params: the view's data.request, and the models passed to ctx.request
  function send(params) {
    fetch(params.uri)
      .then(response => response.json())
      .then(onLoad)
      .catch(onError);
  }

  // called by ctx.history.set, and by the back and forward buttons
  function onUrlChange(path) {
    send({ uri: `/api${path}` });
  }
}
```

```js
const app = new BeelineJs({ components, request });
```

A view sets its request in `data`, and the component sends it:

```js
const view = { type: 'Link', path: '#menu', data: { title: 'About', request: { uri: '/api/about' } } };

function onClick(ctx) {
  ctx.request(ctx.models);
}
```

## Testing

Pass a JSDOM window to run the app without a browser. This example uses Vitest, and any other test runner works the same way:

```js
import { test, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import BeelineJs from 'beelinejs';
import Paragraph from './Paragraph.js';

test('shows the text', () => {
  const win = new JSDOM('<body></body>').window;
  const app = new BeelineJs({
    win,
    components: { './Paragraph/Paragraph.js': { default: Paragraph } }
  });

  app.load({
    models: [{ key: 'hw', value: 'Hello World' }],
    views: [{ type: 'Paragraph', path: 'body', keys: { value: 'hw' } }]
  });

  expect(win.document.querySelector('p').textContent).toBe('Hello World');
  app.destroy();
});
```

`app.destroy()` removes the app's listeners, views and models. It leaves the HTML on the page.

## Examples

The [examples](examples) folder has 23 small apps. Good ones to start with:

| Example | Shows |
| --- | --- |
| [0-Hello-World](examples/0-Hello-World) | The smallest app |
| [1-Click-Count](examples/1-Click-Count) | Events and updates |
| [8-Layout](examples/8-Layout) | Layouts |
| [12-request-load](examples/12-request-load) | Loading pages with requests |
| [14-form-embedded-views](examples/14-form-embedded-views) | A form made of components |
| [16-Todo-MVC](examples/16-Todo-MVC) | A complete small app |
| [18-observer](examples/18-observer) | Messages between components |

Each example has its source in `src`, its tests in `test` and the built app in `dist`. To open one, serve its `dist` folder with any static web server. Opening `index.html` directly from disk doesn't work, because browsers block JavaScript modules there.

## Development

```
npm install
npm run build
npm test
```

| Command | Description |
| --- | --- |
| `npm run build` | Builds `dist/Beeline.js` and `dist/Beeline.min.js` |
| `npm run components` | Builds the default HTML tag components, `dist/Components.js` |
| `npm run build:0` | Builds one example, by its number |
| `npm run build:examples` | Builds examples 0 to 21 |
| `npm run build:web` | Builds the website |
| `npm test` | Runs all the tests |

The `components`, `build:min` and example scripts use the Windows `set` command, so they need changes to run on macOS or Linux.

| Folder | Contents |
| --- | --- |
| `src/core` | The framework |
| `components` | Default components for HTML tags |
| `examples` | Example apps |
| `tests` | Framework tests |
| `frameworks` | Benchmark against React, Vue, Svelte, SolidJS and Angular |
| `website` | The BeelineJS website |

## Upgrading from the old version

| Old | Now |
| --- | --- |
| webpack and compiled `.html.js` templates | Vite, and `import template from './X.html?raw'` |
| `create` returns the template | `template` property |
| `layouts` | Layouts are components, loaded as views |
| `viewModel`, `mKey`, `vmKey` | `keys` in the view |
| Events in the loaded data | `events` in the component |
| `ctx.value`, `ctx.util`, `ctx.state` | `ctx.values`, `ctx.utility`, `ctx.view.state` |
| `ctx.doc`, `ctx.win` | `ctx.view.doc`, `ctx.view.win` |

## License

[ISC](LICENSE), Yaron Shamir
