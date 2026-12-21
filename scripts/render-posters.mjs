// Local export only. The static build and visitors do not need a browser dependency.
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { validateAll } from './validate.mjs';
import { headline, languageTags, tools, pathForCard } from './social-copy.mjs';
import { art, palette } from './poster-art.mjs';

const read = name => JSON.parse(readFileSync('content/'+name+'.json'));
const { apps, errors } = validateAll();
if (errors.length) throw Error(errors.join('\n'));
const appByKey = new Map(apps.map(a=>[a.slug,a]));
const keys = [...Object.keys(read('share-titles')),...Object.keys(tools)];
const output = process.env.POSTER_DIR || '/private/tmp/lesstk-posters';
const formats = {og:[1200,630], x:[1200,600], square:[1080,1080], portrait:[1080,1350], story:[1080,1920]};
const esc = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function illustration(key,accent) {
  if(key!=='lesstk') return art(key,accent);
  return ['quaver','pick','storycards','ai-server'].map(id=>'<div>'+art(id,palette[id][1])+'</div>').join('');
}
const browser = await chromium.launch({channel:'chrome'});
const css = readFileSync('src/posters.css','utf8');
try {
  const page = await browser.newPage();
  const langs = process.argv.length>2 ? process.argv.slice(2) : Object.keys(languageTags);
  for(const [format,[width,height]] of Object.entries(formats)) {
    const wide = width>height;
    if(process.env.FORMAT && !process.env.FORMAT.split(',').includes(format)) continue;
    await page.setViewportSize({width,height});
    for(const lang of langs) {
      if (!Object.hasOwn(languageTags,lang)) throw Error(lang);
      const dict=lang==='en'?null:read('locales/'+lang);
      const rows=[];
      for(const key of keys) {
        const app=appByKey.get(key);
        const primary=app || key==='lesstk';
        if(!wide && !primary) continue;
        if(format==='x' && primary) continue; // Icon editions use render-cards.mjs.
        const {label,lead,title,status,alt}=headline(lang,key,k=>dict?dict[k]:k,app);
        const [bg,accent]=palette[key]||['#e7eff2','#11675f'];
        // Keep East Asian phrases intact where visual balancing would split a word.
        const phrase=esc(lead)
          .replace(/([，。])(?=还|還|テ)/u,'$1<br>')
          .replace(/^(今天，?你的心情)(?=你的|有哪些)/u,'$1<br>')
          .replace(/(两个终端|兩個終端機)(?=查)/u,'$1<br>')
          .replace(/(一个纸箱，一只小熊，|一個紙箱，一隻小熊，)/u,'$1<br>');
        const name=key==='lesstk'?'lesstk<span>.</span>':esc(label);
        const file=wide?resolve('content'+pathForCard(lang,key,format)):resolve(output,lang,format,key+'.jpg');
        mkdirSync(dirname(file),{recursive:true});
        await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${css}</style>
          <body class="${format} ${wide?'wide':'vertical'} ${key}" style="--bg:${bg};--accent:${accent}">
          <div class="copy"><header>${key==='lesstk'?'': 'lesstk<span>.</span>'}${status?'<small>'+esc(status)+'</small>':''}</header>
          <h1>${name}</h1><p>${phrase}</p></div>
          <div class="art">${illustration(key,accent)}</div><footer>lesstk.app</footer></body></html>`);
        await page.evaluate(async ()=>{
          await document.fonts.ready;
          const $=s=>document.querySelector(s);
          const wide=innerWidth>innerHeight;
          for (const tag of ['h1','p']) {
            const el=$(tag);
            let size=parseFloat(getComputedStyle(el).fontSize);
            while(el.scrollWidth>el.clientWidth || el.offsetHeight>(tag==='h1'?size*1.12:wide?208:184)) {
              if(--size<32) throw Error(el.innerText);
              el.style.fontSize=size+'px';
            }
          }
          const copy=$('.copy').getBoundingClientRect(), art=$('.art').getBoundingClientRect();
          if(copy.top<35 || (wide ? copy.bottom>innerHeight-34 || copy.right>art.left : copy.bottom>art.top-10))
            throw Error('Text outside safe area '+JSON.stringify(copy)+$('p').innerText);
        });
        await page.screenshot({path:file,type:'jpeg',quality:90});
        const route=(lang==='en'?'':'/'+lang.toLowerCase())+(app?'/apps/'+key+'/':key==='lesstk'?'/':tools[key]?'/tools/'+key+'/':'/'+key+'/');
        rows.push([key,title,alt,'https://lesstk.app'+route]);
      }
      if(format==='og') {
        mkdirSync(resolve(output,lang),{recursive:true});
        const csv=[['page','title','alt','url'],...rows].map(r=>r.map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\r\n');
        writeFileSync(resolve(output,lang,'titles.csv'),'\ufeff'+csv+'\r\n');
      }
      console.log(lang,format,rows.length);
    }
  }
} finally {await browser.close()}
