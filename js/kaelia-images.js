// Pictures with Kaelia, the same in Workspace and Flow (kept identical in both repos):
//  - attach: a paperclip in the composer, paste or drop; pictures are scaled down in the browser (longest side 1280 px)
//    and sent with the message (at most 2, JPEG under 1 MB), so Kaelia can read a screenshot, a photo or a logo;
//  - card: an image Kaelia made (generate_image) shown in the conversation, with Open and, where given, Use as logo;
//  - confirm: the words on the confirmation card before an image is made (it uses workspace credit).
(() => {
  if (window.KaeliaImages) return;
  const MAX = 2, SIDE = 1280; // what the Kaelia model step accepts: 2 pictures, each under 1 MB
  const el = (tag, className, text) => { const n = document.createElement(tag); if (className) n.className = className; if (text !== undefined) n.textContent = text; return n; };
  const css = `
.ki-tray{display:flex;gap:8px;flex-wrap:wrap;padding:0 2px 8px}
.ki-tray[hidden]{display:none}
.ki-thumb{position:relative;width:56px;height:56px;border-radius:12px;overflow:hidden;border:1px solid var(--line-strong,#333336);background:var(--field,#1c1c1f)}
.ki-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.ki-thumb button{position:absolute;top:3px;right:3px;width:20px;height:20px;border-radius:50%;border:0;background:#000000b3;color:#fff;font:600 12px/20px system-ui;cursor:pointer;padding:0}
.ki-clip.ki-clip{flex:none!important;align-self:flex-end;width:32px!important;height:32px!important;min-width:0!important;margin:0 2px 2px 0!important;padding:0!important;border:0!important;border-radius:50%!important;background:transparent!important;color:var(--muted,#9a9aa0)!important;display:grid!important;place-items:center;cursor:pointer;box-shadow:none!important}
.ki-clip.ki-clip:hover{background:var(--hover,#2c2c2f)!important;color:var(--ink,#f4f4f5)!important}
.ki-clip:disabled{opacity:.4;cursor:default}
.ki-clip.ki-clip svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ki-drop{outline:2px dashed var(--ink,#f4f4f5);outline-offset:-6px;border-radius:18px}
.ki-sent{display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:12px;opacity:.75}
.ki-card{margin:6px 0 2px;padding:10px;border-radius:18px;border:1px solid var(--line,#26262a);background:var(--paper,#161618);display:flex;flex-direction:column;gap:10px;max-width:340px}
.ki-card .ki-kicker{font-size:11.5px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;opacity:.6}
.ki-frame{border-radius:12px;overflow:hidden;background:repeating-conic-gradient(#ffffff14 0 25%,transparent 0 50%) 0 0/16px 16px,var(--field,#1c1c1f);aspect-ratio:1/1;display:grid;place-items:center}
.ki-frame.is-wide{aspect-ratio:3/2}.ki-frame.is-tall{aspect-ratio:2/3}
.ki-frame img{width:100%;height:100%;object-fit:contain;display:block}
.ki-frame .ki-gone{font-size:12.5px;opacity:.7;padding:16px;text-align:center}
.ki-card p{margin:0;font-size:12.5px;line-height:1.45;opacity:.8}
.ki-actions{display:flex;gap:6px;flex-wrap:wrap}
.ki-actions a,.ki-actions button{height:32px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;font:inherit;font-size:12.5px;font-weight:650;text-decoration:none;cursor:pointer;border:1px solid var(--line-strong,#333336);background:transparent;color:var(--ink,#f4f4f5)}
.ki-actions .ki-main{border:0;background:var(--btn,var(--ink,#f4f4f5));color:var(--btn-ink,var(--back,#0d0d0e))}
.ki-actions button:disabled{opacity:.5;cursor:default}
.ki-prompt{margin:4px 0 0;padding:8px 10px;border-radius:12px;background:var(--field,#1c1c1f);font-size:12.5px;line-height:1.45;max-height:120px;overflow:auto;white-space:pre-wrap}`;
  const style = el('style'); style.textContent = css; document.head.append(style);

  async function shrink(file) {
    if (!/^image\/(png|jpeg|webp|gif|bmp|heic|heif)$/i.test(file.type)) throw Error('type');
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close?.();
    // JPEG on a white ground (transparent logos stay readable); smaller until it fits in 1 MB
    const flat = document.createElement('canvas'); flat.width = canvas.width; flat.height = canvas.height;
    const g = flat.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, flat.width, flat.height); g.drawImage(canvas, 0, 0);
    for (const quality of [0.86, 0.75, 0.6, 0.45]) { const url = flat.toDataURL('image/jpeg', quality); if (url.length <= 1_300_000) return url; }
    throw Error('size');
  }

  function attach({form, composer, input, flash, pl}) {
    let images = [];
    const T = pl ? {add: 'Dodaj obraz', remove: 'Usuń obraz', many: 'Najwyżej 2 obrazy.', bad: 'Ten plik nie jest obrazem (PNG, JPEG, WebP).'}
      : {add: 'Attach an image', remove: 'Remove image', many: 'At most 2 images.', bad: 'That file is not an image (PNG, JPEG, WebP).'};
    const tray = el('div', 'ki-tray'); tray.hidden = true; composer.before(tray);
    const picker = el('input'); picker.type = 'file'; picker.accept = 'image/png,image/jpeg,image/webp,image/gif'; picker.multiple = true; picker.hidden = true; picker.tabIndex = -1; picker.style.cssText = 'display:none!important'; picker.setAttribute('aria-hidden', 'true'); picker.dataset.picked = '1'; // the pages' file-button decorator leaves it alone
    const clip = el('button', 'ki-clip'); clip.type = 'button'; clip.setAttribute('aria-label', T.add); clip.title = T.add;
    clip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/></svg>';
    composer.prepend(clip); form.append(picker);
    const draw = () => {
      tray.hidden = !images.length;
      tray.replaceChildren(...images.map((url, i) => {
        const t = el('div', 'ki-thumb'); const img = el('img'); img.src = url; img.alt = '';
        const x = el('button', '', '×'); x.type = 'button'; x.setAttribute('aria-label', T.remove); x.onclick = () => { images.splice(i, 1); draw(); input.focus(); };
        t.append(img, x); return t;
      }));
      clip.disabled = images.length >= MAX;
    };
    async function add(files) {
      for (const file of [...files]) {
        if (!file.type.startsWith('image/')) continue;
        if (images.length >= MAX) { flash(T.many); break; }
        try { images.push(await shrink(file)); } catch { flash(T.bad); }
      }
      draw();
    }
    clip.addEventListener('click', () => picker.click());
    picker.addEventListener('change', () => { add(picker.files); picker.value = ''; });
    input.addEventListener('paste', e => { const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/')); if (files.length) { e.preventDefault(); add(files); } });
    form.addEventListener('dragover', e => { if ([...(e.dataTransfer?.items || [])].some(i => i.kind === 'file')) { e.preventDefault(); form.classList.add('ki-drop'); } });
    form.addEventListener('dragleave', () => form.classList.remove('ki-drop'));
    form.addEventListener('drop', e => { form.classList.remove('ki-drop'); if (e.dataTransfer?.files?.length) { e.preventDefault(); add(e.dataTransfer.files); } });
    return {take: () => images.slice(), clear: () => { images = []; draw(); }, restore: list => { images = (list || []).slice(0, MAX); draw(); }, count: () => images.length,
      disable: value => { clip.disabled = value || images.length >= MAX; }};
  }

  /** The note under a sent message that had pictures. */
  function sent(count, pl) {
    const n = el('span', 'ki-sent'); n.textContent = '📎 ' + (pl ? count + (count === 1 ? ' obraz' : count < 5 ? ' obrazy' : ' obrazów') : count + (count === 1 ? ' image' : ' images')); return n;
  }

  /** An image Kaelia made: the picture, Open, and Use as logo when useAsLogo is given (it returns a promise). */
  function card(event, {pl, useAsLogo} = {}) {
    const shown = event.shown || {}, a = event.arguments || {};
    const logo = (shown.kind || a.purpose) === 'logo';
    const node = el('figure', 'ki-card');
    node.append(el('span', 'ki-kicker', logo ? (pl ? 'Logo od Kaelii' : 'Logo by Kaelia') : (pl ? 'Obraz od Kaelii' : 'Image by Kaelia')));
    const frame = el('div', 'ki-frame' + (a.size === 'landscape' && !logo ? ' is-wide' : a.size === 'portrait' && !logo ? ' is-tall' : ''));
    const img = el('img'); img.src = shown.image; img.alt = shown.title || a.prompt || ''; img.loading = 'lazy'; img.decoding = 'async';
    img.onerror = () => frame.replaceChildren(el('span', 'ki-gone', pl ? 'Link do obrazu wygasł (30 dni). Poproś Kaelię o nowy.' : 'The image link has expired (30 days). Ask Kaelia for a new one.'));
    frame.append(img); node.append(frame);
    if (shown.title) node.append(el('p', '', shown.title));
    const row = el('div', 'ki-actions');
    if (useAsLogo) {
      const use = el('button', 'ki-main', pl ? 'Użyj jako logo' : 'Use as logo'); use.type = 'button';
      use.onclick = async () => { use.disabled = true; try { await useAsLogo(shown.image); use.textContent = pl ? 'Ustawione w szkicu' : 'Set in the draft'; } catch { use.disabled = false; } };
      row.append(use);
    }
    const open = el('a', useAsLogo ? '' : 'ki-main', pl ? 'Otwórz' : 'Open'); open.href = shown.image; open.target = '_blank'; open.rel = 'noopener';
    row.append(open); node.append(row);
    return node;
  }

  /** The confirmation card's words before an image is made. */
  function confirm(args, pl) {
    const logo = args.purpose === 'logo';
    const box = el('div');
    box.append(el('p', '', pl ? `Wygenerować ${logo ? 'logo' : 'obraz'}? To zużyje trochę środków z portfela (zwykle kilka–kilkanaście centów).`
      : `Make ${logo ? 'a logo' : 'an image'}? It uses a little workspace credit (usually a few to a dozen cents).`));
    if (args.prompt) box.append(el('div', 'ki-prompt', args.prompt));
    return box;
  }

  /** A picture link as a data URL, so a logo keeps working after the link expires. */
  async function inline(url) {
    const response = await fetch(url); if (!response.ok) throw Error('download');
    const blob = await response.blob();
    return await new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(blob); });
  }

  window.KaeliaImages = {attach, card, sent, confirm, inline};
})();
