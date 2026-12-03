// Flow redesign 4: Knowledge as a list of articles with an editor. The stored value is still the one text field:
// articles are the parts that start with a Markdown heading, so nothing is migrated and imports keep working.
(() => {
  const raw = document.querySelector('[data-config="knowledge"]');
  if (!raw) return;
  const card = raw.closest('.card'), rawLabel = raw.closest('label');
  let articles = [], active = 0, last = null, query = '';

  const parse = text => {
    const out = []; let cur = {level: 0, title: 'General', lines: []};
    for (const line of text.split('\n')) {
      const m = /^(#{1,3})\s+(.*\S)\s*$/.exec(line);
      if (m) { out.push(cur); cur = {level: m[1].length, title: m[2], lines: []}; } else cur.lines.push(line);
    }
    out.push(cur);
    const list = out.map(a => ({level: a.level, title: a.title, body: a.lines.join('\n').replace(/^\n+|\s+$/g, '')}));
    return list.length > 1 && !list[0].body ? list.slice(1) : list;
  };
  const compose = list => list.map(a => (a.level ? '#'.repeat(a.level) + ' ' + a.title + (a.body ? '\n' + a.body : '') : a.body)).filter(Boolean).join('\n\n');

  const root = document.createElement('div'); root.className = 'kb';
  root.innerHTML = '<aside class="kb-list"><div class="kb-tools"><input type="search" class="kb-search" placeholder="Search articles" aria-label="Search articles"><button type="button" class="kb-new">New</button></div><div class="kb-items" role="listbox" aria-label="Articles"></div></aside><section class="kb-edit"><div class="kb-empty" hidden>No articles yet. Create one or import a file.</div><div class="kb-form"><input class="kb-title" maxlength="120" aria-label="Article title" placeholder="Article title"><textarea class="kb-body" aria-label="Article text" placeholder="Write the facts your assistant may use: policies, prices, hours, FAQs…"></textarea><div class="kb-foot"><span class="kb-count"></span><button type="button" class="kb-delete">Delete article</button></div></div></section>';
  const items = root.querySelector('.kb-items'), title = root.querySelector('.kb-title'), body = root.querySelector('.kb-body'),
    count = root.querySelector('.kb-count'), form = root.querySelector('.kb-form'), empty = root.querySelector('.kb-empty');

  const commit = () => { raw.value = compose(articles); last = raw.value; raw.dispatchEvent(new Event('input', {bubbles: true})); };
  function list() {
    items.replaceChildren();
    articles.forEach((a, i) => {
      if (query && !(a.title + ' ' + a.body).toLowerCase().includes(query)) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'kb-item' + (i === active ? ' active' : '');
      b.setAttribute('role', 'option'); b.setAttribute('aria-selected', i === active);
      const t = document.createElement('strong'); t.textContent = a.title || 'Untitled';
      const s = document.createElement('span'); s.textContent = (a.body.replace(/\s+/g, ' ').slice(0, 70) || 'Empty') ;
      if (a.level > 1) b.style.paddingLeft = (12 + (a.level - 1) * 10) + 'px';
      b.append(t, s); b.onclick = () => { active = i; paint(); }; items.append(b);
    });
  }
  function fields() {
    const a = articles[active]; form.hidden = !a; empty.hidden = !!a;
    if (!a) return;
    title.value = a.title; body.value = a.body; title.disabled = !a.level;
    count.textContent = a.body.length.toLocaleString() + ' characters · ' + raw.value.length.toLocaleString() + ' of 100,000 in total';
  }
  const paint = () => { list(); fields(); };
  function load() { articles = parse(raw.value); if (active >= articles.length) active = Math.max(0, articles.length - 1); last = raw.value; paint(); }

  title.oninput = () => { articles[active].title = title.value; commit(); list(); };
  body.oninput = () => { articles[active].body = body.value; commit(); list(); count.textContent = body.value.length.toLocaleString() + ' characters · ' + raw.value.length.toLocaleString() + ' of 100,000 in total'; };
  root.querySelector('.kb-new').onclick = () => { articles.push({level: 2, title: 'New article', body: ''}); active = articles.length - 1; commit(); query = ''; root.querySelector('.kb-search').value = ''; paint(); title.focus(); title.select(); };
  root.querySelector('.kb-delete').onclick = async () => {
    const a = articles[active]; if (!a || !await synvioConfirm('Delete "' + (a.title || 'Untitled') + '"? This changes your draft; earlier saved versions stay available.')) return;
    articles.splice(active, 1); if (active >= articles.length) active = Math.max(0, articles.length - 1); commit(); paint();
  };
  root.querySelector('.kb-search').oninput = e => { query = e.target.value.trim().toLowerCase(); list(); };

  const before=[...card.children].filter(n=>n!==rawLabel&&(n.compareDocumentPosition(rawLabel)&Node.DOCUMENT_POSITION_FOLLOWING));
  const tools=document.createElement('details');tools.className='advanced';const ts=document.createElement('summary');ts.textContent='Import files and saved versions';tools.append(ts,...before);
  rawLabel.before(root,tools);
  const d = document.createElement('details'); d.className = 'advanced';
  const sum = document.createElement('summary'); sum.textContent = 'Raw text · everything in one field';
  rawLabel.before(d); d.append(sum, rawLabel);

  // the field changes from outside too (bot opened, file imported, Flow Assistant edit): follow it
  setInterval(() => { if (raw.value !== last) load(); }, 500);
  load();
})();
