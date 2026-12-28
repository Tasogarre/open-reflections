// Clicks through a local copy of site/ in a headless browser. Nothing leaves
// 127.0.0.1. Needs Node 22 or later and Chrome, Chromium or Brave. Set
// CHROME_PATH for another location, or BROWSER_WS to use a browser that is
// already running with remote debugging.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../site/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain',
};
const binary = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(path => path && existsSync(path));
const available = Boolean(process.env.BROWSER_WS || binary);
const opts = { skip: available ? false : 'No browser found. Set CHROME_PATH or BROWSER_WS.' };
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

// Serve site/ as it is. `replace` can stand in for a single file.
function serve(replace) {
  return new Promise(resolve => {
    let origin;
    const server = createServer(async (request, response) => {
      let path = decodeURIComponent(new URL(request.url, 'http://local').pathname);
      if (path.endsWith('/')) path += 'index.html';
      const file = normalize(join(root, path));
      try {
        if (!file.startsWith(root)) throw new Error('Outside site/');
        const body = await replace?.(path, origin) ?? await readFile(file);
        response.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
        response.end(body);
      } catch {
        response.writeHead(404);
        response.end();
      }
    });
    server.listen(0, '127.0.0.1', () => {
      origin = 'http://127.0.0.1:' + server.address().port;
      resolve({ server, origin });
    });
  });
}

async function launch() {
  if (process.env.BROWSER_WS) return { ws: process.env.BROWSER_WS, close: async () => {} };
  const profile = await mkdtemp(join(tmpdir(), 'open-reflections-'));
  const child = spawn(binary, [
    '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const exited = new Promise(resolve => child.once('exit', resolve));
  const ws = await new Promise((resolve, reject) => {
    let text = '';
    const timer = setTimeout(() => reject(new Error('The browser did not start')), 20000);
    child.stderr.on('data', chunk => {
      text += chunk;
      const found = text.match(/DevTools listening on (ws:\/\/\S+)/);
      if (found) { clearTimeout(timer); resolve(found[1]); }
    });
    exited.then(() => reject(new Error('The browser closed before it was ready')));
  });
  return { ws, close: async () => { child.kill(); await exited; await rm(profile, { recursive: true, force: true }); } };
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    const waiting = new Map();
    const listeners = new Set();
    let id = 0;
    socket.onerror = () => reject(new Error('Could not reach the browser'));
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (!message.id) { for (const listener of listeners) listener(message); return; }
      const reply = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) reply.reject(new Error(message.error.message)); else reply.resolve(message.result);
    };
    socket.onopen = () => resolve({
      send: (method, params = {}, sessionId) => new Promise((resolve, reject) => {
        waiting.set(++id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params, sessionId }));
      }),
      once: name => new Promise(resolve => {
        const listener = message => {
          if (message.method !== name) return;
          listeners.delete(listener);
          resolve(message.params);
        };
        listeners.add(listener);
      }),
      close: () => socket.close(),
    });
  });
}

let browser, cdp, session, targetId, site, tagged;
const send = (method, params) => cdp.send(method, params, session);

// Run a function inside the page and return what it returns.
async function run(fn, ...args) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', {
    expression: `(${fn})(...${JSON.stringify(args)})`, returnByValue: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
}

async function load(url) {
  for (const next of ['about:blank', url]) {
    const loaded = cdp.once('Page.loadEventFired');
    await send('Page.navigate', { url: next });
    await Promise.race([loaded, pause(5000)]);
  }
  await pause(150);
}

const size = (width, height) => send('Emulation.setDeviceMetricsOverride', {
  width, height, deviceScaleFactor: 1, mobile: width < 500,
});

// A real pointer click in the middle of the element.
async function tap(selector, index = 0) {
  const point = await run((selector, index) => {
    const element = document.querySelectorAll(selector)[index];
    if (!element) return null;
    element.scrollIntoView({ block: 'center' });
    const box = element.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  }, selector, index);
  assert.ok(point, 'Nothing to click for ' + selector);
  const [x, y] = point;
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
  await pause(200);
}

async function key(name) {
  const base = { key: name, code: name, windowsVirtualKeyCode: { Tab: 9, Enter: 13 }[name] };
  const down = name === 'Enter' ? { type: 'keyDown', text: '\r' } : { type: 'rawKeyDown' };
  await send('Input.dispatchKeyEvent', { ...base, ...down });
  await send('Input.dispatchKeyEvent', { ...base, type: 'keyUp' });
  await pause(150);
}

