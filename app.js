const board = document.querySelector('#board');
const form = document.querySelector('#input');
const textarea = document.querySelector('#topics');
const edit = document.querySelector('#edit');
const dialog = document.querySelector('#focus');
const selected = document.querySelector('#selected');
const palette = ['#f8df9a', '#dbe5ce', '#f1cebc', '#d8e3e8', '#e5daeb', '#f5eacb'];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let topics = [];
let activeCard;

function layout() {
  const columns = innerWidth < 600 ? 2 : innerWidth < 1000 ? 3 : 4;
  const rows = Math.ceil(topics.length / columns);
  const rowHeight = innerWidth < 600 ? 235 : 310;
  const height = Math.max(innerHeight, rows * rowHeight + 90);
  board.style.height = `${height}px`;
  [...board.children].forEach((card, i) => {
    const row = Math.floor(i / columns);
    const count = Math.min(columns, topics.length - row * columns);
    const col = i % columns;
    const jitter = Math.sin(i * 12.3) * 2.1;
    card.style.setProperty('--x', `${(col + .5) / count * 100 + jitter}%`);
    card.style.setProperty('--y', `${(row + .5) / rows * (height - 70) + 35 + Math.cos(i * 7) * 18}px`);
  });
}

function showCard(card) {
  activeCard = card;
  const from = card.getBoundingClientRect();
  selected.textContent = card.textContent;
  dialog.style.setProperty('--paper', card.style.getPropertyValue('--paper'));
  dialog.showModal();
  card.classList.add('seen');
  if (!reduceMotion.matches) {
    const to = dialog.getBoundingClientRect();
    dialog.animate([
      { transform: `translate(${from.x + from.width / 2 - to.x - to.width / 2}px,${from.y + from.height / 2 - to.y - to.height / 2}px) scale(${from.width / to.width},${from.height / to.height}) rotate(${card.style.getPropertyValue('--angle')})`, opacity: .6 },
      { transform: 'none', opacity: 1 }
    ], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
}

function render(values) {
  topics = values.map(value => value.trim()).filter(Boolean);
  board.replaceChildren();
  form.hidden = topics.length > 0;
  board.hidden = !topics.length;
  edit.hidden = !topics.length;
  topics.forEach((topic, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.textContent = topic;
    card.style.setProperty('--paper', palette[i % palette.length]);
    card.style.setProperty('--angle', `${Math.sin(i * 4.7 + 2) * 8}deg`);
    card.style.setProperty('--delay', `${Math.min(i * 65, 800)}ms`);
    card.addEventListener('click', () => showCard(card));
    board.append(card);
  });
  layout();
}

function readURL() {
  const params = new URLSearchParams(location.search);
  const cards = params.getAll('card');
  render(cards.length ? cards : (params.get('topics') || '').split(/\r?\n/));
  textarea.value = topics.join('\n');
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const values = textarea.value.split(/\r?\n/).map(value => value.trim()).filter(Boolean);
  if (!values.length) return;
  const url = new URL(location.href);
  url.searchParams.delete('card');
  url.searchParams.delete('topics');
  values.forEach(value => url.searchParams.append('card', value));
  history.pushState(null, '', url);
  render(values);
});
edit.addEventListener('click', () => {
  textarea.value = topics.join('\n');
  board.hidden = true;
  edit.hidden = true;
  form.hidden = false;
  textarea.focus();
});
document.querySelector('#close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) {
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
}});
dialog.addEventListener('close', () => activeCard?.focus({ preventScroll: true }));
addEventListener('resize', layout);
addEventListener('popstate', readURL);
readURL();
