import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { regions } from '../src/storefront.mjs';
import { amount, bundles, parseLookup, parsePage, purchases, readStore, request, themes } from './apple-store.mjs';
import { prices, storeOffer, storeNotice } from './prices.mjs';
import { planSync } from './sync-store.mjs';

const source = path => readFileSync(new URL('../content/'+path,import.meta.url),'utf8');
const today = '2027-01-03';
const identity = s=>s;

function currentCatalog() {
  const catalog = Object.fromEntries(regions.map(code=>[code,{}]));
  for (const [slug,app] of Object.entries(prices.apps)) {
    const manifest=JSON.parse(source('apps/'+slug+'.json'));
    for (const [code,{storeSlug,...row}] of Object.entries(app.regions)) {
      catalog[code][slug]={...row,url:storeOffer(manifest,code,'en',identity).url};
    }
  }
  return catalog;
}

const pair = (leadingText,trailingText)=>({$kind:'textPair',leadingText,trailingText});
const listing = {url:'https://apps.apple.com/us/app/lesstk-video-compressor/id6847154504',currency:'USD',download:0};
const track = {trackId:6847154504,trackViewUrl:listing.url+'?uo=4',artistId:1604690848,
  bundleId:bundles.squeeze,currency:'USD',price:0};
function page(items,price=0,product={},shelves={}) {
  const data={data:[{data:{...product,shelfMapping:{information:{items:[{items}]},...shelves}}}]};
  const json={'@type':'SoftwareApplication',offers:{price,priceCurrency:'USD'}};
  return '<link href="'+listing.url+'" rel="canonical">'+
    '<script type="application/ld+json">'+JSON.stringify(json)+'</script>'+
    '<script id="serialized-server-data" type="application/json">'+JSON.stringify(data)+'</script>';
}

test('parse local currencies without guessing exchange rates or ambiguous separators',()=>{
  for (const [currency,raw,value] of [
    ['CNY','￥28.00',28], ['JPY','¥15,000',15000], ['KRW','₩149,000',149000],
    ['TWD','$2,990.00',2990], ['EUR','1.299,99 €',1299.99], ['EUR','3,99 €',3.99],
    ['GBP','£0.99',0.99], ['HKD','HK$32.00',32], ['SGD','S$3.98',3.98],
    ['CAD','$4.99',4.99], ['AUD','A$4.99',4.99], ['MXN','$69.00',69]
  ]) assert.equal(amount(raw,currency),value);
  for (const raw of ['€4.99','1,xx €','4.9.9 €','NaN','-2,00 €']) assert.throws(()=>amount(raw,'EUR'));
  assert.throws(()=>amount('$4.99','CNY'));
});

test('validate publisher, app, region, currency, price and purchases together',()=>{
  const lookup = row=>parseLookup({resultCount:1,results:[row]},'US',{squeeze:track.trackId});
  assert.deepEqual(lookup(track),{squeeze:listing});
  for (const change of [{artistId:1},{bundleId:'other'},{currency:'EUR'},{price:null},{price:-1},
    {trackViewUrl:listing.url.replace('/us/','/jp/')},{trackViewUrl:listing.url.replace('apple.com','apple.com.example')}]) {
    assert.throws(()=>lookup({...track,...change}));
  }
  const parse = html=>parsePage(html,'US','squeeze',track.trackId,listing);
  const pro=pair('Lesstk Video Compressor Pro','$2.99');
  assert.deepEqual(parse(page([pro])),{...listing,lifetime:2.99});
  for (const invalid of ['',page([]),page([pro,pro]),page([pair('New Pro','$1.99')]),page([pro],2),
    page([pro]).replace('/us/','/ca/'),page([pro]).replace('serialized-server-data','other')]) {
    assert.throws(()=>parse(invalid));
  }
  assert.deepEqual(purchases('ai-server',[
    pair('AI Server Pro 年訂閱','HK$228.00'),pair('AI Server Pro 月訂閱','HK$32.00'),
    pair('AI Server Pro 終身版','HK$688.00')],'HKD'),{monthly:32,yearly:228,lifetime:688});
});

test('a permanent product rename must stay on the same Apple storefront and app ID',async()=>{
  const target=listing.url.replace('lesstk-video-compressor','new-name');
  const identity={code:'US',id:track.trackId};
  const read=(location,status=301,app=identity)=>request(listing.url,app,async(url,options)=>{
    assert.equal(options.redirect,'manual');
    if (url===listing.url) return Response.redirect(location,status);
    assert.equal(url,target);
    return new Response('renamed');
  });
  assert.equal(await read(target),'renamed');
  await assert.rejects(read(target,302),/HTTP 302/);
  await assert.rejects(read(target,301,null),/HTTP 301/);
  for (const bad of [target.replace('/us/','/hk/'),target+'1',target.replace('apple.com','example.org')]) {
    await assert.rejects(read(bad),/Wrong storefront or app ID/);
  }
  await assert.rejects(request(listing.url,identity,async()=>Response.redirect(target,301)),/HTTP 301/);
});

