// Flow v3 interface layer: channel icons, the Kaelia button, the settings popup and styled file inputs.
// Loaded before the studio script; anything that depends on the studio waits for DOMContentLoaded.
(() => {
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const ICONS = {
    web: svg('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H12L8 20v-4H6.5A2.5 2.5 0 0 1 4 13.5Z"/>'),
    email: svg('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>'),
    instagram: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>'),
    messenger: svg('<path d="M21 11a9 9 0 0 1-9 9H8l-5 3v-7A9 9 0 1 1 21 11Z"/><path d="m7 13 4-4 3 3 3-3"/>'),
    whatsapp: svg('<path d="M4 20l1.3-4A8.5 8.5 0 1 1 8 18.7Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2Z"/>'),
    voice: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    settings: svg('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>'),
    inbox: svg('<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6H3v-6Z"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
    team: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>'),
    wallet: svg('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>'),
    chart: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    bots: svg('<rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 3v4M9 13h.01M15 13h.01"/>'),
    code: svg('<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>'),
    file: svg('<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>')
  };
  const NAMES = {web: 'Website chat', email: 'Email', instagram: 'Instagram DM', messenger: 'Messenger', whatsapp: 'WhatsApp', voice: 'Voice calls'};
  window.FlowUI = {icon: k => ICONS[k] || ICONS.web, channelName: k => NAMES[k] || NAMES.web};
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  // Theme and motion, the same keys the rest of Flow and Workspace read.
  const root = document.documentElement;
  const setTheme = t => { root.dataset.theme = t; root.style.colorScheme = t; try { localStorage.setItem('synvio-theme', t); localStorage.setItem('synvio-flow-theme', t); } catch {} document.querySelectorAll('[data-theme-choice]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeChoice === t))); };
  const motionOn = () => { try { return localStorage.getItem('synvio-motion') !== 'off'; } catch { return true; } };
  root.dataset.motion = motionOn() ? 'on' : 'off';

  // ---- file inputs: one styled button and the chosen file name, in every language
  function enhanceFile(input) {
    if (input.dataset.picked || input.closest('.file-pick')) return;
    input.dataset.picked = '1';
    const wrap = document.createElement('span'); wrap.className = 'file-pick';
    const btn = document.createElement('span'); btn.className = 'file-btn'; btn.innerHTML = ICONS.file + '<span>' + (input.multiple ? 'Choose files' : 'Choose file') + '</span>';
    const name = document.createElement('span'); name.className = 'file-name'; name.textContent = 'No file chosen';
    input.before(wrap); wrap.append(btn, input, name);
    input.addEventListener('change', () => { const f = [...(input.files || [])]; name.textContent = f.length ? f.map(x => x.name).join(', ') : 'No file chosen'; });
  }
  const scanFiles = node => (node.querySelectorAll ? node.querySelectorAll('input[type=file]') : []).forEach(enhanceFile);

  // ---- settings popup: App and Flow sections
  let dialog = null;
  const row = (href, icon, title, text, external) => '<a class="set-row" href="' + href + '"' + (external ? ' target="_blank" rel="noopener"' : '') + '><span><strong>' + title + '</strong><small>' + text + '</small></span><span class="chev">' + (external ? '↗' : '›') + '</span></a>';
  const PAGES = {
    general: {group: 'app', label: 'General', icon: 'settings', render: () => '<h2>General</h2><p class="lead">How SYNVIO looks on this device.</p><div class="set-panel"><div class="set-row"><span><strong>Theme</strong><small>Dark or light, for Flow and Workspace.</small></span><span class="seg" role="group" aria-label="Theme"><button type="button" data-theme-choice="dark">Dark</button><button type="button" data-theme-choice="light">Light</button></span></div><div class="set-row"><span><strong>Animations</strong><small>Gentle transitions and hover effects.</small></span><label class="switch"><input type="checkbox" id="set-motion" aria-label="Animations"><span></span></label></div></div>'},
    account: {group: 'app', label: 'Account', icon: 'user', render: () => '<h2>Account</h2><p class="lead">One account for Flow and Workspace.</p><div class="set-panel"><div class="set-row"><span><strong>Signed in as</strong><small id="set-email">…</small></span><button type="button" id="set-logout">Sign out</button></div></div>'},
    team: {group: 'app', label: 'Team & inbox', icon: 'team', render: () => '<h2>Team & inbox</h2><p class="lead">People who answer customers when an assistant hands over.</p><div class="set-panel">' + row('https://app.synviocore.xyz/settings.html', 'team', 'Team and roles', 'Invite people and choose what they can do.', true) + row('https://app.synviocore.xyz/inbox-setup.html', 'inbox', 'Email addresses', 'Support address, sending domain and forwarding.', true) + row('https://app.synviocore.xyz/index.html', 'inbox', 'Open Inbox', 'Where your team answers. Ready whenever you need people.', true) + '</div>'},
    billing: {group: 'app', label: 'Billing', icon: 'wallet', render: () => '<h2>Billing</h2><p class="lead">One wallet for every assistant and the team inbox.</p><div class="set-panel">' + row('https://app.synviocore.xyz/billing.html#top-up', 'wallet', 'Wallet and AI provider', 'Balance, plan and your own AI key.') + row('https://app.synviocore.xyz/usage-history.html', 'chart', 'Charge history', 'Every AI and channel charge.') + '</div>'},
    assistants: {group: 'flow', label: 'Assistants', icon: 'bots', render: () => '<h2>Assistants</h2><p class="lead">Everything your customers talk to.</p><div class="set-panel set-bots" id="set-bots"><div class="set-row"><span><small>Loading…</small></span></div></div>'},
    activity: {group: 'flow', label: 'Activity', icon: 'chart', render: () => '<h2>Activity</h2><p class="lead">What your assistants and team did.</p><div class="set-panel">' + row('https://app.synviocore.xyz/analytics.html', 'chart', 'Activity and team', 'Conversations, handoffs and answers per assistant.') + row('https://app.synviocore.xyz/usage-history.html', 'wallet', 'Usage and charges', 'Cost per assistant and channel.') + '</div>'},
    developers: {group: 'flow', label: 'Developers', icon: 'code', render: () => '<h2>Developers</h2><p class="lead">Connect your own server to an assistant.</p><div class="set-panel"><div class="set-row"><span><strong>Server API keys</strong><small>Open an assistant, then Publish › Developers. Keys are per assistant and shown once.</small></span></div>' + row('/FLOW_API.md', 'code', 'API guide', 'Endpoints, sessions and examples.', true) + '</div>'}
  };
  async function token() { try { return (await window.synvioSupabase?.auth.getSession())?.data?.session; } catch { return null; } }
  async function fill(page) {
    const main = dialog.querySelector('.set-main');
    if (page === 'general') {
      setTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
      const m = main.querySelector('#set-motion'); m.checked = motionOn();
      m.onchange = () => { root.dataset.motion = m.checked ? 'on' : 'off'; try { localStorage.setItem('synvio-motion', m.checked ? 'on' : 'off'); } catch {} };
      main.querySelectorAll('[data-theme-choice]').forEach(b => b.onclick = () => setTheme(b.dataset.themeChoice));
    }
    if (page === 'account') {
      const s = await token(); const e = main.querySelector('#set-email'); if (e) e.textContent = s?.user?.email || 'Not signed in';
      main.querySelector('#set-logout').onclick = async () => { try { await window.synvioSupabase?.auth.signOut(); } finally { location.href = '/login.html?next=/'; } };
    }
    if (page === 'assistants') {
      const box = main.querySelector('#set-bots'), s = await token();
      try {
        const r = await fetch('/api/flow', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + (s?.access_token || '')}, body: JSON.stringify({action: 'list'})});
        const data = await r.json(); if (!r.ok) throw Error(data.error || 'Unavailable');
        box.innerHTML = (data.bots || []).map(b => '<a class="set-row" href="/?bot=' + encodeURIComponent(b.id) + '"><span><strong>' + esc(b.name) + '</strong><small>' + esc(NAMES[b.draft?.channel] || NAMES.web) + '</small></span><span class="status-pill ' + (b.published ? 'live' : 'draft') + '">' + (b.published ? 'Live' : 'Draft') + '</span></a>').join('') || '<div class="set-row"><span><small>No assistants yet.</small></span></div>';
      } catch (e) { box.innerHTML = '<div class="set-row"><span><small>' + esc(e.message) + '</small></span></div>'; }
    }
  }
  function show(page) {
    if (!PAGES[page]) page = 'general';
    dialog.querySelectorAll('.set-side [data-set]').forEach(b => b.setAttribute('aria-current', String(b.dataset.set === page)));
    const main = dialog.querySelector('.set-main');
    main.innerHTML = '<button type="button" class="set-close" aria-label="Close settings">×</button>' + PAGES[page].render();
    main.querySelector('.set-close').onclick = () => dialog.close();
    fill(page);
  }
  function openSettings(page) {
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.className = 'settings-modal'; dialog.setAttribute('aria-label', 'Settings');
      const side = Object.entries(PAGES).reduce((html, [id, p], i, all) => html + (i === 0 || all[i - 1][1].group !== p.group ? '<div class="set-group">' + (p.group === 'app' ? 'App' : 'Flow') + '</div>' : '') + '<button type="button" data-set="' + id + '">' + ICONS[p.icon] + '<span>' + p.label + '</span></button>', '');
      dialog.innerHTML = '<nav class="set-side" aria-label="Settings sections"><h2 class="set-title">Settings</h2>' + side + '</nav><section class="set-main"></section>';
      dialog.querySelectorAll('.set-side [data-set]').forEach(b => b.onclick = () => show(b.dataset.set));
      dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
      document.body.append(dialog);
    }
    show(page);
    if (!dialog.open) dialog.showModal();
  }
  window.FlowUI.openSettings = openSettings;

  function init() {
    scanFiles(document);
    new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.matches?.('input[type=file]')) enhanceFile(n); else scanFiles(n); } }))).observe(document.body, {childList: true, subtree: true});
    document.addEventListener('click', e => { const t = e.target.closest('[data-open-settings]'); if (!t) return; e.preventDefault(); openSettings(t.dataset.openSettings || 'general'); });
    document.querySelectorAll('[data-theme-flip]').forEach(b => b.onclick = () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light'));
    const help = $('#help');
    if (help) { help.classList.add('kaelia-btn'); help.setAttribute('aria-label', 'Kaelia, AI agent'); help.innerHTML = '<img src="/assets/kaelia-logo.svg" alt="" width="32" height="32"><span class="kb-text"><strong>Kaelia</strong><small>AI agent</small></span>'; }
    const p = new URLSearchParams(location.search).get('settings');
    if (p !== null) openSettings(p || 'general');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

// Wallet chip: credits left, from the same light check Workspace pages make (/api/app-wallet -> app /api/wallet?gate=1).
(() => {
  const chip = document.querySelector('.flow-topbar .wallet-chip'); const sb = window.synvioSupabase;
  if (!chip || !sb) return;
  async function paint() {
    const {data} = await sb.auth.getSession(); const session = data?.session; if (!session) return;
    const r = await fetch('/api/app-wallet', {headers: {authorization: 'Bearer ' + session.access_token}, cache: 'no-store'}).catch(() => null);
    const w = r && r.ok ? await r.json().catch(() => null) : null; if (!w || w.role !== 'admin') return;
    const total = (Number(w.balanceMicroUsd || 0) + Number(w.bonusMicroUsd || 0)) / 1e6;
    chip.querySelector('.wallet-amount').textContent = '$' + Math.max(0, total).toFixed(2);
    chip.classList.toggle('is-low', total < 2);
    chip.title = total < 2 ? 'Credits are running low. Top up to keep replies going.' : 'Wallet: credits for AI replies, email and chat.';
  }
  paint().catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) paint().catch(() => {}); });
})();

// Code design: say at once when the widget CSS would be refused
(() => {
  const area = document.getElementById('custom-css'), out = document.getElementById('css-problem');
  if (!area || !out) return;
  import('/lib/assistant-change.js?v=4').then(({cssProblem}) => {
    const check = () => { out.textContent = cssProblem(area.value); area.toggleAttribute('aria-invalid', !!out.textContent); };
    ['input', 'focus', 'change'].forEach(evt => area.addEventListener(evt, check));
  }).catch(() => {});
})();
