// Kaelia in Flow studio: the same agent as in Workspace (same conversation rules, same wallet), through /api/kaelia,
// which Vercel forwards to app.synviocore.xyz/api/copilot. She reads the assistants and proposes one field change at a time;
// after "Yes, do it" this browser applies it to the draft (window.__flowKaelia.apply). Publishing stays the admin's click.
(() => {
  const sb = window.synvioSupabase; if (!sb) return;
  const STORE = 'flow-kaelia:v1';
  const pl = /^pl\b/i.test(navigator.language || '');
  let state = null, busy = false, busySince = 0, busyTimer = 0, org = null;
  const el = (tag, className, text) => { const n = document.createElement(tag); if (className) n.className = className; if (text !== undefined) n.textContent = text; return n; };
  const inline = (node, text) => { String(text || '').split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/).forEach(p => { if (/^\*\*[^*\n]+\*\*$/.test(p)) node.append(el('strong', '', p.slice(2, -2))); else if (/^`[^`\n]+`$/.test(p)) node.append(el('code', 'fk-inline', p.slice(1, -1))); else if (p) node.append(document.createTextNode(p)); }); return node; };
  function codeBox(code) {
    const box = el('div', 'fk-code'), pre = el('pre', '', code.trim()), copy = el('button', 'fk-copy', pl ? 'Kopiuj' : 'Copy'); copy.type = 'button';
    copy.addEventListener('click', async () => { const ok = await window.synvioCopy?.(code.trim()); copy.textContent = ok ? (pl ? 'Skopiowano' : 'Copied') : (pl ? 'Zaznacz i Ctrl+C' : 'Select and Ctrl+C'); setTimeout(() => { copy.textContent = pl ? 'Kopiuj' : 'Copy'; }, 2000); });
    box.append(pre, copy); return box;
  }
  // code fences, and a bare widget <script> tag, show as a box with a Copy button
  const rich = (node, text) => { String(text || '').split(/(```[a-z]*\n?[\s\S]*?```|<script src="https:\/\/flow\.synviocore\.xyz\/js\/flow-widget\.js"[^>]*><\/script>)/).forEach(p => { if (/^```/.test(p)) node.append(codeBox(p.replace(/^```[a-z]*\n?/, '').replace(/```$/, ''))); else if (/^<script/.test(p)) node.append(codeBox(p)); else if (p) inline(node, p); }); return node; };
  const button = (label, className, action) => { const b = el('button', className, label); b.type = 'button'; b.addEventListener('click', action); return b; };
  const T = pl ? {
    title: 'W czym pomóc?', text: 'Czytam Twoich asystentów i zmieniam ich na polecenie: ustawienia, instrukcje, wiedzę, wygląd. Każdą zmianę potwierdzasz, trafia do szkicu, publikujesz Ty.',
    sHome: [['Stwórz asystenta', 'Stwórz nowego asystenta. Zapytaj mnie najpierw o kanał i nazwę.'], ['Jak podłączyć kanały?', 'Wyjaśnij krok po kroku, jak podłączyć email i Messengera do asystenta.'], ['Przejrzyj asystentów', 'Przejrzyj moich asystentów i powiedz, co poprawić.']],
    s: [['Przejrzyj tego asystenta', 'Przeczytaj otwartego asystenta i powiedz, co poprawić w instrukcjach i wiedzy.'], ['Ustaw godziny pracy', 'Ustaw godziny pracy tego asystenta: poniedziałek–piątek 9:00–17:00.'], ['Dopisz do wiedzy', 'Dopisz do wiedzy tego asystenta: '], ['Zmień kolor', 'Zmień kolor akcentu tego asystenta na #111112.']],
    placeholder: 'Powiedz Kaelii, co zmienić…', yes: 'Tak, zrób to', no: 'Nie', confirm: 'Potwierdź zmianę', working: 'Kaelia pracuje', you: 'Ty', fresh: 'Nowa rozmowa.',
    applied: 'Zapisano w szkicu. Sprawdź i opublikuj, gdy gotowe.', failed: 'Nie udało się zapisać w szkicu: ', before: 'Teraz', after: 'Po zmianie', hint: 'Enter wysyła · Kaelia proponuje, Ty decydujesz',
    sub: 'Agent AI · zmienia szkic po potwierdzeniu', off: 'Kaelia nie jest jeszcze połączona. Poproś administratora.'
  } : {
    title: 'How can I help?', text: 'I read your assistants and change them on command: settings, instructions, knowledge, look. You confirm each change, it goes to the draft, and you publish.',
    sHome: [['Create an assistant', 'Create a new assistant. Ask me for the channel and name first.'], ['How do I connect channels?', 'Explain step by step how to connect email and Messenger to an assistant.'], ['Review my assistants', 'Look through my assistants and tell me what to improve.']],
    s: [['Review this assistant', 'Read the open assistant and tell me what to improve in its instructions and knowledge.'], ['Set working hours', 'Set this assistant\'s working hours to Monday–Friday 9:00–17:00.'], ['Add to knowledge', 'Add to this assistant\'s knowledge: '], ['Change the colour', 'Change this assistant\'s accent colour to #111112.']],
    placeholder: 'Tell Kaelia what to change…', yes: 'Yes, do it', no: 'No', confirm: 'Confirm change', working: 'Kaelia is working', you: 'You', fresh: 'New conversation.',
    applied: 'Saved to the draft. Review it and publish when ready.', failed: 'Could not save to the draft: ', before: 'Now', after: 'After', hint: 'Enter to send · Kaelia proposes, you decide',
    sub: 'AI agent · changes the draft after you confirm', off: 'Kaelia is not connected yet. Ask an administrator.'
  };
  const CHIP = pl
    ? {list_assistants: 'Przejrzała asystentów', read_assistant: 'Przeczytała asystenta', workspace_guide: 'Sprawdziła uprawnienia', list_knowledge: 'Przejrzała artykuły', read_knowledge: 'Przeczytała artykuł', search_knowledge: 'Przeszukała wiedzę'}
    : {list_assistants: 'Listed the assistants', read_assistant: 'Read the assistant', workspace_guide: 'Checked permissions', list_knowledge: 'Listed articles', read_knowledge: 'Read an article', search_knowledge: 'Searched knowledge'};
  let LABELS = {};
  import('/lib/assistant-change.js?v=4').then(m => { LABELS = m.LABELS; }).catch(() => {});
  const label = f => LABELS[f] || String(f || '').replace(/([A-Z])/g, ' $1').toLowerCase();
  const CHN = {web: pl ? 'czat na stronie' : 'website chat', email: 'email', instagram: 'Instagram', messenger: 'Messenger', whatsapp: 'WhatsApp'};
  const botName = id => (window.__flowKaelia?.name?.(id)) || (pl ? 'asystenta' : 'the assistant');
  const createText = a => pl ? `Utworzyć asystenta „${a.name}” (${CHN[a.channel] || a.channel})${a.copy_from ? ', z wiedzą z „' + botName(a.copy_from) + '”' : ''}` : `Create the ${CHN[a.channel] || a.channel} assistant “${a.name}”${a.copy_from ? ', copying from “' + botName(a.copy_from) + '”' : ''}`;
  const deleteText = a => pl ? `Usunąć asystenta „${botName(a.id)}”? Widget przestanie działać, klucze API zostaną cofnięte, rozmowy zostają.` : `Delete “${botName(a.id)}”? Its widget stops and API keys are revoked; conversations are kept.`;
  const changeText = a => {
    const name = (window.__flowKaelia?.bot()?.id === a.id ? window.__flowKaelia.bot().name : '') || (pl ? 'asystenta' : 'the assistant');
    const verb = a.operation === 'append' ? (pl ? 'Dopisać do' : 'Add to') : (pl ? 'Zmienić' : 'Change');
    return pl ? `${verb} ${label(a.field)} — ${name}` : `${verb} the ${label(a.field)} of ${name}`;
  };

  // ---- drawer
  const drawer = el('aside', 'fk-drawer'); drawer.id = 'fk-drawer'; drawer.setAttribute('aria-label', 'Kaelia'); drawer.dataset.open = 'false'; drawer.inert = true;
  drawer.innerHTML = `<header class="fk-head"><img src="/assets/kaelia-logo.svg" width="30" height="30" alt=""><div><h2>Kaelia</h2><small id="fk-sub"></small></div>
      <button id="fk-new" class="fk-icon" type="button" aria-label="New conversation" title="New conversation"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
      <button id="fk-close" class="fk-icon" type="button" aria-label="Close Kaelia" title="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <div id="fk-log" class="fk-log" role="log" aria-live="polite"><div id="fk-empty" class="fk-empty"><p class="fk-empty-title"></p><p class="fk-empty-text"></p><div class="fk-suggestions" role="group" aria-label="Suggestions"></div></div></div>
    <div id="fk-status" class="fk-status" role="status" aria-live="polite"></div>
    <form id="fk-form" class="fk-form"><label class="sr-only" for="fk-input">Message for Kaelia</label><div class="fk-composer"><textarea id="fk-input" rows="1" maxlength="4000"></textarea>
      <button id="fk-send" type="submit" aria-label="Send to Kaelia"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div></form>
    <small class="fk-hint"></small>`;
  document.body.append(drawer);
  const $ = id => document.getElementById(id);
  const log = $('fk-log'), empty = $('fk-empty'), input = $('fk-input'), send = $('fk-send'), status = $('fk-status');
  input.placeholder = T.placeholder; drawer.querySelector('.fk-hint').textContent = T.hint; $('fk-sub').textContent = T.sub;
  const flash = t => { status.textContent = t; };
  const pics = window.KaeliaImages?.attach({form: $('fk-form'), composer: drawer.querySelector('.fk-composer'), input, flash, pl});
  // an image Kaelia made becomes the open assistant's logo: kept as a data URL, so it outlives the 30-day link
  async function useAsLogo(url) {
    const bot = window.__flowKaelia?.bot();
    if (!bot) { flash(pl ? 'Otwórz asystenta, któremu ustawić logo.' : 'Open the assistant to set the logo on.'); throw Error('no bot'); }
    try { const value = await window.KaeliaImages.inline(url); await window.__flowKaelia.apply({id: bot.id, field: 'logo', operation: 'set', value}); flash(T.applied); }
    catch (error) { flash(T.failed + error.message); throw error; }
  }
  const save = () => { try { state ? sessionStorage.setItem(STORE, JSON.stringify(state)) : sessionStorage.removeItem(STORE); } catch {} };
  try { state = JSON.parse(sessionStorage.getItem(STORE)) || null; } catch {}

  const launchers = () => [document.getElementById('help'), document.getElementById('fk-top')].filter(Boolean);
  function setOpen(value) {
    drawer.dataset.open = String(value); drawer.inert = !value; document.body.classList.toggle('fk-open', value);
    launchers().forEach(b => b.setAttribute('aria-expanded', String(value)));
    // Kaelia and the test conversation share the right column: one closes the other
    if (value) { const dock = document.getElementById('test-dock'); if (dock && !dock.hidden) document.getElementById('test-close')?.click(); }
    if (value) { document.getElementById('help-dialog')?.setAttribute('hidden', ''); document.getElementById('editor')?.classList.remove('assistant-open'); render(); setTimeout(() => input.focus(), 50); syncThread(); }
  }
  const toggle = e => { e?.preventDefault(); e?.stopImmediatePropagation(); setOpen(drawer.dataset.open !== 'true'); };
  // the Kaelia button in the editor, and one in the top bar so she is there on the home page too
  const help = document.getElementById('help');
  if (help) { help.onclick = null; help.addEventListener('click', toggle, true); help.setAttribute('aria-controls', 'fk-drawer'); }
  const actions = document.querySelector('.flow-topbar .top-actions');
  if (actions && !document.getElementById('fk-top')) {
    const top = el('button', 'top-kaelia'); top.id = 'fk-top'; top.type = 'button'; top.setAttribute('aria-controls', 'fk-drawer'); top.setAttribute('aria-expanded', 'false');
    top.innerHTML = '<img src="/assets/kaelia-logo.svg" width="22" height="22" alt=""><span>Kaelia</span>'; top.addEventListener('click', toggle);
    actions.prepend(top);
  }
  $('fk-close').addEventListener('click', () => setOpen(false));
  // opening the test conversation closes Kaelia (flow-studio's own handler then opens the dock)
  document.getElementById('test')?.addEventListener('click', () => { const dock = document.getElementById('test-dock'); if (dock?.hidden && drawer.dataset.open === 'true') setOpen(false); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.dataset.open === 'true') setOpen(false); });
  const newThread = () => { if (busy) return; state = null; save(); flash(T.fresh); render(); input.focus(); };
  $('fk-new').addEventListener('click', () => { threads?.close(); newThread(); });
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 160) + 'px'; };
  input.addEventListener('input', grow);

  // ---- rendering
  function chip(event) {
    if (event.action === 'generate_image' && event.status === 'done' && event.shown?.image && window.KaeliaImages) return window.KaeliaImages.card(event, {pl, useAsLogo});
    const a = event.arguments || {}, failed = event.status === 'failed' || event.status === 'refused' || !!event.clientError, declined = event.status === 'declined';
    let text = event.action === 'create_assistant' ? (failed || declined ? createText(a) : (pl ? 'Utworzyła „' : 'Created “') + a.name + (pl ? '”' : '”'))
      : event.action === 'delete_assistant' ? (failed || declined ? (pl ? 'Usunięcie asystenta' : 'Deleting the assistant') : (pl ? 'Usunęła asystenta' : 'Deleted the assistant'))
      : event.action === 'change_assistant' ? (failed || declined ? changeText(a) : (pl ? 'Zmieniła ' : 'Changed the ') + label(a.field))
      : event.action === 'change_assistant_fields' ? (failed || declined ? manyText(a) : (pl ? 'Zmieniła: ' : 'Changed: ') + manyFields(a))
      : event.action === 'change_knowledge' ? (pl ? 'Artykuł wiedzy: ' : 'Knowledge article: ') + (a.title || a.id || '') : CHIP[event.action] || event.action.replace(/_/g, ' ');
    if (declined) text = (pl ? 'Nie zrobiono: ' : 'Not done: ') + text; else if (failed) text = (pl ? 'Nie udało się: ' : 'Could not: ') + text;
    const n = el('div', 'fk-chip' + (failed ? ' is-bad' : declined ? ' is-muted' : '')); n.append(el('span', 'fk-chip-icon', failed ? '!' : declined ? '–' : '✓'), el('span', '', text + (event.clientError ? ' — ' + event.clientError : ''))); return n;
  }
  function manyList(a) { try { return JSON.parse(a.changes || '[]'); } catch { return []; } }
  function manyFields(a) { return [...new Set(manyList(a).map(x => label(x.field)))].join(', '); }
  function manyText(a) { return (pl ? 'Zmienić ' : 'Change ') + (a.summary || (pl ? 'asystenta' : 'the assistant')); }
  async function preview(card, a) {
    if (a.field === undefined) return;
    try {
      const {applyAssistantChange} = await import('/lib/assistant-change.js?v=4');
      const draft = window.__flowKaelia?.draft(a.id); if (!draft) return;
      const {before, after} = applyAssistantChange(draft, a);
      const show = v => typeof v === 'string' ? (v.length > 1200 ? (a.operation === 'append' ? '…' + v.slice(-1200) : v.slice(0, 1200) + '…') : v || '—') : JSON.stringify(v);
      const grid = el('div', 'fk-diff');
      grid.append(el('span', 'fk-diff-label', T.before), el('pre', '', show(before)), el('span', 'fk-diff-label', T.after), el('pre', 'is-after', show(after)));
      if (/^#[0-9a-f]{6}$/i.test(String(after))) grid.querySelector('.is-after').prepend(Object.assign(el('i', 'fk-swatch'), {style: 'background:' + after}));
      card.querySelector('.fk-row').before(grid);
    } catch (e) { card.querySelector('.fk-row').before(el('p', 'fk-warn', e.message)); }
  }
  function confirmCard(pending, a) {
    const card = el('section', 'fk-confirm fk-transient'); card.setAttribute('role', 'group'); card.setAttribute('aria-label', T.confirm);
    if (pending.action === 'generate_image' && window.KaeliaImages) card.append(el('span', 'fk-kicker', T.confirm), window.KaeliaImages.confirm(a, pl));
    else card.append(el('span', 'fk-kicker', T.confirm), el('p', '', pending.action === 'create_assistant' ? createText(a) + '?' : pending.action === 'delete_assistant' ? deleteText(a) : pending.action === 'change_assistant' ? changeText(a) + '?' : pending.action === 'change_assistant_fields' ? manyText(a) + '?' : pending.action === 'change_knowledge' ? (pl ? 'Zapisać artykuł „' : 'Save the article “') + (a.title || a.id) + (pl ? '”?' : '”?') : pending.preview));
    const row = el('div', 'fk-row'); row.append(button(pending.action === 'delete_assistant' ? (pl ? 'Tak, usuń' : 'Yes, delete') : T.yes, 'fk-primary' + (pending.action === 'delete_assistant' ? ' is-danger' : ''), () => decide(pending.id, true)), button(T.no, 'fk-ghost', () => decide(pending.id, false)));
    card.append(row);
    if (pending.action === 'change_assistant') preview(card, a);
    if (pending.action === 'change_assistant_fields') {
      const ul = el('ul', 'fk-changes');
      for (const x of manyList(a)) { const li = el('li', '', label(x.field) + ': '); const v = String(x.value ?? ''); if (/^#[0-9a-f]{6}$/i.test(v)) li.append(Object.assign(el('i', 'fk-swatch'), {style: 'background:' + v})); li.append(el('span', '', v.length > 80 ? v.slice(0, 80) + '…' : v)); ul.append(li); }
      card.querySelector('.fk-row').before(ul);
    }
    return card;
  }
  let stick = true;
  const toBottom = () => { if (stick) log.scrollTop = log.scrollHeight; };
  log.addEventListener('scroll', () => { stick = log.scrollHeight - log.scrollTop - log.clientHeight < 80; }, {passive: true});
  log.addEventListener('load', toBottom, true);
  new MutationObserver(toBottom).observe(log, {childList: true, subtree: true});
  function render() {
    const events = state?.events || [];
    log.querySelectorAll('.fk-item,.fk-transient').forEach(n => n.remove());
    const hasUser = events.some(e => e.type === 'message' && e.role === 'user');
    empty.hidden = hasUser;
    if (!hasUser) {
      empty.querySelector('.fk-empty-title').textContent = T.title; empty.querySelector('.fk-empty-text').textContent = T.text;
      empty.querySelector('.fk-suggestions').replaceChildren(...(window.__flowKaelia?.bot() ? T.s : T.sHome).map(([l, t]) => { const b = el('button'); b.type = 'button'; b.dataset.command = t; b.append(el('b', '', l)); return b; }));
    }
    let last = '';
    events.forEach((e, i) => {
      let node = null;
      if (e.type === 'message' && e.text) {
        if (e.role === 'assistant' && i === 0) return;
        const mine = e.role === 'user'; node = el('div', 'fk-turn ' + (mine ? 'is-user' : 'is-kaelia'));
        if ((mine ? 'u' : 'k') !== last) node.append(el('span', 'fk-who', mine ? T.you : 'Kaelia'));
        node.append(rich(el('div', 'fk-msg'), e.text)); last = mine ? 'u' : 'k';
        if (mine && e.images && window.KaeliaImages) node.querySelector('.fk-msg').append(window.KaeliaImages.sent(e.images, pl));
      } else if (e.type === 'action') { node = chip(e); last = 'k'; }
      if (node) { node.classList.add('fk-item'); log.append(node); }
    });
    if (state?.pending?.kind === 'confirm') {
      const card = [...events].reverse().find(e => e.type === 'confirmation_required' && e.pending_id === state.pending.id);
      log.append(confirmCard(state.pending, card?.arguments || {}));
    }
    if (busy) { const w = el('div', 'fk-working fk-transient'); w.append(el('span', 'fk-orb'), el('span', '', T.working), el('span', 'fk-elapsed', '')); log.append(w); }
    if (stick) log.scrollTop = log.scrollHeight;
  }
  // ---- threads: the same list as in Workspace; the newest thread carries on here
  async function openThread(id, quiet) {
    if (busy || !id) return;
    setBusy(true);
    try {
      const v = await call({op: 'kaelia_open', conversationId: id});
      const events = v.events || [];
      state = {conversationId: id, events, pending: v.pending || null, applied: events.map((_, i) => i)}; save();
      if (!quiet) flash('');
    } catch (error) {
      if (error.status === 404 && state?.conversationId === id) { state = null; save(); }
      if (!quiet) flash(error.message);
    } finally { setBusy(false); }
  }
  let synced = false;
  async function syncThread() {
    if (synced) return;
    org = org || window.__flowKaelia?.org(); if (!org) return;
    synced = true;
    if (state?.conversationId) return openThread(state.conversationId, true);
    const latest = await threads?.latest();
    if (latest && !state) await openThread(latest.id, true);
  }
  const setBusy = v => {
    busy = v; clearInterval(busyTimer); busySince = v ? Date.now() : 0;
    if (v) busyTimer = setInterval(() => { const n = log.querySelector('.fk-elapsed'); if (n) { const s = Math.floor((Date.now() - busySince) / 1000); n.textContent = s >= 2 ? s + ' s' : ''; } }, 1000);
    drawer.classList.toggle('is-busy', v); input.disabled = v; send.disabled = false; pics?.disable(v);
    send.classList.toggle('is-stop', v); send.setAttribute('aria-label', v ? (pl ? 'Zatrzymaj' : 'Stop') : 'Send to Kaelia');
    send.innerHTML = v ? '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
    render();
  };

  // ---- confirmed changes, applied once by this browser with the admin's session
  async function applyChanges() {
    if (!state) return;
    state.applied = state.applied || [];
    for (const [i, e] of (state.events || []).entries()) {
      if (e.type !== 'action' || e.status !== 'done' || state.applied.includes(i) || !['change_assistant', 'change_assistant_fields', 'change_knowledge', 'create_assistant', 'delete_assistant'].includes(e.action)) continue;
      state.applied.push(i); save();
      const a = e.arguments || {};
      try {
        if (e.action === 'change_assistant') { await window.__flowKaelia.apply(a); flash(T.applied); }
        else if (e.action === 'change_assistant_fields') { await window.__flowKaelia.applyMany(a.id, a.changes); flash(T.applied); }
        else if (e.action === 'create_assistant') { await window.__flowKaelia.create(a); flash(pl ? 'Utworzono. Asystent jest otwarty jako szkic.' : 'Created. The assistant is open as a draft.'); }
        else if (e.action === 'delete_assistant') { await window.__flowKaelia.remove(a.id); flash(pl ? 'Asystent usunięty.' : 'Assistant deleted.'); }
        else {
          let r;
          if (a.action === 'create') r = await sb.from('knowledge_documents').insert({organization_id: org, title: a.title, content_text: a.content, status: 'ready', source_type: 'text'});
          else if (a.action === 'update') r = await sb.from('knowledge_documents').update({title: a.title, content_text: a.content, status: 'ready', source_type: 'text', updated_at: new Date().toISOString()}).eq('organization_id', org).eq('id', a.id);
          else if (a.action === 'delete') r = await sb.from('knowledge_documents').delete().eq('organization_id', org).eq('id', a.id);
          if (!r || r.error) throw Error(r?.error?.message || 'error');
          flash(pl ? 'Zapisano w wiedzy firmy.' : 'Saved to company knowledge.');
        }
      } catch (error) { e.clientError = String(error.message || error).slice(0, 300); save(); render(); flash(T.failed + e.clientError); }
    }
  }

  // ---- server
  let turn = null; // the AbortController of the request Kaelia is working on
  async function call(body, signal) {
    const {data} = await sb.auth.getSession(); if (!data?.session) throw Error('Sign in again.');
    org = org || window.__flowKaelia?.org(); if (!org) throw Error(pl ? 'Flow jeszcze się ładuje. Spróbuj za chwilę.' : 'Flow is still loading. Try again in a moment.');
    const response = await fetch('/api/kaelia', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + data.session.access_token},
      body: JSON.stringify({...body, kind: 'page', page: 'flow', org, bot: window.__flowKaelia?.bot()?.id}), signal});
    const value = await response.json().catch(error => { if (error.name === 'AbortError') throw error; return {}; });
    if (!response.ok || !value.ok) { const f = Error(value.error || 'Kaelia could not answer.'); f.code = value.code; f.status = response.status; throw f; }
    return value;
  }
  const rid = () => 'fk-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2));
  async function command(text) {
    const images = pics?.take() || [];
    if (!text.trim() && images.length) text = pl ? 'Spójrz na ten obraz.' : 'Look at this image.';
    if (busy || !text.trim()) return;
    flash(''); state = state || {events: [], pending: null, applied: []};
    state.events = [...(state.events || []), {type: 'message', role: 'user', text, images: images.length || undefined}];
    input.value = ''; grow(); pics?.clear(); setBusy(true);
    try {
      if (!state.conversationId) { const started = await call({op: 'kaelia_start'}); state.conversationId = started.conversationId; state.events = [...(started.events || []), ...state.events]; }
      turn = new AbortController();
      const value = await call({op: 'kaelia_send', conversationId: state.conversationId, text, images: images.length ? images : undefined, requestId: rid()}, turn.signal);
      state.events = value.events || state.events; state.pending = value.pending || null; save();
    } catch (error) {
      if (error.name === 'AbortError') { stopped(); return; }
      const l = state.events.at(-1); if (l && l.role === 'user' && l.text === text) state.events.pop();
      if (error.status === 404) state.conversationId = null;
      flash(error.code === 'KAELIA_NOT_CONFIGURED' ? T.off : error.message); input.value = text; grow(); pics?.restore(images);
    } finally { turn = null; if (busy) { setBusy(false); await applyChanges(); render(); } }
  }
  // Stop: stop waiting at once. Whatever the turn still produces is shown as history next time, never applied (changes need a fresh Yes).
  function stopped() {
    const n = (state?.events || []).length; state.applied = [...new Set([...(state.applied || []), ...Array.from({length: n + 50}, (_, i) => i)])];
    state.events = [...(state.events || []), {type: 'message', role: 'assistant', text: pl ? 'Zatrzymano. Napisz, co dalej.' : 'Stopped. Tell me what to do next.'}]; save();
    setBusy(false); flash(pl ? 'Zatrzymano.' : 'Stopped.'); input.focus();
  }
  async function decide(id, accept) {
    if (busy || !state?.conversationId) return;
    state.pending = null; setBusy(true);
    try { turn = new AbortController(); const v = await call({op: 'kaelia_confirm', conversationId: state.conversationId, pendingId: id, accept, requestId: rid()}, turn.signal); state.events = v.events || state.events; state.pending = v.pending || null; save(); }
    catch (error) { if (error.name === 'AbortError') { stopped(); return; } flash(error.message); }
    finally { turn = null; if (busy) { setBusy(false); await applyChanges(); render(); } }
  }
  const threads = window.KaeliaThreads?.attach({drawer, header: drawer.querySelector('.fk-head'), before: $('fk-new'), call, pl,
    current: () => state?.conversationId, pick: id => openThread(id), fresh: newThread});
  $('fk-form').addEventListener('submit', e => { e.preventDefault(); if (busy) { turn?.abort(); return; } command(input.value.trim()); });
  drawer.addEventListener('keydown', e => { if (e.key === 'Escape' && busy && turn) { e.preventDefault(); turn.abort(); } });
  input.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return; e.preventDefault(); if (!e.repeat) $('fk-form').requestSubmit(); });
  log.addEventListener('click', e => { const t = e.target.closest('[data-command]'); if (!t) return; const text = t.dataset.command; if (/: $/.test(text)) { input.value = text; grow(); input.focus(); } else command(text); });
  window.addEventListener('flow:ready', e => { org = e.detail?.org || org; });
  // the prompt on the Flow home page: say what to build, Kaelia does it in the side panel
  window.FlowKaelia = {open: () => setOpen(true), send: text => { synced = true; setOpen(true); command(text); }};
  const homeForm = document.getElementById('home-kaelia');
  if (homeForm) {
    const field = homeForm.querySelector('input');
    field.placeholder = pl ? 'Powiedz Kaelii, co zbudować: np. „stwórz asystenta email z wiedzą z czatu na stronie”' : 'Tell Kaelia what to build, e.g. “create an email assistant with the website chat’s knowledge”';
    homeForm.addEventListener('submit', e => { e.preventDefault(); const t = field.value.trim(); if (!t) { setOpen(true); return; } field.value = ''; window.FlowKaelia.send(t); });
    homeForm.querySelectorAll('[data-kaelia]').forEach(b => { b.textContent = pl ? b.dataset.pl : b.dataset.en; b.addEventListener('click', () => window.FlowKaelia.send(pl ? b.dataset.plText : b.dataset.enText)); });
  }
})();
