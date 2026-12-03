// Styled replacements for the browser's confirm() and alert(): same look in Flow and Workspace.
// await synvioConfirm('Delete X?', {title, ok: 'Delete', danger: true}) -> true/false; synvioAlert('Text') -> Promise.
// Kept identical in flowsynviocore/js and appsynviocore/js.
(() => {
  if (window.synvioConfirm) return;
  const css = `.sd-dialog{border:1px solid var(--line-strong,#333336);border-radius:20px;padding:0;width:min(420px,calc(100vw - 32px));background:var(--paper,var(--panel,#151516));color:var(--ink,var(--text,#ededee));box-shadow:0 24px 60px -20px #000000b3;font-family:var(--body,var(--ui-font,ui-sans-serif,system-ui,sans-serif))}
.sd-dialog::backdrop{background:#0000008c;backdrop-filter:blur(3px)}
.sd-dialog[open]{animation:sd-in .16s ease-out}
@keyframes sd-in{from{opacity:0;transform:translateY(6px) scale(.98)}}
.sd-body{padding:22px 22px 8px}
.sd-body h2{margin:0 0 8px;font-family:var(--display,inherit);font-size:19px;letter-spacing:-.02em;font-weight:650}
.sd-body p{margin:0;color:var(--soft,var(--muted,#b9b9be));line-height:1.55;font-size:14.5px;white-space:pre-line;overflow-wrap:anywhere}
.sd-actions{display:flex;justify-content:flex-end;gap:8px;padding:18px 22px 20px}
.sd-actions button{height:40px;padding:0 18px;border-radius:999px;font:inherit;font-weight:750;cursor:pointer}
.sd-cancel{border:1px solid var(--line-strong,#333336);background:transparent;color:inherit}
.sd-cancel:hover{background:var(--hover,#2c2c2f)}
.sd-ok{border:0;background:var(--btn,var(--accent,#ededee));color:var(--btn-ink,var(--accent-ink,#111112))}
.sd-ok.is-danger{background:var(--danger,var(--red,#f08b97));color:#1a0b0e}
@media (prefers-reduced-motion:reduce){.sd-dialog[open]{animation:none}}`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  const pl = /^pl\b/i.test(document.documentElement.lang || '') && /^pl\b/i.test(navigator.language || '');
  function open(message, {title = '', ok = pl ? 'Potwierdź' : 'Confirm', cancel = pl ? 'Anuluj' : 'Cancel', danger = false, alertOnly = false} = {}) {
    return new Promise(resolve => {
      const d = document.createElement('dialog'); d.className = 'sd-dialog';
      d.setAttribute('aria-labelledby', 'sd-title'); d.setAttribute('aria-describedby', 'sd-text');
      const body = document.createElement('div'); body.className = 'sd-body';
      const h = document.createElement('h2'); h.id = 'sd-title';
      const text = String(message ?? '');
      // a short question becomes the title; a long message gets a generic one
      if (title) h.textContent = title; else if (text.length <= 90) h.textContent = text; else h.textContent = alertOnly ? (pl ? 'Uwaga' : 'Heads up') : (pl ? 'Na pewno?' : 'Are you sure?');
      const p = document.createElement('p'); p.id = 'sd-text'; p.textContent = (title || text.length > 90) ? text : '';
      body.append(h); if (p.textContent) body.append(p);
      const actions = document.createElement('div'); actions.className = 'sd-actions';
      const yes = document.createElement('button'); yes.type = 'button'; yes.className = 'sd-ok' + (danger ? ' is-danger' : ''); yes.textContent = alertOnly ? 'OK' : ok;
      if (!alertOnly) { const no = document.createElement('button'); no.type = 'button'; no.className = 'sd-cancel'; no.textContent = cancel; no.onclick = () => d.close('no'); actions.append(no); }
      actions.append(yes); yes.onclick = () => d.close('yes');
      d.append(body, actions); document.body.append(d);
      d.addEventListener('close', () => { resolve(d.returnValue === 'yes' || (alertOnly && true)); d.remove(); }, {once: true});
      d.showModal(); (alertOnly ? yes : actions.querySelector('.sd-cancel')).focus();
    });
  }
  const dangerous = t => /\b(delete|remove|disconnect|trash|usu[nń]|od[łl][aą]cz)/i.test(t);
  // the button says what it does: Delete, Disconnect, Publish... when the question starts with that verb
  const verb = t => (String(t).match(/^(Delete|Remove|Disconnect|Move|Publish|Replace|Install|Allow|Turn off|Go back|Prepare)/i) || [])[1];
  window.synvioConfirm = (message, options = {}) => open(message, {danger: dangerous(String(message)), ...(verb(message) ? {ok: verb(message).replace(/^./, c => c.toUpperCase())} : {}), ...options});
  window.synvioAlert = (message, options = {}) => open(message, {...options, alertOnly: true});
})();
// synvioCopy(text, field?) -> true when copied. Falls back to execCommand; leaves the field selected for Ctrl+C when both fail.
window.synvioCopy = window.synvioCopy || (async (text, field) => {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const area = field || Object.assign(document.createElement('textarea'), {value: text});
  if (!field) { area.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.append(area); }
  area.focus(); area.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {}
  if (!field) area.remove();
  return ok;
});
