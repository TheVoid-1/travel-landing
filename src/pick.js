// Replaces a <select> with a select-only combobox drawn in the page's own type (ARIA APG pattern).
// The select stays in the form, hidden, and holds the value.
export function pick(select) {
  const label = document.querySelector(`label[for="${select.id}"]`), options = [...select.options].filter((o) => o.value);
  const box = document.createElement('div'), button = document.createElement('button'), text = document.createElement('span'), list = document.createElement('ul');
  const id = select.id;
  label.id = `${id}-label`; label.htmlFor = `${id}-pick`;
  box.className = 'pick';
  button.type = 'button'; button.id = `${id}-pick`; button.append(text);
  for (const [k, v] of Object.entries({ role: 'combobox', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': `${id}-list`, 'aria-labelledby': label.id, 'aria-required': 'true' })) button.setAttribute(k, v);
  list.id = `${id}-list`; list.hidden = true; list.setAttribute('role', 'listbox'); list.setAttribute('aria-labelledby', label.id); list.dataset.lenisPrevent = '';
  const items = options.map((o, i) => { const li = document.createElement('li'); li.id = `${id}-o${i}`; li.setAttribute('role', 'option'); li.textContent = o.text; list.append(li); return li; });
  box.append(button, list); select.after(box); select.hidden = true;

  let at = -1, typed = '', timer;
  const isOpen = () => !list.hidden, chosen = () => options.findIndex((o) => o.selected);
  const sync = () => { const i = chosen(); text.textContent = select.selectedOptions[0]?.text ?? ''; items.forEach((li, k) => li.setAttribute('aria-selected', String(k === i))); };
  const move = (i) => {
    at = Math.max(0, Math.min(items.length - 1, i));
    items.forEach((li, k) => li.classList.toggle('on', k === at));
    button.setAttribute('aria-activedescendant', items[at].id);
    const li = items[at]; // scroll the list only, never the page
    if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop; else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight;
  };
  const open = (i = Math.max(0, chosen())) => {
    list.hidden = false; list.style.maxHeight = ''; list.classList.remove('up');
    const r = button.getBoundingClientRect(), gap = 20, below = innerHeight - r.bottom - gap, above = r.top - gap, need = list.scrollHeight;
    const up = need > below && above > below;
    list.classList.toggle('up', up); list.style.maxHeight = `${Math.max(140, Math.min(need, up ? above : below))}px`;
    button.setAttribute('aria-expanded', 'true'); move(i);
  };
  const close = () => { typed = ''; list.hidden = true; button.setAttribute('aria-expanded', 'false'); button.removeAttribute('aria-activedescendant'); };
  const choose = (i) => { options[i].selected = true; sync(); close(); select.dispatchEvent(new Event('input', { bubbles: true })); };
  const type = (c) => {
    clearTimeout(timer); timer = setTimeout(() => { typed = ''; }, 600); typed += c.toLowerCase();
    const same = [...typed].every((x) => x === typed[0]), q = same ? typed[0] : typed, from = isOpen() ? at : chosen();
    for (let k = same ? 1 : 0; k <= items.length; k++) { const i = (Math.max(from, same ? -1 : 0) + k + items.length) % items.length; if (options[i].text.toLowerCase().startsWith(q)) return isOpen() ? move(i) : open(i); }
  };
  button.addEventListener('click', () => (isOpen() ? close() : open()));
  button.addEventListener('blur', close);
  button.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) return;
    const k = e.key, was = isOpen();
    if (k === 'Tab') { if (was) choose(at); return; }
    if (k === 'Escape') { if (!was) return; close(); }
    else if (was && (k === 'Enter' || (k === ' ' && !typed) || (e.altKey && k === 'ArrowUp'))) choose(at);
    else if (k === 'ArrowDown' || k === 'ArrowUp') was ? move(at + (k === 'ArrowDown' ? 1 : -1)) : open();
    else if (k === 'Home') was ? move(0) : open(0);
    else if (k === 'End') was ? move(items.length - 1) : open(items.length - 1);
    else if (was && (k === 'PageDown' || k === 'PageUp')) move(at + (k === 'PageDown' ? 5 : -5));
    else if (!was && (k === 'Enter' || k === ' ')) open();
    else if (k.length === 1) type(k);
    else return;
    e.preventDefault();
  });
  list.addEventListener('pointerdown', (e) => e.preventDefault()); // keep focus on the button
  list.addEventListener('mousedown', (e) => e.preventDefault());
  items.forEach((li, i) => { li.addEventListener('pointermove', () => { if (i !== at) move(i); }); li.addEventListener('click', () => choose(i)); });
  select.addEventListener('change', sync); addEventListener('pageshow', sync);
  sync();
  return button;
}
