# Submit to lesstk Discover

[中文指南](https://github.com/xlryan/lesstk-app/blob/main/docs/DISCOVER.zh-Hans.md) · [Project editor](https://lesstk.app/discover/submit/) · [Entry schema](https://github.com/xlryan/lesstk-app/blob/main/docs/discover.schema.json) · [Instructions for coding assistants](https://github.com/xlryan/lesstk-app/blob/main/skills/lesstk-discover/SKILL.md)

Discover is a curated collection of third-party tools. Suggest your own project or help correct an existing entry. Each pull request changes **one plain JSON file**. You do not need a lesstk account, payment, backlink, screenshots, eight translations or a local build.

## The shortest path

1. Search [Discover](https://lesstk.app/discover/) for your project. If it exists, open its page and choose **Suggest an edit**. Otherwise choose **Submit a project**.
2. Fill in the English fields and copy the generated JSON. Use the GitHub button, sign in and fork if prompted. Check that the file path is `content/discover/<slug>.json`. Paste the JSON into the editor. For an update, replace the file contents with the revised copy.
3. Choose **Propose changes**, then **Create pull request** against `xlryan/lesstk-app` → `main`. Use `Discover: add my-tool`, `Discover: update my-tool` or `Discover: remove my-tool` as the title. Complete the template with public sources, your role and the reason for the change.
4. Watch **Discover PR** under Checks. If a check fails, edit the file on the same branch. Keep the existing PR open. A reviewer checks identity, usefulness and claims before merging. The site rebuilds after merge. A passing check does not guarantee inclusion.

You can also [create the file directly on GitHub](https://github.com/xlryan/lesstk-app/new/main/content/discover) or [edit an existing entry](https://github.com/xlryan/lesstk-app/tree/main/content/discover). Only submitted GitHub content is public. The editor prepares a draft locally, reads the directory for duplicates, and never submits on your behalf. Keep private contact details, tokens and unpublished plans out of the file and the PR.

## What to submit

A small, focused product someone can use today. We cover development, servers, local AI, photography, audio and video, and productivity. Open-source and commercial products are welcome. Cite the official website, pricing information and any public repository in the PR. If you are a maintainer, link public proof such as your name in the project’s maintainer list. For a factual correction, link the affected documentation.

Write original text that explains a useful task and a real trade-off. Avoid marketing superlatives, review scores, copied descriptions, affiliate or tracking links, URL shorteners, generic directories, mirrors and paid placements. Use the original developer's official HTTPS destination. Project names remain their owners' names. Listings are separate from lesstk products and support.

## Entry format

This shortened jq example demonstrates the English minimum. Use a unique slug for a new project.

```json
{
  "slug": "jq",
  "name": "jq",
  "website": "https://jqlang.org/",
  "repository": "https://github.com/jqlang/jq",
  "category": "developer",
  "pricing": "free",
  "openSource": true,
  "summary": "Filter and reshape JSON in the terminal.",
  "useCase": "Extract the names of failed jobs from an API response.",
  "limitation": "Nested data takes practice with the filter syntax."
}
```

| Field | Rule |
| --- | --- |
| `slug` | 1–60 lowercase ASCII letters or digits, separated with single hyphens. Must match the filename. Reserved names include `index`, `data`, `edit`, `new` and `submit`. |
| `name` | Official project name, up to 50 characters. |
| `website` | Official HTTPS URL up to 240 characters. Omit tracking, query string, port and fragment. A GitHub repository may serve as the homepage. |
| `repository` | Canonical `https://github.com/owner/repo` without trailing slash or `.git`. Required when `openSource` is true. Omit when absent. |
| `category` | `developer`, `server`, `ai`, `photo`, `media` or `productivity`. Choose the primary use. |
| `pricing` | `free` for a free product, `freemium` for a free tier with paid options, `paid` for a required purchase or subscription. A trial alone counts as paid. |
| `openSource` | Boolean. Check the license in the official source repository. Publicly readable code alone is insufficient. |
| `summary` | English, 20–160 characters. What does it do? |
| `useCase` | English, 20–220 characters. Give one concrete task. |
| `limitation` | English, 12–180 characters. Name a meaningful limit, prerequisite or cost. |
| `translations` | Optional. Locale keys are `zh-Hans`, `zh-Hant`, `ja`, `ko`, `de`, `fr` and `es`. Each includes `summary` and optionally `useCase` and `limitation`. Omitted text falls back to English. |

A partial translation looks like `"translations": {"zh-Hans": {"summary": "用命令行筛选和重组 JSON 数据。"}}`. Keep text fields plain, trimmed and single-line. Save UTF-8, up to 16 KiB, with no extra keys, executable bits or symlinks. Names, slugs and normalized project links must be unique. Do not add a `$schema` field. Validation runs without fetching your URLs or running your project.

## Maintaining an entry

Use the same filename and slug for edits. Preserve valid translations. When facts change, update the affected translations or remove stale text so the English fallback applies. To request removal, submit a PR deleting only your existing JSON file and link public proof. For changes to a website, repository or owner, include evidence from the **previous** project destination. If a domain has expired, report the problem to [hello@lesstk.app](mailto:hello@lesstk.app). A correction can come from a user. A new URL alone cannot prove ownership. Do not rename a listing in a routine update.

## Optional terminal workflow

Use Node.js 22. No dependency install is required for the following commands. Start in a fresh clone of **your fork** based on the latest upstream `main`.

```sh
git switch -c discover/my-tool
npm run discover:new -- my-tool
npm run discover:check
git add -- content/discover/my-tool.json
git diff --cached --stat
git commit -m "Discover: add my-tool"
git push -u origin HEAD
```

Open the pull request on GitHub. For edits or removal, change the existing file instead of running the wizard. To compare two local commits, use `npm run discover:pr -- <base-commit> HEAD`. Only stage the project JSON. The workflow generates the site, localized pages, search entries, social images and sitemap. Do not commit `public/`, dependency files, badges, scripts, app manifests or generated assets in a listing PR.

## After publication

Your canonical listing is `https://lesstk.app/discover/<slug>/`. Its optional **Embed this badge** control copies Markdown for your README. Inclusion, review order and future updates never depend on displaying the badge.
