// Pure checks shared by the submission form, the site build and pull requests.
export const categories = ['developer', 'server', 'ai', 'photo', 'media', 'productivity'];
export const pricingOptions = ['free', 'freemium', 'paid'];
export const translationLocales = ['zh-Hans', 'zh-Hant', 'ja', 'ko', 'de', 'fr', 'es'];
const reserved = new Set(['submit', 'new', 'edit', 'index', 'data']);
const bounds = {summary: [20,160], useCase: [20,220], limitation: [12,180]};
const keys = ['slug','name','website','repository','category','pricing','openSource', ...Object.keys(bounds), 'translations'];

function requireField(ok, key, reason) {
  if (!ok) throw new Error(key + ': ' + reason);
}

function object(value, allowed, key) {
  requireField(value && typeof value === 'object' && !Array.isArray(value), key, 'expected an object');
  const unexpected = Object.keys(value).find(field => !allowed.includes(field));
  if (unexpected !== undefined) {
    const label = /^[a-zA-Z0-9_-]{1,40}$/.test(unexpected) ? '.' + unexpected : '';
    requireField(false, key + label, 'unknown field. Supported fields: ' + allowed.join(', '));
  }
}

function text(value, field, min, max) {
  requireField(typeof value === 'string', field, 'expected a string');
  const length = Array.from(value).length;
  requireField(length >= min && length <= max, field, 'expected ' + min + '–' + max + ' characters, got ' + length);
  requireField(value === value.trim() && value.isWellFormed() && !/[<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(value),
    field, 'use a single line of plain text without markup, control characters or surrounding spaces');
}

function checkWebsite(value) {
  text(value, 'website', 10, 240);
  // No credentials, ports, redirects encoded as query parameters, IPs or local hosts.
  const pattern = /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?:\/[a-zA-Z0-9._~/-]*)?$/;
  requireField(pattern.test(value), 'website', 'use https:// and a public domain. Omit ports, queries and fragments');
  const url = new URL(value);
  requireField(!/\.(?:localhost|local|internal|invalid|test|example|lan|home|onion)$/.test(url.hostname)
    && !/^(?:.*\.)?example\.(?:com|org|net)$/.test(url.hostname)
    && !/(^|\.)lesstk\.(app|com)$/.test(url.hostname)
    && !value.includes('//', 8) && (url.href === value || url.href === value + '/'),
    'website', 'use a canonical third-party homepage');
}

export function validateSlug(slug) {
  text(slug, 'slug', 1, 60);
  requireField(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && !reserved.has(slug),
    'slug', 'use lowercase letters, digits and single hyphens. Reserved: ' + [...reserved].join(', '));
  return slug;
}

export function validateField(key, value) {
  if (key === 'name') text(value,key,1,50);
  else if (key === 'website') checkWebsite(value);
  else if (key === 'repository') {
    text(value, 'repository', 1, 160);
    requireField(/^https:\/\/github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?\/[A-Za-z0-9_.-]{1,100}$/.test(value)
      && !/(?:\/\.{1,2}|\.git)$/i.test(value), 'repository', 'use https://github.com/owner/repo without a .git suffix or trailing slash');
  } else if (Object.hasOwn(bounds,key)) {
    text(value,key,...bounds[key]);
    requireField(/[a-z]{2}/i.test(value), key, 'the base entry should be in English');
  } else throw new Error('Unknown field');
}

export function validateProject(project) {
  object(project, keys, 'project');
  const {slug, category, pricing, openSource, translations} = project;
  validateSlug(slug);
  requireField(categories.includes(category), 'category', 'choose one of ' + categories.join(', '));
  requireField(pricingOptions.includes(pricing), 'pricing', 'choose one of ' + pricingOptions.join(', '));
  requireField(typeof openSource === 'boolean', 'openSource', 'expected true or false');
  if (openSource || Object.hasOwn(project, 'repository')) validateField('repository',project.repository);
  for (const key of ['name','website',...Object.keys(bounds)]) validateField(key,project[key]);
  if (Object.hasOwn(project, 'translations')) {
    object(translations, translationLocales, 'translations');
    requireField(Object.keys(translations).length, 'translations', 'remove the field if no translation is provided');
    for (const [locale, copy] of Object.entries(translations)) {
      const prefix = 'translations.' + locale;
      object(copy, Object.keys(bounds), prefix);
      for (const [key,[,max]] of Object.entries(bounds)) {
        if (key === 'summary' || Object.hasOwn(copy, key)) text(copy[key], prefix + '.' + key, 1, max);
      }
    }
  }
  return project;
}

export function projectKeys(item) {
  const urls = [item.website, item.repository].filter(Boolean).map(value =>
    value.replace(/^https:\/\/(?:www\.)?/, '').replace(/\/$/, '').toLowerCase());
  const name = item.name.normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
  return new Set(['slug:' + item.slug, 'name:' + name, ...urls]);
}
