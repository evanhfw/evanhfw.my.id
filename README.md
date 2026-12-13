<h1 align="center">Evan Hanif Widiatama</h1>
<p align="center">
  <strong>Personal portfolio &amp; technical notes</strong><br>
  Backend · Computer Vision · Homelab
</p>

<p align="center">
  <a href="https://evanhfw.my.id">Live site</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#local-development">Local development</a> ·
  <a href="#writing-with-obsidian">Writing with Obsidian</a> ·
  <a href="#deployment">Deployment</a>
</p>

A personal portfolio for projects, technical writing, and homelab monitoring. Built with **Astro**, **MDX**, and **Tailwind CSS v4**, with static pages, RSS, and a sitemap. The interface follows the system color scheme until a visitor chooses a theme.

<table>
  <tr>
    <td align="center" width="50%">
      <strong>Desktop · Dark</strong><br>
      <a href="docs/screenshots/desktop-dark.png"><img src="docs/screenshots/desktop-dark.png" width="480" alt="Desktop homepage · Dark with sample projects"></a>
    </td>
    <td align="center" width="50%">
      <strong>Desktop · Light</strong><br>
      <a href="docs/screenshots/desktop-light.png"><img src="docs/screenshots/desktop-light.png" width="480" alt="Desktop homepage · Light with sample projects"></a>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>Mobile · Dark</strong><br>
      <a href="docs/screenshots/mobile-dark.png"><img src="docs/screenshots/mobile-dark.png" width="245" alt="Mobile homepage · Dark with sample projects"></a>
    </td>
    <td align="center" width="50%">
      <strong>Mobile · Light</strong><br>
      <a href="docs/screenshots/mobile-light.png"><img src="docs/screenshots/mobile-light.png" width="245" alt="Mobile homepage · Light with sample projects"></a>
    </td>
  </tr>
</table>

<p align="center"><sub>Projects shown in these previews are examples. Click an image to view it at full size.</sub></p>


## Architecture

The project has three separately deployed components:

| Component | Stack | Runs on | Responsibility |
| --- | --- | --- | --- |
| Frontend | Astro, MDX, Tailwind CSS v4 | Cloudflare Workers Static Assets | Portfolio, articles, and the monitoring interface |
| Metrics API | JavaScript, native Workers handlers, Cloudflare KV | Cloudflare Workers | Accept snapshots, store history, serve `/api/status`, and probe the public homepage every five minutes |
| Metrics publisher | Python 3 standard library, systemd service and timer | Jakarta server | Query Prometheus over Tailscale and send aggregated snapshots to the API every five minutes |

```text
Prometheus → Python publisher → Metrics API + KV → Astro frontend
                                      ↑
                            Scheduled homepage checks
```

The frontend reads `/api/status` from the same origin. Astro produces static assets; the metrics API is a separate Worker, not an Astro server endpoint. See the [metrics service guide](services/README.md) for configuration, local previews, and deployment details.

## Repository structure

```text
src/
  components/                # Reusable Astro components
  content/                   # Obsidian vault, posts, and attachments
  data/                      # Profile, projects, and homelab content
  layouts/                   # Page layouts
  pages/                     # Astro routes and feeds
  styles/                    # Global styles
public/                      # Static images and other public assets
scripts/                     # Article creation and publishing commands
services/
  metrics-api/
    src/worker.mjs           # API handlers and scheduled probes
    tests/                   # API and history tests
    wrangler.jsonc           # Worker, KV, route, and cron configuration
  metrics-publisher/
    publish.py               # Prometheus queries and snapshot publishing
    systemd/                 # Service and timer units
    deploy/                  # Server deployment helper
  README.md                  # Metrics operations guide
.github/workflows/           # CI and metrics deployment workflows
wrangler.jsonc               # Frontend static assets deployment
```

## Local development

Use Node.js 22 or later and npm. CI builds the frontend with Node.js 22; the metrics deployment workflow uses Node.js 24.

```bash
npm ci
npm run dev
```

