import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { locales,escape } from './messages.mjs';
import { fillDiscover } from './languages.mjs';
import { matches } from '../src/discover.mjs';
import { loadProjects } from './discover-data.mjs';
import { recommendationFor } from './discover.mjs';
import { recommendations } from '../public/discover-channels.js';

const read = path => readFileSync(new URL('../public/'+path,import.meta.url),'utf8');
test('Discover recommends only a reviewed project with an available companion app', () => {
  const score = {slug:'musescore',category:'media',repository:'https://github.com/musescore/MuseScore'};
  const app = {slug:'quaver',status:'released',appStoreUrl:'https://apps.apple.com/us/app/quaver/id6752542780'};
  assert.deepEqual(recommendationFor(score,[app]),{app, task:'rehearse'});
  for (const other of [{slug:'new-media'},{repository:'https://github.com/example/example'}]) {
    assert.equal(recommendationFor({...score,...other},[app]),undefined);
  }
  for (const apps of [[],[{...app,status:'in_development'}],[{...app,appStoreUrl:null}],[{...app,slug:'squeeze'}]]) {
    assert.equal(recommendationFor(score,apps),undefined);
  }
});
test('Discover filters intersect and search handles accents, case and multiple terms', () => {
  const row = {text:'Éditer   Génie file 照片',pricing:'free',category:'photo',open:'true'};
  const options = {query:'genie ÉDiTer 照片', category:'all',price:'',open:true};
  assert.ok(matches(row,options));
  for (const [key,value] of Object.entries({query:'file server',category:'server',price:'paid'})) {
    assert.ok(!matches(row,{...options,[key]:value}));
  }
  assert.ok(!matches({...row,open:'false'},options));
  assert.ok(matches(row,{query:' ',category:'photo',price:'free',open:false}));
});

test('Discover templates insert user text exactly once in HTML and structured data', () => {
  const title = 'Path %%2%% & $&';
  const description = 'Test "paths" in C:\\dev %%1%%';
  const schema = JSON.stringify({title,description});
  const tpl = '<title>%%1%%</title><p>%%2%%</p><!-- share-card --><!-- entities --><!-- discover-body -->';
  const html = fillDiscover(tpl, {title,description,schema,meta:escape(title),body:escape(description)});
  assert.equal(html,'<title>'+escape(title)+'</title><p>'+escape(description)+'</p>'+escape(title)+schema+escape(description));
});

test('Discover publishes one complete localized page per listing outside the first-party app catalog', () => {
  const list = loadProjects();
  const apps = JSON.parse(read('apps.json')).apps;
  const index = JSON.parse(read('discover/projects.json'));
  assert.deepEqual(index,list.map(({slug,name,website,repository})=>({slug,name,website,...(repository?{repository}:{})})));
  assert.ok(JSON.parse(read('apps.json')).apps.every(a=>!a.url.includes('/discover/')));
  assert.equal(read('discover/SKILL.md'),readFileSync(new URL('../skills/lesstk-discover/SKILL.md',import.meta.url),'utf8'));
  assert.ok(!read('discover/CONTRIBUTING.md').match(/\]\((?:docs|skills)\//));
  for (const item of list) assert.deepEqual(JSON.parse(read('discover/data/'+item.slug+'.json')),item);
  for (const id of Object.keys(locales)) {
    const base = id==='en' ? '' : id.toLowerCase()+'/';
    const site = read(base+'index.html');
    const dir = read(base+'discover/index.html');
    assert.ok(dir.includes('href="/'+base+'discover/submit/"'));
    assert.equal(dir.match(/class="dc-item /g)?.length||0,list.length);
    assert.equal(dir.match(/class="dc-limit"/g)?.length||0,list.length);
    assert.ok(!site.includes('class="dc-limit"'));
    assert.equal(site.match(/class="dc-item /g)?.length||0,Math.min(3,list.length));
    assert.ok(read(base+'discover/submit/index.html').includes('data-repo="https://github.com/xlryan/lesstk-app"'));
    for (const item of list) {
      const file = base+'discover/'+item.slug+'/';
      assert.ok(dir.includes('href="/'+file+'"'),file);
      const html=read(file+'index.html');
      const app = recommendationFor(item,apps)?.app;
      assert.equal(recommendations[item.slug],app?.slug,file);
      assert.equal(html.match(/data-discover="app"/g)?.length||0,app?1:0,file);
      if (app) {
        assert.ok(html.includes('data-product="'+app.slug+'" href="/'+base+'apps/'+app.slug+'/"'),file);
        assert.match(html, /class="dc-related"[\s\S]*?<strong>[^<]+<\/strong>/);
      }
      assert.ok(html.includes('href="/'+base+'discover/submit/?edit='+item.slug+'"'));
      assert.ok(html.includes('href="'+item.website+'"'));
      if (item.repository) assert.ok(html.includes('href="'+item.repository+'"'));
      assert.ok(html.includes('https://lesstk.app/discover/'+item.slug+'/') && html.includes('data-badge'));
      assert.ok(!html.includes('data-download='));
      const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
      assert.equal(data.about.name,item.name);
      assert.equal(data.about.url,item.website);
      assert.equal(data.url,'https://lesstk.app/'+file);
      assert.equal(data.description,item.translations?.[id]?.summary||item.summary);
      for (const key of ['summary','useCase','limitation']) {
        const v = item.translations?.[id]?.[key];
        const tag = '<span lang="'+(v ? id : 'en')+'">'+escape(v||item[key])+'</span>';
        assert.ok(html.includes(tag),file+' '+key+' English fallback');
        if (key==='limitation') assert.ok(dir.includes(tag),file+' visible trade-off');
      }
    }
  }
});
