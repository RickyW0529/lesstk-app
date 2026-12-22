import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { Readable, Writable } from 'node:stream';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createEntry } from './discover-new.mjs';
import { loadProjects } from './discover-data.mjs';

const answers = [
  'Sample Tool','https://github.com/acme/sample-tool','1','free','yes','https://github.com/acme/sample-tool',
  'Format weather data for the command line.', 'Display the forecast in a terminal window.', 'Requires a local weather dataset.'
];

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(),'discover-create-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const run = (slug, fields) => createEntry(slug, {
    dir, input:Readable.from([fields.join('\n') + '\n']),
    output:new Writable({write(chunk,enc,done) {done();}})
  });
  return {dir, run};
}

test('Discover CLI accepts names or numbered choices and never overwrites an existing file', async t => {
  const {dir,run} = await fixture(t);
  const entry = await run('sample-tool',answers);
  assert.equal(entry.category,'developer');
  assert.equal(entry.openSource,true);
  assert.deepEqual(loadProjects(dir),[entry]);
  const path = join(dir,'sample-tool.json');
  const original = await readFile(path,'utf8');
  assert.ok(original.endsWith('\n'));
  await assert.rejects(run('sample-tool',answers),/already exists/);
  await assert.rejects(run('second-tool',answers),/duplicates/);
  assert.deepEqual(await readdir(dir),['sample-tool.json']);
  assert.equal(await readFile(path,'utf8'),original);
});

test('Discover CLI rejects unsafe names, incomplete input and invalid projects without writing any file', async t => {
  const {dir,run} = await fixture(t);
  await assert.rejects(run('../bad-name',answers),/slug/);
  await assert.rejects(run('submit',answers),/slug/);
  await assert.rejects(run('unfinished',answers.slice(0,5)),/Cancelled/);
  await assert.rejects(run('empty-repo',answers.with(5,'')),/repository/);
  await assert.rejects(run('short',answers.with(8,'tiny')),/limitation/);
  assert.deepEqual(await readdir(dir),[]);
});

test('Discover CLI allows closed-source entries with no repository and retries invalid choices', async t => {
  const {run} = await fixture(t);
  const fields = answers.with(4,'no').with(5,'');
  fields.splice(2,0,'invalid');
  const entry = await run('sample-tool',fields);
  assert.equal(entry.openSource,false);
  assert.ok(!Object.hasOwn(entry,'repository'));
});
