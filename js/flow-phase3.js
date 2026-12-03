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

// Email replies: pick the Workspace inbox this assistant answers and whether it writes drafts for the team.
(() => {
  const $ = s => document.querySelector(s);
  const panel = $('[data-panel="connect"]');
  if (!panel) return;
  const card = document.createElement('div'); card.className = 'card email-bot-card'; card.id = 'email-bot-card';
  card.innerHTML = '<div class="row"><div><h3>Email replies</h3><p class="muted">Let this assistant write a reply draft for mail that reaches one of your Workspace inboxes. Your team reviews every draft and sends it themselves.</p></div></div><label>Inbox<select id="email-bot-inbox"><option value="">Not connected</option></select></label><label>Mode<select id="email-bot-mode"><option value="off">Off</option><option value="draft">Draft for my team</option></select></label><div class="row"><button type="button" id="email-bot-save" class="primary">Save email settings</button><span id="email-bot-state" class="muted" role="status"></span></div><p class="muted">Needs a published assistant. Automatic bounces, mailing lists, no-reply senders and out-of-office mails are never answered, and each sender gets at most three drafts a day.</p>';
  const foot = panel.querySelector('.connection-footnote'); if (foot) foot.before(card); else panel.append(card);
  const inbox = card.querySelector('#email-bot-inbox'), mode = card.querySelector('#email-bot-mode'), state = card.querySelector('#email-bot-state');
  let loadedFor = null;
  const token = async () => (await window.synvioSupabase.auth.getSession()).data.session?.access_token;
  const call = async body => {
    const response = await fetch('/api/flow', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + await token()}, body: JSON.stringify({action: 'email_bot', botId: window.__flowState().bot.id, ...body})});
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Error(data.error || 'Email settings are unavailable.');
    return data;
  };
  async function load() {
    const bot = window.__flowState?.().bot;
    if (!bot || loadedFor === bot.id) return;
    loadedFor = bot.id; state.textContent = 'Loading…';
    try {
      const data = await call({});
      if (loadedFor !== bot.id) return;
      inbox.replaceChildren(new Option('Not connected', ''), ...data.inboxes.map(i => new Option(i.name + (i.email_address ? ' · ' + i.email_address : ''), i.id)));
      inbox.value = data.link?.inbox_id || ''; mode.value = data.link?.mode || 'off'; state.textContent = '';
    } catch (e) { loadedFor = null; state.textContent = e.message; }
  }
  card.querySelector('#email-bot-save').onclick = async () => {
    state.textContent = 'Saving…';
    try { await call({set: {inboxId: inbox.value || undefined, mode: inbox.value ? mode.value : 'off'}}); state.textContent = inbox.value && mode.value === 'draft' ? 'Saved. Drafts will appear in the ticket.' : 'Saved. Email replies are off.'; }
    catch (e) { state.textContent = e.message; }
  };
  document.querySelector('[data-page="connect"]').addEventListener('click', () => setTimeout(load, 50));
  new MutationObserver(() => { loadedFor = null; }).observe($('#save-state'), {childList: true, characterData: true, subtree: true});
  document.querySelector('#bots')?.addEventListener('change', () => { loadedFor = null; });
})();
