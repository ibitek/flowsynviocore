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

  // One model: you edit a draft (saved automatically), the live version only changes when you press Publish.
  const dot = $('#publish-dot'), text = $('#publish-text'), button = $('#bar-publish');
  const LABELS = {name:'Name', instructions:'Instructions', mayDo:'What the bot may do', neverDo:'What the bot must never do', knowledge:'Knowledge', trees:'Rules', origins:'Allowed websites', mode:'Conversation mode', fallbackEmail:'Contact email', fallbackPhone:'Fallback phone', handoffWords:'Handoff keywords', teamOnline:'Team availability', offlineMessage:'Outside-hours message'};
  const human = k => LABELS[k] || k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
  const changes = (live, draft) => {
    const keys = new Set([...Object.keys(live || {}), ...Object.keys(draft || {})]), out = [];
    keys.forEach(k => { if (JSON.stringify(live?.[k]) !== JSON.stringify(draft?.[k])) out.push(k); });
    return out;
  };
  const card = document.createElement('div');
  card.className = 'card'; card.id = 'publish-changes';
  $('[data-panel="publish"] .intro')?.after(card);
  function render() {
    const st = window.__flowState?.(); const bot = st?.bot;
    if (!bot) return;
    const diff = bot.published && bot.live ? changes(bot.live, bot.draft) : [];
    const pending = diff.length > 0 || (st.dirty && bot.published);
    let state, label;
    if (!bot.published) { state = 'off'; label = 'Not published. Test it, then publish when ready.'; }
    else if (pending) { state = 'diff'; label = diff.length ? diff.length + (diff.length === 1 ? ' unpublished change' : ' unpublished changes') : 'Unpublished changes'; }
    else { state = 'ok'; label = 'Live · up to date'; }
    dot.dataset.state = state; text.textContent = label;
    button.textContent = bot.published ? 'Publish changes' : 'Publish';
    button.disabled = bot.published && !pending;
    const rows = diff.map(k => '<li>' + human(k).replace(/</g, '&lt;') + '</li>').join('');
    card.innerHTML = '<h3>' + (!bot.published ? 'Not live yet' : pending ? 'Changes not yet live' : 'Live and up to date') + '</h3>'
      + '<p class="muted">' + (!bot.published ? 'Your assistant is saved as a draft. Publish to let visitors use it.' : pending ? 'Visitors still see the live version. Publish to switch them to your draft.' : 'Visitors see exactly what you see in the editor.') + '</p>'
      + (rows ? '<ul class="change-list">' + rows + '</ul>' : '')
      + '<div class="row"><button class="primary" id="changes-publish"' + (button.disabled ? ' disabled' : '') + '>' + button.textContent + '</button>'
      + (pending && bot.live ? '<button id="changes-discard">Discard changes</button>' : '') + '</div>';
    $('#changes-publish').onclick = () => button.click();
    const d = $('#changes-discard');
    if (d) d.onclick = async () => { if (!await synvioConfirm('Go back to the live version? Your unpublished changes will be lost.')) return; d.disabled = true; try { await window.__flowApi.revert(); } catch (e) { synvioAlert(e.message || 'Could not discard changes.'); } render(); };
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
  card.innerHTML = '<div class="row"><div><h3>Email</h3><p class="muted">Customers write to your support address and your team answers in Inbox. This assistant can prepare a reply draft for every message; your team reviews it and sends it.</p></div></div><div id="email-bot-setup" class="email-setup"></div><div id="email-bot-controls"><label>Answer mail sent to<select id="email-bot-inbox"><option value="">Not connected</option></select></label><label>Mode<select id="email-bot-mode"><option value="off">Off</option><option value="draft">Draft for my team</option></select></label><div class="row"><button type="button" id="email-bot-save" class="primary">Save email settings</button><span id="email-bot-state" class="muted" role="status"></span></div></div><p class="muted">Needs a published assistant. Automatic bounces, mailing lists, no-reply senders and out-of-office mails are never answered, and each sender gets at most three drafts a day.</p>';
  const lead = panel.querySelector('.intro'); if (lead) lead.after(card); else panel.append(card);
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
    card.hidden = (bot?.draft?.channel || 'web') !== 'email';
    if (!bot || card.hidden || loadedFor === bot.id) return;
    loadedFor = bot.id; state.textContent = 'Loading…';
    try {
      const data = await call({});
      if (loadedFor !== bot.id) return;
      const setup = card.querySelector('#email-bot-setup'), controls = card.querySelector('#email-bot-controls');
      const SETUP = 'https://app.synviocore.xyz/inbox-setup.html';
      setup.replaceChildren();
      if (!data.inboxes.length) {
        const p = document.createElement('p'); p.textContent = 'No email address is connected yet.';
        const a = document.createElement('a'); a.className = 'button primary'; a.href = SETUP; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Connect an email address';
        setup.append(p, a); controls.hidden = true;
      } else {
        controls.hidden = false;
        const list = document.createElement('div'); list.className = 'email-chips';
        data.inboxes.forEach(i => { const c = document.createElement('span'); c.textContent = i.email_address || i.name; list.append(c); });
        const a = document.createElement('a'); a.className = 'text-button'; a.href = SETUP; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Add or change address ↗';
        setup.append(list, a);
      }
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
