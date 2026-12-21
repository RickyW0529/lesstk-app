import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { locales } from './messages.mjs';
import { validateAll } from './validate.mjs';
import { themes } from './apple-store.mjs';
import { prices } from './prices.mjs';

const {site, apps} = validateAll();
const domain = site.brand.domain;
const released = apps.filter(app => app.status === 'released');
const languages = Object.keys(locales);
const read = path => readFileSync('public'+path, 'utf8');
const urls = new Set([...read('/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]));
const text = s => s.replace(/<[^>]*>/g,'').replaceAll('&#39;',"'").replaceAll('&quot;','"')
  .replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
const graphs = new Map();
const currencies = {
  US:'USD', CN:'CNY', HK:'HKD', TW:'TWD', SG:'SGD', JP:'JPY', KR:'KRW',
  DE:'EUR', FR:'EUR', ES:'EUR', GB:'GBP', CA:'CAD', AU:'AUD', MX:'MXN'
};
const paidItems = {
  'ai-server':['monthly','yearly','lifetime'], squeeze:['lifetime'], mood:['lifetime'],
  quaver:['lifetime','trial'], storycards:[]
};
function amounts(slug,row) {
  const fields = ['download',...paidItems[slug]];
  if (slug==='quaver') {
    if (!row.themes) fields.push('theme');
    else {
      assert.equal(row.theme,undefined);
      assert.deepEqual(Object.keys(row.themes).sort(),themes.map(([name])=>name).sort());
    }
  }
  return {...Object.fromEntries(fields.map(k=>[k,row[k]])),...row.themes};
}
assert.deepEqual(Object.keys(prices.apps).sort(),Object.keys(paidItems).sort());
assert.equal(new Date(prices.checkedAt).toISOString().slice(0,10),prices.checkedAt);
for (const [slug,record] of Object.entries(prices.apps)) {
  const app = released.find(a=>a.slug===slug);
  assert.ok(app?.appStoreUrl.endsWith('/id'+record.id),slug);
  assert.deepEqual(Object.keys(record.regions).sort(),[...app.storeRegions].sort(),slug);
  for (const [code,row] of Object.entries(record.regions)) {
    const key = slug+' '+code;
    assert.equal(row.currency,currencies[code],key);
    for (const [field,value] of Object.entries(amounts(slug,row))) {
      assert.ok(Number.isFinite(value) && value>=0,key+' '+field);
      if (['KRW','JPY'].includes(row.currency)) assert.ok(Number.isInteger(value),key);
    }
  }
}
let scripts = 0;

function checkPage(path) {
  const html = read(path.endsWith('/') ? path+'index.html' : path);
  const [head, body] = html.split('</head>');
  assert.equal(head.match(/<title>[^<]+<\/title>/g)?.length,1,path);
  assert.equal(head.match(/<meta name="description" content="[^"]+">/g)?.length,1,path);
  assert.equal(head.match(/rel="canonical"/g)?.length,1,path);
  assert.equal(head.match(/rel="alternate" hreflang=/g)?.length,languages.length+1,path);
  assert.equal(head.includes('content="noindex"'),path.endsWith('/404.html'),path);
  assert.doesNotMatch(html,/<!-- entities -->|<!-- store-(?:notice|price):|待填|TODO/,path);
  if (path.startsWith('/zh-')) assert.doesNotMatch(html,/您|60\s*兆像素|Quaver 适用于 Mac/i,path);

  const levels = [...body.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)].map(([,level,label])=>{
    assert.ok(text(label).trim(),path+' empty heading');
    return Number(level);
  });
  assert.equal(levels[0],1,path);
  assert.equal(levels.filter(n=>n===1).length,1,path);
  levels.slice(1).forEach((n,i)=>assert.ok(n<=levels[i]+1,path+' skipped heading level'));
  assert.doesNotMatch(body,/application\/ld\+json/,path);
  for (const [,json] of head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const data = JSON.parse(json);
    scripts++;
    assert.equal(data['@context'],'https://schema.org',path);
    if (data['@graph']) {
      assert.ok(!graphs.has(path),path);
      graphs.set(path,data['@graph']);
    }
  }
}
for (const url of urls) checkPage(new URL(url).pathname);

for (const id of languages) {
  const base = id === 'en' ? '' : '/'+id.toLowerCase();
  const path = base+'/';
  checkPage(base+'/404.html');
  const html = read(path+'index.html');
  const chapters = [...html.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map(m=>text(m[1]));
  assert.deepEqual(chapters.map(s=>s.match(/^0\d/)?.[0]),['01','02','03',undefined,'04','05'],path);
  const names = [...html.matchAll(/<div class="app-name"><h3>(.*?)<\/h3>/g)].map(m=>text(m[1]));
  const dictionary = id === 'en' ? {} : JSON.parse(readFileSync('content/locales/'+id+'.json','utf8'));
  const expectedName = app => dictionary[app.name] ?? app.name;
  assert.deepEqual(names,apps.map(expectedName),path);
  assert.equal(html.match(/<span class="app-facts"><span>[^<]+<\/span> · <span>[^<]+<\/span> · <span>[^<]+<\/span><\/span>/g)?.length,apps.length,path);
  assert.equal(html.match(/<span class="store-alias">[^<]*AI Server[^<]*<\/span>/g)?.length,2,path);
  if (id === 'zh-Hans') {
    assert.deepEqual(chapters,['01 — 应用一览','02 — 细节','03 — 购买方式','常见问题','04 — 开发者的话','05 — 抢先体验']);
    assert.equal(text(html.match(/<h1[^>]*>(.*?)<\/h1>/)[1]),'少说一点。工具做好一点。');
    for (const region of [html.match(/<header class="hero"[\s\S]*?<\/header>/)[0],html.match(/<div class="app-name">.*?<\/div>/)[0]]) {
      assert.ok(text(region).includes('Lesstk SSH（App Store 名称：AI Server）'));
    }
    for (const term of ['6000 万像素','Mac 版 Quaver','alt="iPad 版 Lesstk Mood 界面：对比标记为“锻炼”的 4 天与其他 3 天的每周情绪图表"',
      '使用底鼓、军鼓和踩镲编排鼓点循环，并配合演奏。','Mac RAW 选片软件','iPhone 与 iPad 视频压缩工具','本地离线 PDF 工具包','SSH 客户端与 Linux 监控']) {
      assert.ok(html.includes(term),term);
    }
  }

  const graph = graphs.get(path);
  const org = graph.find(item=>item['@type']==='Organization');
  const faq = graph.find(item=>item['@type']==='FAQPage');
  const software = graph.filter(item=>item['@type']==='SoftwareApplication');
  assert.equal(graph.length,released.length+2,path);
  assert.equal(org.url,domain+'/');
  assert.equal(org.email,'hello@lesstk.app');
  assert.deepEqual(org.sameAs,site.social.map(item=>item.href));
  assert.deepEqual(software.map(item=>item.name),released.map(expectedName),path);
  for (const [i,app] of released.entries()) {
    const item = software[i];
    const detail = path+'apps/'+app.slug+'/';
    assert.deepEqual(graphs.get(detail),[org,item],detail);
    assert.equal(item.url,domain+detail);
    assert.equal(item.alternateName,app.discovery.storeName);
    assert.equal(item.publisher['@id'],org['@id']);
    assert.ok(item.applicationCategory && item.description && item.operatingSystem.length===app.platforms.length);
    const record = prices.apps[app.slug];
    if (!record) {
      assert.equal(item.offers['@type'],'Offer');
      assert.equal(item.offers.url,app.appStoreUrl);
      assert.ok(item.offers.description);
      if (app.pricing.model==='freemium_with_lifetime') assert.equal(item.offers.price,0);
      else assert.notEqual(item.offers.price,0);
      continue;
    }
    assert.deepEqual(item.offers.map(o=>o.eligibleRegion),app.storeRegions,detail);
    for (const offer of item.offers) {
      const region = offer.eligibleRegion;
      const row = record.regions[region];
      const url = new URL(offer.url);
      assert.equal(offer['@type'],'Offer');
      assert.equal(url.origin,'https://apps.apple.com');
      assert.ok(url.pathname.startsWith('/'+region.toLowerCase()+'/app/') && url.pathname.endsWith('/id'+record.id));
      assert.equal(offer.price,row.download);
      assert.equal(offer.priceCurrency,row.currency);
      const money = new Intl.NumberFormat(id,{style:'currency',currency:row.currency,currencyDisplay:'code'});
      for (const [key,value] of Object.entries(amounts(app.slug,row))) {
        const freeLabel = key==='download' ? 'Free download' : key==='trial' ? '7-day free trial' : null;
        const expected = value===0 && freeLabel ? dictionary[freeLabel] ?? freeLabel : money.format(value);
        assert.ok(offer.description.includes(expected),detail+region+key);
      }
      if (app.slug==='squeeze') {
        const base = row.download===0 ? dictionary['Free download'] ?? 'Free download'
          : (dictionary['One-time purchase'] ?? 'One-time purchase')+' '+money.format(row.download);
        const pro = dictionary['Pro lifetime'] ?? 'Pro lifetime';
        assert.deepEqual(offer.description.split(' · ').slice(1),[base,pro+' '+money.format(row.lifetime)],detail+region);
      }
      if (region==='CN') assert.equal(offer.url,app.appStoreUrlCN);
      if (region===app.storeRegions[0]) {
        assert.equal(offer.url,app.appStoreUrl);
        for (const page of [html,read(detail+'index.html')]) {
          assert.ok(page.includes('<span role="status">'+offer.description+'</span>'),detail);
        }
        assert.ok(read(path+'llms.txt').includes(offer.description),detail);
      }
    }
  }
  const questions = [...html.matchAll(/<div class="faq-item"><h3>(.*?)<\/h3><p>(.*?)<\/p><\/div>/g)];
  assert.equal(questions.length,4,path);
  assert.equal(faq.inLanguage,id);
  assert.equal(faq.url,domain+path+'#faq');
  assert.deepEqual(faq.mainEntity,questions.map(([,q,a])=>({
    '@type':'Question',name:text(q),acceptedAnswer:{'@type':'Answer',text:text(a)}
  })),path+' FAQ differs from JSON-LD');

  const guide = read(path+'llms.txt');
  assert.doesNotMatch(guide,/TODO|待填|undefined/);
  for (const href of [...apps.map(a=>'apps/'+a.slug+'/'),'ssh/','privacy/','support/']) {
    assert.ok(guide.includes(']('+domain+path+href+')'),path+href);
  }
  for (const [,href] of guide.matchAll(/\]\((https:[^)]+)\)/g)) {
    if (href.endsWith('/llms.txt')) assert.ok(read(new URL(href).pathname).startsWith('# lesstk'));
    else assert.ok(urls.has(href),href);
  }
}
assert.equal(graphs.size,languages.length*(1+released.length));
for (const term of ['AI Server','2 hosts free','SHA-256','15 minutes','40 RAW']) assert.ok(read('/llms.txt').includes(term),term);
// A single wildcard group permits all crawlers, including AI search agents.
const robots = read('/robots.txt').trim().split(/\r?\n/).filter(Boolean);
assert.deepEqual(robots,['User-agent: *','Allow: /','Sitemap: '+domain+'/sitemap.xml']);
console.log('SEO checks passed: '+(urls.size+languages.length)+' HTML pages, '+scripts+' JSON-LD blocks, '+languages.length+' matching FAQs and llms.txt files.');
