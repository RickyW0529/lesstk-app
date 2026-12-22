import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { categories, pricingOptions, translationLocales } from '../src/discover-validate.mjs';
import { checkCatalog, loadProjects, parseProject, validateProject } from './discover-data.mjs';
import { reviewChange } from './discover-pr.mjs';

const listing = {
  slug: 'sample-tool', name: 'Sample Tool', category: 'developer', pricing: 'free', openSource: true,
  website: 'https://github.com/Acme/sample', repository: 'https://github.com/Acme/sample',
  summary: 'Keep plain text notes in one folder.',
  useCase: 'Group notes into a project notebook.',
  limitation: 'Only plain text is supported.',
};

test('Discover validation and editor schema agree on the accepted fields', () => {
  const schema = JSON.parse(fs.readFileSync(new URL('../docs/discover.schema.json',import.meta.url)));
  assert.deepEqual(schema.properties.category.enum, categories);
  assert.deepEqual(schema.properties.pricing.enum, pricingOptions);
  assert.deepEqual(schema.properties.translations.propertyNames.enum, translationLocales);
  assert.equal(validateProject(listing), listing);
  const {repository, ...closed} = listing;
  validateProject({...closed, openSource:false, translations:{'zh-Hans':{summary:'笔记工具'}}});
  assert.throws(() => validateProject(closed), /repository/);
  for (const key of schema.required) {
    const copy = {...listing};
    delete copy[key];
    assert.throws(() => validateProject(copy), new RegExp(key));
  }
  for (const key of ['name','summary','useCase','limitation']) {
    const {minLength = 1, maxLength} = schema.properties[key];
    for (const length of [minLength - 1, maxLength + 1]) {
      assert.throws(() => validateProject({...listing,[key]:'a'.repeat(length)}), new RegExp(key));
    }
    for (const length of [minLength, maxLength]) validateProject({...listing,[key]:'a'.repeat(length)});
  }
  for (const slug of schema.properties.slug.not.enum) {
    assert.throws(() => validateProject({...listing,slug}), /slug/);
  }
});

test('Discover rejects invalid links, markup, unknown fields and ambiguous JSON', () => {
  for (const website of ['http://sample.dev', 'https://127.0.0.1', 'https://sample.dev?src=x',
    'https://sample.dev/#tag', 'https://a@sample.dev', 'https://sample.dev:443', 'https://local.lan',
    'https://sample.dev/./hi', 'https://sample.dev//go']) {
    assert.throws(() => validateProject({...listing,website}), /website/);
  }
  for (const changes of [{translations:{fr:{summary:'<em>texte</em>'}}}, {translations:{it:{summary:'Note'}}},
    {translations:{de:{name:'Name'}}}, {category:'lifestyle'}, {slug:'two--parts'}, {pricing:'ad'},
    {sponsored:true}, {openSource:'true'}, {name:'Line\nBreak'}, {summary:'<script>not valid</script>'},
    {repository:'https://github.com/acme/repo.git'}, {repository:'https://github.com/acme/repo/pulls'}]) {
    assert.throws(() => validateProject({...listing,...changes}));
  }
  const bytes = text => Buffer.from(text);
  const json = JSON.stringify(listing);
  const parse = text => parseProject('sample-tool.json',bytes(text));
  assert.deepEqual(parse(json), listing);
  assert.throws(() => parse('{"n\\u0061me":"Hidden",'+json.slice(1)), /duplicate JSON key/);
  assert.throws(() => parse(json+' '.repeat(16384)), /16 KiB/);
  assert.throws(() => parseProject('different.json',bytes(json)), /filename/);
  assert.throws(() => parse('{oops'), /invalid JSON/);
  const other = {slug:'second', name:'Second', website:'https://second.dev/'};
  for (const field of [{name:listing.name.toUpperCase()}, {slug:listing.slug},
    {website:listing.website.toLowerCase()+'/'}, {repository:listing.repository}]) {
    assert.throws(() => checkCatalog([listing,{...other,...field}]),/duplicates/);
  }
});

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'lesstk-discover-'));
  t.after(() => fs.rmSync(cwd,{recursive:true,force:true}));
  const git = (...args) => execFileSync('git',[
    '-c','user.name=Discover Test','-c','user.email=discover@invalid.test','-c','commit.gpgsign=false',
    '-c','core.hooksPath=/dev/null',...args
  ],{cwd,encoding:'utf8'}).trim();
  git('init','-q');
  git('commit','-qm','base','--allow-empty');
  const directory = path.join(cwd,'content/discover');
  fs.mkdirSync(directory,{recursive:true});
  const file = path.join(directory,'sample-tool.json');
  function commit() {
    git('add','-A');
    git('commit','-qm','fixture');
    return git('rev-parse','HEAD');
  }
  function write(project) {
    fs.writeFileSync(file,JSON.stringify(project));
    return commit();
  }
  const review = (options={}) => reviewChange({cwd,base:'HEAD^',author:'acme', ...options});
  return {cwd, directory, file, commit, write, review};
}

