# DISTILLED

A weekly digest on Physical AI. Digest empowered by AI, meant for humans.

This repository is the website, published with GitHub Pages. For first-time setup, see `LAUNCH_GUIDE.md` in the launch kit.

## Publish a new issue (every week)

1. Copy `_templates/issue-template.html` into `_posts/` and rename it `YYYY-MM-DD-issue-NN.html`, using the day you publish.
2. Fill in the front matter at the top and every `[[ ]]` placeholder. Copy the radar, research and pulse sections from the previous issue and update them.
3. Search the file for `TODO-LINK` and replace each one with the real URL.
4. Commit. The site rebuilds in about a minute: the home page, archive, previous/next links and RSS feed all update on their own.
5. Add the week's keepers to the `awesome-physical-ai` README.
6. Paste the email version (see `_emails/`) into your newsletter provider and send it.

## Where things live

| Path | What it is |
| --- | --- |
| `_config.yml` | Site name, URLs, sign-up form, LinkedIn link |
| `_posts/` | One file per issue |
| `_templates/issue-template.html` | Starting point for a new issue |
| `_emails/` | Short email versions that link to the full issue |
| `_layouts/`, `_includes/` | Page structure (hero, pager, footer, sign-up) |
| `assets/css/`, `assets/js/` | Styles and animations |
| `assets/img/` | Banner, link-preview image, favicon |
| `index.html`, `archive.html`, `about.html` | Home, archive and about pages |

## Good to know

- An issue dated in the future stays hidden until that date has passed and the site rebuilds.
- Issue URLs follow `/physical-ai/YEAR/MONTH/issue-NN/`.
- RSS lives at `/feed.xml`.
