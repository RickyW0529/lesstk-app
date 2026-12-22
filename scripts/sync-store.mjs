import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual as same } from 'node:util';
import { prices } from './prices.mjs';
import { bundles, readStore } from './apple-store.mjs';
import { regions } from '../src/storefront.mjs';

const content = new URL('../content/', import.meta.url);
const read = file => readFileSync(new URL(file,content),'utf8');
const nameOf = url => decodeURIComponent(new URL(url).pathname.split('/')[3]);

// Change only the managed fields in the hand-edited product files.
function updateManifest(text, codes, primary, china) {
  const fields = [
    '  "storeRegions": ['+codes.map(code=>JSON.stringify(code)).join(', ')+'],',
    '  "appStoreUrl": '+JSON.stringify(primary)+',',
    ...(china ? ['  "appStoreUrlCN": '+JSON.stringify(china)+','] : [])
  ];
  const updated = text.replace(/^  "storeRegions": .*\n  "appStoreUrl": .*(?:\n  "appStoreUrlCN": .*)?$/m,()=>fields.join('\n'));
  const app = JSON.parse(updated);
  if (!same(app.storeRegions,codes) || app.appStoreUrl!==primary || app.appStoreUrlCN!==china) {
    throw Error('Unexpected store field layout for '+app.slug);
  }
  return updated;
}

// Keep one line per region. Preserve the original numeric spelling on untouched rows.
function serialize(snapshot, old) {
  const rows = [...old.matchAll(/^        "[A-Z]{2}": (\{.*\}),?$/gm)].map(m=>m[1]);
  const compact = row => rows.find(text=>same(JSON.parse(text),row)) ??
    JSON.stringify(row).replaceAll('":','": ').replaceAll(',"',', "');
  return JSON.stringify(snapshot,null,2).replace(/^(        "[A-Z]{2}": )(\{[\s\S]*?^        \})/gm,
    (_,prefix,data)=>prefix+compact(JSON.parse(data)))+'\n';
}

function describe(before,after) {
  const fields = row => {
    const {themes,...other}=row;
    return {...other,...themes};
  };
  const old=fields(before), next=fields(after);
  return [...new Set([...Object.keys(old),...Object.keys(next)])].filter(k=>!same(old[k],next[k]))
    .map(k=>typeof next[k]==='number' ? k+' '+(old[k]??'–')+' → '+next[k]+' '+after.currency : k).join(', ');
}

export function planSync(catalog, date, source=read) {
  const original = source('store-prices.json');
  const snapshot = JSON.parse(original);
  if (!same(Object.keys(snapshot.apps).sort(),Object.keys(bundles).sort()) ||
      !same(Object.keys(catalog).sort(),[...regions].sort())) throw Error('Incomplete app or storefront set');
  const changes = [];
  const files = new Map();
  for (const [slug,app] of Object.entries(snapshot.apps)) {
    const path = 'apps/'+slug+'.json';
    const raw = source(path);
    const manifest = JSON.parse(raw);
    if (manifest.slug!==slug || !manifest.appStoreUrl.endsWith('/id'+app.id)) throw Error('Wrong manifest for '+slug);
    const codes = regions.filter(code=>catalog[code][slug]);
    if (!codes.length) throw Error(slug+' missing in every storefront. Check Apple before publishing.');
    // Prefer the US, then another available store. Keep the mainland link separate when possible.
    if (codes[0]==='CN' && codes.length>1) codes.push(codes.shift());
    const primary = catalog[codes[0]][slug].url;
    const china = catalog.CN[slug]?.url;
    const next = {};
    for (const code of codes) {
      const {url,nativeMac,...row} = catalog[code][slug];
      if (code!=='CN' && nameOf(url)!==nameOf(primary)) row.storeSlug=nameOf(url);
      next[code]=row;
    }
    for (const code of regions) {
      const before=app.regions[code], after=next[code];
      if (same(before,after)) continue;
      const what = !before ? 'listed' : !after ? 'removed' : describe(before,after);
      changes.push(slug+' / '+code+' / '+what);
    }
    app.regions=next;
    if (manifest.appStoreUrl!==primary || manifest.appStoreUrlCN!==china || !same(manifest.storeRegions,codes)) {
      files.set(path,updateManifest(raw,codes,primary,china));
      changes.push(slug+' / store links');
      if (slug==='ai-server' && manifest.appStoreUrl!==primary) {
        const guides=source('ssh-guides.json');
        if (!guides.includes(manifest.appStoreUrl)) throw Error('Check AI Server references in SSH guides');
        files.set('ssh-guides.json',guides.replaceAll(manifest.appStoreUrl,primary));
      }
    }
  }
  if (changes.length) {
    snapshot.checkedAt=date;
    const updated=serialize(snapshot,original);
    if (!same(snapshot,JSON.parse(updated))) throw Error('Store snapshot serialization failed');
    files.set('store-prices.json',updated);
  }
  // Only promote once. A missing media shelf on a later scrape must not undo a launch.
  if (catalog.US.squeeze?.nativeMac) {
    const path = 'apps/squeeze.json';
    const original = files.get(path) ?? source(path);
    const app = JSON.parse(original);
    if (app.pendingMac) {
      app.platforms = [...new Set([...app.platforms,app.pendingMac.platform])];
      app.statusLabel = app.pendingMac.statusLabel;
      delete app.pendingMac;
      const updated = original
        .replace(/,\n  "pendingMac": \{[\s\S]*?^  \}/m,'')
        .replace(/^  "statusLabel": .*,$/m,()=> '  "statusLabel": '+JSON.stringify(app.statusLabel)+',')
        .replace(/^  "platforms": .*,$/m,()=> '  "platforms": ['+app.platforms.map(p=>JSON.stringify(p)).join(', ')+'],');
      if (!same(JSON.parse(updated),app)) throw Error('Unexpected Mac launch field layout');
      files.set(path,updated);
      changes.push('squeeze / Mac available');
    }
  }
  return {files,changes};
}

async function sync() {
  const mode=process.argv[2] ?? '--check';
  if (!['--write','--check'].includes(mode)) throw Error('Expected --check or --write');
  const catalog=await readStore(prices);
  const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai'}).format(new Date());
  const {files,changes}=planSync(catalog,date);
  const total=Object.values(catalog).reduce((n,list)=>n+Object.keys(list).length,0);
  const status=date+' · '+regions.length+' stores · '+total+' listings · '+changes.length+' changes';
  console.log((process.env.GITHUB_ACTIONS ? '::notice::' : '')+status);
  if (changes.length) console.log(changes.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY,[status,'',...changes.map(s=>'- '+s),''].join('\n'));
  }
  if (mode==='--write') {
    for (const [file,text] of files) writeFileSync(new URL(file,content),text);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT,'changed='+!!changes.length+'\n');
  }
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  sync().catch(err=>{
    const message=err.message.replaceAll('%','%25').replace(/[\r\n]/g,' ');
    console.error((process.env.GITHUB_ACTIONS ? '::error::' : '')+message);
    process.exitCode=1;
  });
}
