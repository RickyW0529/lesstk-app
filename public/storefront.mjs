// The daily Apple check covers this same list of selectable storefronts.
export const regions = 'US CN HK TW SG JP KR DE FR ES GB CA AU MX'.split(' ');
const copy = {
  en: ['App Store region', 'Not listed in this region.', 'Download on the App Store'],
  'zh-Hans': ['商店地区', '该地区暂未上架', '在 App Store 下载'],
  'zh-Hant': ['商店地區', '此地區尚未上架', '在 App Store 下載'],
  ja: ['ストアの地域', 'この地域では配信されていません', 'App Store でダウンロード'],
  ko: ['스토어 지역', '이 지역에서는 이용할 수 없습니다', 'App Store에서 다운로드'],
  fr: ['Région du Store', 'Indisponible dans cette région.', 'Télécharger sur l’App Store'],
  de: ['Store-Region', 'In dieser Region nicht verfügbar.', 'Im App Store laden'],
  es: ['Región de la tienda', 'No disponible en esta región.', 'Descargar en App Store'],
};

export function preferences(language) {
  const locale = new Intl.Locale(language);
  const lang = locale.language === 'zh' ? 'zh-' + locale.maximize().script : locale.language;
  return { lang: Object.hasOwn(copy, lang) ? lang : 'en',
    region: regions.includes(locale.region) ? locale.region : '' };
}

export function destination(url, china, region, verified) {
  if (!region) return url;
  if (!verified.includes(region)) return null;
  if (region === 'CN') return china || null;
  return url.replace(/\/[a-z]{2}\/app\//, '/' + region.toLowerCase() + '/app/');
}

export function localizeSites(lang, links) {
  if (!lang.startsWith('zh-')) return;
  const traditional = lang === 'zh-Hant';
  const base = 'https://lesstk.com' + (traditional ? '/zh-hant' : '');
  const sites = new Map([
    ['https://lesstk.com/en', [base + (traditional ? '' : '/'), traditional ? '線上練習' : '在线练习']],
    ['https://lesstk.com/en/quaver', [base + '/quaver', traditional ? 'Quaver 官網' : 'Quaver 官网']],
    ['https://tidysense.lesstk.app/', ['https://tidysense.lesstk.app/zh/', 'TidySense 官网']],
  ]);
  for (const link of links) {
    const site = sites.get(link.href);
    if (!site) continue;
    [link.href, link.textContent] = site;
    link.lang = link.hreflang = site[0].includes('tidysense') ? 'zh-Hans' : lang;
  }
}

if (typeof document !== 'undefined') {
  const { region } = preferences(navigator.language || 'en');
  const lang = document.documentElement.lang;
  localizeSites(lang, document.querySelectorAll('a[href^="https://lesstk.com/"],a[href="https://tidysense.lesstk.app/"]'));
  const [caption, unavailable, download] = copy[lang];
  const names = new Intl.DisplayNames([lang], { type: 'region' });
  let selected = region;
  try {
    const saved = sessionStorage.getItem('lesstk.store');
    if (regions.includes(saved)) selected = saved;
  } catch {}
  const controls = [];
  // The statically rendered quote and the selector share the same regional
  // offers. No request to Apple or currency conversion runs in the browser.
  const offers = new Map();
  if (document.querySelector('.store-price')) {
    for (const script of document.head.querySelectorAll('script[type="application/ld+json"]')) {
      let graph;
      try { graph = JSON.parse(script.textContent)['@graph']; } catch { continue; }
      for (const item of graph || []) {
        if (item['@type'] === 'SoftwareApplication' && Array.isArray(item.offers)) {
          offers.set(item.downloadUrl, item.offers);
        }
      }
    }
  }
  const references = [...document.querySelectorAll('a[href^="https://apps.apple.com/"]:not([data-download])')];
  for (const box of document.querySelectorAll('[data-regions]')) {
    const main = box.querySelector('[data-download$=":store"]');
    const china = box.querySelector('[data-download$=":cn"]');
    const slug = main.dataset.download.split(':')[0];
    const original = main.href;
    const available = box.dataset.regions.split(' ');
    const citations = references.filter(link => link.href === original);
    const status = box.closest('.chapter, .sub-head')?.querySelector('.status-pill');
    const originalStatus = status?.textContent;
    const select = document.createElement('select');
    select.setAttribute('aria-label', caption);
    if (!region) select.add(new Option('—', ''));
    for (const code of regions) select.add(new Option(names.of(code), code));
    const note = document.createElement('small');
    note.setAttribute('role', 'status');
    box.lang = lang;
    const label = document.createElement('label');
    label.textContent = caption + ' ';
    label.append(select);
    box.append(label, note);
    const fallback = box.querySelector(':scope > small[lang]');
    const price = box.querySelector('.store-price');
    function render() {
      select.value = selected;
      const target = destination(original, china?.href, selected, available);
      const quote = offers.get(original)?.find(item => item.eligibleRegion === (selected || available[0]));
      const href = target && (quote?.url || target);
      if (price) {
        price.hidden = !href || !quote;
        const output = price.querySelector('[role="status"]');
        output.replaceChildren();
        if (!price.hidden) {
          // The selector already names the region, unless the default quote is shown.
          const parts = quote.description.split(' · ').slice(selected ? 1 : 0);
          for (const part of parts) {
            const item = document.createElement('span');
            item.textContent = part;
            if (output.childElementCount) output.append(' · ');
            output.append(item);
          }
        }
      }
      if (fallback) fallback.hidden = !!selected;
      if (china) china.hidden = !!selected || original === china.href;
      if (status) {
        status.textContent = href ? originalStatus : unavailable;
        status.lang = lang;
        status.classList.toggle('released', !!href);
      }
      for (const link of citations) {
        if (href) link.href = href;
        else link.removeAttribute('href');
      }
      main.hidden = !href;
      note.hidden = !!href || !!status;
      note.textContent = href ? '' : unavailable;
      if (!href) return;
      main.href = href;
      main.firstChild.textContent = (main.classList.contains('big') ? download : 'App Store') + ' ';
      main.dataset.download = slug + ((selected || available[0]) === 'CN' ? ':cn' : ':store');
    }
    controls.push(render);
    select.onchange = () => {
      selected = select.value;
      try { sessionStorage.setItem('lesstk.store', selected); } catch {}
      controls.forEach(update => update());
    };
    render();
  }
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try {
      const saved = sessionStorage.getItem('lesstk.store');
      selected = regions.includes(saved) ? saved : region;
      controls.forEach(update => update());
    } catch {}
  });
}
