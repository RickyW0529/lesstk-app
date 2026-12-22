// Public Apple Lookup results supply availability and download prices. In-app
// purchases come from the information section of the matching App Store page.
import { setTimeout as pause } from 'node:timers/promises';
import { regions } from '../src/storefront.mjs';

export const bundles = {
  'ai-server':'com.aiserver.ios', squeeze:'com.lesstk.videocompressor',
  mood:'com.lesstk.Lesstk-Mood', quaver:'com.lesstk.quaver',
  storycards:'com.whathappensnext.storycards'
};
export const currencies = {
  US:'USD', CN:'CNY', HK:'HKD', TW:'TWD', SG:'SGD', JP:'JPY', KR:'KRW',
  DE:'EUR', FR:'EUR', ES:'EUR', GB:'GBP', CA:'CAD', AU:'AUD', MX:'MXN'
};
const signs = {
  USD:['$','US$'], CAD:['$','CA$'], AUD:['$','A$'], MXN:['$','MX$'], SGD:['S$','$'],
  HKD:['HK$'], TWD:['$','NT$'], CNY:['¥','CN¥'], JPY:['¥','JP¥'], KRW:['₩'], EUR:['€'], GBP:['£']
};

function requireValue(condition, message) {
  if (!condition) throw Error(message);
}

export function amount(raw, currency) {
  const text = String(raw).normalize('NFKC').replace(/\s/g,'');
  const sign = [...signs[currency],currency].find(s=>text.startsWith(s) || text.endsWith(s));
  requireValue(sign, 'Unexpected currency for '+currency);
  const number = text.startsWith(sign) ? text.slice(sign.length) : text.slice(0,-sign.length);
  const euros = currency === 'EUR';
  const whole = currency === 'JPY' || currency === 'KRW';
  const pattern = euros ? /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{2})?$/
    : whole ? /^(?:\d+|\d{1,3}(?:,\d{3})+)$/
    : /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{2})?$/;
  requireValue(pattern.test(number), 'Invalid amount for '+currency);
  const value = Number(euros ? number.replaceAll('.','').replace(',','.') : number.replaceAll(',',''));
  requireValue(Number.isFinite(value) && value<=1e8, 'Price out of range');
  return value;
}

export const themes = [
  ['Cream Ragdoll','奶油布偶'], ['Ginger Cat','元气橘猫','元氣橘貓'],
  ['Tuxedo Jazz','黑猫爵士','黑貓爵士'], ['British Shorthair','英短蓝猫','英短藍貓'],
  ['Moonlit Pines','松月清音'], ['Christmas Carol','圣诞颂歌','聖誕頌歌']
];
const products = {
  'ai-server': {
    monthly:/^AI Server Pro (Monthly|mensual|月訂閱|月订阅|月間プラン)$/i,
    yearly:/^AI Server Pro (Yearly|anual|年訂閱|年订阅|年間プラン)$/i,
    lifetime:/^AI Server Pro (Lifetime|de por vida|終身版|终身版|買い切り版)$/i
  },
  mood:{lifetime:/^Lesstk Mood Lifetime$/i},
  squeeze:{lifetime:/^Lesstk Video Compressor Pro$/i},
  quaver:{
    lifetime:/^Quaver Pro (Lifetime|永久版|永久专业版)$/i,
    trial:/^(7[-‑ ]day Trial|7 天试用|免費試用 7 天)$/i
  },
  storycards:{}
};

export function purchases(slug, pairs, currency) {
  const values = {};
  const themePrices = {};
  for (const {leadingText, trailingText} of pairs) {
    const name = leadingText.normalize('NFKC').trim().replace(/\s+/g,' ');
    const value = amount(trailingText,currency);
    const field = Object.keys(products[slug]).find(k=>products[slug][k].test(name));
    const theme = slug==='quaver' && themes.find(names=>names.includes(name));
    if (theme) {
      requireValue(!Object.hasOwn(themePrices,theme[0]),'Duplicate Quaver theme');
      themePrices[theme[0]]=value;
    } else {
      requireValue(field && !Object.hasOwn(values,field), 'Unrecognized or duplicate purchase: '+name.slice(0,80));
      values[field]=value;
    }
  }
  for (const key of Object.keys(products[slug])) {
    requireValue(Object.hasOwn(values,key),'Missing '+key+' purchase');
  }
  if (slug==='quaver') {
    requireValue(Object.keys(themePrices).length===themes.length,'Incomplete Quaver themes');
    // Preserve each verified item even if all current prices are equal.
    values.themes=Object.fromEntries(themes.map(([name])=>[name,themePrices[name]]));
  }
  return values;
}

function listingUrl(input, code, id) {
  const url = new URL(input);
  const parts = url.pathname.split('/');
  requireValue(url.origin==='https://apps.apple.com' && !url.username && !url.password &&
    parts[1]===code.toLowerCase() && parts[2]==='app' && parts.length===5 && parts[4]==='id'+id,
    'Wrong storefront or app ID');
  const slug = decodeURIComponent(parts[3]);
  requireValue(/^[\p{L}\p{M}\p{N}-]{1,200}$/u.test(slug),'Invalid App Store URL name');
  return url.origin+'/'+parts[1]+'/app/'+encodeURIComponent(slug)+'/'+parts[4];
}

