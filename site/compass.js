// Editorial positions, from past to future (x) and broad to focused (y).
const positions = {
  annual: {
    clear: [34, 64], schlafman: [60, 14], abdaal: [17, 85],
    bloom: [32, 34], ango: [15, 14], ferriss: [79, 78], together: [81, 34]
  },
  quarterly: {
    feelings: [21, 72], surprises: [29, 22],
    priorities: [80, 76], progress: [68, 22]
  }
};
const byId = id => document.getElementById(id);
const points = byId('points');
const selected = {annual: 'abdaal', quarterly: 'priorities'};
let period = 'annual';
let view = 'list';

function choose(id) {
  selected[period] = id;
  for (const marker of points.children) {
    marker.setAttribute('aria-pressed', marker.dataset.id === id);
  }
  const entry = byId(id);
  const heading = document.createElement('h3');
  heading.textContent = entry.querySelector('.choice').textContent;
  const label = entry.querySelector('.author').cloneNode(true);
  label.className = 'label';
  const paragraphs = [...entry.querySelectorAll('.explanation p')].map(p => p.cloneNode(true));
  const open = entry.parentElement.querySelector('.open').cloneNode(true);
  open.className = 'cta';
  open.textContent = id === 'together'
    ? 'Open YearCompass ↗' : 'Open the guide ↗';
  byId('reading').replaceChildren(label, heading, ...paragraphs, open);
}

function show() {
  const map = view === 'map';
  for (const button of document.querySelectorAll('[data-period],[data-view]')) {
    button.setAttribute('aria-pressed', button.dataset.period === period || button.dataset.view === view);
  }
  for (const key of Object.keys(positions)) byId(key).hidden = key !== period;
  byId('map').hidden = !map;
  byId('guides').hidden = map;
  byId('list-note').hidden = map;
  if (!map) return;

  points.replaceChildren();
  for (const [id, [x, y]] of Object.entries(positions[period])) {
    const entry = byId(id);
    const name = entry.querySelector('b').textContent;
    const marker = document.createElement('button');
    marker.dataset.id = id;
    marker.textContent = name;
    marker.style.left = x + '%';
    marker.style.top = y + '%';
    marker.setAttribute('aria-label', name + '. ' + entry.querySelector('.choice').textContent);
    marker.onclick = () => choose(id);
    points.append(marker);
  }
  choose(selected[period]);
}

function followLink() {
  const target = byId(location.hash.slice(1));
  if (!target) return;
  if (target.matches('details')) {
    period = target.closest('section').id;
    selected[period] = target.id;
    view = 'list';
    show();
    target.open = true;
    target.querySelector('summary').focus({preventScroll: true});
  } else if (target.id === 'map' || target.id === 'guides' || Object.hasOwn(positions, target.id)) {
    if (Object.hasOwn(positions, target.id)) period = target.id;
    view = target.id === 'map' ? 'map' : 'list';
    show();
    byId('compass').scrollIntoView();
    return;
  }
  target.scrollIntoView();
}
for (const button of document.querySelectorAll('[data-period],[data-view]')) {
  button.onclick = () => {
    period = button.dataset.period || period;
    view = button.dataset.view || view;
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