test('only verified native Mac availability promotes Video Compressor, once, without changing prices',()=>{
  const parse=(platforms,shots,canonicalURL=listing.url)=>{
    const data={appPlatforms:platforms,canonicalURL,isIncomplete:false};
    const html=page([pair('Lesstk Video Compressor Pro','$2.99')],0,data,{product_media_mac_:{items:shots}});
    return parsePage(html,'US','squeeze',track.trackId,listing);
  };
  const shots=[{screenshot:{$kind:'Artwork'}}];
  assert.equal(parse(['phone','pad'],shots).nativeMac,undefined);
  assert.equal(parse(['phone','mac'],[]).nativeMac,undefined);
  assert.equal(parse(['mac'],shots,listing.url+'0').nativeMac,undefined);
  const path='apps/squeeze.json';
  const pending=JSON.parse(source(path));
  pending.platforms=['iOS 17+','iPadOS 17+'];
  pending.pendingMac={platform:'macOS 14+',statusLabel:'Available on Mac'};
  const fixture=JSON.stringify(pending,null,2).replace(/"(platforms|storeRegions)": \[[^\]]*\]/g,
    (_,key)=>'"'+key+'": '+JSON.stringify(pending[key]));
  const read=p=>p===path ? fixture : source(p);
  const catalog=currentCatalog();
  catalog.US.squeeze.nativeMac=parse(['mac','phone','pad'],shots).nativeMac;
  const {files}=planSync(catalog,today,read);
  assert.deepEqual([...files.keys()],[path]);
  const live=JSON.parse(files.get(path));
  assert.equal(live.statusLabel,'Available on Mac');
  assert.equal(live.pendingMac,undefined);
  assert.deepEqual(live.platforms,[...pending.platforms,'macOS 14+']);
  const updated=p=>files.get(p)??source(p);
  assert.equal(planSync(catalog,today,updated).files.size,0);
  delete catalog.US.squeeze.nativeMac;
  assert.equal(planSync(catalog,today,updated).files.size,0);
});

test('Quaver prices preserve distinct theme amounts, even when order changes',()=>{
  const items=[pair('Quaver Pro 永久专业版','¥28.00'),pair('7 天试用','¥0.00'),
    ...themes.map(([,cn])=>pair(cn,'¥8.00'))];
  assert.deepEqual(purchases('quaver',items,'CNY'),{lifetime:28,trial:0,
    themes:Object.fromEntries(themes.map(([name])=>[name,8]))});
  assert.throws(()=>purchases('quaver',items.slice(1),'CNY'));
  assert.throws(()=>purchases('quaver',items.slice(0,-1),'CNY'));
  items[2].trailingText='¥18.00';
  const split=purchases('quaver',items.reverse(),'CNY');
  assert.equal(split.themes['Cream Ragdoll'],18);
  assert.equal(split.themes['Moonlit Pines'],8);
  assert.equal(split.theme,undefined);
});

test('an unchanged check never rewrites files or advances the snapshot date',()=>{
  const {files,changes}=planSync(currentCatalog(),today);
  assert.equal(files.size,0);
  assert.deepEqual(changes,[]);
});

test('a price change only writes the snapshot and applying the result is idempotent',()=>{
  const next=currentCatalog();
  const code=Object.keys(prices.apps.squeeze.regions)[0];
  next[code].squeeze.lifetime+=1;
  const {files}=planSync(next,today);
  assert.deepEqual([...files.keys()],['store-prices.json']);
  const updated=JSON.parse(files.get('store-prices.json'));
  assert.equal(updated.checkedAt,today);
  assert.equal(updated.apps.squeeze.regions[code].lifetime,next[code].squeeze.lifetime);
  assert.equal(planSync(next,today,path=>files.get(path)??source(path)).files.size,0);
});

test('new stores, removals, primary link fallback and guide references update together',()=>{
  const next=currentCatalog();
  for (const code of regions) delete next[code]['ai-server'];
  for (const [code,currency] of [['CN','CNY'],['JP','JPY']]) {
    next[code]['ai-server']={url:'https://apps.apple.com/'+code.toLowerCase()+'/app/renamed/id6841816432',
      currency,download:0,monthly:10,yearly:100,lifetime:300};
  }
  const {files}=planSync(next,today);
  const primary=JSON.parse(files.get('apps/ai-server.json'));
  assert.equal(primary.appStoreUrl,next.JP['ai-server'].url);
  assert.equal(primary.appStoreUrlCN,next.CN['ai-server'].url);
  assert.deepEqual(primary.storeRegions,['JP','CN']);
  assert.ok(files.get('ssh-guides.json').includes(primary.appStoreUrl));
  const updated=path=>files.get(path)??source(path);
  assert.equal(planSync(next,today,updated).files.size,0);
  delete next.CN['ai-server'];
  assert.equal(JSON.parse(planSync(next,today,updated).files.get('apps/ai-server.json')).appStoreUrlCN,undefined);
  assert.equal(storeNotice({storeRegions:regions},'en',identity),'');
  assert.match(storeNotice({storeRegions:regions.filter(c=>c!=='JP')},'en',identity),/Japan/);
  delete next.JP['ai-server'];
  assert.throws(()=>planSync(next,today,updated),/missing in every/);
  delete next.FR;
  assert.throws(()=>planSync(next,today),/Incomplete/);
});

test('a missing batch row is rechecked before removal, failures do not return a partial catalog',async()=>{
  const snapshot={apps:{squeeze:{id:track.trackId,regions:{US:{}}}}};
  const get=async url=>{
    if (url===listing.url) return page([pair('Lesstk Video Compressor Pro','$3.99')]);
    if (url.endsWith('country=us')) return JSON.stringify({resultCount:1,results:[track]});
    return '{"resultCount":0,"results":[]}';
  };
  const wait=async()=>{};
  assert.equal((await readStore(snapshot,get,wait)).US.squeeze.lifetime,3.99);
  let checks=0;
  await assert.rejects(readStore(snapshot,async url=>{
    if (url.endsWith('country=us') && ++checks===1) return '{"resultCount":0,"results":[]}';
    return get(url);
  },wait),/availability disagrees/);
  assert.equal(checks,2);
  await assert.rejects(readStore(snapshot,async url=>url===listing.url ? 'Today' : get(url),wait),/listings failed/);
  await assert.rejects(readStore(snapshot,async()=>{throw Error('offline')},wait),/lookup: offline/);
});
