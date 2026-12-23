const dial = document.querySelector('#dial');
const choices = document.querySelector('#choices');
const reading = document.querySelector('#reading');
const periods = document.querySelectorAll('[data-period]');
const guides = [...document.querySelectorAll('details')];
const goals = {
  clear: 'The highlights', schlafman: 'The whole year', ango: 'Compare years',
  ferriss: 'Make time', abdaal: 'One lesson', bloom: 'Changed views', together: 'Reflect together',
  priorities: 'Set priorities', feelings: 'How it felt', surprises: 'What changed', progress: 'Check progress'
};
let rows, current, angle = 0;
const previous = new Map();

for (let i = 0; i < 60; i++) {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  line.setAttribute('d', 'M280 42 v' + (i % 5 ? 6 : 12));
  line.setAttribute('stroke', '#87988b');
  line.setAttribute('transform', 'rotate(' + i * 6 + ' 280 280)');
  document.querySelector('#dialTicks').append(line);
}

function select(index) {
  if (index === current) return;
  current = index;
  const row = rows[index];
  previous.set(row.parentElement.id, index);
  const delta = 360 * index / rows.length - angle;
  angle += delta - Math.round(delta / 360) * 360;
  document.querySelector('#needleGroup').style.transform = 'rotate(' + angle + 'deg)';
  for (const [i, button] of [...choices.children].entries()) {
    button.setAttribute('aria-pressed', i === index);
    rows[i].classList.toggle('chosen', i === index);
  }
  const title = document.createElement('h3');
  title.textContent = '“' + row.querySelector('.need').textContent + '”';
  const author = document.createElement('p');
  author.className = 'label';
  author.textContent = row.querySelector('strong').textContent + ' · ' + row.querySelector('.time').textContent;
  const note = document.createElement('p');
  note.className = 'warning';
  note.textContent = row.querySelector('.limit').textContent;
  const more = document.createElement('a');
  more.href = '#' + row.id;
  more.textContent = row.id === 'together' ? 'How to do it together ↓' : 'How it works ↓';
  reading.replaceChildren(title, author, row.querySelector('.how').cloneNode(true), note,
    row.querySelector('.source').cloneNode(true), ' ', more, row.querySelector('.alt').cloneNode(true));
}

function show(period, index = previous.get(period) || 0) {
  for (const button of periods) {
    const active = button.dataset.period === period;
    button.setAttribute('aria-pressed', active);
    document.getElementById(button.dataset.period).hidden = !active;
  }
  rows = guides.filter(row => row.parentElement.id === period);
  choices.replaceChildren();
  rows.forEach((row, i) => {
    const button = document.createElement('button');
    const rad = 2 * Math.PI * i / rows.length;
    button.style.left = 50 + Math.sin(rad) * 34 + '%';
    button.style.top = 50 - Math.cos(rad) * 34 + '%';
    button.textContent = goals[row.id];
    button.onclick = () => select(i);
    button.onkeydown = event => {
      const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[event.key];
      if (!step) return;
      event.preventDefault();
      select((i + step + rows.length) % rows.length);
      choices.children[current].focus();
    };
    choices.append(button);
  });
  current = -1;
  select(index);
}

for (const button of periods) button.onclick = () => {
  show(button.dataset.period);
  if (location.hash && location.hash !== '#compass') history.replaceState(null, '', '#compass');
};
function turn(event) {
  const box = dial.getBoundingClientRect();
  const x = event.clientX - box.left - box.width / 2;
  const y = event.clientY - box.top - box.height / 2;
  if (Math.hypot(x,y) < box.width * .05) return;
  select((Math.round(Math.atan2(x, -y) * rows.length / (2 * Math.PI)) + rows.length) % rows.length);
}
dial.onpointerdown = event => {
  if (event.pointerType === 'touch' && !event.target.closest('.handle')) return;
  if (event.target.closest('button') || !event.isPrimary || event.button !== 0) return;
  dial.setPointerCapture(event.pointerId);
  turn(event);
};
dial.onpointermove = event => {
  if (event.target === dial && dial.hasPointerCapture(event.pointerId)) turn(event);
};

function followLink() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  if (guides.includes(target)) {
    const period = target.parentElement.id;
    show(period, [...target.parentElement.querySelectorAll('details')].indexOf(target));
    target.open = true;
    target.querySelector('summary').focus({preventScroll: true});
  } else if (target.id === 'quarterly' || target.id === 'annual') {
    show(target.id);
  }
  target.scrollIntoView();
}
window.addEventListener('hashchange', followLink);
document.addEventListener('click', event => {
  const a = event.target.closest('a');
  if (a && a.hash && a.getAttribute('href') === location.hash) followLink();
});
show('annual');
document.body.classList.add('ready');
followLink();
