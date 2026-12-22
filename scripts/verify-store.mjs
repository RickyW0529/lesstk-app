// Compare the actual published offers, including localized IAP text, with this build.
// A network error or malformed page is never a signal to overwrite production.
import { appendFileSync, readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { setTimeout as pause } from 'node:timers/promises';
import { locales } from './messages.mjs';
import { prices } from './prices.mjs';

const probe = process.argv.includes('--probe');
const domain = 'https://lesstk.app';
const paths = Object.keys(locales).map(lang=>lang==='en' ? '/' : '/'+lang.toLowerCase()+'/');
const slugs = Object.keys(prices.apps);

function offers(html,count) {
  const software = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(([,data])=>JSON.parse(data)['@graph'] || [])
    .filter(app=>app['@type']==='SoftwareApplication' && Array.isArray(app.offers));
  if (software.length!==count) throw Error('Incomplete software data');
  return software.map(({downloadUrl,offers,softwareVersion,operatingSystem,creativeWorkStatus})=>
    ({downloadUrl,offers,softwareVersion,operatingSystem,creativeWorkStatus}));
}

async function compare(path,count) {
  const local = offers(readFileSync('public'+path+'index.html','utf8'),count);
  for (let attempt=0;;attempt++) {
    try {
      const response = await fetch(domain+path,{redirect:'error',signal:AbortSignal.timeout(15000),
        headers:{'Cache-Control':'no-cache','User-Agent':'lesstk.app release check'}});
      if (!response.ok) throw Error('HTTP '+response.status);
      if (isDeepStrictEqual(offers(await response.text(),count),local)) return true;
      if (probe && attempt>=1) return false;
      throw Error('Offers differ');
    } catch (err) {
      if (attempt>=4) throw Error(path+' '+err.message);
      await pause(5000*(attempt+1));
    }
  }
}

const matches = await Promise.all(paths.map(path=>compare(path,slugs.length)));
const drift = matches.includes(false);
if (probe) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT,'drift='+drift+'\n');
  console.log(drift ? 'Pending store updates on production.' : 'All localized homepages match this snapshot.');
} else {
  for (const slug of slugs) {
    await Promise.all(paths.map(base=>compare(base+'apps/'+slug+'/',1)));
  }
  console.log('::notice::Verified production offers on '+paths.length+' homepages and '+(paths.length*slugs.length)+' product pages.');
}
