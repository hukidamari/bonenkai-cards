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
  const width = document.documentElement.clientWidth;
  const cards = [...board.children];
  if (!cards.length || board.hidden) return;
  const cardWidth = cards[0].offsetWidth;
  const cardHeight = Math.max(...cards.map(card => card.offsetHeight));
  const height = Math.max(innerHeight, topics.length * cardWidth * (cardHeight + 40) / (width * .56));
  board.style.height = `${height}px`;
  let seed = 7823;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const placed = [];
  const marginX = cardWidth * .57 + 8;
  const marginY = cardHeight * .6 + 18;
  cards.forEach(card => {
    let best;
    let lowest = Infinity;
    for (let attempt = 0; attempt < 220; attempt++) {
      const point = {
        x: marginX + random() * Math.max(0, width - marginX * 2),
        y: marginY + random() * Math.max(0, height - marginY * 2 - 35)
      };
      const overlap = placed.reduce((sum, other) => {
        const dx = Math.max(0, cardWidth * 1.12 - Math.abs(point.x - other.x));
        const dy = Math.max(0, cardHeight * 1.2 - Math.abs(point.y - other.y));
        return sum + dx * dy;
      }, 0);
      if (overlap < lowest) { best = point; lowest = overlap; }
      if (!overlap) break;
    }
    placed.push(best);
    card.style.setProperty('--x', `${best.x}px`);
    card.style.setProperty('--y', `${best.y}px`);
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
    card.style.setProperty('--angle', `${Math.sin(i * 4.7 + 2) * 13}deg`);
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
document.fonts.ready.then(layout);
addEventListener('popstate', readURL);
readURL();
