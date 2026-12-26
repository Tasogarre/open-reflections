import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const base = 'https://reflections.marcusbearden.com/';
const tags = 'utm_source=linkedin&utm_medium=social&utm_campaign=open-reflections-2026';
const read = file => readFileSync(new URL('../site/' + file, import.meta.url), 'utf8');
const script = read('campaign.js');

function visit(href, navigator = {}, referrer = '') {
  const location = new URL(href);
  const html = read(location.pathname === '/reset/' ? 'reset/index.html' : 'index.html');
  assert.match(html, /<script defer src="(?:\.\.\/)?campaign\.js"><\/script>/);
  const links = [...html.matchAll(/<a\s[^>]*href="([^"]+)"/g)].map(([, raw]) => ({
    href: new URL(raw, href).href, getAttribute: () => raw,
  }));
  const views = [];
  const window = { umami: { track: fn => views.push(fn({ url: href, referrer: 'https://example.org/private' })) } };
  const handlers = {};
  const document = {
    referrer,
    addEventListener: (type, handler) => { handlers[type] = handler; },
    querySelectorAll: () => links,
    createElement: () => ({ dataset: {} }),
    head: { appendChild(tracker) {
      assert.equal(tracker.dataset.autoTrack, 'false');
      tracker.onload();
    } },
  };
  runInNewContext(script, { location, document, window, navigator, URL, URLSearchParams });
  function click(target, type = 'click', button = 0) {
    handlers[type]?.({ target: { closest: () => target }, type, button });
  }
  return { document, links, views, handlers, click, newsletter: links.find(link => link.href.includes('?via=')).href };
}

for (const campaign of [tags, 'utm_source=x&utm_medium=social&utm_campaign=open-reflections-x-2026', 'utm_campaign=friends']) {
  test(`${campaign} follows the guide, reset and return link, preserving the anchor`, () => {
    const guide = visit(base + '?' + campaign + '&extra=private#annual');
    assert.equal(guide.views.length, 1);
    assert.equal(guide.views[0].url, '/?' + campaign);
    assert.equal(guide.views[0].referrer, '');
    assert.equal(guide.newsletter, 'https://www.marcusbearden.com/newsletter/?via=open-reflections-guide&' + campaign);
    const resets = guide.links.filter(link => link.getAttribute('href') === 'reset/index.html');
    assert.ok(resets.length);
    for (const link of resets) assert.equal(link.href, base + 'reset/?' + campaign);
    const reset = visit(resets[0].href);
    assert.equal(reset.views[0].url, '/reset/?' + campaign);
    assert.equal(reset.newsletter, 'https://www.marcusbearden.com/newsletter/?via=open-reflections-reset&' + campaign);
    assert.ok(reset.links.some(link => link.href === base + '?' + campaign + '#compass'));
    for (const link of [...guide.links, ...reset.links]) {
      if (link.getAttribute('href').startsWith('https://') && !link.href.includes('?via=')) {
        assert.equal(link.href, new URL(link.getAttribute('href')).href);
      }
    }
  });
}

test('unrelated, incomplete, ambiguous and local visits stay untagged', () => {
  for (const url of [base, base + '?utm_source=linkedin', base + '?' + tags.replace('linkedin', 'other'),
    base + '?' + tags + '&utm_source=linkedin', base + '?utm_campaign=friends&utm_source=linkedin',
    base + '?utm_campaign=friends&utm_campaign=friends', base + '?utm_campaign=someone', 'https://example.org/?' + tags]) {
    const page = visit(url);
    if (url.startsWith(base)) {
      assert.deepEqual(page.views.map(view => view.url), ['/']);
    } else {
      assert.equal(page.views.length, 0);
      assert.deepEqual(page.handlers, {});
    }
    assert.equal(page.newsletter, 'https://www.marcusbearden.com/newsletter/?via=open-reflections-guide');
    assert.ok(!page.links.some(link => link.href.includes('reset/?')));
  }
});

