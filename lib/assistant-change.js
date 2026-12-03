// One change to one field of an assistant's draft, as Kaelia proposes it (change_assistant).
// The same file runs on the Workspace server (checks the proposal before the admin sees it) and in Flow
// (applies it to the open draft after "Yes, do it"). Kept identical in flowsynviocore/lib and appsynviocore/lib.
export const TEXTS = {instructions: 6000, knowledge: 100000, greeting: 500, allowed: 3000, forbidden: 3000, customCss: 8000, handoffRules: 2000};

/** Widget CSS runs inside the chat window's shadow root on the customer's site: no markup, imports, scripts or outside fetches. '' when fine. */
export function cssProblem(css) {
  const s = String(css ?? '');
  if (s.length > TEXTS.customCss) return `Widget CSS can be at most ${TEXTS.customCss} characters.`;
  if (s.includes('<')) return 'Widget CSS cannot contain "<".';
  if (s.includes('\\')) return 'Write the CSS without backslash escapes.';
  if (/@import|@namespace/i.test(s)) return 'Widget CSS cannot use @import.';
  if (/expression\s*\(|javascript:|vbscript:|behavior\s*:|-moz-binding/i.test(s)) return 'That CSS is not allowed in the widget.';
  if (/url\s*\(\s*(?!['"]?(?:https:\/\/|data:image\/))/i.test(s)) return 'Images in widget CSS must be https:// or data:image/ URLs.';
  let depth = 0;
  for (const ch of s.replace(/"(?:[^"\n])*"|'(?:[^'\n])*'/g, '')) { if (ch === '{') depth++; else if (ch === '}' && --depth < 0) break; }
  if (depth !== 0) return 'The braces { } in the widget CSS do not match.';
  return '';
}
export const SETTINGS = {
  name: {type: 'text', max: 80}, subtitle: {type: 'text', max: 100}, launcher: {type: 'text', max: 24},
  mode: {type: 'enum', values: ['ai', 'hybrid', 'human']}, fallbackEmail: {type: 'text', max: 200}, fallbackPhone: {type: 'text', max: 80},
  handoffWords: {type: 'text', max: 300}, offlineMessage: {type: 'text', max: 500}, hoursEnabled: {type: 'bool'}, visitorLanguage: {type: 'bool'}, timezone: {type: 'text', max: 80},
  workDays: {type: 'text', max: 60}, openTime: {type: 'time'}, closeTime: {type: 'time'}, origins: {type: 'text', max: 1500},
  accent: {type: 'color'}, background: {type: 'color'}, text: {type: 'color'},
  // colours of the widget's parts; unset parts follow background/text/accent
  headerBackground: {type: 'color'}, headerText: {type: 'color'}, launcherBackground: {type: 'color'}, launcherText: {type: 'color'}, buttonBackground: {type: 'color'}, buttonText: {type: 'color'}, userBackground: {type: 'color'}, userText: {type: 'color'}, aiBackground: {type: 'color'}, aiText: {type: 'color'}, inputBackground: {type: 'color'}, inputText: {type: 'color'}, quickBackground: {type: 'color'}, quickText: {type: 'color'}, borderColor: {type: 'color'},
  logo: {type: 'image'},
  buttons: {type: 'text', max: 400, empty: true}, handoffButton: {type: 'bool'}, corner: {type: 'enum', values: ['bottom-right', 'bottom-left']},
  format: {type: 'enum', values: ['floating', 'modal', 'drawer', 'inline']}, icon: {type: 'enum', values: ['chat', 'spark', 'dot']}, motion: {type: 'enum', values: ['slide', 'scale', 'none']}
};
export const FIELDS = [...Object.keys(TEXTS), ...Object.keys(SETTINGS)];
export const LABELS = {instructions: 'instructions', knowledge: 'knowledge', greeting: 'greeting', allowed: 'allowed topics', forbidden: 'forbidden topics',
  name: 'name', subtitle: 'subtitle', launcher: 'launcher text', mode: 'conversation mode', fallbackEmail: 'contact email', fallbackPhone: 'contact phone',
  handoffWords: 'handoff words', offlineMessage: 'offline message', hoursEnabled: 'working hours', timezone: 'time zone', workDays: 'working days',
  openTime: 'opening time', closeTime: 'closing time', origins: 'allowed websites', accent: 'accent colour', background: 'background colour', text: 'text colour',
  logo: 'logo', format: 'widget format', icon: 'launcher icon', motion: 'animation', customCss: 'widget CSS', handoffRules: 'handoff rules', visitorLanguage: 'reply in the visitor\'s language', buttons: 'quick replies', handoffButton: '"Talk to a person" button', corner: 'widget corner',
  headerBackground: 'header colour', headerText: 'header text colour', launcherBackground: 'launcher button colour', launcherText: 'launcher text colour', buttonBackground: 'send button colour', buttonText: 'send button text colour', userBackground: 'visitor bubble colour', userText: 'visitor bubble text colour', aiBackground: 'assistant bubble colour', aiText: 'assistant bubble text colour', inputBackground: 'message field colour', inputText: 'message field text colour', quickBackground: 'quick reply colour', quickText: 'quick reply text colour', borderColor: 'border colour'};

/** Returns {next, field, before, after} or throws an Error whose message Kaelia can repeat. Never changes `draft`. */
export function applyAssistantChange(draft, input) {
  const field = input?.field, operation = input?.operation || 'set', value = typeof input?.value === 'string' ? input.value : input?.value;
  if (!FIELDS.includes(field)) throw Error('Unknown field. Use one of: ' + FIELDS.join(', ') + '.');
  if (!['set', 'append', 'replace'].includes(operation)) throw Error('Unknown operation. Use set, append or replace.');
  const next = structuredClone(draft || {}), before = next[field];
  if (TEXTS[field]) {
    if (typeof value !== 'string') throw Error('Give the text in value.');
    const old = typeof before === 'string' ? before : '';
    if (operation === 'set') next[field] = value;
    else if (operation === 'append') next[field] = old ? old.replace(/\s*$/, '') + '\n\n' + value.trim() : value.trim();
    else {
      const find = input.find;
      if (typeof find !== 'string' || !find) throw Error('For replace give find: the exact passage to replace.');
      const at = old.indexOf(find);
      if (at < 0) throw Error('The passage in find is not in the current ' + LABELS[field] + '. Read the assistant again and copy it exactly.');
      if (old.indexOf(find, at + 1) >= 0) throw Error('The passage in find appears more than once. Make it longer so it matches one place.');
      next[field] = old.slice(0, at) + value + old.slice(at + find.length);
    }
    if (next[field].length > TEXTS[field]) throw Error(`The ${LABELS[field]} would be longer than ${TEXTS[field]} characters.`);
    if (field === 'customCss') { const problem = cssProblem(next[field]); if (problem) throw Error(problem); }
    if (field !== 'knowledge' && field !== 'greeting' && field !== 'customCss' && field !== 'handoffRules' && operation === 'set' && !next[field].trim() && old.trim()) throw Error('Setting ' + LABELS[field] + ' to empty text needs a clear request; use a short replacement instead.');
  } else {
    if (operation !== 'set') throw Error('Settings take operation set.');
    const rule = SETTINGS[field];
    let v = value;
    if (rule.type === 'bool') { if (v === 'true' || v === true) v = true; else if (v === 'false' || v === false) v = false; else throw Error('Use true or false for ' + LABELS[field] + '.'); }
    else if (typeof v !== 'string') throw Error('Give the value as text.');
    else if (rule.type === 'image') {
      v = v.trim();
      const upload = /^data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 3000000;
      let link = false; try { link = v.length <= 2000 && new URL(v).protocol === 'https:'; } catch {}
      if (v && !upload && !link) throw Error('The logo must be an https image link or an image under 2 MB.');
    }
    else v = v.trim();
    if (rule.type === 'text' && v.length > rule.max) throw Error(`${LABELS[field]} can be at most ${rule.max} characters.`);
    if (rule.type === 'color' && !/^#[0-9a-fA-F]{6}$/.test(v)) throw Error('Use a #rrggbb colour for ' + LABELS[field] + '.');
    if (rule.type === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw Error('Use HH:MM for ' + LABELS[field] + '.');
    if (rule.type === 'enum' && !rule.values.includes(v)) throw Error(`${LABELS[field]} must be one of: ${rule.values.join(', ')}.`);
    if (field === 'fallbackEmail' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw Error('That contact email does not look valid.');
    if (field === 'corner') { const x = v === 'bottom-left' ? 0 : 100; next.wx = x; next.lx = x; next.ly = 100; next.corner = v; return {next, field, before, after: v}; }
    next[field] = v;
    if (next.hoursEnabled && next.openTime && next.closeTime && next.closeTime <= next.openTime) throw Error('Closing time must be later than opening time.');
  }
  return {next, field, before, after: next[field]};
}

export const MAX_CHANGES = 20;
/** Several changes to one draft, confirmed once (change_assistant_fields): JSON text or an array of {field, operation, find, value}. */
export function parseChanges(changes) {
  let list = changes;
  if (typeof list === 'string') { try { list = JSON.parse(list); } catch { throw Error('changes must be a JSON list of {"field","operation","value"}.'); } }
  if (!Array.isArray(list) || !list.length) throw Error('Give at least one change.');
  if (list.length > MAX_CHANGES) throw Error('At most ' + MAX_CHANGES + ' changes at once.');
  return list.map(x => ({field: x?.field, operation: x?.operation || 'set', find: x?.find, value: typeof x?.value === 'boolean' ? String(x.value) : x?.value}));
}
/** Applies them in order to a copy of the draft. Returns {next, fields} or throws with the first problem. */
export function applyAssistantChanges(draft, changes) {
  let next = draft || {}; const fields = [];
  for (const change of parseChanges(changes)) {
    try { next = applyAssistantChange(next, change).next; } catch (error) { throw Error((LABELS[change.field] || change.field || 'change') + ': ' + error.message); }
    if (!fields.includes(change.field)) fields.push(change.field);
  }
  return {next, fields};
}
