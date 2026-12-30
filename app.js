{
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const SEARCH_FROM = 4; // search and filters appear once there are this many tools
  const plural = n => `${n} ${n === 1 ? 'tool' : 'tools'}`;
  const inCat = id => TOOLS.filter(t => t.category === id);
  const used = CATEGORIES.filter(c => inCat(c.id).length);
  let cat = '';

  const card = t => {
    const live = t.status === 'live' && t.url;
    return `<article>
      ${t.image ? `<div class="pic"><img src="${esc(t.image)}" alt="${esc(t.alt)}" width="1600" height="1067" loading="lazy"></div>` : ''}
      <div class="top"><h3>${live ? `<a href="${esc(t.url)}">${esc(t.name)}</a>` : esc(t.name)}</h3><span class="${live ? 'live' : ''}">${live ? 'Live' : 'Coming soon'}</span></div>
      <p>${esc(t.text)}</p>
      ${t.facts?.length ? `<ul>${t.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
      ${live ? `<span class="open" aria-hidden="true">Open ${esc(t.name)}</span>` : ''}
    </article>`;
  };

  const draw = () => {
    const words = $('q').value.toLowerCase().split(/\s+/).filter(Boolean);
    const hit = t => (!cat || t.category === cat) &&
      words.every(w => [t.name, t.text, ...(t.facts || [])].join(' ').toLowerCase().includes(w));
    const found = TOOLS.filter(hit);
    $('list').innerHTML = used.map(c => {
      const ts = found.filter(t => t.category === c.id);
      return ts.length ? `<div class="group" id="cat-${c.id}"><div><h3>${esc(c.name)}</h3><p>${esc(c.text)}</p></div><div class="cards">${ts.map(card).join('')}</div></div>` : '';
    }).join('');
    const live = found.filter(t => t.status === 'live').length;
    $('count').textContent = found.length ? `${plural(found.length)}, ${live} live` : 'No tools match. Try a different word or choose All.';
    for (const b of $('chips').children) b.setAttribute('aria-pressed', b.dataset.cat === cat);
  };

  for (const e of document.querySelectorAll('[data-site=name]')) e.textContent = SITE.name;
  document.title = SITE.name;
  if (SITE.email) {
    $('mail').href = `mailto:${SITE.email}`;
    $('mail').textContent = SITE.email;
  }
  if (used.length > 1) {
    $('pillars').hidden = false;
  }
  for (const id of ['pillars', 'cat-links']) {
    $(id).innerHTML = used.map(c => `<a href="#cat-${c.id}">${esc(c.name)}<span>${plural(inCat(c.id).length)}</span></a>`).join('');
    // A category link must work even when a filter is hiding that category.
    $(id).addEventListener('click', e => { if (e.target.closest('a')) { cat = ''; $('q').value = ''; draw(); } });
  }

  // The menu button is for phones, the categories button is for wider screens.
  const toggles = [$('menu'), $('cats')];
  const set = (b, open) => b.setAttribute('aria-expanded', open);
  const isOpen = b => b.getAttribute('aria-expanded') === 'true';
  for (const b of toggles) b.addEventListener('click', () => set(b, !isOpen(b)));
  $('nav').addEventListener('click', e => { if (e.target.closest('a')) toggles.forEach(b => set(b, false)); });
  document.addEventListener('click', e => {
    if (!e.target.closest('header')) set($('menu'), false);
    if (!e.target.closest('.drop')) set($('cats'), false);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = toggles.filter(isOpen);
    open.forEach(b => set(b, false));
    if (open.length) open.find(b => b.offsetParent)?.focus();
  });
  $('find').hidden = TOOLS.length < SEARCH_FROM;
  $('chips').innerHTML = [{ id: '', name: 'All' }, ...used].map(c => `<button type="button" data-cat="${c.id}">${esc(c.name)}</button>`).join('');
  $('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cat = b.dataset.cat; draw(); } });
  $('q').addEventListener('input', draw);
  draw();
}