Open [localhost:4321](http://localhost:4321/) to preview the site. Draft articles are visible on the local [Writing page](http://localhost:4321/writing).

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server with draft previews |
| `npm run build` | Generate the static site in `dist/`, excluding drafts |
| `npm run preview` | Serve the latest production build locally |
| `node --test services/metrics-api/tests/worker.test.mjs` | Check the metrics API contract and history logic |

To preview live metrics locally, follow the [metrics service guide](services/README.md#local-preview). Frontend development does not require the publisher to run locally.

## Writing with Obsidian

Open [src/content](src/content) as an Obsidian vault. The article filename becomes its URL slug: `setup-proxmox.md` is served at `/posts/setup-proxmox/`.

### Create a draft

```bash
npm run new:post -- setup-proxmox homelab
```

Use `cv` for AI & Vision, `apps` for Apps, or `homelab` for Homelab. Open `posts/setup-proxmox.md` in Obsidian.

You can also create a note in the vault root, select **Templates → Insert template → Artikel**, and move it into `posts/` before adding images. The [article template](src/content/templates/Artikel.md) sets `draft: true` by default.

### Write and preview

- Fill in the title, excerpt, date, category, tags, and reading time in the frontmatter.
- Start the body with `##`; the page already displays the main heading.
- Store attachments in `posts/assets/` and use standard Markdown links such as `![Proxmox dashboard](assets/dashboard.png)` so the publishing script can find them.
- Keep `draft: true` while writing and check the local Writing page.

### Publish

Set `draft: false`, then validate the build and inspect the files to be published:

```bash
npm run publish:post -- setup-proxmox --dry-run
```

When ready, run the following from `main` with an empty staging area:

```bash
npm run publish:post -- setup-proxmox
```

The script commits the article and its embedded local attachments, then runs `git push origin main`. Commit cover images in `public/` separately when needed.

> [!NOTE]
> Pushing also sends earlier local commits on `main`. Draft status hides an article from the production site, but does not make a tracked file private. Back up untracked local drafts.

## Customizing content

| Content | Location |
| --- | --- |
| Name, role, social links, and navigation | [site.ts](src/data/site.ts) |
| Profile photo and biography | [avatar.jpg](public/images/avatar.jpg), [Intro.astro](src/components/Intro.astro) |
| AI & Vision and Apps projects | [projects.ts](src/data/projects.ts) |
| Homelab descriptions, hardware, and services | [homelab.ts](src/data/homelab.ts) |
| Markdown and MDX articles | [posts](src/content/posts), [content schema](src/content.config.ts) |
| Colors and typography | [global.css](src/styles/global.css) |

Set `featured: true` on a project to show it on the homepage. Project and recent writing sections appear when matching content is available.

## Deployment

### Frontend

The root [wrangler.jsonc](wrangler.jsonc) deploys `dist/` through **Cloudflare Workers Static Assets**. Connect the GitHub repository through Cloudflare **Workers & Pages** with these settings:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

With the integration configured, pushes to `main` trigger production deployments. The production domain is `evanhfw.my.id`.

### Metrics services

Two GitHub Actions workflows deploy metrics components independently from `main`:

| Workflow | Deployment trigger | Target |
| --- | --- | --- |
| [metrics-worker.yml](.github/workflows/metrics-worker.yml) | API source or Wrangler configuration changes | Cloudflare metrics Worker |
| [publisher.yml](.github/workflows/publisher.yml) | Publisher Python source changes | Jakarta server over Tailscale and SSH |

Both support manual runs on `main`. Credentials and environment setup are documented in the [continuous deployment guide](services/README.md#continuous-deployment). Documentation and frontend changes do not trigger metrics deployments.

The [CI workflow](.github/workflows/ci.yml) builds the site, runs the metrics API tests, and checks Python and deployment helper syntax on pushes to `main` and pull requests.

### Optional analytics

Set both build variables in Cloudflare to enable Umami:

| Variable | Value |
| --- | --- |
| `PUBLIC_UMAMI_SCRIPT_URL` | Umami tracking script URL |
| `PUBLIC_UMAMI_WEBSITE_ID` | Website ID from the Umami dashboard |

Analytics load only in production builds when both variables are present. Development mode skips tracking. Leave `PUBLIC_STATUS_URL` unset in production to use the same-origin metrics API.

## License

The website source code, homelab dashboard, and monitoring system are available under the [MIT License](LICENSE). Retain the copyright notice and license text when reusing the code.

Articles, portfolio copy, photographs, avatars, and personal identity materials belonging to Evan Hanif Widiatama are excluded from the MIT License, including those embedded in source files. © 2026 Evan Hanif Widiatama. All rights reserved.

Third-party assets remain subject to their respective licenses. Service icons from Dashboard Icons use the [Apache License 2.0](public/images/services/LICENSE.txt); see the [icon credits](public/images/services/CREDITS.txt).
