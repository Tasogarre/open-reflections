// The guide and reset share a website in Umami with the newsletter.
(() => {
  if (location.origin !== 'https://reflections.marcusbearden.com') return;
  const pages = new Map([['/', '/'], ['/index.html', '/'], ['/reset/', '/reset/'], ['/reset/index.html', '/reset/']]);
  const page = pages.get(location.pathname);
  if (!page) return;

  // Only pass along complete, unambiguous campaign labels from our own links.
  const query = new URLSearchParams(location.search);
  const tags = [
    new URLSearchParams('utm_source=linkedin&utm_medium=social&utm_campaign=open-reflections-2026'),
    new URLSearchParams('utm_source=x&utm_medium=social&utm_campaign=open-reflections-x-2026'),
    new URLSearchParams('utm_campaign=friends'),
  ].find(candidate => ['utm_campaign', 'utm_source', 'utm_medium'].every(key =>
    query.getAll(key).length <= 1 && query.get(key) === candidate.get(key)
  ));

  // Keep placement and campaign attribution independent of the analytics script.
  if (tags) {
    for (const link of document.querySelectorAll('a[href]')) {
      if (link.getAttribute('href').startsWith('#')) continue;
      const url = new URL(link.href);
      if (url.origin === location.origin && pages.has(url.pathname)) {
        url.pathname = pages.get(url.pathname);
      } else if (url.origin !== 'https://www.marcusbearden.com' || url.pathname !== '/newsletter/' ||
                 !['open-reflections-guide', 'open-reflections-reset'].includes(url.searchParams.get('via'))) {
        continue;
      }
      for (const [name, value] of tags) url.searchParams.set(name, value);
      link.href = url.href;
    }
  }

  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;

  // Use the same clean page address for views and events. Never include a
  // reader's fragment, arbitrary query values or the path they arrived from.
  const url = tags ? page + '?' + tags : page;
  // Unknown hosts can contain personal subdomains. Keep only public sources.
  const sources = new Set([
    'linkedin.com', 'www.linkedin.com', 'lnkd.in', 'github.com', 'www.marcusbearden.com',
    'www.google.com', 'www.google.co.uk', 'www.bing.com', 'duckduckgo.com',
    'www.reddit.com', 't.co', 'x.com', 'www.facebook.com', 'l.instagram.com',
  ]);
  let referrer = '';
  if (document.referrer) {
    try {
      const from = new URL(document.referrer);
      if (['http:', 'https:'].includes(from.protocol) && sources.has(from.hostname)) {
        referrer = from.protocol + '//' + from.hostname + '/';
      }
    } catch { /* A malformed referrer is equivalent to no referrer. */ }
  }

  const pending = [];
  function send(event) {
    if (!window.umami) {
      if (pending.length < 20) pending.push(event);
      return;
    }
    window.umami.track(({ website, hostname, title, screen, language }) => ({
      website, hostname, title, screen, language, url, referrer, ...event,
    }));
  }

  // Read the published guide and collection, including when the map shows
  // a copy of the entry. No user-entered text or destination URL is sent.
  function guideInfo(entry) {
    return {
      guide: entry.parentElement.querySelector('.open').getAttribute('aria-label').replace(/^Open /, ''),
      author: entry.querySelector('.author b').textContent,
      collection: entry.closest('[data-collection]').id,
      group: entry.closest('.more') ? 'more' : 'primary',
    };
  }

  function placement(link) {
    const area = link.closest('nav, header, aside, footer, .newsletter, #reading, .explanation');
    if (!area) return 'article';
    if (area.id === 'reading') return 'map';
    if (area.matches('.explanation')) return 'details';
    if (area.matches('.newsletter')) return 'newsletter';
    return area.localName;
  }

  function click(event) {
    const target = event.target.closest('a, button, summary');
    if (!target) return;
    const link = target.matches('a');
    if (event.type === 'auxclick' && (!link || event.button !== 1)) return;

    if (target.dataset.link) {
      send({ name: 'Link clicked', data: { link: target.dataset.link, from: placement(target) } });
      return;
    }

    const map = target.closest('#reading, #points');
    if (link || map) {
      const entry = map
        ? document.getElementById(target.dataset.id || document.querySelector('#points [aria-pressed="true"]')?.dataset.id)
        : target.closest('.entry')?.querySelector('details[data-point]');
      if (!entry) return;
      const data = { ...guideInfo(entry), view: map ? 'map' : 'list' };
      if (link) data.from = map ? 'map' : target.closest('.explanation') ? 'details' : 'row';
      send({ name: link ? 'Guide link clicked' : 'Guide selected', data });
    } else if (target.matches('summary')) {
      const entry = target.parentElement;
      if (entry.open) return;
      if (entry.dataset.point) {
        send({ name: 'Guide selected', data: { ...guideInfo(entry), view: 'list' } });
      } else if (entry.dataset.topic) {
        send({ name: 'More guides opened', data: { topic: entry.dataset.topic } });
      }
    } else if (target.getAttribute('aria-pressed') === 'false') {
      const { when, with: who, view, set } = target.dataset;
      if (when || who) {
        // Report the collection the reader lands on, so earlier figures still compare.
        const pressed = name => document.querySelector('button[data-' + name + '][aria-pressed="true"]').dataset[name];
        const next = document.querySelector('[data-collection][data-when="' + (when || pressed('when')) +
          '"][data-with="' + (who || pressed('with')) + '"]');
        send({ name: 'Collection changed', data: { collection: next.id } });
      }
      if (view) send({ name: 'View changed', data: { view } });
      if (set) send({ name: 'Map group changed', data: { group: set } });
    }
  }

  // Capture before the compass switches buttons. A default selection or
  // opening a linked section programmatically isn't a reader's click.
  document.addEventListener('click', click, true);
  document.addEventListener('auxclick', click, true);
  const tracker = document.createElement('script');
  tracker.src = 'https://cloud.umami.is/script.js';
  tracker.referrerPolicy = 'no-referrer';
  tracker.dataset.websiteId = 'a9128490-8be6-46ac-8ce4-26d520e5c1a4';
  tracker.dataset.autoTrack = 'false';
  tracker.dataset.doNotTrack = 'true';
  tracker.onload = () => {
    if (!window.umami) return;
    send({});
    for (const event of pending) send(event);
    pending.length = 0;
  };
  document.head.appendChild(tracker);
})();
