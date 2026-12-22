import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectKeys, validateProject } from '../src/discover-validate.mjs';

export { validateProject };
export const maxBytes = 16 * 1024;
const directory = fileURLToPath(new URL('../content/discover/', import.meta.url));

// JSON.parse normally accepts repeated keys, silently hiding all but the last
// value from readers. Inspect the tokens of syntactically valid JSON too.
function checkKeys(source) {
  const scopes = [];
  for (const [,token,colon] of source.matchAll(/("(?:[^"\\]|\\.)*"|[{}])\s*(:?)/g)) {
    if (token === '{') scopes.push(new Set());
    else if (token === '}') scopes.pop();
    else if (colon) {
      const key = JSON.parse(token);
      if (scopes.at(-1).has(key)) throw new Error('duplicate JSON key');
      scopes.at(-1).add(key);
    }
  }
}

export function parseProject(file, bytes) {
  if (bytes.byteLength > maxBytes) throw new Error('file exceeds 16 KiB');
  const source = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  let project;
  try {
    project = JSON.parse(source);
  } catch (error) {
    // Keep untrusted file contents out of CI logs.
    const position = error.message.match(/at position \d+/)?.[0];
    throw new Error('invalid JSON' + (position ? ' ' + position : ''));
  }
  checkKeys(source);
  validateProject(project);
  if (file !== project.slug + '.json') throw new Error('filename must match slug: ' + project.slug + '.json');
  return project;
}

export function checkCatalog(projects) {
  const seen = new Map();
  for (const item of projects) {
    for (const key of projectKeys(item)) {
      if (seen.has(key)) throw new Error(item.slug + ' duplicates the name, slug or URL of ' + seen.get(key));
      seen.set(key, item.slug);
    }
  }
  return projects.sort((a,b) => a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
}

export function loadProjects(dir = directory) {
  if (!fs.lstatSync(dir).isDirectory()) throw new Error('Discover requires a real directory');
  const projects = [];
  for (const file of fs.readdirSync(dir).sort()) {
    if (file === '.DS_Store') continue;
    if (!/^[a-z0-9-]{1,60}\.json$/.test(file)) throw new Error('Discover only accepts lowercase <slug>.json files');
    const full = path.join(dir,file);
    try {
      const stat = fs.lstatSync(full);
      if (!stat.isFile() || (stat.mode & 0o111)) throw new Error('expected a regular, non-executable file');
      if (stat.size > maxBytes) throw new Error('file exceeds 16 KiB');
      projects.push(parseProject(file,fs.readFileSync(full)));
    } catch (error) {
      throw new Error(file + ': ' + error.message);
    }
  }
  return checkCatalog(projects);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const projects = loadProjects(process.argv[2]);
    console.log('Verified ' + projects.length + ' Discover projects.');
  } catch (error) {
    console.error('Discover: ' + error.message);
    process.exitCode = 1;
  }
}
