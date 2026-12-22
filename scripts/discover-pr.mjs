import { execFileSync } from 'node:child_process';
import { appendFileSync, lstatSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkCatalog, maxBytes, parseProject } from './discover-data.mjs';

const folder = 'content/discover';
const filePath = /^content\/discover\/([a-z0-9-]{1,60}\.json)$/;
const split = bytes => bytes.toString('utf8').split('\0').filter(Boolean);

// Use Git objects, never a checkout or import of a submitted branch. Validate
// modes and sizes before reading any file. No package installation or HTTP.
function readCatalog(git, revision) {
  const files = split(git('ls-tree', '-rzl', revision, '--', folder));
  const projects = files.map(line => {
    const match = /^100644 blob ([a-f0-9]+) +(\d+)\t(.+)$/.exec(line);
    if (!match) throw new Error('Only regular, non-executable JSON files are accepted.');
    const [,oid,size,path] = match;
    if (Number(size) > maxBytes) throw new Error('A listing exceeds 16 KiB.');
    const file = filePath.exec(path)?.[1];
    if (!file) throw new Error('Expected content/discover/<slug>.json.');
    try {
      return parseProject(file,git('cat-file','blob',oid));
    } catch (error) {
      throw new Error(file + ': ' + error.message);
    }
  });
  return checkCatalog(projects);
}

export function reviewChange({ cwd = process.cwd(), base = 'origin/main', head = 'HEAD', author = '', allowUnrelated = false, stageReviewed = false } = {}) {
  const git = (...args) => execFileSync('git', args, {cwd, stdio: ['ignore','pipe','pipe']});
  const resolve = rev => git('rev-parse','--verify','--end-of-options',rev + '^{commit}').toString().trim();
  const from = resolve(base), to = resolve(head);
  const changed = split(git('diff','--no-ext-diff','--no-renames','--name-only','-z',from,to,'--'));
  if (allowUnrelated && !changed.some(path => path === folder || path.startsWith(folder + '/'))) return null;
  if (changed.length !== 1 || !filePath.test(changed[0])) {
    throw new Error('Change exactly one content/discover/<slug>.json. Revert public/ and all other files.');
  }
  const slug = filePath.exec(changed[0])[1].slice(0,-5);
  const before = readCatalog(git, from).find(p => p.slug === slug);
  const after = readCatalog(git, to).find(p => p.slug === slug);
  if (!before && !after) throw new Error('No matching listing found.');
  const operation = !before ? 'Add' : !after ? 'Remove' : 'Update';
  // Use the existing identity for edits. A new repository URL cannot confer
  // the right to take over someone else's listing.
  const owner = (before || after).repository?.split('/')[3];
  const matches = !!owner && owner.toLowerCase() === author.toLowerCase();
  const changedURLs = !!(before && after &&
    (before.repository !== after.repository || before.website !== after.website));
  const notes = [
    operation + ' ' + slug + ' — human review required.',
    matches ? 'PR author matches the GitHub namespace. This does not verify the project or domain.'
      : 'Ownership unverified. Check public maintainer evidence before merging.',
  ];
  if (before) notes.push('Verify the requested change with the existing project maintainer.');
  if (changedURLs) notes.push('Links changed. Confirm the new destination through the previous official source.');
  // Only the CI preview needs a working-tree edit. Materialize the validated
  // data in an unmodified base checkout, never the submitted tree or scripts.
  if (stageReviewed) {
    if (resolve('HEAD') !== from || git('status','--porcelain').length) {
      throw new Error('Preview requires a clean checkout of the base commit.');
    }
    if (!lstatSync(join(cwd,'content')).isDirectory() || !lstatSync(join(cwd,folder)).isDirectory()) {
      throw new Error('Preview requires an existing Discover directory.');
    }
    const target = join(cwd,changed[0]);
    if (before) {
      if (!lstatSync(target).isFile()) throw new Error('Expected an existing file.');
      unlinkSync(target);
    }
    if (after) writeFileSync(target,git('cat-file','blob',to + ':' + changed[0]),{flag:'wx'});
  }
  return {slug, operation, matches, changedURLs, notes};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const [base, head, author, ...flags] = process.argv.slice(2);
    const result = reviewChange({base, head, author,
      allowUnrelated: flags.includes('--if-relevant'), stageReviewed: flags.includes('--stage-reviewed')});
    if (result) {
      console.log('Listing checks passed.');
      console.log(result.notes.join('\n'));
      if (process.env.GITHUB_STEP_SUMMARY) {
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Discover review\n\n' +
          result.notes.map(line => '- ' + line).join('\n') + '\n');
      }
      if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'listing=true\n');
    } else {
      console.log('No Discover listings changed.');
    }
  } catch (error) {
    console.error('Discover PR: ' + error.message);
    process.exitCode = 1;
  }
}
