const api$1 = {
  clone: clone$1,
  cloneValue: cloneValue$1,
  compare,
  areEqual: areEqual$1,
  pipe,
  toArray,
  toDictionary: toDictionary$1,
  toKeyValuePair,
  distinct,
  intersection,
  areIntersected,
  clear: clear$2,
  argsToArray: argsToArray$1,
  startTimer,
  endTimer,
  queryPath: queryPath$1
};
Object.freeze(api$1);
const startTime = [];
function startTimer(name) {
  startTime[name] = performance.now();
}
function endTimer(name) {
  const endTime = performance.now();
  const duration = endTime - startTime[name];
}
function argsToArray$1(args) {
  if (typeof args === "string") {
    return [args];
  }
  if (Array.isArray(args)) {
    return args;
  }
  return [args];
}
function clone$1(obj) {
  if (obj == null) {
    return null;
  }
  return JSON.parse(JSON.stringify(obj));
}
function cloneValue$1(value) {
  return typeof value === "string" || typeof value === "boolean" || Number.isFinite(value) ? value : clone$1({ value }).value;
}
function compare(a, b) {
  if (a == null && b == null) {
    return true;
  }
  if (a == null || b == null) {
    return false;
  }
  return JSON.stringify(a) === JSON.stringify(b);
}
function areEqual$1(a, b) {
  if (a === b) {
    return true;
  }
  if (a !== Object(a) || b !== Object(b) || Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  }
  const aKeys = Object.keys(a);
  return aKeys.length === Object.keys(b).length && aKeys.every((key) => Object.hasOwn(b, key) && areEqual$1(a[key], b[key]));
}
function pipe(...fns) {
  return function(value) {
    fns.reduce((v, f) => {
      return f(v);
    }, value);
  };
}
function toArray(obj) {
  var copy = clone$1(obj);
  return Object.values(copy);
}
function areIntersected(a, b) {
  return intersection(a, b).length > 0;
}
function intersection(a, b) {
  const setA = new Set(a);
  return b.filter((value) => setA.has(value));
}
function distinct(arr) {
  return arr.filter((x, i, a) => a.indexOf(x) == i);
}
const idSelectorPattern = /^#([A-Za-z][\w-]*)$/;
function queryPath$1(doc, path) {
  const match = idSelectorPattern.exec(path);
  return match ? doc.getElementById(match[1]) : doc.querySelector(path);
}
function getId(e) {
  var el = e.srcElement || e.target;
  while (el != null && !el.id) {
    el = el.parentElement;
  }
  if (el == null) {
    return null;
  }
  return el.id;
}
function clear$2(obj) {
  var props = Object.getOwnPropertyNames(obj);
  for (var i = 0; i < props.length; i++) {
    delete obj[props[i]];
  }
}
function toDictionary$1(arr, key = "key") {
  return arr.reduce((accumulator, currentItem) => {
    accumulator[currentItem[key]] = currentItem;
    return accumulator;
  }, {});
}
function toKeyValuePair(data, key = "key", value = "value") {
  return Object.entries(data).reduce((accumulator, o) => {
    accumulator[o[1][key]] = o[1][value];
    return accumulator;
  }, {});
}
const { clone, cloneValue, areEqual, clear: clear$1, argsToArray, toDictionary } = api$1;
const _model = { create: create$8 };
function create$8() {
  const _models = {};
  const api2 = {
    get,
    set,
    update,
    remove,
    destroy,
    read,
    store,
    write
  };
  Object.freeze(api2);
  return api2;
  function get(key) {
    return toDictionary(Object.values(read(argsToArray(key))).map((m) => clone(m)));
  }
  function read(keys) {
    const records = {};
    for (const key of keys) {
      if (_models[key] != null) {
        records[key] = _models[key];
      }
    }
    return records;
  }
  function remove(key) {
    _models[key] = null;
    delete _models[key];
  }
  function set(key, value) {
    return clone(store(key, value));
  }
  function store(key, value) {
    return _models[key] = _create(key, cloneValue(value));
  }
  function update(key, value) {
    return clone(write(key, value));
  }
  function write(key, value) {
    const [modelKey, ...path] = key.indexOf(".") > 0 ? key.split(".") : [key];
    const model = _models[modelKey];
    const newValue = cloneValue(value);
    if (path.length === 0 && model == null) {
      return _models[key] = _create(key, newValue);
    }
    const changed = path.length === 0 ? newValue : copyWith(model.value, path, newValue);
    return _models[modelKey] = {
      ...model,
      value: changed,
      isDirty: !areEqual(changed, model.dbValue)
    };
  }
  function destroy() {
    clear$1(_models);
  }
}
function _create(key, value) {
  return {
    value,
    dbValue: value,
    key,
    isDirty: false,
    found: true
  };
}
function copyWith(item, [name, ...rest], value) {
  const copy = Array.isArray(item) ? [...item] : { ...item };
  copy[name] = rest.length === 0 ? value : copyWith(item[name], rest, value);
  return copy;
}
const { clear } = api$1;
const _subscriptions = {};
const _viewSubscriptions = {};
const _subscriptionsById = {};
let _id = 1;
const api = {
  create: create$7
};
Object.freeze(api);
function create$7(viewId, getViewContext) {
  const api2 = {
    notify,
    subscribe,
    unsubscribeId,
    unsubscribeAll,
    destroy
  };
  Object.freeze(api2);
  return api2;
  function unsubscribeId(id) {
    _clear(id);
  }
  function unsubscribeAll() {
    [..._viewSubscriptions[viewId] ?? []].filter((id) => _subscriptionsById[id].getViewContext === getViewContext).forEach((id) => _clear(id));
  }
  function _clear(id) {
    var item = _subscriptionsById[id];
    if (item == null) {
      return;
    }
    delete _subscriptions[item.event][id];
    delete _subscriptionsById[id];
    const viewIds = _viewSubscriptions[item.viewId];
    viewIds.splice(viewIds.indexOf(item.id), 1);
    if (viewIds.length === 0) {
      delete _viewSubscriptions[item.viewId];
    }
  }
  function notify(event2, data) {
    if (_subscriptions[event2] == null) {
      return;
    }
    for (var id in _subscriptions[event2]) {
      const target = _subscriptionsById[id];
      const ctx2 = target.getViewContext(target.viewId);
      ctx2.e = event2;
      ctx2.data = data;
      _subscriptions[event2][id](ctx2);
    }
    ;
  }
  function subscribe(event2, callback) {
    if (_subscriptions[event2] == null) {
      _subscriptions[event2] = {};
    }
    _subscriptions[event2][_id] = callback;
    _subscriptionsById[_id] = {
      event: event2,
      id: _id,
      viewId,
      getViewContext
    };
    if (_viewSubscriptions[viewId] == null) {
      _viewSubscriptions[viewId] = [];
    }
    _viewSubscriptions[viewId].push(_id);
    return _id++;
  }
  function destroy() {
    clear(_subscriptions);
    clear(_viewSubscriptions);
    clear(_subscriptionsById);
  }
}
const event = {
  application: {
    Create: "create",
    Init: "init",
    Refresh: "refresh",
    Update: "update"
  }
};
Object.freeze(event);
Object.freeze(event.application);
const request = {
  types: {
    Json: "json",
    Page: "page",
    File: "file"
  },
  method: {
    Post: "post",
    Get: "get"
  }
};
Object.freeze(request);
Object.freeze(request.types);
Object.freeze(request.method);
const actions = {
  Append: "append",
  Replace: "replace",
  Insert: "insert"
};
Object.freeze(actions);
const types = {
  event,
  request,
  actions
};
const { queryPath } = api$1;
const _insert = { create: create$6 };
const embeddedSelector = "[data-type]:not([id])";
function create$6(appContext) {
  const { doc, getViewContext } = appContext;
  return { insertViews };
  function insertViews(views = []) {
    const { render, repository: { view, model, components } } = appContext;
    const componentCache = /* @__PURE__ */ new Map();
    const targetCache = /* @__PURE__ */ new Map();
    const textCache = /* @__PURE__ */ new Map();
    const renderedIds = /* @__PURE__ */ new Set();
    let queue = views.map((v) => view.set(v));
    const inserted = [...queue];
    while (queue.length > 0) {
      const waiting = insertRound(queue);
      if (waiting.length === queue.length) {
        const paths = waiting.map((v) => v.path).filter(Boolean).join(", ");
        throw new Error(`View targets not found: ${paths}`);
      }
      queue = waiting;
    }
    inserted.forEach(initView);
    return renderedIds;
    function insertRound(queue2) {
      const batches = /* @__PURE__ */ new Map();
      const waiting = queue2.filter((v) => {
        const target = getTarget(v.path);
        if (!target) {
          return true;
        }
        if (v.action === types.actions.Replace) {
          flush(batches, v.path);
          replace(target, v);
        } else {
          append(batches, target, v);
        }
        return false;
      });
      [...batches.keys()].forEach((path) => flush(batches, path));
      return waiting;
    }
    function replace(target, v) {
      const { template, hasEmbeddedViews } = getComponentData(v.type);
      unfillParents(target);
      const element = render.insert(template, v);
      targetCache.set(v.path, element);
      if (hasEmbeddedViews) {
        addChildViews(element, v);
      }
    }
    function append(batches, target, v) {
      const { template, canFill } = getComponentData(v.type);
      let batch = batches.get(v.path);
      if (!batch) {
        batch = { target, html: "", views: [], filled: [] };
        batches.set(v.path, batch);
      }
      const filledHTML = canFill ? render.createFilledHTML(template, v, getText) : null;
      if (filledHTML != null) {
        batch.filled.push(v.id);
      }
      batch.html += filledHTML ?? render.createHTML(template, v);
      batch.views.push(v);
    }
    function flush(batches, path) {
      const batch = batches.get(path);
      if (!batch) {
        return;
      }
      batches.delete(path);
      const { target, html, views: views2, filled } = batch;
      unfillParents(target);
      const count = target.childElementCount;
      target.insertAdjacentHTML("beforeend", html);
      if (target.childElementCount - count === views2.length) {
        filled.forEach((id) => renderedIds.add(id));
      }
      for (const v of views2) {
        const element = getComponentData(v.type).hasEmbeddedViews ? doc.getElementById(v.id) : null;
        if (element) {
          addChildViews(element, v);
        }
      }
    }
    function addChildViews(element, parent) {
      element.querySelectorAll(embeddedSelector).forEach((el) => inserted.push(view.setChild(el, parent.keys, parent.data)));
    }
    function unfillParents(target) {
      for (let el = target; el != null; el = el.parentElement) {
        renderedIds.delete(el.id);
      }
    }
    function getTarget(path) {
      const cached = targetCache.get(path);
      if (cached && doc.contains(cached)) {
        return cached;
      }
      const target = queryPath(doc, path);
      if (target) {
        targetCache.set(path, target);
      }
      return target;
    }
    function getComponentData(type) {
      let data = componentCache.get(type);
      if (!data) {
        const component = components.get(type);
        const template = component.template ?? "<param />";
        const hasEmbeddedViews = template.includes("data-type");
        data = {
          template,
          hasEmbeddedViews,
          // init and render may depend on, or change, what the view contains
          canFill: !hasEmbeddedViews && component.init.length === 0 && component.render.length === 0
        };
        componentCache.set(type, data);
      }
      return data;
    }
    function getText(key) {
      if (!textCache.has(key)) {
        textCache.set(key, render.toHTMLText(model.read([key])[key]?.value ?? ""));
      }
      return textCache.get(key);
    }
  }
  function initView({ id, type }) {
    const component = appContext.repository.components.get(type);
    if (component.init.length === 0) {
      return;
    }
    const ctx2 = getViewContext(id);
    ctx2.e = types.event.application.Init;
    component.init(ctx2);
  }
}
const textTags = /* @__PURE__ */ new Set(["SPAN", "P", "STRONG", "I", "BUTTON", "H1", "H2", "H3", "H4", "H5", "H6"]);
const forbiddenTags = /* @__PURE__ */ new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "link",
  "meta",
  "svg",
  "foreignobject"
]);
const unsafePattern = /<(script|style|iframe|object|embed|link|meta|svg|foreignobject)\b|on\w+=|javascript:/i;
class ViewUtility {
  constructor(doc) {
    this.doc = doc;
    Object.freeze(this);
  }
  // interpolate and interpolateArr must not use `this`: they are copied onto each
  // view, and components destructure them - const { interpolateArr } = ctx.view
  interpolate(literal, data) {
    return interpolate(literal, data);
  }
  interpolateArr(template, arr) {
    return arr.map((o) => interpolate(template, o)).join("");
  }
  formulate(template, data) {
    const names = Object.keys(data);
    const keys = Object.values(data);
    return new Function(...names, `return \`${template}\`;`)(...keys);
  }
  htmlToElement(html, data) {
    const { doc } = this;
    const div = doc.createElement("div");
    html = this.sanitizeHTML(html).trim();
    html = interpolate(html, data);
    div.innerHTML = html;
    return div.firstChild;
  }
  getId(e) {
    var el = e.srcElement || e.target;
    while (el != null && !el.id) {
      el = el.parentElement;
    }
    if (el == null) {
      return null;
    }
    return el.id;
  }
  encode(value) {
    const { doc } = this;
    const el = doc.createElement("div");
    el.textContent = value;
    return el.innerHTML;
  }
  decode(value) {
    const { doc } = this;
    const el = doc.createElement("div");
    el.innerHTML = value;
    return el.textContent;
  }
  sanitizeHTML(html) {
    const { doc } = this;
    if (html == null || html === "") {
      return "";
    }
    const hasLt = html.indexOf("<") !== -1;
    const hasAmp = html.indexOf("&") !== -1;
    if (!hasLt) {
      return html;
    }
    if (!unsafePattern.test(html)) {
      return html;
    }
    const container = doc.createElement("div");
    const cleanContainer = doc.createElement("div");
    if (hasAmp) {
      html = html.replaceAll("&", "@#$%^");
    }
    container.innerHTML = html;
    container.childNodes.forEach((child) => {
      const cleaned = clean(child);
      if (cleaned) cleanContainer.appendChild(cleaned);
    });
    let cleanHTML = cleanContainer.innerHTML;
    if (hasAmp) {
      cleanHTML = cleanHTML.replaceAll("@#$%^", "&");
    }
    return cleanHTML;
    function clean(node) {
      if (node.nodeType === node.TEXT_NODE) {
        return doc.createTextNode(node.nodeValue);
      }
      if (node.nodeType !== node.ELEMENT_NODE) {
        return null;
      }
      const tag = node.tagName.toLowerCase();
      if (forbiddenTags.has(tag)) return null;
      const el = doc.createElement(tag);
      for (const attr of node.attributes) {
        const name = attr.name.toLowerCase();
        const value = attr.value;
        if (name.startsWith("on")) continue;
        if (value.trim().toLowerCase().startsWith("javascript:")) continue;
        el.setAttribute(attr.name, attr.value);
      }
      node.childNodes.forEach((child) => {
        const cleaned = clean(child);
        if (cleaned) el.appendChild(cleaned);
      });
      return el;
    }
  }
  setValueFn(id) {
    return (key, value) => {
      const el = this.doc.getElementById(id);
      if (el != null) {
        this.setValue(el, key, value);
      }
    };
  }
  // sets the values of a view's keys on its element. This runs for every bound view on
  // every update, so it avoids creating functions and arrays
  setValues(el, keys, models) {
    for (const key in keys) {
      const modelKey = keys[key];
      if (Object.hasOwn(models, modelKey)) {
        this.setValue(el, key, models[modelKey]?.value ?? "");
      }
    }
  }
  // the text node that shows the view's only key, or null when the view shows anything
  // else, and has to be set by setValues
  getTextBinding(el, keys) {
    const names = Object.keys(keys);
    if (names.length !== 1 || !textTags.has(el.tagName) || el.getAttribute("data-key") !== names[0]) {
      return null;
    }
    const node = el.firstChild;
    return node?.nodeType === 3 && isTextBound(node) ? { key: keys[names[0]], node } : null;
  }
  setValue(el, key, value) {
    const dataKey = el.getAttribute("data-key");
    if (dataKey === key) {
      setElementValue(el, value, this);
      return;
    }
    if (dataKey?.startsWith(key)) {
      setElementValue(el, getObjectValue(value, dataKey), this);
      return;
    }
    if (el.firstElementChild != null) {
      el.querySelectorAll(`[data-key^="${key}"]`).forEach((child) => {
        setElementValue(child, getObjectValue(value, child.dataset.key), this);
      });
    }
  }
  findFn(viewId, doc) {
    return function find(path) {
      return doc.getElementById(viewId).querySelector(path);
    };
  }
  findAllFn(viewId, doc) {
    return function findAll2(path) {
      return [...doc.getElementById(viewId).querySelectorAll(path)];
    };
  }
  getValue(id, model, key) {
    const { doc } = this;
    const el = doc.getElementById(id);
    if (el == null) {
      return model;
    }
    var node = el.querySelector(`[data-key="${key}"]`);
    if (node == null || !model.value.hasOwnProperty(key)) {
      return model;
    }
    var type = getNodeType(node).toLowerCase();
    switch (type) {
      case "date":
        return node.value === "" ? "" : `${node.value}T00:00:00`;
      case "input":
      case "text":
      case "hidden":
      case "textarea":
      case "select-one":
      case "password":
      case "select":
      case "number":
      case "numeric":
        if (node.dataset.type == "array") {
          return node.value.split(",");
        } else if (node.dataset.type == "integer") {
          return parseInt(node.value);
        } else if (node.dataset.type == "bool") {
          return node.value.toLowerCase() == "true";
        }
        return node.value;
      case "checkbox":
        return node.checked ? 1 : 0;
      case "select-multiple":
        break;
      case "table":
        return el.querySelector(".selected-colour").dataset.value;
      case "rich-text-editor":
        return node.innerHTML;
    }
    return "";
  }
}
function interpolate(literal, data) {
  if (!literal.includes("${")) {
    return literal;
  }
  const names = Object.keys(data);
  const vals = Object.values(data);
  return new Function(...names, `return \`${literal}\`;`)(...vals);
}
function setElementValue(el, value, utility) {
  if (isPlainObject(value)) {
    return;
  }
  const tagName = el.tagName;
  if (textTags.has(tagName)) {
    setTextContent(el, value);
    return;
  }
  switch (tagName) {
    case "INPUT":
      setInputValue(el, value);
      return;
    case "SELECT":
      setSelectValue(el, value);
      return;
    case "TEXTAREA":
      setProperty(el, "value", value);
      return;
  }
  if (el.getAttribute("type") === "rich-text-editor") {
    const html = utility.sanitizeHTML(`${value ?? ""}`);
    if (el.innerHTML !== html) {
      el.innerHTML = html;
    }
    return;
  }
  if (el.childElementCount === 0) {
    setTextContent(el, value);
  }
}
function setInputValue(input, value) {
  switch (getNodeType(input).toLowerCase()) {
    case "checkbox":
      input.checked = value == 1;
      return;
    case "radio":
      input.checked = input.value === `${value}`;
      return;
    case "file":
      return;
    case "date":
      setProperty(input, "value", toDateValue(value));
      return;
    default:
      setProperty(input, "value", value);
  }
}
function setSelectValue(select, value) {
  if (!select.multiple) {
    setProperty(select, "value", value);
    return;
  }
  const selected = new Set([value ?? []].flat().map(String));
  [...select.options].forEach((option) => {
    option.selected = selected.has(option.value);
  });
}
function setProperty(el, name, value) {
  const text = `${value ?? ""}`;
  if (el[name] !== text) {
    el[name] = text;
  }
}
function toDateValue(value) {
  const text = `${value ?? ""}`;
  const hasTimeZone = /T.*(Z|[+-]\d{2}:?\d{2})$/i.test(text);
  if (!hasTimeZone) {
    return /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0] ?? "";
  }
  const date = new Date(text);
  if (isNaN(date)) {
    return "";
  }
  const pad = (number, length) => String(number).padStart(length, "0");
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isTextBound(node) {
  return node.isConnected && node.nextSibling === null && node.previousSibling === null;
}
function setText(node, value) {
  if (isPlainObject(value)) {
    return;
  }
  const text = `${value ?? ""}`;
  if (node.data !== text) {
    node.data = value ?? "";
  }
}
function setTextContent(el, value) {
  const text = `${value ?? ""}`;
  const child = el.firstChild;
  if (child?.nodeType === 3 && child.nextSibling === null) {
    setText(child, value);
    return;
  }
  if (child !== null || text !== "") {
    el.textContent = text;
  }
}
function getNodeType(node) {
  if (node == null) {
    return null;
  }
  let type = node?.getAttribute("type");
  if (type == null) {
    type = node.parentElement?.getAttribute("type");
  }
  if (type == null) {
    return node.tagName;
  }
  return type;
}
function getObjectValue(value, key) {
  if (typeof value !== "object" || key.indexOf(".") == -1) {
    return value;
  }
  const segments = key.split(".");
  segments.shift();
  let subValue = null;
  while (segments.length > 0 && subValue == null) {
    let attribute = segments[0];
    subValue = value[attribute];
    segments.shift();
  }
  return subValue;
}
const _el = { getFn };
function getFn(id, doc) {
  return function el() {
    const el2 = doc.getElementById(id);
    return el2;
    function bind(el3) {
      if (el3 == null) {
        return null;
      }
      el3.html = html;
      el3.text = text;
      el3.show = show;
      el3.hide = hide;
      el3.first = first;
      el3.last = last;
      el3.all = all;
      el3.nth = nth;
      return el3;
    }
    function text(path, value) {
      return el2.querySelector(path).textContent = value;
    }
    function html(path, value) {
      return el2.querySelector(path).innerHTML = value;
    }
    function show(path) {
      const node = el2.querySelector(path);
      node.setAttribute("hidden", true);
    }
    function hide(path) {
      const node = el2.querySelector(path);
      node.removeAttribute("hidden");
    }
    function first(path) {
      const el3 = el3.querySelector(path);
      return bind(el3);
    }
    function all(path) {
      return [...el2.querySelectorAll(path)].map((el3) => bind(el3));
    }
    function last(path) {
      const nodes = findAll(path);
      const el3 = nodes.length == 0 ? null : nodes[nodes.length - 1];
      return bind(el3);
    }
    function nth(path, index) {
      const nodes = findAll(path);
      const el3 = nodes.length < index ? null : nodes[index];
      return bind(el3);
    }
  };
}
class View {
  // links to the page, which destroy breaks. They are private because a frozen object's
  // private fields can still change
  #el = null;
  #text = null;
  // the text node, when the view shows a single value
  // app: what all views of one app share -
  // { doc, win, utility, updateFn, getViewContext }
  // el: the view's element, when it is already on the page. Most views are created
  // before their html, and are linked the first time `el` is read
  constructor(app, id, data, el = null) {
    this.#el = el;
    this._app = app;
    this.id = id;
    this.keys = data.keys ?? {};
    this.state = {};
    for (const key in data) {
      if (!(key in this)) {
        this[key] = data[key];
      }
    }
    Object.freeze(this);
  }
  get doc() {
    return this._app.doc;
  }
  get win() {
    return this._app.win;
  }
  get utility() {
    return this._app.utility;
  }
  get interpolate() {
    return this._app.utility.interpolate;
  }
  get interpolateArr() {
    return this._app.utility.interpolateArr;
  }
  // looked up the first time it is read, and kept until destroy. Null while the view
  // isn't on the page yet
  get el() {
    return this.#el ??= _el.getFn(this.id, this._app.doc)();
  }
  get find() {
    return this._app.utility.findFn(this.id, this._app.doc);
  }
  get findAll() {
    return this._app.utility.findAllFn(this.id, this._app.doc);
  }
  get update() {
    return this._app.updateFn(this);
  }
  get subscribe() {
    return api.create(this.id, this._app.getViewContext).subscribe;
  }
  get notify() {
    return api.create(this.id, this._app.getViewContext).notify;
  }
  get setValues() {
    return (models) => this.writeValues(models);
  }
  // shows the models' values on the page. This runs for every bound view on every update,
  // so a view that shows a single value writes straight to its text node
  writeValues(models) {
    const text = this.#text;
    if (text !== null && isTextBound(text.node)) {
      const model = models[text.key];
      if (model !== void 0) {
        setText(text.node, model.value);
      }
      return;
    }
    if (text !== null) {
      this.#text = null;
      this.#el = null;
    }
    const { el } = this;
    if (el === null) {
      return;
    }
    const { utility } = this._app;
    utility.setValues(el, this.keys, models);
    this.#text = utility.getTextBinding(el, this.keys);
  }
  // called when the view is removed, so that code that still holds the view doesn't keep
  // its element in memory
  destroy() {
    this.#el = null;
    this.#text = null;
  }
}
const _view = { create: create$5 };
function create$5(appContext) {
  const { doc, win, updateFn, getViewContext } = appContext;
  const _views = {};
  const _viewIndex = /* @__PURE__ */ new Map();
  let _uid = 1;
  const utility = new ViewUtility(doc);
  const app = { doc, win, utility, updateFn, getViewContext };
  const { insertViews } = _insert.create(appContext);
  return {
    insert: insertViews,
    set,
    get,
    setChild,
    clear: clear2,
    remove,
    list,
    get size() {
      return Object.keys(_views).length;
    },
    listByKeys,
    listTypes,
    utility,
    destroy
  };
  function set(data) {
    const id = _hexId(_uid++);
    return add(id, data);
  }
  function setChild(el, keys, data) {
    const id = _hexId(_uid++);
    el.id = id;
    return add(id, {
      ...el.dataset,
      component: el.dataset.type,
      path: `#${id}`,
      action: "replace",
      template: el.outerHTML,
      keys,
      data
    }, el);
  }
  function clear2(ids) {
    const idSet = new Set(ids);
    const obsoleteIds = Object.keys(_views).filter((id) => !idSet.has(id));
    obsoleteIds.forEach((id) => {
      deleteIndexView(_views[id]);
      _views[id].destroy();
      _views[id] = null;
      delete _views[id];
      unsubscribe(id);
    });
  }
  function add(id, data, el) {
    const view = new View(app, id, data, el);
    _views[view.id] = view;
    indexView(view);
    return view;
  }
  function list() {
    return Object.values(_views);
  }
  function listTypes() {
    return Object.values(_views).map((v) => v.type);
  }
  function listByKeys(keys = []) {
    if (keys.length === 0) {
      return [];
    }
    const views = keys.length === 1 ? _viewIndex.get(keys[0]) ?? [] : new Set(keys.flatMap((key) => [..._viewIndex.get(key) ?? []]));
    return [...views];
  }
  function get(id) {
    return _views[id];
  }
  function remove(id) {
    if (_views[id] == null) {
      return;
    }
    deleteIndexView(_views[id]);
    _views[id].destroy();
    _views[id] = null;
    delete _views[id];
    unsubscribe(id);
  }
  function unsubscribe(id) {
    api.create(id, getViewContext).unsubscribeAll();
  }
  function _hexId(id) {
    return "H" + Number(id).toString(16).toUpperCase();
  }
  function destroy() {
    Object.keys(_views).forEach(remove);
  }
  function indexView(view) {
    for (const name in view.keys) {
      const key = view.keys[name];
      if (key == null) {
        continue;
      }
      const set2 = _viewIndex.get(key);
      if (set2) {
        set2.add(view);
      } else {
        _viewIndex.set(key, /* @__PURE__ */ new Set([view]));
      }
    }
  }
  function deleteIndexView(view) {
    const keys = Object.values(view?.keys ?? {});
    keys.forEach((key) => {
      const set2 = _viewIndex.get(key);
      if (!set2) {
        return;
      }
      set2.delete(view);
      if (set2.size === 0) {
        _viewIndex.delete(key);
      }
    });
  }
}
const _render = { create: create$4 };
const fillableTags = /* @__PURE__ */ new Set(["a", "b", "button", "div", "em", "h1", "h2", "h3", "h4", "h5", "h6", "i", "label", "li", "p", "small", "span", "strong"]);
function create$4(appContext) {
  const { doc, repository, getViewContext } = appContext;
  const viewUtility = new ViewUtility(doc);
  const { queryPath: queryPath2 } = api$1;
  const _prepared = /* @__PURE__ */ new Map();
  return {
    createElement,
    createHTML,
    createFilledHTML,
    toHTMLText,
    clearViews,
    insert,
    renderViews,
    computeViews
  };
  function createElement(template, view) {
    const element = viewUtility.htmlToElement(template, view.data);
    element.classList.add(view.type);
    element.id = view.id;
    return element;
  }
  function createHTML(template, view) {
    const { html, root } = prepare(template, view.type);
    return root != null ? root.start + view.id + root.end : addRootAttrs(viewUtility.interpolate(html, view.data), view);
  }
  function createFilledHTML(template, view, getText) {
    const { root, fill } = prepare(template, view.type);
    const names = Object.keys(view.keys);
    if (fill == null || names.length !== 1 || names[0] !== fill.key) {
      return null;
    }
    const text = getText(view.keys[fill.key]);
    if (text == null) {
      return null;
    }
    return root.start + view.id + fill.start + text + fill.end;
  }
  function toHTMLText(value) {
    const text = String(value);
    return isPlainObject(value) || /[\r\0]/.test(text) ? null : text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  }
  function prepare(template, type) {
    const cached = _prepared.get(type);
    if (cached?.template === template) {
      return cached;
    }
    const html = viewUtility.sanitizeHTML(template ?? "").trim();
    const root = html.includes("${") ? null : splitRoot(html, type);
    const prepared = { template, html, root, fill: null };
    const element = /^<([a-z][a-z0-9]*)\b([^<>]*)><\/\1>$/i.exec(html);
    const key = /\sdata-key="([^"]*)"/.exec(element?.[2])?.[1];
    const isText = !element?.[2].includes("rich-text-editor");
    if (root != null && key != null && isText && fillableTags.has(element[1].toLowerCase())) {
      const end = `</${element[1]}>`;
      prepared.fill = { key, start: root.end.slice(0, -end.length), end };
    }
    _prepared.set(type, prepared);
    return prepared;
  }
  function insert(template, view) {
    const target = queryPath2(doc, view.path);
    const element = createElement(template, view);
    switch (view.action) {
      case types.actions.Append:
        target.appendChild(element);
        return element;
      case types.actions.Replace:
        [...target.classList].forEach((name) => element.classList.add(name));
        target.replaceWith(element);
        return element;
    }
    target.appendChild(element);
    element.classList.add(view.type);
    return element;
  }
  function clearViews(data, renderedIds) {
    if (!data.views?.length || areAllRendered(renderedIds)) {
      return;
    }
    const dataIds = Array.from(
      doc.querySelectorAll("[id]"),
      (el) => el.id
    );
    repository.view.clear(dataIds);
  }
  function areAllRendered(renderedIds) {
    return renderedIds.size > 0 && repository.view.list().every((v) => renderedIds.has(v.id));
  }
  function getUpdatedModels(data) {
    const keys = /* @__PURE__ */ new Set();
    for (const { keys: viewKeys } of data.views ?? []) {
      for (const name in viewKeys) {
        if (viewKeys[name] != null) {
          keys.add(viewKeys[name]);
        }
      }
    }
    return [...data.models ?? [], ...Object.values(repository.model.read(keys))];
  }
  function renderViews(data, renderedIds = /* @__PURE__ */ new Set()) {
    if (areAllRendered(renderedIds)) {
      return;
    }
    const keys = getUpdatedModels(data).map((m) => m.key);
    const modelMap = keys.length > 0 ? repository.model.read(keys) : {};
    const views = repository.view.listByKeys(keys);
    if (keys.length === 0) {
      return;
    }
    for (const v of views) {
      if (v.keys == null || renderedIds.has(v.id)) {
        continue;
      }
      v.writeValues(modelMap);
      const component = repository.components.get(v.type);
      if (component.render.length === 0) {
        continue;
      }
      const ctx2 = getViewContext(v.id, modelMap);
      ctx2.e = "render";
      component.render(ctx2);
    }
  }
  function computeViews(data) {
    if (repository.components.hasCompute === false) {
      return;
    }
    const keys = getUpdatedModels(data).map((m) => m.key);
    const views = repository.view.listByKeys(keys);
    views.forEach((v) => {
      const component = repository.components.get(v.type);
      if (component.compute.length === 0) {
        return;
      }
      const ctx2 = getViewContext(v.id);
      ctx2.e = "compute";
      component.compute(ctx2);
    });
  }
  function addRootAttrs(html, view) {
    const root = splitRoot(html, view.type);
    return root != null ? root.start + view.id + root.end : html;
  }
  function splitRoot(html, type) {
    const match = /<([A-Za-z][^\s/>]*)([^>]*)>/.exec(html);
    if (match == null) {
      return null;
    }
    const [tagHTML, tag, attrs] = match;
    const classMatch = attrs.match(/\bclass\s*=\s*(['"])(.*?)\1/);
    let nextAttrs = attrs;
    let classAttr = ` class="${type}"`;
    if (classMatch) {
      const [full, quote, classes] = classMatch;
      nextAttrs = attrs.replace(full, "");
      classAttr = ` class=${quote}${classes} ${type}${quote}`;
    }
    return {
      start: `${html.slice(0, match.index)}<${tag}${nextAttrs} id="`,
      end: `"${classAttr}>${html.slice(match.index + tagHTML.length)}`
    };
  }
}
const _components = {
  create: create$3
};
const ctx = {
  // blueprint do not delete
  event: { type: "name" },
  view: {},
  // View data
  models: {},
  //models dictionary
  values: {},
  //value 
  source: {}
  // source who initiated the event
};
const _component = {
  template: "<param />",
  render: function() {
  },
  compute: function() {
  },
  init: function() {
  },
  destroy: function() {
  },
  events: {
    user: [],
    document: [],
    windows: [],
    app: []
  }
};
const _components$1 = {
  get: function() {
    return _component;
  },
  hasCompute: false
};
function create$3(components = {}) {
  if (Object.keys(components).length == 0) {
    return _components$1;
  }
  return build(components);
  function build() {
    const repository = {};
    const cache = {};
    for (const component of Object.entries(components)) {
      const segments = component[0].split("/");
      const name = segments[segments.length - 2];
      repository[name] = component[1].default;
    }
    const hasCompute = Object.values(repository).some((c) => c?.compute?.length > 0);
    function get(key) {
      const cached = cache[key];
      if (cached != null) {
        return cached;
      }
      if (repository[key] == null) {
        return _component;
      }
      repository[key].keys = repository[key] ?? {};
      repository[key].type = key;
      const merged = {
        ..._component,
        ...repository[key]
      };
      cache[key] = merged;
      return merged;
    }
    return { get, hasCompute };
  }
}
const _event = { create: create$2 };
function create$2(appContext) {
  const { doc, win, repository, getViewContext } = appContext;
  let documentEventNames = /* @__PURE__ */ new Set();
  let windowEventNames = /* @__PURE__ */ new Set();
  const getComponent = repository.components.get;
  const getView = repository.view.get;
  const listViews = repository.view.list;
  return {
    reset,
    destroy
  };
  function reset() {
    const components = [...new Set(repository.view.listTypes())].map(getComponent);
    const userEventNames = components.flatMap((c) => c?.events?.user ?? []).map((e) => e.type);
    const documentNames = components.flatMap((c) => c?.events?.document ?? []).map((e) => e.type);
    const windowNames = components.flatMap((c) => c?.events?.window ?? []).map((e) => e.type);
    setDocument(/* @__PURE__ */ new Set([...userEventNames, ...documentNames]));
    setWindow(new Set(windowNames));
  }
  function setDocument(names) {
    if (setsEqual(names, documentEventNames)) {
      return;
    }
    documentEventNames.forEach((name) => doc.removeEventListener(name, onDocumentEvent));
    names.forEach((name) => doc.addEventListener(name, onDocumentEvent));
    documentEventNames = names;
  }
  function setWindow(names) {
    if (setsEqual(names, windowEventNames)) {
      return;
    }
    windowEventNames.forEach((name) => win.removeEventListener(name, onWindowEvent));
    names.forEach((name) => win.addEventListener(name, onWindowEvent));
    windowEventNames = names;
  }
  function destroy() {
    setDocument(/* @__PURE__ */ new Set());
    setWindow(/* @__PURE__ */ new Set());
  }
  function onDocumentEvent(e) {
    const id = getId2(e.target);
    if (id != null) {
      const view = getView(id);
      runUserEvent(e, view);
      return;
    }
    var views = listViews().filter((v) => {
      const component = getComponent(v.type);
      return component.events?.document?.some((ev) => ev.type === e.type);
    });
    views.forEach((v) => runDocumentEvent(e, v));
  }
  function runUserEvent(e, view) {
    if (view == null) {
      return;
    }
    const component = getComponent(view.type);
    if (component == null) {
      return;
    }
    const func = component?.events?.user?.find((event2) => event2.type == e.type && (event2.key == null || event2.key == e.target.dataset.key))?.handler;
    if (func == null) {
      return false;
    }
    const ctx2 = getViewContext(view.id);
    ctx2.e = e;
    func(ctx2);
  }
  function runDocumentEvent(e, view) {
    if (view == null) {
      return;
    }
    const component = getComponent(view.type);
    if (component == null) {
      return;
    }
    const func = component?.events?.document.find((event2) => event2.type == e.type)?.handler;
    if (func == null) {
      return false;
    }
    const ctx2 = getViewContext(view.id);
    ctx2.e = e;
    func(ctx2);
  }
  function onWindowEvent(e) {
    var views = listViews().filter((v) => {
      const component = getComponent(v.type);
      return component.events?.window?.some((ev) => ev.type === e.type);
    });
    views.forEach((v) => runWindowEvent(e, v));
  }
  function runWindowEvent(e, view) {
    if (view == null) {
      return;
    }
    const component = getComponent(view.type);
    if (component == null) {
      return;
    }
    const func = component?.events?.window.find((event2) => event2.type == e.type)?.handler;
    if (func == null) {
      return false;
    }
    const ctx2 = getViewContext(view.id);
    ctx2.e = e;
    func(ctx2);
  }
  function getId2(target) {
    let node = target;
    let depth = 10;
    while (!node?.id && depth-- > 0 && node != doc && node != null) {
      node = node?.parentElement;
    }
    return node?.id || void 0;
  }
}
function setsEqual(a, b) {
  if (a.size !== b.size) {
    return false;
  }
  for (const value of a) {
    if (!b.has(value)) {
      return false;
    }
  }
  return true;
}
const _history = { create: create$1 };
function create$1(win, onUrlChange) {
  win ??= window;
  onUrlChange = onUrlChange ??= console.log;
  win.addEventListener("popstate", onPopState);
  function onPopState(event2) {
    onUrlChange(event2.state?.path ?? "/");
  }
  function destroy() {
    win.removeEventListener("popstate", onPopState);
  }
  function get() {
    if (!win || !win.location) return "";
    return `${win.location.pathname}${win.location.search}${win.location.hash}`;
  }
  function set(input, options = {}) {
    if (!win || !win.location || !win.history) return input;
    const url = resolveUrl(input, win.location);
    const state = options.state ?? { path: input };
    const title = options.title ?? "";
    const method = options.replace ? "replaceState" : "pushState";
    win.history[method](state, title, url);
    onUrlChange(input);
    return url;
  }
  function resolveUrl(input, location) {
    const baseUrl = new URL(location.href);
    if (input == null || input === "") return baseUrl.pathname + baseUrl.search + baseUrl.hash;
    if (input.startsWith("#")) {
      baseUrl.hash = input;
      return baseUrl.pathname + baseUrl.search + baseUrl.hash;
    }
    if (input.startsWith("?")) {
      baseUrl.search = input;
      return baseUrl.pathname + baseUrl.search + baseUrl.hash;
    }
    try {
      const next = new URL(input, baseUrl);
      return next.pathname + next.search + next.hash;
    } catch {
      return baseUrl.pathname + baseUrl.search + baseUrl.hash;
    }
  }
  return { set, get, destroy };
}
const _request = { create };
const noRequest = {
  create: () => ({
    send() {
    },
    onUrlChange() {
    }
  })
};
function create(win, source, onLoad, onError) {
  const request2 = (source || noRequest).create(onLoad, onError);
  const { get, set, destroy } = _history.create(win, request2.onUrlChange);
  return {
    send: (params) => request2.send(params),
    // components receive this, so destroy is kept out of it
    history: Object.freeze({ get, set }),
    destroy
  };
}
const on = (type) => (key, func) => {
  const handler = typeof key === "function" ? key : func;
  if (typeof handler !== "function") {
    console?.log(`events.${type}: the handler is not a function, so the event does nothing`, { key, handler });
  }
  return { type, key: func == null ? null : key, handler };
};
const events = {
  // mouse
  click: on("click"),
  dblclick: on("dblclick"),
  contextmenu: on("contextmenu"),
  mousedown: on("mousedown"),
  mouseup: on("mouseup"),
  mousemove: on("mousemove"),
  mouseover: on("mouseover"),
  mouseout: on("mouseout"),
  wheel: on("wheel"),
  // pointer and touch
  pointerdown: on("pointerdown"),
  pointerup: on("pointerup"),
  pointermove: on("pointermove"),
  pointerover: on("pointerover"),
  pointerout: on("pointerout"),
  pointercancel: on("pointercancel"),
  touchstart: on("touchstart"),
  touchmove: on("touchmove"),
  touchend: on("touchend"),
  touchcancel: on("touchcancel"),
  // keyboard
  keydown: on("keydown"),
  keyup: on("keyup"),
  // forms
  input: on("input"),
  beforeinput: on("beforeinput"),
  change: on("change"),
  submit: on("submit"),
  reset: on("reset"),
  select: on("select"),
  focusin: on("focusin"),
  focusout: on("focusout"),
  // clipboard
  copy: on("copy"),
  cut: on("cut"),
  paste: on("paste"),
  // drag and drop
  dragstart: on("dragstart"),
  drag: on("drag"),
  dragenter: on("dragenter"),
  dragover: on("dragover"),
  dragleave: on("dragleave"),
  dragend: on("dragend"),
  drop: on("drop"),
  // animation
  animationstart: on("animationstart"),
  animationiteration: on("animationiteration"),
  animationend: on("animationend"),
  transitionstart: on("transitionstart"),
  transitionend: on("transitionend"),
  // document
  DOMContentLoaded: on("DOMContentLoaded"),
  readystatechange: on("readystatechange"),
  visibilitychange: on("visibilitychange"),
  selectionchange: on("selectionchange"),
  fullscreenchange: on("fullscreenchange"),
  // document and window
  scroll: on("scroll"),
  scrollend: on("scrollend"),
  // window
  load: on("load"),
  beforeunload: on("beforeunload"),
  pageshow: on("pageshow"),
  pagehide: on("pagehide"),
  resize: on("resize"),
  hashchange: on("hashchange"),
  popstate: on("popstate"),
  online: on("online"),
  offline: on("offline"),
  focus: on("focus"),
  blur: on("blur"),
  message: on("message"),
  storage: on("storage"),
  error: on("error"),
  unhandledrejection: on("unhandledrejection"),
  beforeprint: on("beforeprint"),
  afterprint: on("afterprint")
};
Object.freeze(events);
class ViewContext {
  #view;
  #records;
  #send;
  #history;
  #values = null;
  #models = null;
  // records: the view's models by key
  // send: sends a request to the server
  // history: { get, set }
  constructor(view, records, send, history) {
    this.#view = view;
    this.#records = records;
    this.#send = send;
    this.#history = history;
  }
  get view() {
    return this.#view;
  }
  get utility() {
    return api$1;
  }
  get history() {
    return this.#history;
  }
  // sends the view's request. Can be destructured, and called later
  get request() {
    return (models) => {
      this.#send({
        ...this.#view.data?.request,
        models
      });
    };
  }
  get values() {
    if (this.#values == null) {
      this.#values = {};
      for (const key in this.#records) {
        this.#values[key] = api$1.cloneValue(this.#records[key].value);
      }
    }
    return this.#values;
  }
  get models() {
    if (this.#models == null) {
      this.#models = {};
      for (const key in this.#records) {
        const record = this.#records[key];
        this.#models[key] = {
          ...record,
          value: this.values[key],
          dbValue: api$1.cloneValue(record.dbValue)
        };
      }
    }
    return this.#models;
  }
}
class AppContext {
  #repository;
  #request;
  #doc;
  #win;
  #render;
  constructor({ repository, request: request2, doc, win }) {
    this.#repository = repository;
    this.#request = request2;
    this.#doc = doc;
    this.#win = win;
    Object.freeze(this);
  }
  get repository() {
    return this.#repository;
  }
  get request() {
    return this.#request;
  }
  get doc() {
    return this.#doc;
  }
  get win() {
    return this.#win;
  }
  get render() {
    return this.#render;
  }
  // view and render are created from this context, so they are set after it. A frozen
  // object's private fields can still change
  setView(view) {
    this.#repository = Object.freeze({ ...this.#repository, view });
  }
  setRender(render) {
    this.#render = render;
  }
  // returns the function a view updates its models with. This and getViewContext are arrow
  // functions, so they can be destructured
  updateFn = () => (values, renderAfterUpdate = true) => {
    const models = Object.entries(values).map(([key, value]) => this.#repository.model.write(key, value));
    if (!renderAfterUpdate) {
      return;
    }
    this.#render.renderViews({ models });
    this.#render.computeViews({ models });
  };
  // there is one per app: view.observer uses it to tell the apps' subscriptions apart
  // changed: when given, the context has only the view's models that are in it
  getViewContext = (viewId, changed) => {
    const view = this.#repository.view.get(viewId);
    const records = this.#repository.model.read(Object.values(view.keys));
    return new ViewContext(
      view,
      changed == null ? records : pick(records, changed),
      this.#request.send,
      this.#request.history
    );
  };
}
function pick(records, changed) {
  return Object.fromEntries(
    Object.entries(records).filter(([key]) => key in changed)
  );
}
class BeelineJs {
  static events = events;
  #model;
  #view;
  #render;
  #event;
  #request;
  constructor(boot) {
    const win = boot?.win ?? window;
    const doc = win.document;
    this.#request = _request.create(win, boot?.request, this.load, error);
    const components = _components.create(boot?.components ?? {});
    this.#model = _model.create();
    const appContext = new AppContext({
      repository: { model: this.#model, components },
      request: this.#request,
      doc,
      win
    });
    this.#view = _view.create(appContext);
    appContext.setView(this.#view);
    this.#render = _render.create(appContext);
    appContext.setRender(this.#render);
    this.#event = _event.create(appContext);
    this._ = { model: this.#model, view: this.#view };
    doc.body.removeAttribute("hidden");
    Object.freeze(this);
  }
  // load and destroy are arrow functions, so they can be passed as callbacks
  load = (data) => {
    const { models = [] } = data;
    models.forEach((m) => this.#model.store(m.key, m.value));
    const renderedIds = this.#view.insert(data.views);
    this.#render.clearViews(data, renderedIds);
    this.#render.renderViews(data, renderedIds);
    this.#render.computeViews(data);
    this.#event.reset();
  };
  destroy = () => {
    this.#event.destroy();
    this.#request.destroy();
    this.#view.destroy();
    this.#model.destroy();
  };
}
function error(e) {
  console.log(e);
}
export {
  BeelineJs as default,
  events
};
