// Flow redesign 3: advanced settings fold away, and one publish bar stays in reach on every page.
(() => {
  const $ = s => document.querySelector(s);
  const wrap = (node, title) => {
    if (!node || node.closest('details.advanced')) return;
    const d = document.createElement('details'); d.className = 'advanced';
    const sum = document.createElement('summary'); sum.textContent = title;
    node.before(d); d.append(sum, node);
  };
  const fold = () => {
    wrap($('[data-panel="conversation"] fieldset.card'), 'Advanced · routing and spam protection');
    const hours = [...document.querySelectorAll('[data-panel="connect"] h3')].find(h => /working hours/i.test(h.textContent));
    wrap(hours?.parentElement, 'Working hours');
    const keys = [...document.querySelectorAll('[data-panel="publish"] h3')].find(h => /api keys/i.test(h.textContent));
    wrap(keys?.closest('.card'), 'Developers · server API keys');
  };
  fold();

  const dot = $('#publish-dot'), text = $('#publish-text'), button = $('#bar-publish');
  function render() {
    const st = window.__flowState?.(); const bot = st?.bot;
    if (!bot) return;
    let state, label;
    if (!bot.published) { state = 'off'; label = 'Not published. Test it, then publish when ready.'; }
    else if (bot.live && JSON.stringify(bot.live) === JSON.stringify(bot.draft) && !st.dirty) { state = 'ok'; label = 'Live · up to date'; }
    else if (bot.live) { state = 'diff'; label = 'Draft differs from live'; }
    else { state = 'ok'; label = 'Live'; }
    dot.dataset.state = state; text.textContent = label;
    button.textContent = bot.published ? 'Publish changes' : 'Publish';
    button.disabled = state === 'ok' && !!bot.live;
  }
  new MutationObserver(render).observe($('#save-state'), {childList: true, characterData: true, subtree: true});
  new MutationObserver(render).observe($('#live-state'), {childList: true, characterData: true, subtree: true});
  button.onclick = async () => {
    button.disabled = true;
    try {
      if (window.__flowState().dirty) {
        $('#save').click();
        for (let i = 0; i < 40 && window.__flowState().dirty; i++) await new Promise(r => setTimeout(r, 200));
      }
      $('#publish').click();
    } finally { setTimeout(render, 600); }
  };
  render();
})();

// Kaelia and the live test both want the right-hand column: opening one closes the other.
(() => {
  const $ = s => document.querySelector(s);
  $('#help')?.addEventListener('click', () => { if (!$('#test-dock').hidden) $('#test-close').click(); }, true);
  $('#test')?.addEventListener('click', () => { if (!$('#help-dialog').hidden) $('#close-help').click(); }, true);
})();
