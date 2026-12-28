// Both the list and the map use the entries in the HTML.
const byId = id => document.getElementById(id);
const collections = [...document.querySelectorAll('[data-collection]')];
const controls = [...document.querySelectorAll('button[data-when],button[data-with],button[data-view],button[data-set]')];
const selected = new Map();
let when = 'year';
let who = 'me';
let view = 'list';
let set = 'primary';

// A year or a quarter, alone or together. Each pair has one section.
function current() {
  return collections.find(section => section.dataset.when === when && section.dataset.with === who);
}

function selectionKey() {
  const id = current().id;
  return id === 'annual' ? set : id;
}

function choose(entry) {
  selected.set(selectionKey(), entry);
  for (const marker of byId('points').children) {
    marker.setAttribute('aria-pressed', marker.dataset.id === entry.id);
  }
  const heading = document.createElement('h3');
  heading.textContent = entry.querySelector('.choice').textContent;
  const label = entry.querySelector('.author').cloneNode(true);
  label.className = 'label';
  const paragraphs = [...entry.querySelectorAll('.explanation p')].map(p => p.cloneNode(true));
  const open = entry.parentElement.querySelector('.open').cloneNode(true);
  open.className = 'cta';
  open.textContent = entry.dataset.action || 'Open the guide ↗';
  byId('reading').replaceChildren(label, heading, ...paragraphs, open);
}

function plot() {
  const section = current();
  const entries = [...section.querySelectorAll('details[data-point]')].filter(entry =>
    section.id !== 'annual' || Boolean(entry.closest('.more')) === (set === 'more')
  );
  const points = byId('points');
  points.replaceChildren();
  for (const entry of entries) {
    const [x, y] = entry.dataset.point.split(',');
    const marker = document.createElement('button');
    const name = entry.dataset.short || entry.querySelector('b').textContent;
    marker.dataset.id = entry.id;
    marker.textContent = name;
    marker.style.left = x + '%';
    marker.style.top = y + '%';
    marker.setAttribute('aria-label', name + '. ' + entry.querySelector('.choice').textContent);
    marker.onclick = () => choose(entry);
    points.append(marker);
  }
  choose(selected.get(selectionKey()) || entries[0]);
}

function show() {
  const shown = current();
  const empty = !shown.querySelector('details[data-point]');
  const map = view === 'map' && !empty;
  const state = {when, with: who, view, set};
  for (const control of controls) {
    const active = Object.keys(state).some(key => control.dataset[key] === state[key]);
    control.setAttribute('aria-pressed', active);
  }
  for (const section of collections) section.hidden = section !== shown;
  byId('layout').hidden = empty;
  byId('map').hidden = !map;
  byId('guides').hidden = map;
  byId('map-scope').hidden = !map || shown.id !== 'annual';
  byId('question').hidden = who === 'two';
  byId('pair-question').hidden = who !== 'two';
  byId('list-note').hidden = map || empty;
  if (map) plot();
}

function followLink() {
  const target = byId(location.hash.slice(1));
  if (!target) return;
  const parent = target.closest('[data-collection]');
  if (parent) {
    when = parent.dataset.when;
    who = parent.dataset.with;
    view = 'list';
    const more = target.closest('.more');
    set = more ? 'more' : 'primary';
    if (more) more.open = true;
    if (target.matches('details[data-point]')) selected.set(selectionKey(), target);
    show();
    if (target.matches('details')) {
      target.open = true;
      target.querySelector('summary').focus({preventScroll: true});
    }
    if (target === parent) {
      byId('compass').scrollIntoView();
      return;
    }
  } else if (target.id === 'map' || target.id === 'guides') {
    view = target.id === 'map' ? 'map' : 'list';
    show();
    byId('compass').scrollIntoView();
    return;
  }
  target.scrollIntoView();
}

for (const control of controls) {
  control.onclick = () => {
    when = control.dataset.when || when;
    who = control.dataset.with || who;
    view = control.dataset.view || view;
    set = control.dataset.set || set;
    if (control.dataset.view === 'list' && current().id === 'annual') {
      for (const extra of byId('annual').querySelectorAll('.more')) extra.open = set === 'more';
    }
    show();
    if (location.hash && location.hash !== '#compass') history.replaceState(null, '', '#compass');
  };
}
window.addEventListener('hashchange', followLink);
document.addEventListener('click', event => {
  const a = event.target.closest('a');
  if (a && a.hash && a.getAttribute('href') === location.hash) followLink();
});
show();
document.querySelector('.toolbar').hidden = false;
document.body.classList.add('ready');
followLink();
