// Carry only the launch tags, and only along this visit's guide and newsletter links.
(() => {
  if (location.origin !== 'https://reflections.marcusbearden.com') return;
  const tags = new URLSearchParams('utm_source=linkedin&utm_medium=social&utm_campaign=open-reflections-2026');
  const query = new URLSearchParams(location.search);
  for (const [name, value] of tags) {
    if (query.getAll(name).length !== 1 || query.get(name) !== value) return;
  }

  const pages = new Map([['/', '/'], ['/index.html', '/'], ['/reset/', '/reset/'], ['/reset/index.html', '/reset/']]);
  const page = pages.get(location.pathname);
  if (!page) return;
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

  // One page view, without arbitrary query values, referral URLs or chosen methods.
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const tracker = document.createElement('script');
  tracker.src = 'https://cloud.umami.is/script.js';
  tracker.referrerPolicy = 'no-referrer';
  tracker.dataset.websiteId = 'a9128490-8be6-46ac-8ce4-26d520e5c1a4';
  tracker.dataset.autoTrack = 'false';
  tracker.dataset.doNotTrack = 'true';
  tracker.onload = () => window.umami?.track(view => ({
    ...view, url: page + '?' + tags, referrer: '',
  }));
  document.head.appendChild(tracker);
})();
