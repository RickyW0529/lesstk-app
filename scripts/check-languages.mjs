import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';
import { locales } from './messages.mjs';

const langs = Object.keys(locales);
const origin = 'https://lesstk.app';
const base = id => id === 'en' ? '' : '/' + id.toLowerCase();
const read = file => readFileSync('public' + file, 'utf8');
const urls = new Set([...read('/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname));
const routes = [...urls].filter(route=>!langs.slice(1).some(id=>route.startsWith(base(id)+'/')));
const checkedImages = new Set();
function checkShare(html, route, id) {
  const path = base(id) + route;
  const head = html.split(/<script|<\/head>/)[0];
  const tags = [...head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)">/g)];
  const meta = key => {
    const values = tags.filter(m=>m[1] === key).map(m=>m[2]);
    assert.equal(values.length, 1, path + ' expected one ' + key);
    return values[0];
  };
  assert.equal(meta('twitter:card'), 'summary_large_image', path);
  assert.equal(meta('twitter:site'), '@xiaolianme', path);
  for (const key of ['title','description','image','image:alt']) {
    assert.equal(meta('twitter:' + key), meta('og:' + key), path + ' ' + key);
  }
  assert.equal(meta('og:image:type'), 'image/jpeg');
  assert.equal(meta('og:image:width'), '1200');
  assert.equal(meta('og:image:height'), '600');
  const slug = route.startsWith('/apps/') ? route.split('/')[2]
    : ['/', '/support/', '/privacy/'].includes(route) ? 'lesstk' : 'ai-server';
  const file = '/assets/share/' + id.toLowerCase() + '/' + slug + '.jpg';
  const image = new URL(meta('og:image'));
  assert.equal(image.origin + image.pathname, origin + file, path);
  if (checkedImages.has(image.href)) return;
  const bytes = readFileSync('public' + file);
  const version = createHash('sha256').update(bytes).digest('hex').slice(0,12);
  assert.equal(image.search, '?v=' + version, path);
  assert.ok(bytes.length < 5_000_000 && bytes.readUInt16BE(0) === 0xffd8, file);
  // Chrome exports baseline JPEG. Check dimensions in the start-of-frame segment.
  const frame = bytes.indexOf(Buffer.from([0xff, 0xc0]));
  assert.ok(frame > 0 && bytes.readUInt16BE(frame + 5) === 600 && bytes.readUInt16BE(frame + 7) === 1200, file);
  checkedImages.add(image.href);
}
assert.equal(urls.size, routes.length * langs.length);
const protectedParts = html => html.match(/<(textarea|code|pre)\b[^>]*>[\s\S]*?<\/\1>|href="https:\/\/apps.apple.com\/[^"]+"/g);
for (const route of [...routes, '/404.html']) {
  const file = route.endsWith('/') ? route+'index.html' : route;
  const original = read(file);
  for (const id of langs) {
    const path = base(id)+route;
    const html = read(base(id)+file);
    if (route !== '/404.html') assert.ok(urls.has(path),path);
    assert.ok(html.includes('<html lang="'+id+'"'),path);
    assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'),path);
    assert.ok(html.includes('property="og:url" content="'+origin+path+'"'),path);
    if (route !== '/404.html') checkShare(html, route, id);
    for (const alt of [...langs,'x-default']) {
      const target = origin+base(alt==='x-default'?'en':alt)+route;
      assert.ok(html.includes('hreflang="'+alt+'" href="'+target+'"'),path);
    }
    assert.equal(html.match(/<select data-language/g)?.length,2,path);
    assert.equal(html.match(new RegExp('value="'+id+'" selected','g'))?.length,2,path);
    for (const [,href] of html.matchAll(/<a [^>]*?href="(\/[^"]*)"/g)) {
      if (href.startsWith('/assets/')) continue;
      const target = new URL(href,origin).pathname;
      assert.ok(routes.includes(target.slice(base(id).length)) && target.startsWith(base(id)+'/'),path+' → '+href);
    }
    for (const [,json] of html.matchAll(/<script [^>]*type="application\/(?:ld\+)?json">([\s\S]*?)<\/script>/g)) JSON.parse(json);
    assert.deepEqual(protectedParts(html),protectedParts(original),path);
  }
}

function visit(languages, saved, current='en', manual) {
  const href = origin+base(current)+'/apps/quaver/?utm_source=x#demo';
  const result = {};
  let change;
  runInNewContext(read('/index.html').match(/<script>([\s\S]*?)<\/script>/)[1], {
    URL, URLSearchParams, navigator:{languages}, window:{addEventListener(){}},
    document:{documentElement:{lang:current,dataset:{locales:langs.join(' ')}},
      addEventListener(type,fn){ if (type==='change') change=fn; }},
    location:{href,search:new URL(href).search,replace:url=>result.redirect=url,assign:url=>result.manual=url},
    localStorage:{getItem:()=>saved,setItem:(key,value)=>result.saved=value},
    sessionStorage:{setItem:(key,value)=>result.source=JSON.parse(value).source}
  });
  if (manual) change({target:{matches:()=>true,value:manual}});
  return result;
}
for (const [tag,lang] of Object.entries({'zh-CN':'zh-hans','zh-HK':'zh-hant','zh-TW':'zh-hant','zh-Hans-HK':'zh-hans','fr-CA':'fr','ja-JP':'ja','es-MX':'es','de-AT':'de','ko-KR':'ko'})) {
  assert.deepEqual(visit(['it',tag]),{redirect:origin+'/'+lang+'/apps/quaver/?utm_source=x#demo',source:'x'});
}
assert.deepEqual(visit(['it']),{});
assert.deepEqual(visit(['es'],'en'),{});
assert.deepEqual(visit(['es'],'fr','ja'),{});
assert.equal(visit(['es'],'fr').redirect, origin+'/fr/apps/quaver/?utm_source=x#demo');
assert.deepEqual(visit(['es'],'fr','ja','en'),{manual:origin+'/apps/quaver/?utm_source=x#demo',saved:'en',source:'x'});
console.log('Verified language selection, links, '+checkedImages.size+' share images and metadata across '+urls.size+' pages and '+langs.length+' error pages.');
