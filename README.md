# Seven Hills Robotics — Cloudflare Pages + Decap CMS

A responsive, multi-page **static** website with a Git-based content management system powered by Decap CMS.

## Architecture

- **Hosting:** Cloudflare Pages (static assets, no server-side website runtime).
- **Content store:** GitHub repository.
- **CMS:** Decap CMS, served at `/admin/`.
- **CMS authentication:** a separate Cloudflare Worker OAuth proxy for GitHub.
- **Publishing:** Decap commits edited content and uploaded images to GitHub; Cloudflare Pages automatically deploys the updated static site.

No database, paid CMS, paid image host, or build framework is required.

Cloudflare's current Pages Free plan includes Git-connected builds, subject to documented limits. Check current terms before launch:
https://developers.cloudflare.com/pages/platform/limits/

## Included

- Home, Gallery, News & Blog, Outreach, and Contact pages.
- One shared responsive design system: navigation, footer, typography, colors, spacing, buttons, cards, and breakpoints.
- CMS-managed homepage content, teams, robot profiles, gallery images, blog posts, and outreach cards.
- Images uploaded by CMS editors are committed into `images/uploads/`.
- `_headers` for basic security headers and sensible asset caching.
- `_redirects` for the admin route.
- No build step: Cloudflare Pages serves the repository's static files directly.

## What is ready vs. what needs account authorization

**Ready in this project:** static website, content JSON, Decap CMS admin page and collections, Cloudflare Pages static configuration, and setup instructions.

**Requires access to your accounts:** connecting the GitHub repository to Cloudflare Pages, creating the GitHub OAuth application, deploying the Cloudflare Worker, adding Worker secrets, and setting the final repository/domain values in `admin/config.yml`.

I cannot complete those account-side steps without an authorized connection to the relevant GitHub and Cloudflare accounts. Never send passwords, API tokens, OAuth secrets, or recovery codes in chat.

## 1. Put the project in GitHub

1. Create or choose the GitHub repository that will contain the website.
2. Upload the *contents* of this project to the repository root (not the parent folder).
3. Use `main` as the production branch, or update `branch` in `admin/config.yml`.
4. Keep the repository private if it contains any non-public source material. The published website content and assets are public by design.

## 2. Deploy the static site to Cloudflare Pages

1. Sign in to Cloudflare.
2. Open **Workers & Pages**.
3. Choose **Create application** and continue to **Pages**.
4. Select **Connect to Git** and authorize Cloudflare to access the GitHub repository.
5. Select the website repository and configure:
   - Project name: for example `seven-hills-robotics`
   - Production branch: `main`
   - Framework preset: **None**
   - Build command: leave blank
   - Build output directory: `/` (repository root; if the UI requires a relative directory, use `.`)
   - Root directory: `/` (repository root)
6. Select **Save and Deploy**.

Cloudflare Pages Git integration automatically deploys each commit to the production branch and creates preview deployments for other branches. Official instructions:
https://developers.cloudflare.com/pages/get-started/git-integration/

## 3. Set up the Decap GitHub OAuth Worker

Decap's GitHub backend needs a server-side OAuth exchange. The website must never contain the GitHub OAuth client secret.

This project is designed to use the Cloudflare Worker template:
https://github.com/sterlingwes/decap-proxy

Follow the template's current README and deploy it as a Worker in the same Cloudflare account. The Worker is a separate service from Pages and can use its `workers.dev` hostname.

High-level steps:

1. Create a GitHub OAuth App in the GitHub account that owns the website repository.
2. Deploy the `sterlingwes/decap-proxy` Worker template following its README.
3. Set the GitHub OAuth app's callback URL to the callback path specified by the template (commonly `/callback` on the Worker hostname; verify against the current template before saving).
4. Add the OAuth Client ID and Client Secret to the Worker using Cloudflare's **Worker secrets** mechanism, exactly as documented by the template.
5. Do not put the client secret in `admin/config.yml`, website HTML, JavaScript, GitHub commits, or chat.
6. Test the Worker using the template's documented test URL/flow.

Template and Decap's explanation:
- https://github.com/sterlingwes/decap-proxy
- https://decapcms.org/docs/backends-overview/

## 4. Configure Decap CMS

Edit `admin/config.yml` and replace these placeholders:

- `YOUR_GITHUB_ORG/YOUR_REPOSITORY` with the exact GitHub owner/repository.
- `https://YOUR-CLOUDFLARE-WORKER.workers.dev` with the deployed Worker URL.
- `https://YOUR-SITE.pages.dev` with the actual Cloudflare Pages production URL (or the final custom domain).

The `base_url` value should be the Worker origin, with no trailing path. `auth_endpoint` is `/auth` for the selected proxy template unless its current README specifies otherwise.

Commit and push the config update. Cloudflare Pages redeploys automatically.

## 5. Give staff access

The standard Decap GitHub backend requires each CMS editor to have GitHub push access to the content repository. Grant each staff member an individual account and only the repository permission needed to contribute. Do not share a common login.

Staff can then visit:

`https://YOUR-SITE.pages.dev/admin/`

They can edit the homepage, add gallery images, publish news, and update outreach content. Changes are committed to GitHub, and Cloudflare Pages automatically republishes the site.

## Staff editing guide

- **Homepage:** edit the hero, about text, statistics, team cards, robot cards, and feature banner.
- **Photo Gallery:** add a photo, title, and caption. Upload directly from a computer in the image field.
- **News & Blog:** add a post, date, summary, cover image, article body, and Published toggle. Turn Published off to hide a draft.
- **Outreach:** update the introduction, initiative cards, images, and social link.
- **Images:** CMS uploads are stored in `images/uploads/`. Use descriptive filenames and resize large camera images before upload.

## Local preview

For a local content-editing preview:

1. Install Node.js 20 or later.
2. From the project root, run `npx decap-server` in one terminal.
3. In another terminal, run `python -m http.server 8000`.
4. Temporarily add `local_backend: true` under the backend in `admin/config.yml` while testing locally, following Decap's local backend instructions.
5. Open `http://localhost:8000/admin/`.
6. Remove `local_backend: true` before committing/deploying.

Local proxy instructions:
https://decapcms.org/docs/decap-proxy/

## Security and operational notes

- The CMS is not protected by a password stored in this website; GitHub repository permissions govern who can edit.
- Do not upload private student information, personal contact details, internal documents, or photos without appropriate permission.
- Do not upload secrets or API keys into the repository.
- The supplied contact page retains the email addresses from the source website; verify that they are still correct before launch.
- No third-party contact form is included, avoiding an external paid service or backend dependency.
- Google Fonts are a progressive enhancement; local system fallbacks remain available if the font service is blocked.
- Cloudflare Pages Free limits and product terms can change; verify current terms for your organization's intended use.

## Project structure

```text
.
├── index.html
├── gallery.html
├── blog.html
├── outreach.html
├── contact.html
├── _headers
├── _redirects
├── admin/
│   ├── index.html
│   └── config.yml
├── content/
│   ├── site.json
│   ├── gallery.json
│   ├── blog.json
│   └── outreach.json
├── images/
│   └── uploads/
└── assets/
    ├── css/site.css
    └── js/site.js
```
