import { projectKeys, translationLocales, validateProject, validateSlug } from './discover-validate.mjs';

const textFields = ['summary','useCase','limitation'];
export const projectSlug = name => name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').slice(0,60).replace(/^-|-$/g, '');

export function draftProject(data) {
  const value = key => (data.get(key) || '').replace(/\r?\n/g,' ').trim();
  const project = { slug:value('slug'), name:value('name'), website:value('website') };
  if (value('repository')) project.repository = value('repository');
  Object.assign(project, { category:value('category'), pricing:value('pricing'), openSource:data.has('openSource') });
  for (const key of textFields) project[key] = value(key);
  for (const locale of translationLocales) {
    const translations = {};
    for (const key of textFields) {
      const translation = value('translations.' + locale + '.' + key);
      if (translation) translations[key] = translation;
    }
    if (Object.keys(translations).length) (project.translations ??= {})[locale] = translations;
  }
  return project;
}

export function findDuplicate(project, catalog, editing) {
  const keys = projectKeys(project);
  return catalog.find(item => item.slug !== editing && [...projectKeys(item)].some(key => keys.has(key)));
}

function filePath(slug) {
  return 'content/discover/' + slug + '.json';
}

// Keep the draft out of URLs, referrers and browser history. Paste in GitHub's editor.
export function editorUrl(repo, slug, editing) {
  if (!repo) return '';
  try { validateSlug(slug); } catch { return ''; }
  if (editing) return repo + '/edit/main/' + filePath(slug);
  return repo + '/new/main/content/discover?filename=' + slug + '.json';
}

// Keep a real, keyboard-accessible link in every state. Use the browser's native
// navigation so opening GitHub never depends on clipboard access or a popup.
export function githubStep(link, pending, steps) {
  const directory = link.href;
  const browse = link.textContent;
  return (url, duplicate) => {
    const href = url || directory;
    if (link.href !== href) link.href = href;
    const title = url ? link.dataset.editor : browse;
    if (link.textContent !== title) link.textContent = title;
    pending.hidden = Boolean(url || duplicate);
    steps.hidden = !url;
  };
}

async function readData(path) {
  const response = await fetch(path, { credentials:'omit', cache:'no-cache' });
  if (!response.ok) throw Error('Missing project file');
  return response.json();
}

async function copyToClipboard(text, area, note, labels) {
  try {
    await navigator.clipboard.writeText(text);
    note.textContent = labels.copied;
  } catch {
    const details = area.closest('details');
    if (details) details.open = true;
    area.hidden = false;
    area.focus();
    area.select();
    note.textContent = labels.manual;
  }
}

async function setup(page) {
  const get = selector => page.querySelector(selector);
  const form = get('form');
  const label = form.dataset;
  const field = key => form.elements.namedItem(key);
  const json = get('[data-json] textarea');
  const next = get('[data-next]');
  const updateStep = next && githubStep(next, get('[data-pending]'), get('[data-steps]'));
  const duplicate = get('[data-duplicate]');
  const error = get('[data-error]');
  const result = get('[data-result]');
  const edit = new URL(location.href).searchParams.get('edit');
  const catalog = [];
  const ai = get('[data-ai]');
  ai.hidden = false;
  ai.onclick = () => copyToClipboard(get('[data-prompt]').value, get('[data-prompt]'), get('[data-ai-note]'), label);

  if (edit !== null) {
    get('h1').textContent = label.edit;
    try {
      validateSlug(edit);
      const entry = validateProject(await readData('/discover/data/' + edit + '.json'));
      if (entry.slug !== edit) throw Error('Unexpected project');
      for (const [key, value] of Object.entries(entry)) {
        if (key === 'openSource') field(key).checked = value;
        else if (key === 'translations') {
          for (const [locale, copy] of Object.entries(value)) {
            for (const [k,v] of Object.entries(copy)) field('translations.' + locale + '.' + k).value = v;
          }
        } else field(key).value = value;
      }
      field('slug').readOnly = true;
    } catch {
      get('[data-failure]').textContent = label.loaderror;
      return;
    }
  }
  function refresh(showErrors = false, catalogLoaded = false) {
    field('repository').required = field('openSource').checked;
    get('[data-optional]').hidden = field('repository').required;
    const project = draftProject(new FormData(form));
    const { slug, name } = project;
    get('[data-name]').textContent = name || field('name').parentElement.textContent;
    for (const [key,target] of [['category','facet'],['pricing','cost']]) {
      get('[data-' + target + ']').textContent = field(key).selectedOptions[0].textContent;
    }
    for (const key of textFields) {
      const output = get('[data-copy="' + key + '"]');
      output.textContent = project[key];
      if (key !== 'summary') output.parentElement.hidden = !project[key];
    }
    for (const id of translationLocales) {
      get('[data-locale="' + id + '"] summary span').textContent = project.translations?.[id] ? ' ✓' : '';
    }
    get('[data-path]').textContent = filePath(slug || '…');
    json.value = JSON.stringify(project,null,2) + '\n';
    let problem;
    try {
      validateProject(project);
      if (new TextEncoder().encode(json.value).byteLength > 16384) throw Error('JSON > 16 KiB');
    } catch (e) { problem = e.message; }
    const match = findDuplicate(project, catalog, edit);
    duplicate.hidden = !match;
    if (match) duplicate.href = '?edit=' + encodeURIComponent(match.slug);
    const invalid = form.querySelector('input:invalid, select:invalid, textarea:invalid');
    const valid = !invalid && !problem && !match;
    get('[data-valid]').hidden = !valid;
    updateStep?.(valid ? editorUrl(label.repo, slug, edit !== null) : '', match);
    if (!catalogLoaded || match) {
      result.textContent = '';
      error.textContent = '';
    }
    if (match) {
      if (showErrors) duplicate.focus();
      return null;
    }
    if (showErrors && invalid) {
      invalid.reportValidity();
      return null;
    }
    if (problem) {
      const key = problem.split(':')[0];
      const input = field(key);
      if (showErrors || (input?.value && document.activeElement !== input)) error.textContent = problem;
      if (showErrors && input) {
        if (key.startsWith('translations.')) {
          get('[data-translations]').open = true;
          input.closest('details').open = true;
        }
        input.focus();
        input.setCustomValidity(problem);
        input.reportValidity();
        input.setCustomValidity('');
      }
    }
    return valid ? project : null;
  }
  let autoSlug = edit === null;
  form.oninput = ({ target }) => {
    if (target === field('slug')) autoSlug = !target.value;
    if (target === field('name') && autoSlug) field('slug').value = projectSlug(target.value);
    refresh();
  };
  form.onchange = () => refresh();
  if (next) get('[data-check]').onclick = () => refresh(true);
  form.onsubmit = event => {
    event.preventDefault();
    if (refresh(true)) copyToClipboard(json.value, json, result, label);
  };
  get('[data-save]').onclick = () => {
    if (!form.reportValidity()) return;
    const project = refresh(true);
    if (!project) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([json.value], {type:'application/json'}));
    link.download = project.slug + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  refresh();
  form.hidden = false;
  // PR validation remains authoritative when the directory snapshot is unavailable.
  readData('/discover/projects.json').then(entries => {
    catalog.push(...entries);
    refresh(false, true);
  }).catch(() => {});
}

if (typeof document !== 'undefined') {
  const page = document.querySelector('.ds-submit');
  if (page) setup(page);
}
