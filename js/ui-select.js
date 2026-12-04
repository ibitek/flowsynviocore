// Styled option lists for every <select>: the closed control stays as styled by the page, only the open list is ours
// (the system list ignores the dark theme). Phones keep the native picker. Same file in Flow and App.
(() => {
  if (window.synvioSelect || matchMedia('(pointer: coarse)').matches) return;
  let open = null; // {select, menu, items, active}

  const style = document.createElement('style');
  style.textContent = `
.us-menu{position:fixed;z-index:2147483000;min-width:160px;max-height:min(340px,60vh);overflow:auto;padding:5px;border:1px solid var(--us-line);border-radius:12px;
  background:var(--us-bg);color:var(--us-ink);box-shadow:0 18px 50px rgba(0,0,0,.38),0 2px 8px rgba(0,0,0,.2);font:inherit;font-size:13.5px;animation:us-in .12s ease-out}
.us-menu [role=option]{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.us-menu [role=option][aria-selected=true]{font-weight:650}
.us-menu [role=option][aria-selected=true]::after{content:"";width:6px;height:6px;margin-left:auto;border-radius:50%;background:currentColor;opacity:.75}
.us-menu [role=option].active{background:color-mix(in srgb,currentColor 11%,transparent)}
.us-menu [role=option][aria-disabled=true]{opacity:.45;cursor:default}
.us-menu .us-group{padding:8px 10px 4px;font-size:11.5px;font-weight:650;letter-spacing:.04em;text-transform:uppercase;opacity:.6}
@keyframes us-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}`;
  document.head.append(style);

  const solid = color => color && !/rgba\(.*,\s*0\)$|transparent/.test(color);
  function colours(select) {
    // take the page's colours: the control's own background, or the first solid one behind it
    const cs = getComputedStyle(select);
    let bg = cs.backgroundColor, node = select;
    while (!solid(bg) && (node = node.parentElement)) bg = getComputedStyle(node).backgroundColor;
    return {bg: solid(bg) ? bg : '#18181b', ink: cs.color || '#ededee', line: solid(cs.borderColor) ? cs.borderColor : 'rgba(127,127,127,.3)'};
  }

  function close(focus = true) {
    if (!open) return;
    const {select, menu} = open; open = null;
    menu.remove();
    if (focus) select.focus({preventScroll: true});
  }
  function choose(index) {
    if (!open) return;
    const {select} = open, option = select.options[index];
    if (!option || option.disabled) return;
    const changed = select.selectedIndex !== index;
    select.selectedIndex = index;
    close();
    if (changed) { select.dispatchEvent(new Event('input', {bubbles: true})); select.dispatchEvent(new Event('change', {bubbles: true})); }
  }
  function highlight(i) {
    if (!open) return;
    open.items.forEach(item => item.classList.toggle('active', +item.dataset.index === i));
    open.active = i;
    open.items.find(item => +item.dataset.index === i)?.scrollIntoView({block: 'nearest'});
  }
  function step(dir) {
    const items = open.items.filter(item => item.getAttribute('aria-disabled') !== 'true');
    if (!items.length) return;
    const at = items.findIndex(item => +item.dataset.index === open.active);
    highlight(+items[Math.max(0, Math.min(items.length - 1, at < 0 ? 0 : at + dir))].dataset.index);
  }

  function show(select) {
    close(false);
    if (select.disabled || !select.options.length) return;
    const menu = document.createElement('div'), items = [];
    menu.className = 'us-menu'; menu.setAttribute('role', 'listbox');
    const c = colours(select);
    menu.style.setProperty('--us-bg', c.bg); menu.style.setProperty('--us-ink', c.ink); menu.style.setProperty('--us-line', c.line);
    let group = null;
    [...select.options].forEach((option, index) => {
      if (option.hidden) return;
      const parent = option.parentElement;
      if (parent.tagName === 'OPTGROUP' && parent !== group) {
        group = parent; const head = document.createElement('div'); head.className = 'us-group'; head.textContent = parent.label; menu.append(head);
      }
      const item = document.createElement('div');
      item.setAttribute('role', 'option'); item.dataset.index = index; item.textContent = option.textContent;
      item.setAttribute('aria-selected', String(index === select.selectedIndex));
      if (option.disabled || parent.disabled) item.setAttribute('aria-disabled', 'true');
      item.addEventListener('mousedown', e => e.preventDefault());
      item.addEventListener('click', () => choose(index));
      item.addEventListener('mousemove', () => open && open.active !== index && highlight(index));
      menu.append(item); items.push(item);
    });
    document.body.append(menu);
    const r = select.getBoundingClientRect();
    menu.style.minWidth = Math.max(160, r.width) + 'px';
    const below = innerHeight - r.bottom - 8, above = r.top - 8, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = (h > below && above > below ? Math.max(8, r.top - h - 4) : r.bottom + 4) + 'px';
    open = {select, menu, items, active: -1};
    highlight(select.selectedIndex);
  }

  const enhanced = select => select instanceof HTMLSelectElement && !select.multiple && select.size <= 1 && !select.hasAttribute('data-native');
  document.addEventListener('mousedown', e => {
    const select = e.target.closest?.('select');
    if (select && enhanced(select)) {
      e.preventDefault(); // no system list
      if (open?.select === select) close(); else { select.focus({preventScroll: true}); show(select); }
      return;
    }
    if (open && !open.menu.contains(e.target)) close(false);
  }, true);
  document.addEventListener('keydown', e => {
    if (open) {
      if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); highlight(open.items[0] ? +open.items[0].dataset.index : -1); }
      else if (e.key === 'End') { e.preventDefault(); const last = open.items.at(-1); if (last) highlight(+last.dataset.index); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(open.active); }
      else if (e.key.length === 1) {
        const hit = open.items.find(item => item.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()));
        if (hit) highlight(+hit.dataset.index);
      }
      return;
    }
    const select = e.target;
    if (enhanced(select) && (e.key === ' ' || e.key === 'Enter' || (e.altKey && e.key === 'ArrowDown') || e.key === 'F4')) { e.preventDefault(); show(select); }
  }, true);
  addEventListener('resize', () => close(false));
  document.addEventListener('scroll', e => { if (open && !open.menu.contains(e.target)) close(false); }, true);
  window.synvioSelect = {close};
})();
