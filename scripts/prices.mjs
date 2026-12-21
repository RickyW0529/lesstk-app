import { readFileSync } from 'node:fs';
import { destination } from '../src/storefront.mjs';

export const prices = JSON.parse(readFileSync(new URL('../content/store-prices.json', import.meta.url), 'utf8'));

// Store region determines currency. Page language determines labels and number formatting.
export function storeOffer(app, region, lang, translate) {
  const record = prices.apps[app.slug];
  const row = record?.regions[region];
  if (!row) return null;
  const url = new URL(destination(app.appStoreUrl, app.appStoreUrlCN, region, app.storeRegions));
  if (row.storeSlug) url.pathname = '/' + region.toLowerCase() + '/app/' + encodeURIComponent(row.storeSlug) + '/id' + record.id;
  const money = new Intl.NumberFormat(lang, {style:'currency', currency:row.currency, currencyDisplay:'code'});
  const price = (label, value) => translate(label) + ' ' + money.format(value);
  const parts = [
    new Intl.DisplayNames([lang], {type:'region'}).of(region),
    row.download === 0 ? translate('Free download') : price('One-time purchase', row.download)
  ];
  if (row.monthly != null) parts.push(price('Pro monthly', row.monthly));
  if (row.yearly != null) parts.push(price('Pro yearly', row.yearly));
  if (row.lifetime != null) parts.push(price(app.slug === 'mood' ? 'Lifetime upgrade' : 'Pro lifetime', row.lifetime));
  if (row.trial === 0) parts.push(translate('7-day free trial'));
  if (row.theme != null) parts.push(price('Per theme', row.theme));
  // The offer price is for getting the app. In-app purchases are optional.
  return {
    '@type':'Offer', eligibleRegion:region, url:url.href,
    price:row.download, priceCurrency:row.currency, description:parts.join(' · ')
  };
}

export function priceNote(lang, translate) {
  const date = new Intl.DateTimeFormat(lang, {dateStyle:'medium', timeZone:'UTC'}).format(new Date(prices.checkedAt));
  return translate('Prices checked {date}. The App Store shows the current price.').replace('{date}',date);
}
