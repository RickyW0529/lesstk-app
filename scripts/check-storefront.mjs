import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { preferences, destination, localizeSites, regions } from '../public/storefront.mjs';

const catalog = JSON.parse(readFileSync(new URL('../public/apps.json', import.meta.url))).apps;
for (const app of catalog.filter(a => a.storeRegions)) {
  for (const code of regions) {
    const href = destination(app.appStoreUrl, app.appStoreUrlCN, code, app.storeRegions);
    if (!app.storeRegions.includes(code)) {
      assert.equal(href, null);
      continue;
    }
    assert.equal(new URL(href).pathname.split('/')[1], code.toLowerCase());
    assert.equal(href.split('/').at(-1), app.appStoreUrl.split('/').at(-1));
  }
}
assert.equal(destination('https://apps.apple.com/hk/app/test/id1',null,'GB',['HK','GB']),
  'https://apps.apple.com/gb/app/test/id1');
assert.deepEqual(preferences('zh-Hant-US'), {lang:'zh-Hant',region:'US'});
assert.deepEqual(preferences('en-CN'), {lang:'en',region:'CN'});
assert.deepEqual(preferences('zh-HK'), {lang:'zh-Hant',region:'HK'});
assert.deepEqual(preferences('zh-Hans'), {lang:'zh-Hans',region:''});
assert.deepEqual(preferences('ja-JP'), {lang:'ja',region:'JP'});
for (const lang of ['zh-Hans','zh-Hant']) {
  const links = ['https://lesstk.com/en','https://lesstk.com/en/quaver','https://tidysense.lesstk.app/'].map(href=>({href}));
  localizeSites(lang,links);
  const path = lang === 'zh-Hant' ? '/zh-hant' : '';
  assert.deepEqual(links.map(link=>new URL(link.href).pathname),[path || '/',path+'/quaver','/zh/']);
}
console.log('Checked store regions, product IDs, language preferences and localized destinations.');