test('Discover PR reads the committed tree, keeps the original maintainer and flags removal', t => {
  const {file, directory, commit, write, review} = fixture(t);
  write(listing);
  assert.deepEqual(loadProjects(directory),[listing]);
  fs.writeFileSync(file,'local draft');
  assert.equal(review().operation,'Add');
  assert.equal(review().matches,true);
  assert.equal(review({author:'other'}).matches,false);
  write({...listing,repository:'https://github.com/Other/sample'});
  const edited = review({author:'other'});
  assert.equal(edited.operation,'Update');
  assert.equal(edited.matches,false);
  assert.equal(edited.changedURLs,true);
  assert.match(edited.notes.join(' '),/previous official/);
  fs.unlinkSync(file);
  commit();
  assert.equal(review().operation,'Remove');
  assert.equal(review().matches,false);
});

test('Discover PR rejects a second listing, generated files, symlinks and bad data', t => {
  const {cwd, file, directory, commit, write, review} = fixture(t);
  const base = write(listing);
  const other = path.join(directory,'other.json');
  fs.writeFileSync(other,JSON.stringify({...listing,slug:'other',name:'Other'}));
  commit();
  assert.throws(() => review(),/duplicates/);
  fs.unlinkSync(other);
  write({...listing, summary:'A different use of this tool.'});
  assert.throws(() => review(),/exactly one/);
  fs.mkdirSync(path.join(cwd,'public'));
  fs.writeFileSync(path.join(cwd,'public/index.html'),'changed');
  commit();
  assert.equal(review({allowUnrelated:true}),null);
  assert.throws(() => review({base,allowUnrelated:true}),/exactly one/);
  fs.unlinkSync(file);
  fs.symlinkSync('../../public/index.html',file);
  commit();
  assert.throws(() => review(),/regular/);
  assert.throws(() => loadProjects(directory),/regular/);
  fs.unlinkSync(file);
  write({...listing,slug:'wrong'});
  assert.throws(() => review({base:'HEAD~2'}),/filename/);
});

test('Discover preview writes only validated data into a clean base checkout', t => {
  const {cwd, file, directory, commit, write, review} = fixture(t);
  const control = path.join(directory,'control.json');
  const other = {...listing,slug:'control',name:'Control',website:'https://control.dev',repository:'https://github.com/controls/tool'};
  fs.writeFileSync(control,JSON.stringify(other));
  const initial = commit();
  const add = write(listing);
  const edited = {...listing,limitation:'Requires a desktop computer.'};
  const update = write(edited);
  fs.unlinkSync(file);
  const remove = commit();
  const checkout = base => execFileSync('git',['-c','core.hooksPath=/dev/null','checkout','--detach','--force','-q',base],{cwd});
  const preview = (base,head) => review({base,head,stageReviewed:true});
  assert.throws(() => preview(add,update),/clean checkout/);
  checkout(initial);
  assert.equal(preview(initial,add).operation,'Add');
  assert.equal(fs.readFileSync(file,'utf8'), JSON.stringify(listing));
  checkout(add);
  fs.writeFileSync(file,'uncommitted data');
  assert.throws(() => preview(add,update),/clean checkout/);
  assert.equal(fs.readFileSync(file,'utf8'),'uncommitted data');
  checkout(add);
  assert.equal(preview(add,update).operation,'Update');
  assert.deepEqual(JSON.parse(fs.readFileSync(file)),edited);
  checkout(update);
  assert.equal(preview(update,remove).operation,'Remove');
  assert.deepEqual(loadProjects(directory),[other]);
  assert.equal(fs.readFileSync(control,'utf8'),JSON.stringify(other));
});