test('privacy signals disable tracking without breaking newsletter attribution', () => {
  for (const prefs of [{ doNotTrack: '1' }, { globalPrivacyControl: true }]) {
    const page = visit(base + '?' + tags, prefs);
    assert.equal(page.views.length, 0);
    assert.deepEqual(page.handlers, {});
    assert.ok(page.newsletter.endsWith(tags));
  }
});

test('one clean view and one event per link activation, including middle clicks', () => {
  const page = visit(base + 'reset/?secret=private#private', {}, 'https://www.linkedin.com/private?who=private');
  const link = {
    matches: selector => selector === 'a', dataset: { link: 'Newsletter' },
    closest: () => null, href: 'https://example.org/private',
  };
  page.click(link);
  page.click(link, 'auxclick', 1);
  page.click(link, 'auxclick', 2);
  assert.deepEqual(page.views.map(v => v.name), [undefined, 'Link clicked', 'Link clicked']);
  assert.equal(page.views[1].data.link, 'Newsletter');
  for (const v of page.views) {
    assert.equal(v.url, '/reset/');
    assert.equal(v.referrer, 'https://www.linkedin.com/');
    assert.ok(!JSON.stringify(v).includes('private'));
  }
});

test('unknown referral domains and lookalike subdomains stay private', () => {
  for (const referrer of ['https://personal.example.org/', 'https://private.linkedin.com/', 'https://github.com.example.org/']) {
    assert.equal(visit(base, {}, referrer).views[0].referrer, '');
  }
});

test('only explicit changes and openings count as reader choices', () => {
  const page = visit(base + '?' + tags + '&private=1#clear');
  const button = {
    matches: () => false, closest: () => null, dataset: { view: 'map' },
    getAttribute: () => 'false',
  };
  page.click(button);
  page.click({ ...button, getAttribute: () => 'true' });
  const entry = {
    dataset: { point: '22,66' }, open: false,
    querySelector: () => ({ textContent: 'James Clear' }),
    parentElement: { querySelector: () => ({ getAttribute: () => 'Open Annual Reviews by James Clear' }) },
    closest: selector => selector === '.more' ? null : { id: 'annual' },
  };
  const summary = {
    matches: selector => selector === 'summary', closest: () => null, dataset: {}, parentElement: entry,
  };
  page.click(summary);
  entry.open = true;
  page.click(summary);
  page.click({
    matches: selector => selector === 'a', dataset: {},
    closest: selector => selector === '.entry' ? { querySelector: () => entry } : null,
  });
  assert.deepEqual(page.views.map(v => v.name), [undefined, 'View changed', 'Guide selected', 'Guide link clicked']);
  assert.equal(page.views[1].data.view, 'map');
  assert.equal(page.views[2].data.guide, 'Annual Reviews by James Clear');
  assert.equal(page.views[2].data.author, 'James Clear');
  assert.equal(page.views[3].data.from, 'row');
  assert.ok(page.views.every(v => v.url === '/?' + tags));
});

test('the map separates a guide choice from the link to the selected resource', () => {
  const page = visit(base);
  const entries = {
    abdaal: ['Annual questions by Ali Abdaal', 'annual'],
    priorities: ['Ali Abdaal’s Quarterly reflection', 'quarterly'],
  };
  let selected = 'abdaal';
  page.document.querySelector = () => ({ dataset: { id: selected } });
  page.document.getElementById = id => ({
    querySelector: () => ({ textContent: 'Ali Abdaal' }),
    parentElement: { querySelector: () => ({ getAttribute: () => 'Open ' + entries[id][0] }) },
    closest: selector => selector === '.more' ? null : { id: entries[id][1] },
  });
  const cta = { matches: selector => selector === 'a', closest: () => true, dataset: {} };
  page.click(cta);
  selected = 'priorities';
  page.click({ matches: () => false, closest: () => true, dataset: { id: selected } });
  page.click(cta);
  assert.deepEqual(page.views.map(v => v.name), [undefined, 'Guide link clicked', 'Guide selected', 'Guide link clicked']);
  assert.equal(page.views[1].data.guide, entries.abdaal[0]);
  assert.equal(page.views[3].data.guide, entries.priorities[0]);
  assert.equal(page.views[3].data.collection, 'quarterly');
  assert.equal(page.views[3].data.from, 'map');
});
