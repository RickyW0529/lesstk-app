import { readFileSync } from 'node:fs';
import { locales, productName } from './messages.mjs';
import { toolLinks } from './ssh.mjs';
import { prices, storeOffer, priceNote } from './prices.mjs';

export const seo = JSON.parse(readFileSync(new URL('../content/seo.json', import.meta.url), 'utf8'));

function platformNames(app, translate) {
  return app.platforms.map(os => os.endsWith(' remote') ? translate(os) : os);
}

// IDs identify the same studio and software across languages. The url is
// the translated landing page, while offers link to the verified listing.
export function entityGraph(site, apps, route, base, lang, translate) {
  const home = route === '/';
  const released = apps.filter(app => app.status === 'released' &&
    (home || route === '/apps/' + app.slug + '/'));
  if (!home && !released.length) return '';

  const {domain, name, email} = site.brand;
  const studio = {
    '@type':'Organization', '@id':domain+'/#organization', name, url:domain+'/',
    description:translate(seo.intro), email, sameAs:site.social.map(link=>link.href)
  };
  const graph = [studio];
  for (const app of released) {
    const {applicationCategory, storeName, priceLabel} = app.discovery;
    const path = '/apps/'+app.slug+'/';
    const offers = prices.apps[app.slug]
      ? app.storeRegions.map(region => storeOffer(app,region,lang,translate))
      : {
          '@type':'Offer', url:app.appStoreUrl, description:translate(priceLabel),
          ...(app.pricing.model === 'freemium_with_lifetime' ? {price:0,priceCurrency:'USD'} : {})
        };
    graph.push({
      '@type':'SoftwareApplication', '@id':domain+path+'#software',
      name:productName(app, translate), ...(storeName ? {alternateName:storeName} : {}),
      url:domain+base+path, downloadUrl:app.appStoreUrl,
      operatingSystem:platformNames(app,translate), applicationCategory,
      description:translate(app.tagline), offers, publisher:{'@id':studio['@id']}
    });
  }
  if (home) graph.push({
    '@type':'FAQPage', '@id':domain+base+'/#faq', url:domain+base+'/#faq', inLanguage:lang,
    mainEntity:seo.faq.map(({q,a})=>({
      '@type':'Question', name:translate(q), acceptedAnswer:{'@type':'Answer', text:translate(a)}
    }))
  });
  const data = JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c');
  return '<script type="application/ld+json">'+data+'</script>';
}

export function llmsText(site, apps, base, lang, translate) {
  const root = site.brand.domain + base;
  const lines = ['# '+site.brand.name, '', '> '+translate(seo.intro), '',
    '## '+translate('Apps'), '', priceNote(lang, translate), ''];
  for (const app of apps) {
    const {storeName, priceLabel, privacyLabel, spec} = app.discovery;
    const label = productName(app, translate) + (storeName ? translate(seo.alias).replace(/^\(/,' (') : '');
    const status = storeName ? 'Available on the App Store' : app.statusLabel;
    lines.push('- ['+label+']('+root+'/apps/'+app.slug+'/): '+[
      translate(status), platformNames(app,translate).join(', '),
      translate(priceLabel), translate(privacyLabel)
    ].join(' · '), '  '+[translate(storeName ? app.category : app.tagline), spec && translate(spec)].filter(Boolean).join(storeName ? ' · ' : ' '));
    const offer = storeOffer(app,app.storeRegions?.[0],lang,translate);
    if (offer) lines.push('  - App Store · '+offer.description);
  }
  lines.push('', '## '+translate('Guides & tools'), '');
  for (const item of site.footerLinks.filter(link=>['/ssh/','/privacy/','/support/'].includes(link.href))) {
    lines.push('- ['+translate(item.label)+']('+root+item.href+')');
    if (item.href === '/ssh/') {
      for (const [path, title] of toolLinks) lines.push('  - ['+translate(title)+']('+root+path+')');
    }
  }
  if (!base) {
    lines.push('', '## '+translate('Languages'), '');
    for (const [id,label] of Object.entries(locales)) {
      if (id!=='en') lines.push('- ['+label+']('+root+'/'+id.toLowerCase()+'/llms.txt)');
    }
  }
  return lines.join('\n')+'\n';
}