const state = () => run(() => ({
  shown: [...document.querySelectorAll('[data-collection]')].filter(section => !section.hidden).map(section => section.id).join(),
  pressed: [...document.querySelectorAll('.toolbar button[aria-pressed=true]')].map(button => button.textContent.trim()).join('|'),
  map: !document.getElementById('map').hidden,
  layout: !document.getElementById('layout').hidden,
  points: [...document.querySelectorAll('#points button')].map(button => button.dataset.id),
  heading: document.querySelector('#reading h3')?.textContent || '',
  link: document.querySelector('#reading .cta')?.href || '',
  hash: location.hash,
  open: [...document.querySelectorAll('details[data-point][open]')].map(entry => entry.id),
  more: document.querySelectorAll('details.more[open]').length,
  overflow: document.documentElement.scrollWidth - innerWidth,
}));

// What the list says about one guide, or about a group of them.
const guide = id => run(id => {
  const entry = document.getElementById(id);
  return {
    title: entry.querySelector('.choice').textContent,
    link: entry.parentElement.querySelector('.open').href,
    label: entry.parentElement.querySelector('.open').getAttribute('aria-label').replace(/^Open /, ''),
    author: entry.querySelector('.author b').textContent,
    section: entry.closest('[data-collection]').id,
    more: Boolean(entry.closest('.more')),
  };
}, id);
const guides = (section, more) => run((section, more) =>
  [...document.querySelectorAll('#' + section + ' details[data-point]')]
    .filter(entry => more === null || Boolean(entry.closest('.more')) === more).map(entry => entry.id), section, more);

// Every name on the map shows its own guide, and no two names collide.
async function walk(section, more = null) {
  const expected = await guides(section, more);
  const { points } = await state();
  assert.deepEqual(points, expected, section + ' map lists the same guides as the list');
  for (const [index, id] of points.entries()) {
    await tap('#points button', index);
    const [shown, wanted] = [await state(), await guide(id)];
    assert.equal(shown.heading, wanted.title, id + ' shows its own title');
    assert.equal(shown.link, wanted.link, id + ' links to its own source');
  }
  const layout = await run(() => {
    const names = [...document.querySelectorAll('#points button')].map(button => [button.dataset.id, button.getBoundingClientRect()]);
    const plot = document.querySelector('.plot').getBoundingClientRect();
    const overlapping = [];
    for (const [i, [first, a]] of names.entries()) {
      for (const [second, b] of names.slice(i + 1)) {
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) overlapping.push(first + ' and ' + second);
      }
    }
    const outside = names.filter(([, box]) => box.left < plot.left || box.right > plot.right || box.top < plot.top || box.bottom > plot.bottom).map(([id]) => id);
    return { overlapping, outside };
  });
  assert.deepEqual(layout, { overlapping: [], outside: [] }, section + ' map names overlap or leave the plot');
  return points;
}

async function maps() {
  await tap('button[data-view=map]');
  const primary = await walk('annual', false);
  await tap('button[data-set=more]');
  await walk('annual', true);
  await tap('button[data-view=list]');
  let now = await state();
  assert.equal(now.map, false);
  assert.equal(now.more, await run(() => document.querySelectorAll('#annual details.more').length), 'List opens every More group after More guides');
  await tap('button[data-view=map]');
  await tap('button[data-set=primary]');
  await tap('button[data-with=two]');
  await walk('couples');
  await tap('button[data-when=quarter]');
  now = await state();
  assert.equal(now.shown, 'quarterly-couples');
  assert.equal(now.map, false, 'a collection with no guides has no map');
  await tap('button[data-with=me]');
  await walk('quarterly');
  await tap('button[data-when=year]');
  assert.equal((await state()).heading, (await guide(primary.at(-1))).title, 'the annual map remembers the last guide chosen');
}

