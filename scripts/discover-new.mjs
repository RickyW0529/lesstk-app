import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { checkCatalog, loadProjects } from './discover-data.mjs';
import { categories, pricingOptions, validateProject, validateSlug, validateField } from '../src/discover-validate.mjs';

const directory = fileURLToPath(new URL('../content/discover/', import.meta.url));

export async function createEntry(slug, { input=process.stdin, output=process.stdout, dir=directory } = {}) {
  validateSlug(slug);
  if (loadProjects(dir).some(entry => entry.slug === slug)) {
    throw new Error(slug + ' already exists. Edit its existing file instead.');
  }

  const reader = createInterface({ input, output, terminal:!!input.isTTY && !!output.isTTY, crlfDelay:Infinity });
  const lines = reader[Symbol.asyncIterator]();
  let interrupted = false;
  reader.once('SIGINT', () => { interrupted = true; reader.close(); });
  async function ask(prompt, options) {
    const choices = options ? ' (' + options.map((item,i) => (i+1)+' '+item).join(', ') + ')' : '';
    for (;;) {
      output.write(prompt + choices + ' > ');
      const { value, done } = await lines.next();
      if (done || interrupted) throw Error('Cancelled. No file written.');
      const answer = value.trim();
      if (!options) return answer;
      if (options.includes(answer.toLowerCase())) return answer.toLowerCase();
      if (/^[1-9]$/.test(answer) && options[Number(answer)-1]) return options[Number(answer)-1];
      output.write('Enter one of the listed numbers or names.\n');
    }
  }

  async function field(key,prompt,optional=false) {
    for (;;) {
      const answer = await ask(prompt);
      if (optional && !answer) return '';
      try {
        validateField(key,answer);
        return answer;
      } catch (error) {
        if (!input.isTTY) throw error;
        output.write(error.message + '\n');
      }
    }
  }
  try {
    output.write('Discover · ' + slug + '\nUse English and public information only. Ctrl+C cancels.\n');
    const project = {
      slug,
      name:await field('name','Project name'),
      website:await field('website','Official website (https://)'),
      category:await ask('Category',categories),
      pricing:await ask('Pricing',pricingOptions),
      openSource:(await ask('Open source?', ['yes','no'])) === 'yes'
    };
    const repository = await field('repository','GitHub URL' + (project.openSource ? ' (required)' : ' (optional)'),!project.openSource);
    if (repository) project.repository = repository;
    project.summary = await field('summary','What does it do? (20–160 characters)');
    project.useCase = await field('useCase','One concrete use case (20–220 characters)');
    project.limitation = await field('limitation','One limitation (12–180 characters)');
    validateProject(project);
    checkCatalog([...loadProjects(dir), project]);
    const file = slug + '.json';
    await writeFile(join(dir,file), JSON.stringify(project,null,2) + '\n', { flag:'wx' });
    output.write('Created content/discover/' + file + '\nRun npm run discover:check, then submit only this file in a pull request.\n');
    return project;
  } finally {
    reader.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const usage = 'Usage: npm run discover:new -- my-tool';
  if (process.argv.length !== 3 || process.argv[2] === '--help') {
    console.log(usage);
    if (process.argv[2] !== '--help') process.exitCode = 1;
  } else {
    try { await createEntry(process.argv[2]); }
    catch (error) {
      console.error('Discover: ' + error.message);
      process.exitCode = 1;
    }
  }
}
