const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
export function matches(row, {category, price, open, query}) {
  if (category !== 'all' && row.category !== category) return false;
  if (price && price !== row.pricing) return false;
  if (open && row.open !== 'true') return false;
  const haystack = normalize(row.text);
  return normalize(query).trim().split(/\s+/u).every(word => haystack.includes(word));
}

function setupDirectory(panel) {
  const search = panel.querySelector('[type=search]');
  const onlyOpen = panel.querySelector('[data-open-only]');
  const prices = panel.querySelector('select');
  const output = panel.querySelector('output span');
  const tabs = [...panel.querySelectorAll('[data-filter]')];
  const entries = [...document.querySelectorAll('.dc-item')].map(link => {
    // Exclude recurring UI labels such as "Keep in mind" from the search index.
    const fields = link.querySelectorAll('.dc-name strong,.dc-name small,.dc-description [lang],.dc-type');
    const text = [...fields].map(field => field.textContent).concat(link.dataset.terms).join(' ');
    return {link, row: {...link.dataset, text}};
  });
  const empty = document.querySelector('.dc-empty');
  const url = new URL(location.href);
  let category = tabs.find(b=>b.dataset.filter===url.searchParams.get('category'))?.dataset.filter || 'all';
  prices.value = url.searchParams.get('price') || '';
  if (prices.selectedIndex === -1) prices.selectedIndex = 0;
  onlyOpen.checked = url.searchParams.get('open')==='1';
  function update() {
    const options = {category, price:prices.value, open:onlyOpen.checked, query:search.value};
    let count = 0;
    for (const {link,row} of entries) {
      link.hidden = !matches(row,options);
      if (!link.hidden) count++;
    }
    for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab.dataset.filter === category));
    output.textContent = String(count);
    empty.hidden = count !== 0;
    // Keep free-text searches out of links, analytics and browser history.
    for (const [key,value] of [['category',category==='all'?'':category],['price',prices.value],['open',onlyOpen.checked?'1':'']]) {
      if (value) url.searchParams.set(key,value);
      else url.searchParams.delete(key);
    }
    if (url.href !== location.href) history.replaceState(null,'',url);
  }
  for (const tab of tabs) tab.onclick = () => { category=tab.dataset.filter; update(); };
  search.oninput = onlyOpen.onchange = prices.onchange = update;
  document.querySelector('[data-clear]').onclick = () => {
    category='all'; search.value=''; prices.value=''; onlyOpen.checked=false; update(); search.focus();
  };
  window.addEventListener('keydown',event=>{
    if (event.key==='/' && !event.metaKey && !event.altKey && !event.ctrlKey && !event.target.matches('input,textarea,select,[contenteditable]')) {
      event.preventDefault(); search.focus();
    }
  });
  panel.hidden=false;
  update();
}

if (typeof document !== 'undefined') {
  const panel = document.querySelector('[data-controls]');
  if (panel) setupDirectory(panel);
  const badge = document.querySelector('[data-badge]');
  if (badge) {
    const label = badge.textContent;
    const text = document.querySelector('.dc-badge textarea');
    badge.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text.value);
        badge.textContent = badge.dataset.copied;
        setTimeout(()=>badge.textContent=label,1800);
      } catch { text.focus(); text.select(); }
    };
  }
}
