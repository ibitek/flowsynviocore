// Flow redesign C: quick answers (the old Rules page) live inside Knowledge as a second tab.
// The nodes are moved, not copied, so every existing handler keeps working.
(() => {
  const kn = document.querySelector('[data-panel="knowledge"]'), tr = document.querySelector('[data-panel="trees"]');
  if (!kn || !tr) return;
  const intro = kn.querySelector('.intro');
  const articles = document.createElement('div'); articles.id = 'kn-articles';
  [...kn.children].forEach(n => { if (n !== intro) articles.append(n); });
  const rules = document.createElement('div'); rules.id = 'kn-rules'; rules.hidden = true;
  const lead = document.createElement('p'); lead.className = 'muted'; lead.textContent = tr.querySelector('.intro p')?.textContent || '';
  rules.append(lead);
  [...tr.children].forEach(n => { if (!n.classList.contains('intro')) rules.append(n); });
  const tabs = document.createElement('div'); tabs.className = 'kn-tabs'; tabs.setAttribute('role', 'tablist');
  const mk = (id, label) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.tab = id; b.textContent = label; return b; };
  const bArticles = mk('articles', 'Articles'), bRules = mk('rules', 'Quick answers');
  tabs.append(bArticles, bRules);
  const io = document.getElementById('download-trees')?.closest('.row');
  if (io) { const d = document.createElement('details'); d.className = 'advanced'; const sm = document.createElement('summary'); sm.textContent = 'Import and export'; io.before(d); d.append(sm, io); rules.append(d); }
  intro.after(tabs); tabs.after(articles); articles.after(rules);
  intro.querySelector('p').textContent = 'What your assistant knows, and the exact replies it gives without AI.';
  const show = which => {
    articles.hidden = which !== 'rules' ? false : true; rules.hidden = which !== 'rules';
    [bArticles, bRules].forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === which)));
  };
  bArticles.onclick = () => show('articles'); bRules.onclick = () => show('rules');
  const count = () => { const n = document.querySelectorAll('#tree-nodes .rule').length; bRules.textContent = n ? 'Quick answers · ' + n : 'Quick answers'; };
  new MutationObserver(count).observe(document.getElementById('tree-nodes'), {childList: true});
  count(); show('articles');
})();
