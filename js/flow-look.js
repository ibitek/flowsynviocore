// Look designer, Kaelia style: describe a look and Kaelia sets it up, device switch above the preview,
// readable values next to every slider and colour, and a Code tab with a small CSS editor.
// It only decorates the existing [data-config] fields; flow-studio.js still reads and saves them.
(() => {
  const panel = document.querySelector('[data-panel="design"]');
  const controls = panel?.querySelector('.controls');
  if (!controls) return;
  const pl = /^pl\b/i.test(navigator.language || '');
  const el = (tag, className, text) => { const n = document.createElement(tag); if (className) n.className = className; if (text !== undefined) n.textContent = text; return n; };
  const fire = (node, type = 'input') => node.dispatchEvent(new Event(type, {bubbles: true}));

  // ---- 1. Kaelia designs it
  const ask = el('form', 'look-ask');
  ask.innerHTML = '<div class="look-ask-row"><img src="/assets/kaelia-logo.svg" width="22" height="22" alt=""><input maxlength="400" aria-label="Describe the look for Kaelia"><button type="submit"></button></div><div class="look-ask-chips"></div>';
  const field = ask.querySelector('input');
  field.placeholder = pl ? 'Opisz wygląd, Kaelia go ustawi…' : 'Describe a look, Kaelia sets it up…';
  ask.querySelector('button').textContent = pl ? 'Zrób' : 'Do it';
  const ideas = pl ? [
    ['Ciemny motyw', 'Ustaw temu asystentowi elegancki ciemny motyw: tło, tekst, dymki i akcent, z dobrym kontrastem.'],
    ['Zaokrąglone dymki', 'Zaokrąglij dymki wiadomości tego asystenta i dodaj im delikatny cień (CSS).'],
    ['Gradient w nagłówku', 'Dodaj w CSS tego asystenta gradient w nagłówku czatu w kolorze akcentu.'],
    ['Pod moją markę', 'Dopasuj kolory tego asystenta do mojej marki. Najpierw zapytaj mnie o kolor marki.']
  ] : [
    ['Dark theme', 'Give this assistant an elegant dark theme: background, text, bubbles and accent, with good contrast.'],
    ['Rounder bubbles', 'Make this assistant’s message bubbles rounder with a soft shadow (CSS).'],
    ['Gradient header', 'Add a header gradient in the accent colour to this assistant’s CSS.'],
    ['Match my brand', 'Match this assistant’s colours to my brand. Ask me for the brand colour first.']
  ];
  const kaelia = text => { if (window.FlowKaelia) window.FlowKaelia.send(text); };
  ask.querySelector('.look-ask-chips').append(...ideas.map(([label, text]) => { const b = el('button', '', label); b.type = 'button'; b.onclick = () => kaelia(text); return b; }));
  ask.addEventListener('submit', e => { e.preventDefault(); const t = field.value.trim(); if (!t) return; field.value = ''; kaelia((pl ? 'W wyglądzie tego asystenta: ' : 'In this assistant’s look: ') + t); });
  controls.prepend(ask);

  // ---- 2. values next to sliders and colours
  const unit = key => /^(wx|wy|lx|ly)$/.test(key) ? '%' : 'px';
  controls.querySelectorAll('input[type=range]').forEach(input => {
    const label = input.closest('label'); if (!label || label.querySelector('output')) return;
    const out = el('output', 'range-value'); out.dataset.for = input.dataset.config || ''; input.before(out);
  });
  controls.querySelectorAll('input[type=color]').forEach(input => {
    const label = input.closest('label'); if (!label) return;
    label.classList.add('swatch-field');
    const name = [...label.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
    if (name.length) { const span = el('span', 'swatch-name'); name.forEach(n => span.append(n)); label.prepend(span); }
    const hex = el('code', 'swatch-hex'); input.after(hex);
  });
  function sync() {
    if (panel.hidden) return;
    controls.querySelectorAll('output.range-value').forEach(out => {
      const input = out.parentElement.querySelector('input[type=range]'); const v = Number(input?.value);
      out.textContent = Number.isFinite(v) ? Math.round(v) + ' ' + unit(input.dataset.config) : '—';
    });
    controls.querySelectorAll('[data-output]').forEach(out => { if (/NaN/.test(out.textContent)) { const input = out.parentElement.querySelector('input'); out.textContent = Math.round(Number(input?.value) || 0) + ' px'; } });
    controls.querySelectorAll('.swatch-field').forEach(label => { const input = label.querySelector('input[type=color]'), hex = label.querySelector('.swatch-hex'); if (input && hex) hex.textContent = input.value.toUpperCase(); });
  }
  controls.addEventListener('input', sync);
  // fields are filled by the studio without events (opening an assistant, Kaelia's changes): keep the labels in step
  setInterval(sync, 600);

  // ---- 3. tabs as one segmented control, with Code
  const tabs = controls.querySelector('.tabs');
  tabs?.classList.add('look-tabs');

  // ---- 4. device switch above the preview
  const toolbar = panel.querySelector('.preview-toolbar');
  const width = document.getElementById('viewport-width'), height = document.getElementById('viewport-height'), device = document.getElementById('design-device');
  if (toolbar && width && height) {
    const sizes = [['desktop', pl ? 'Komputer' : 'Desktop', 1440, 900], ['tablet', 'Tablet', 820, 1180], ['phone', pl ? 'Telefon' : 'Phone', 390, 844]];
    const group = el('div', 'look-devices'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', pl ? 'Podgląd na urządzeniu' : 'Preview device');
    const ICON = {desktop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', tablet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>', phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'};
    const buttons = sizes.map(([key, label, w, h]) => {
      const b = el('button'); b.type = 'button'; b.dataset.device = key; b.title = `${label} · ${w} × ${h}`;
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[key]}</svg><span></span>`; b.querySelector('span').textContent = label;
      b.onclick = () => {
        width.value = w; height.value = h; fire(width, 'change'); fire(height, 'change'); fire(width); fire(height);
        if (device && device.value !== key) { device.value = key; fire(device, 'change'); }
        mark();
      };
      return b;
    });
    const mark = () => buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.device === (Number(width.value) <= 600 ? 'phone' : Number(width.value) <= 1024 ? 'tablet' : 'desktop'))));
    group.append(...buttons); toolbar.prepend(group); mark();
    [width, height].forEach(n => n.addEventListener('change', mark));
    const advanced = el('details', 'look-viewport'); const sum = el('summary', '', pl ? 'Własny rozmiar' : 'Custom size');
    advanced.append(sum, ...[...toolbar.querySelectorAll(':scope > label, #rotate-preview')]);
    toolbar.querySelector('#preview-scale')?.before(advanced);
  }

  // ---- 5. Code editor
  const area = document.getElementById('custom-css');
  if (area) {
    const wrap = el('div', 'css-editor');
    const gutter = el('div', 'css-gutter'); gutter.setAttribute('aria-hidden', 'true');
    area.before(wrap); wrap.append(gutter, area);
    const lines = () => { const n = area.value.split('\n').length; if (gutter.childElementCount !== n) gutter.textContent = Array.from({length: Math.max(n, 1)}, (_, i) => i + 1).join('\n'); gutter.scrollTop = area.scrollTop; };
    area.addEventListener('input', lines); area.addEventListener('scroll', () => { gutter.scrollTop = area.scrollTop; });
    setInterval(() => { if (!panel.hidden) lines(); }, 800);
    area.addEventListener('keydown', e => {
      if (e.key !== 'Tab' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); const {selectionStart: a, selectionEnd: b} = area;
      area.setRangeText('  ', a, b, 'end'); fire(area);
    });
    const snippets = [
      [pl ? 'Zaokrąglone dymki' : 'Round bubbles', '.bubble { border-radius: 18px 18px 18px 6px; }\n.bubble.user { border-radius: 18px 18px 6px 18px; }'],
      [pl ? 'Gradient nagłówka' : 'Header gradient', '.head { background: linear-gradient(135deg, var(--a), #111112); color: #fff; }'],
      [pl ? 'Szkło' : 'Glass', '.chat { background: color-mix(in srgb, #ffffff 82%, transparent); backdrop-filter: blur(18px); }'],
      [pl ? 'Duży launcher' : 'Big launcher', '.launch { padding: 18px 26px; font-size: 16px; }']
    ];
    const bar = el('div', 'css-snippets');
    bar.append(el('span', '', pl ? 'Wstaw:' : 'Insert:'), ...snippets.map(([label, code]) => { const b = el('button', '', label); b.type = 'button'; b.onclick = () => { area.value = (area.value.trim() ? area.value.replace(/\s*$/, '') + '\n\n' : '') + code + '\n'; fire(area); lines(); area.focus(); }; return b; }));
    const askCss = el('button', 'css-ask', pl ? 'Poproś Kaelię o CSS' : 'Ask Kaelia for CSS'); askCss.type = 'button';
    // the describe-it field at the top, ready for a CSS request (no browser prompt)
    askCss.onclick = () => { field.value = pl ? 'Napisz CSS: ' : 'Write CSS: '; ask.scrollIntoView({block: 'nearest', behavior: 'smooth'}); field.focus(); field.setSelectionRange(field.value.length, field.value.length); };
    bar.append(askCss);
    wrap.after(bar);
    lines();
  }
})();