before(async () => {
  if (!available) return;
  site = await serve();
  // The analytics script only runs on the live address. This copy swaps in the
  // local address and a stand-in tracker so we can read what it would send.
  tagged = await serve(async (path, origin) => {
    if (path === '/umami-stub.js') {
      return "window.sent=[];window.umami={track:fn=>window.sent.push(fn({website:'w',hostname:'h',title:'t',screen:'s',language:'l'}))};";
    }
    if (path !== '/campaign.js') return;
    const source = await readFile(join(root, 'campaign.js'), 'utf8');
    const local = source.replace("'https://reflections.marcusbearden.com'", "'" + origin + "'")
      .replace('https://cloud.umami.is/script.js', '/umami-stub.js');
    assert.ok(local.includes(origin) && local.includes('/umami-stub.js'), 'campaign.js no longer matches this test');
    return local;
  });
  browser = await launch();
  cdp = await connect(browser.ws);
  ({ targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' }));
  ({ sessionId: session } = await cdp.send('Target.attachToTarget', { targetId, flatten: true }));
  await send('Page.enable');
});

after(async () => {
  if (!available) return;
  await cdp?.send('Target.closeTarget', { targetId }).catch(() => {});
  cdp?.close();
  await browser?.close();
  for (const local of [site, tagged]) {
    local?.server.closeAllConnections();
    local?.server.close();
  }
});

test('When and With show one collection at a time', opts, async () => {
  await size(1280, 900);
  await load(site.origin + '/');
  let now = await state();
  assert.equal(now.shown, 'annual');
  assert.equal(now.pressed, 'Year|Just me|List');
  await tap('.hero .cta');
  assert.equal((await state()).hash, '#annual');
  await tap('.hero-pair');
  now = await state();
  assert.equal(now.shown, 'couples');
  assert.equal(now.pressed, 'Year|Together|List');
  await tap('button[data-when=quarter]');
  now = await state();
  assert.equal(now.shown, 'quarterly-couples');
  assert.equal(now.layout, false, 'no List or Map switch when there are no guides');
  await tap("#quarterly-couples a[href='#couples']");
  now = await state();
  assert.equal(now.shown, 'couples');
  assert.equal(now.pressed, 'Year|Together|List');
  await tap('button[data-with=me]');
  assert.equal((await state()).shown, 'annual');
  await tap('button[data-when=quarter]');
  assert.equal((await state()).shown, 'quarterly');
});

test('rows open, close and follow links to other guides', opts, async () => {
  await size(1280, 900);
  await load(site.origin + '/');
  const [first] = await guides('annual', false);
  await tap('#' + first + ' > summary');
  assert.ok((await state()).open.includes(first));
  const target = await run(id => document.querySelector('#' + id + ' .explanation a[href^="#"]')?.hash.slice(1), first);
  if (target) {
    await tap('#' + first + ' .explanation a[href^="#"]');
    const now = await state();
    assert.equal(now.hash, '#' + target);
    assert.ok(now.open.includes(target), 'a link to another guide opens it');
  }
  await tap('#' + first + ' > summary');
  assert.ok(!(await state()).open.includes(first));
  const quick = await run(() => document.querySelector('.quick-start a').hash.slice(1));
  await tap('.quick-start a');
  assert.ok((await state()).open.includes(quick));
  await tap('#annual details.more > summary');
  assert.equal((await state()).more, 1);
  const missing = await run(() => [...document.querySelectorAll('a[href^="#"]')].filter(link => !document.getElementById(link.hash.slice(1))).map(link => link.hash));
  assert.deepEqual(missing, [], 'every in-page link has somewhere to go');
});

test('every name on the map opens its own guide', opts, async () => {
  await size(1280, 900);
  await load(site.origin + '/');
  await maps();
});

test('links to a guide, the map and Back all land in the right place', opts, async () => {
  await size(1280, 900);
  await load(site.origin + '/');
  const ids = await run(() => [...document.querySelectorAll('details[data-point]')].map(entry => entry.id));
  for (const id of ids) {
    await run(id => { location.hash = '#' + id; }, id);
    await pause(120);
    const [now, wanted] = [await state(), await guide(id)];
    assert.equal(now.shown, wanted.section, '#' + id + ' shows its collection');
    assert.ok(now.open.includes(id), '#' + id + ' opens');
    assert.equal(await run(id => Boolean(document.getElementById(id).closest('.more:not([open])')), id), false, '#' + id + ' is not left inside a closed More group');
  }
  const [hidden] = await guides('annual', true);
  await load(site.origin + '/#' + hidden);
  assert.ok((await state()).open.includes(hidden), 'a fresh visit to a guide under More opens it');
  await load(site.origin + '/#map');
  assert.equal((await state()).map, true);
  const [annual] = await guides('annual', false);
  const [couple] = await guides('couples', null);
  await load(site.origin + '/#' + annual);
  await run(id => { location.hash = '#' + id; }, couple);
  await pause(250);
  assert.equal((await state()).shown, 'couples');
  await run(() => history.back());
  await pause(400);
  const now = await state();
  assert.equal(now.hash, '#' + annual);
  assert.equal(now.shown, 'annual');
  await load(site.origin + '/reset/index.html');
  await tap("nav a[data-link='Find a guide']");
  await pause(500);
  assert.equal(await run(() => location.pathname + location.hash), '/index.html#compass');
});

test('the switches work from the keyboard', opts, async () => {
  await size(1280, 900);
  await load(site.origin + '/');
  await run(() => document.querySelector('button[data-when=year]').focus());
  await key('Tab');
  assert.equal(await run(() => document.activeElement.textContent), 'Quarter');
  assert.notEqual(await run(() => getComputedStyle(document.activeElement).outlineStyle), 'none', 'keyboard focus is visible');
  await key('Enter');
  assert.equal((await state()).shown, 'quarterly');
  await key('Tab');
  await key('Tab');
  assert.equal(await run(() => document.activeElement.textContent), 'Together');
  await key('Enter');
  assert.equal((await state()).shown, 'quarterly-couples');
  await key('Tab');
  assert.ok(await run(() => Boolean(document.activeElement.closest('#quarterly-couples'))), 'Tab skips the hidden List and Map switch');
});

test('a phone-width window fits and its map still works', opts, async () => {
  await size(390, 844);
  await load(site.origin + '/');
  assert.equal((await state()).overflow, 0, 'no sideways scroll on arrival');
  const heights = await run(() => [...document.querySelectorAll('.pick button, #layout button')].map(button => Math.round(button.getBoundingClientRect().height)));
  assert.ok(Math.min(...heights) >= 40, 'controls are at least 40px tall: ' + heights);
  await maps();
  for (const control of ['button[data-view=list]', 'button[data-with=two]', 'button[data-when=quarter]', 'button[data-with=me]']) {
    await tap(control);
    assert.equal((await state()).overflow, 0, 'no sideways scroll after ' + control);
  }
});

test('analytics events name the choice and never an address', opts, async () => {
  await size(1280, 900);
  await load(tagged.origin + '/');
  await run(() => document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && link.host !== location.host) event.preventDefault();
  }));
  assert.deepEqual(await run(() => window.sent.map(event => event.name || 'view')), ['view'], 'one page view on arrival');
  for (const control of ['with=two', 'when=quarter', 'with=me', 'when=year', 'when=year']) await tap('button[data-' + control + ']');
  await tap('button[data-view=map]');
  const onMap = (await state()).points.at(-1);
  await tap('#points button', (await state()).points.length - 1);
  await tap('#reading .cta');
  await tap('button[data-set=more]');
  await tap('button[data-view=list]');
  const [inList] = await guides('annual', false);
  await tap('#' + inList + ' > summary');
  await tap('#' + inList + ' .explanation > a');
  await tap('#' + inList + ' + .open');
  const sent = await run(() => window.sent);
  const named = name => sent.filter(event => event.name === name).map(event => event.data);
  assert.deepEqual(named('Collection changed').map(data => data.collection), ['couples', 'quarterly-couples', 'quarterly', 'annual']);
  assert.deepEqual(named('View changed').map(data => data.view), ['map', 'list']);
  assert.deepEqual(named('Map group changed').map(data => data.group), ['more']);
  const [mapGuide, listGuide] = [await guide(onMap), await guide(inList)];
  assert.deepEqual(named('Guide selected').map(data => [data.guide, data.author, data.view]),
    [[mapGuide.label, mapGuide.author, 'map'], [listGuide.label, listGuide.author, 'list']]);
  assert.deepEqual(named('Guide link clicked').map(data => [data.guide, data.from]),
    [[mapGuide.label, 'map'], [listGuide.label, 'details'], [listGuide.label, 'row']]);
  assert.ok(sent.every(event => event.url === '/'), 'events use the clean page address');
  assert.doesNotMatch(JSON.stringify(sent.map(event => event.data || {})), /https?:|lnkd|www\./, 'no event carries a web address');
});

test('the guide reads in full without JavaScript', opts, async () => {
  await size(1280, 900);
  await send('Emulation.setScriptExecutionDisabled', { value: true });
  try {
    await load(site.origin + '/');
    const page = await run(() => ({
      toolbar: document.querySelector('.toolbar').hidden,
      sections: [...document.querySelectorAll('[data-collection]')].map(section => section.offsetParent !== null),
      headings: [...document.querySelectorAll('[data-collection] > h3')].map(heading => heading.offsetParent !== null),
    }));
    assert.equal(page.toolbar, true);
    assert.ok(page.sections.every(Boolean) && page.headings.every(Boolean), 'every collection and its heading is visible');
  } finally {
    await send('Emulation.setScriptExecutionDisabled', { value: false });
  }
});
