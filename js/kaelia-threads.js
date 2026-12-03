// Kaelia threads: the person's saved conversations with Kaelia, newest first, shared by Workspace and Flow.
// The list lives with Kaelia (per signed-in person); long threads are compacted there, so returning to one keeps its context.
// KaeliaThreads.attach({drawer, header, call, current, pick, fresh, pl}) -> {open, close, latest}
// Kept identical in appsynviocore/js and flowsynviocore/js.
(() => {
  if (window.KaeliaThreads) return;
  const css = `.kt-toggle[aria-expanded="true"]{background:var(--hover,#2c2c2f)}
.kt-panel{position:absolute;left:0;right:0;bottom:0;z-index:6;display:flex;flex-direction:column;background:var(--paper,var(--panel,#151516));background:inherit;border-top:1px solid var(--line,#26262a);animation:kt-in .14s ease-out}
.kt-panel[hidden]{display:none}
@keyframes kt-in{from{opacity:0;transform:translateY(-4px)}}
.kt-top{display:flex;align-items:center;gap:8px;padding:14px 16px 10px}
.kt-top h3{margin:0;flex:1;font-family:var(--display,inherit);font-size:15px;font-weight:650;letter-spacing:-.01em}
.kt-new{height:32px;padding:0 14px;border-radius:999px;border:0;background:var(--btn,var(--accent,#ededee));color:var(--btn-ink,var(--accent-ink,#111112));font:inherit;font-size:13px;font-weight:750;cursor:pointer}
.kt-list{list-style:none;margin:0;padding:0 8px 16px;overflow:auto;flex:1}
.kt-list li{margin:0}
.kt-row{display:block;width:100%;text-align:left;padding:10px 12px;border:0;border-radius:12px;background:transparent;color:inherit;font:inherit;cursor:pointer}
.kt-row:hover,.kt-row:focus-visible{background:var(--hover,#2c2c2f);outline:none}
.kt-row.is-current{background:var(--field,var(--panel-2,#1d1d1f))}
.kt-title{display:block;font-size:14px;font-weight:600;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kt-meta{display:block;margin-top:3px;font-size:12px;color:var(--muted,#8e8e94)}
.kt-note{padding:18px 16px;color:var(--muted,#8e8e94);font-size:13.5px;line-height:1.5}
.kt-group{padding:12px 12px 4px;font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#8e8e94)}
@media (prefers-reduced-motion:reduce){.kt-panel{animation:none}}`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  const ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h10M4 18h7"/></svg>';

  function ago(seconds, pl) {
    const s = Math.max(0, Date.now() / 1000 - seconds), m = Math.round(s / 60), h = Math.round(s / 3600), d = Math.round(s / 86400);
    if (s < 60) return pl ? 'przed chwilą' : 'just now';
    if (m < 60) return pl ? `${m} min temu` : `${m} min ago`;
    if (h < 24) return pl ? `${h} godz. temu` : `${h} h ago`;
    if (d < 7) return pl ? (d === 1 ? 'wczoraj' : `${d} dni temu`) : (d === 1 ? 'yesterday' : `${d} days ago`);
    return new Date(seconds * 1000).toLocaleDateString(pl ? 'pl-PL' : undefined, {day: 'numeric', month: 'short'});
  }
  const group = (seconds, pl) => {
    const days = (new Date().setHours(0, 0, 0, 0) - new Date(seconds * 1000).setHours(0, 0, 0, 0)) / 86400000;
    return days <= 0 ? (pl ? 'Dziś' : 'Today') : days === 1 ? (pl ? 'Wczoraj' : 'Yesterday') : days < 7 ? (pl ? 'Ten tydzień' : 'This week') : (pl ? 'Wcześniej' : 'Earlier');
  };

  window.KaeliaThreads = {
    attach({drawer, header, before, call, current, pick, fresh, pl}) {
      const toggle = document.createElement('button');
      toggle.type = 'button'; toggle.className = (before?.className || 'k-icon') + ' kt-toggle';
      toggle.setAttribute('aria-label', pl ? 'Wątki' : 'Threads'); toggle.title = pl ? 'Wątki' : 'Threads';
      toggle.setAttribute('aria-expanded', 'false'); toggle.innerHTML = ICON;
      before ? before.before(toggle) : header.append(toggle);
      const panel = document.createElement('section');
      panel.className = 'kt-panel'; panel.hidden = true; panel.setAttribute('aria-label', pl ? 'Wątki z Kaelią' : 'Threads with Kaelia');
      panel.innerHTML = `<div class="kt-top"><h3></h3><button type="button" class="kt-new"></button></div><ul class="kt-list"></ul>`;
      panel.querySelector('h3').textContent = pl ? 'Wątki' : 'Threads';
      panel.querySelector('.kt-new').textContent = pl ? 'Nowy wątek' : 'New thread';
      drawer.append(panel);
      const list = panel.querySelector('.kt-list');
      const note = text => { const li = document.createElement('li'); li.className = 'kt-note'; li.textContent = text; list.replaceChildren(li); };
      let cache = null;
      async function threads() { const value = await call({op: 'kaelia_threads'}); cache = value.threads || []; return cache; }
      function show(rows) {
        if (!rows.length) return note(pl ? 'Nie ma jeszcze zapisanych wątków. Napisz do Kaelii, a rozmowa pojawi się tutaj.' : 'No saved threads yet. Write to Kaelia and the conversation appears here.');
        const items = []; let last = '';
        for (const t of rows) {
          const g = group(t.updatedAt, pl);
          if (g !== last) { const h = document.createElement('li'); h.className = 'kt-group'; h.textContent = g; items.push(h); last = g; }
          const li = document.createElement('li'), b = document.createElement('button');
          b.type = 'button'; b.className = 'kt-row' + (t.id === current() ? ' is-current' : ''); b.dataset.thread = t.id;
          const title = document.createElement('span'); title.className = 'kt-title'; title.textContent = t.title || (pl ? 'Rozmowa' : 'Conversation');
          const meta = document.createElement('span'); meta.className = 'kt-meta';
          meta.textContent = ago(t.updatedAt, pl) + ' · ' + (pl ? `${t.turns} ${t.turns === 1 ? 'wiadomość' : t.turns < 5 ? 'wiadomości' : 'wiadomości'}` : `${t.turns} message${t.turns === 1 ? '' : 's'}`);
          if (t.id === current()) b.setAttribute('aria-current', 'true');
          b.append(title, meta); li.append(b); items.push(li);
        }
        list.replaceChildren(...items);
      }
      function place() { const head = header.closest('header') || header; panel.style.top = (head.offsetTop + head.offsetHeight) + 'px'; }
      async function open() {
        place(); panel.hidden = false; toggle.setAttribute('aria-expanded', 'true');
        if (cache) show(cache); else note(pl ? 'Wczytuję wątki…' : 'Loading threads…');
        try { show(await threads()); panel.querySelector('.kt-row')?.focus(); }
        catch (error) { note(error.message || (pl ? 'Nie udało się wczytać wątków.' : 'Could not load threads.')); }
      }
      function close() { panel.hidden = true; toggle.setAttribute('aria-expanded', 'false'); }
      toggle.addEventListener('click', () => panel.hidden ? open() : close());
      panel.querySelector('.kt-new').addEventListener('click', () => { close(); fresh(); });
      list.addEventListener('click', event => { const row = event.target.closest('[data-thread]'); if (!row) return; close(); pick(row.dataset.thread); });
      // Escape closes the list before the drawer
      drawer.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { event.stopPropagation(); close(); toggle.focus(); } });
      return {open, close, isOpen: () => !panel.hidden,
        // the newest thread, when it was used recently: Kaelia carries on where the person left off, also between Flow and Workspace
        latest: async (hours = 12) => { try { const t = (await threads())[0]; return t && Date.now() / 1000 - t.updatedAt < hours * 3600 ? t : null; } catch { return null; } }};
    }
  };
})();
