// Only these coarse categories can leave the browser.
function entrySource() {
  const tag = new URLSearchParams(location.search).get('utm_source')?.trim().toLowerCase();
  let host = '';
  try { host = new URL(document.referrer).hostname; } catch {}
  const name = tag || host;
  const matches = (...domains) => domains.some(d => name === d || name.endsWith('.' + d));
  if (matches('x', 'twitter', 'twitter.com', 'x.com', 't.co')) return 'x';
  if (matches('bluesky', 'bsky', 'bsky.app', 'bsky.social')) return 'bluesky';
  if (matches('reddit', 'reddit.com', 'redd.it')) return 'reddit';
  if (matches('github', 'github.com')) return 'github';
  if (matches('google', 'google.com', 'bing', 'bing.com', 'duckduckgo.com', 'baidu.com')) return 'search';
  if (!tag && (!host || matches('lesstk.app'))) return 'direct';
  return 'other';
}
