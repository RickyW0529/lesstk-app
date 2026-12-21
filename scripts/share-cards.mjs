export function cardPath(lang, app) {
  return '/assets/share/' + lang.toLowerCase() + '/' + (app?.slug ?? 'lesstk') + '.jpg';
}

// The image renderer and the static HTML must describe the same artwork.
export function cardCopy(brand, app, translate) {
  if (!app) {
    const line = translate(brand.tagline);
    const emphasis = translate(brand.taglineEmphasis);
    return { line, emphasis, alt: `${brand.name} — ${line} ${emphasis}` };
  }
  const line = translate(app.category);
  const status = app.status === 'released' ? '' : translate(app.statusLabel);
  return { line, status, alt: [app.name, line, status].filter(Boolean).join(' · ') };
}