export function parseLookup(response, code, ids) {
  requireValue(Array.isArray(response?.results) && response.resultCount===response.results.length,
    'Incomplete Lookup response');
  const result = {};
  for (const track of response.results) {
    const slug = Object.keys(ids).find(k=>ids[k]===track.trackId);
    requireValue(slug && !result[slug] && track.bundleId===bundles[slug] && track.artistId===1604690848,
      'Unexpected app or publisher');
    requireValue(track.currency===currencies[code] && Number.isFinite(track.price) && track.price>=0 &&
      track.price<=1e8 && Number.isSafeInteger(Math.round(track.price*100)) &&
      Math.round(track.price*100)/100===track.price, 'Invalid download price or currency');
    const url = listingUrl(track.trackViewUrl,code,track.trackId);
    result[slug]={url,currency:track.currency,download:track.price};
  }
  return result;
}

export function parsePage(html, code, slug, id, listing) {
  const canonical = html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0].match(/\bhref=["']([^"']+)["']/i)?.[1];
  requireValue(canonical, 'Missing canonical product URL');
  listingUrl(canonical,code,id);
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const software = scripts.filter(([,attrs])=>attrs.includes('application/ld+json'))
    .map(([,,body])=>JSON.parse(body)).find(o=>o['@type']==='SoftwareApplication');
  const offer = software?.offers;
  requireValue(offer && offer.priceCurrency===listing.currency && ['string','number'].includes(typeof offer.price) &&
    /^\d+(?:\.\d+)?$/.test(String(offer.price)) && Number(offer.price)===listing.download,
    'Apple download prices disagree or are missing');
  const serialized = scripts.find(([,attrs])=>attrs.includes('serialized-server-data'))?.[2];
  requireValue(serialized,'Missing App Store page data');
  const product = JSON.parse(serialized).data?.[0]?.data;
  const information = product?.shelfMapping?.information?.items;
  requireValue(Array.isArray(information) && information.length>0, 'Missing App Store information');
  const pairs = information.flatMap(section=>section.items || []).filter(item=>item.$kind==='textPair');
  const result = {...listing,...purchases(slug,pairs,listing.currency)};
  // iPad apps can run on Apple silicon. Require a separate Mac listing with Mac screenshots.
  if (slug==='squeeze' && code==='US' && product.isIncomplete===false &&
      Array.isArray(product.appPlatforms) && product.appPlatforms.includes('mac') &&
      Array.isArray(product.shelfMapping.product_media_mac_?.items) &&
      product.shelfMapping.product_media_mac_.items.some(item=>item?.screenshot?.$kind==='Artwork') &&
      product.canonicalURL===canonical) {
    result.nativeMac = true;
  }
  return result;
}

export async function request(url, listing, fetchPage=fetch) {
  const options = {redirect:'manual',signal:AbortSignal.timeout(25000),
    headers:{'User-Agent':'lesstk.app/1.0 (App Store price check; hello@lesstk.app)'}};
  let res = await fetchPage(url,options);
  // A renamed product can get a new slug before Lookup caches expire.
  // Accept one permanent rename only within the same Apple storefront and app.
  if (listing && (res.status===301 || res.status===308)) {
    await res.body?.cancel();
    const target = listingUrl(res.headers.get('location'),listing.code,listing.id);
    requireValue(target!==url,'Unchanged App Store redirect');
    res = await fetchPage(target,options);
  }
  if (!res.ok) throw Error('Apple HTTP '+res.status);
  return res.text();
}

export async function readStore(snapshot, get=request, wait=pause) {
  // Keep Lookup requests below Apple's documented limit, including retries.
  let nextLookup=0;
  async function lookup(code, ids) {
    const url = 'https://itunes.apple.com/lookup?id='+Object.values(ids).join(',')+'&country='+code.toLowerCase();
    return retry(async()=>{
      await wait(Math.max(0,nextLookup-Date.now()));
      nextLookup=Date.now()+3300;
      return parseLookup(JSON.parse(await get(url)),code,ids);
    });
  }
  async function retry(operation) {
    for (let attempt=0;;attempt++) {
      try { return await operation(); }
      catch (err) {
        if (attempt>=2) throw err;
        await wait([3000,10000][attempt]);
      }
    }
  }
  const ids = Object.fromEntries(Object.entries(snapshot.apps).map(([slug,app])=>[slug,app.id]));
  const catalog = {};
  const removals=[];
  const queue=[];
  for (const code of regions) {
    let found;
    try { found=await lookup(code, ids); }
    catch (err) { throw Error(code+' lookup: '+err.message); }
    catalog[code]=found;
    for (const [slug,id] of Object.entries(ids)) {
      if (found[slug]) queue.push({code,slug,id});
      else if (snapshot.apps[slug].regions[code]) removals.push({code,slug,id});
    }
  }
  // An empty/missing batch result is not proof of removal. Confirm separately,
  // with an independent single-app request after completing all storefronts.
  for (const {code,slug,id} of removals) {
    const check=await lookup(code,{[slug]:id});
    requireValue(!check[slug],code+' '+slug+' availability disagrees');
  }
  const failures=[];
  async function worker() {
    while (queue.length) {
      const {code,slug,id}=queue.shift();
      const listing=catalog[code][slug];
      try {
        catalog[code][slug]=await retry(async()=>parsePage(await get(listing.url,{code,id}),code,slug,id,listing));
      } catch(err) {
        failures.push(code+' '+slug+': '+err.message);
      }
      await wait(500);
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  requireValue(!failures.length,failures.length+' listings failed. '+failures.slice(0,5).join(' | '));
  return catalog;
}
