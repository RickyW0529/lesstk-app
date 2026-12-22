import { test } from 'node:test';
import assert from 'node:assert/strict';
import { submitBody } from './discover-submit.mjs';
import { locales } from './messages.mjs';
import { parseProject } from './discover-data.mjs';
import { translationLocales, validateProject } from '../src/discover-validate.mjs';
import { draftProject, editorUrl, findDuplicate, githubStep, projectSlug } from '../src/discover-submit.mjs';

const repo = 'https://github.com/xlryan/lesstk-app';
const project = {
  slug:'sample-tool', name:'Sample Tool', website:'https://github.com/acme/sample-tool',
  repository:'https://github.com/acme/sample-tool', category:'developer', pricing:'free', openSource:true,
  summary:'Format weather data for the command line.',
  useCase:'Display the forecast in a terminal window.', limitation:'Requires a local weather dataset.',
  translations:Object.fromEntries(translationLocales.map(id => [id, {summary:'Localized ' + id}]))
};

function values(entry) {
  const data = new FormData();
  for (const [key,value] of Object.entries(entry)) {
    if (key === 'translations') {
      for (const [lang,copy] of Object.entries(value)) {
        for (const [k,v] of Object.entries(copy)) data.set('translations.' + lang + '.' + k, v);
      }
    } else if (value !== false) data.set(key, value);
  }
  return data;
}

test('Discover form renders without a CLI in every language and supports a closed repository', () => {
  const headings = new Set();
  for (const lang of Object.keys(locales)) {
    const html = submitBody(lang,repo);
    headings.add(html.match(/<h1>(.+?)<\/h1>/)[1]);
    assert.doesNotMatch(html,/undefined|null|<form[^>]*\baction=/);
    assert.ok(html.includes('data-repo="' + repo + '"'));
    assert.ok(html.includes(repo + '/blob/main/skills/lesstk-discover/SKILL.md'));
    assert.ok(html.includes(repo + (lang === 'zh-Hans' ? '/blob/main/docs/DISCOVER.zh-Hans.md' : '/blob/main/CONTRIBUTING.md')));
    assert.ok(html.includes(repo + '/tree/main/content/discover'));
    const next = html.match(/<a [^>]*data-next[^>]*>[^<]+<\/a>/)?.[0];
    assert.ok(next?.includes('href="' + repo + '/tree/main/content/discover"'),lang);
    assert.ok(next.includes('target="_blank" rel="noopener noreferrer"'));
    assert.doesNotMatch(next,/aria-disabled/);
    assert.match(html,/<button type="button" data-check>[^<]+<\/button>/);
    assert.ok(html.includes('data-steps hidden'));
    const names = [...html.matchAll(/\bname="([^"]+)"/g)].map(match => match[1]);
    assert.equal(names.length,new Set(names).size);
    for (const key of values(project).keys()) assert.ok(names.includes(key), key);
    for (const lang of translationLocales) {
      for (const field of ['summary','useCase','limitation']) assert.ok(names.includes('translations.' + lang + '.' + field));
    }
    const closed = submitBody(lang,repo,false);
    assert.ok(!closed.includes('data-next') && !closed.includes('data-check') && !closed.includes(repo));
    assert.ok(closed.includes('/discover/SKILL.md') && closed.includes('/discover/CONTRIBUTING.md'));
    assert.ok(closed.includes('data-save'));
  }
  assert.equal(headings.size,8);
});

test('GitHub always has a real destination and drops a stale filename on invalid or duplicate input', () => {
  const directory = repo + '/tree/main/content/discover';
  const link = {href:directory, textContent:'Browse', dataset:{editor:'Edit'}};
  const pending = {}, steps = {};
  const update = githubStep(link,pending,steps);
  const state = () => [link.href,link.textContent,pending.hidden,steps.hidden];
  update('');
  assert.deepEqual(state(),[directory,'Browse',false,true]);
  const create = editorUrl(repo,project.slug,false);
  update(create);
  assert.deepEqual(state(),[create,'Edit',true,false]);
  update('',project);
  assert.deepEqual(state(),[directory,'Browse',true,true]);
  const edit = editorUrl(repo,project.slug,true);
  update(edit);
  assert.deepEqual(state(),[edit,'Edit',true,false]);
  update('');
  assert.deepEqual(state(),[directory,'Browse',false,true]);
});

test('Discover form round-trips existing translations and validates with the same parser as a PR', () => {
  const fields = values(project);
  const draft = draftProject(fields);
  assert.deepEqual(draft,project);
  const file = Buffer.from(JSON.stringify(draft,null,2) + '\n');
  assert.deepEqual(parseProject('sample-tool.json',file),project);
  fields.set('summary','   A new\nsingle line summary for this entry.  ');
  fields.set('translations.zh-Hans.limitation','需要本地气象数据。');
  const updated = validateProject(draftProject(fields));
  assert.equal(updated.summary,'A new single line summary for this entry.');
  assert.equal(updated.translations['zh-Hans'].limitation,'需要本地气象数据。');
  assert.deepEqual(updated.translations.de,project.translations.de);
  fields.delete('translations.zh-Hans.summary');
  assert.throws(() => validateProject(draftProject(fields)),/zh-Hans.summary/);
});

test('Discover form omits blank optional fields and handles GitHub as an open source requirement', () => {
  const fields = values({...project,openSource:false,repository:'',translations:{}});
  const draft = validateProject(draftProject(fields));
  assert.ok(!Object.hasOwn(draft,'repository') && !Object.hasOwn(draft,'translations'));
  assert.equal(draft.openSource,false);
  fields.set('openSource','on');
  assert.throws(() => validateProject(draftProject(fields)),/repository/);
});

test('Discover editor links use one stable filename and keep the project copy out of the query', () => {
  assert.equal(projectSlug(' Bêta • My Tool '),'beta-my-tool');
  assert.equal(projectSlug('a'.repeat(61)).length,60);
  assert.equal(editorUrl(repo,project.slug,false),repo + '/new/main/content/discover?filename=sample-tool.json');
  assert.equal(editorUrl(repo,project.slug,true),repo + '/edit/main/content/discover/sample-tool.json');
  for (const slug of ['../escape','data','foo?x=abc','']) assert.equal(editorUrl(repo,slug,true),'');
  assert.equal(editorUrl('',project.slug,false),'');
});

test('Discover form detects a duplicate by slug, normalized name or canonical URL while excluding the edited file', () => {
  const existing = [project];
  assert.equal(findDuplicate(project,existing,project.slug),undefined);
  const other = {...project,slug:'distinct',name:'Other name',website:'https://github.com/acme/other',repository:''};
  assert.equal(findDuplicate(other,existing,null),undefined);
  for (const change of [{slug:project.slug},{name:'Sample   TOOL'},{website:project.website+'/'},{repository:project.repository}]) {
    assert.equal(findDuplicate({...other,...change},existing,null),project);
  }
});
