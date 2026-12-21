// Runs in the head before analytics. Explicit translated paths are shareable.
(() => {
  const html = document.documentElement;
  const current = html.lang;
  const supported = html.dataset.locales.split(' ');
  const key = 'lesstk.language';
  const url = new URL(location.href);
  const prefix = lang => lang === 'en' ? '' : '/' + lang.toLowerCase();
  const path = url.pathname.slice(prefix(current).length) || '/';
  const browserLanguage = () => {
    for (const tag of navigator.languages || [navigator.language]) {
      try {
        const locale = new Intl.Locale(tag);
        const id = locale.language === 'zh' ? 'zh-' + locale.maximize().script : locale.language;
        if (supported.includes(id)) return id;
      } catch {}
    }
    return 'en';
  };
  function change(lang, manual) {
    if (manual) {
      url.searchParams.delete('lang');
      try { localStorage.setItem(key, lang); }
      catch { if (lang === 'en') url.searchParams.set('lang','en'); }
    }
    if (lang === current) return;
    url.pathname = prefix(lang) + path;
    // Preserve only the coarse referral category through the language redirect.
    try {
      sessionStorage.setItem('lesstk.arrival', JSON.stringify({ source: entrySource(), at: Date.now() }));
    } catch {}
    if (manual) return location.assign(url.href);
    html.dataset.redirecting = 'true';
    location.replace(url.href);
  }
  if (current === 'en' && url.searchParams.get('lang') === 'en') {
    try { localStorage.setItem(key, 'en'); } catch {}
  } else if (current === 'en' &&
      !supported.some(l => l !== 'en' && path.startsWith(prefix(l) + '/'))) {
    let saved;
    try { saved = localStorage.getItem(key); } catch {}
    change(supported.includes(saved) ? saved : browserLanguage(), false);
  }
  document.addEventListener('change', event => {
    if (event.target.matches('select[data-language]') && supported.includes(event.target.value)) {
      change(event.target.value, true);
    }
  });
  window.addEventListener('pageshow', () => {
    for (const select of document.querySelectorAll('select[data-language]')) select.value = current;
  });
})();
