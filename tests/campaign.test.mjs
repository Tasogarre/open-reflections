import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const base = 'https://reflections.marcusbearden.com/';
const tags = 'utm_source=linkedin&utm_medium=social&utm_campaign=open-reflections-2026';
const read = file => readFileSync(new URL('../site/' + file, import.meta.url), 'utf8');
const script = read('campaign.js');

function visit(href, navigator = {}) {
  const location = new URL(href);
  const html = read(location.pathname === '/reset/' ? 'reset/index.html' : 'index.html');
  assert.match(html, /<script defer src="(?:\.\.\/)?campaign\.js"><\/script>/);
  const links = [...html.matchAll(/<a\s[^>]*href="([^"]+)"/g)].map(([, raw]) => ({
    href: new URL(raw, href).href, getAttribute: () => raw,
  }));
  const views = [];
  const window = { umami: { track: fn => views.push(fn({ url: href, referrer: 'https://example.org/private' })) } };
  const document = {
    querySelectorAll: () => links,
    createElement: () => ({ dataset: {} }),
    head: { appendChild(tracker) {
      assert.equal(tracker.dataset.autoTrack, 'false');
      tracker.onload();
    } },
  };
  runInNewContext(script, { location, document, window, navigator, URL, URLSearchParams });
  return { links, views, newsletter: links.find(link => link.href.includes('?via=')).href };
}

test('only launch tags follow the guide, reset and return link, preserving the anchor', () => {
  const guide = visit(base + '?' + tags + '&extra=private#annual');
  assert.equal(guide.views.length, 1);
  assert.equal(guide.views[0].url, '/?' + tags);
  assert.equal(guide.views[0].referrer, '');
  assert.equal(guide.newsletter, 'https://www.marcusbearden.com/newsletter/?via=open-reflections-guide&' + tags);
  const resets = guide.links.filter(link => link.getAttribute('href') === 'reset/index.html');
  assert.ok(resets.length);
  for (const link of resets) assert.equal(link.href, base + 'reset/?' + tags);
  const reset = visit(resets[0].href);
  assert.equal(reset.views[0].url, '/reset/?' + tags);
  assert.equal(reset.newsletter, 'https://www.marcusbearden.com/newsletter/?via=open-reflections-reset&' + tags);
  assert.ok(reset.links.some(link => link.href === base + '?' + tags + '#compass'));
  for (const link of [...guide.links, ...reset.links]) {
    if (link.getAttribute('href').startsWith('https://') && !link.href.includes('?via=')) {
      assert.equal(link.href, new URL(link.getAttribute('href')).href);
    }
  }
});

test('unrelated, incomplete, ambiguous and local visits stay untagged', () => {
  for (const url of [base, base + '?utm_source=linkedin', base + '?' + tags.replace('linkedin', 'other'),
    base + '?' + tags + '&utm_source=linkedin', 'https://example.org/?' + tags]) {
    const page = visit(url);
    assert.equal(page.views.length, 0);
    assert.equal(page.newsletter, 'https://www.marcusbearden.com/newsletter/?via=open-reflections-guide');
    assert.ok(!page.links.some(link => link.href.includes('reset/?')));
  }
});

test('the links still work with analytics disabled', () => {
  const page = visit(base + '?' + tags, { doNotTrack: '1' });
  assert.equal(page.views.length, 0);
  assert.ok(page.newsletter.endsWith(tags));
});
