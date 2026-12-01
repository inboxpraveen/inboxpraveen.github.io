# Portfolio Website - Praveen Kumar

A hand-built, dark-themed developer portfolio. Static HTML, one stylesheet, one script. No framework, no bundler, no build step.

**Live:** [inboxpraveen.github.io](https://inboxpraveen.github.io)

<p align="center">
  <a href="https://inboxpraveen.github.io"><img src="assests/readme/home.webp" alt="Praveen Kumar’s portfolio with a featured speech article and selected work" width="900"></a>
</p>

## Overview

Personal portfolio for Praveen Kumar, Principal AI Engineer & Solution Architect in Bengaluru. The case studies cover speech AI, language models, OCR and document intelligence. The writing includes hands-on experiments, evaluations and analysis of published sources.

## A look around

| The blog section of the landing page | The project grid, filterable and searchable |
|---|---|
| ![The writing section of the landing page: recent engineering notes](assests/readme/home-writing.webp) | ![The projects page with the seven domain filters and search](assests/readme/projects.webp) |

| A project page | A blog post |
|---|---|
| ![A project page: header, tags, the table of contents](assests/readme/project.webp) | ![A blog post: header, reading time, the auto-built table of contents](assests/readme/blog.webp) |

| The About page | On a phone |
|---|---|
| ![The About page with the profile card beside the introduction](assests/readme/about.webp) | <img src="assests/readme/home-phone.webp" alt="The landing page at phone width" width="300"> |

## Features

- **Homepage** with a featured speech article, three selected projects, recent engineering notes, experience and contact details
- **Filterable project grid** - seven domain filters plus free-text search (press <kbd>/</kbd>), with a live result count and URL hash sync
- **Two-tier tag taxonomy** - one coloured domain pill per project (LLM & RAG, Document AI, Speech & Audio, Computer Vision, Classic ML, Learning Resource, Apps & Tools) plus neutral stack tags, used identically on cards and project pages
- **Deep project pages** - overview, motivation, architecture, screenshots, code walkthroughs and challenges, with an auto-generated table of contents, a reading-progress bar, and click-to-zoom screenshots
- **Writing** - seven long-form technical articles that reuse the project page layout, with a searchable index, charts served as SVG, experiment scripts and source material linked from the articles
- **Monochrome SVG icon set** injected from a single sprite, so nothing depends on how a given OS draws emoji
- **WebP screenshots** - the image set went from 70 MB to 2.5 MB; originals are kept alongside
- **Accessible by default** - skip link, `main` landmark, `aria-current` navigation, visible focus rings, keyboard-operable lightbox, and reveal animations that degrade gracefully when scripting is off
- **Respects `prefers-reduced-motion`** throughout
- **Findable** - every page has a canonical URL, Open Graph and Twitter cards, and JSON-LD: a consistent author identity across the pages, WebSite on the landing page, ProfilePage on About, CollectionPage on the two indexes, BlogPosting with breadcrumbs on posts, SoftwareSourceCode with breadcrumbs on projects. the metadata script generates the sitemap and Atom feed. The repository also includes robots.txt and a hand-written llms.txt guide
- **Zero dependencies** - no npm, no CDN, no webfonts; deployed straight to GitHub Pages

## Project structure

```
inboxpraveen.github.io/
├── index.html              # Landing: hero, selected work, short bio, contact
├── all-projects.html       # Filterable project grid
├── all-blogs.html          # Searchable blog index
├── about.html              # Background, how I work, toolkit, contact
├── under-dev.html          # Placeholder for write-ups still in progress
├── index.css               # The whole design system (tokens + components)
├── site.js                 # All shared behaviour, included on every page
├── sitemap.xml             # Generated: every page with its last commit date
├── feed.xml                # Generated: Atom feed of the posts
├── llms.txt                # Hand-written guide to the site
├── robots.txt
├── tools/
│   └── site_meta.py        # Regenerates sitemap.xml and feed.xml from the pages
├── assests/
│   ├── favicon.ico
│   ├── Original.png
│   ├── speech-study.webp    # Homepage artwork for the diarization article
│   ├── Resume.pdf
│   └── readme/             # The screenshots above
├── projects/
│   ├── project-1.html      # One deep-dive page per project
│   ├── ...
│   └── resources/
│       └── project-N/      # Screenshots: .webp is served, .png kept as source
└── blogs/
    ├── blog-1.html         # One page per post, same template as a project page
    └── resources/
        └── blog-N/         # Header image (.webp served, .png source) and figures (.svg)
```

Note: `assests/` is misspelled and stays that way - the path is baked into published Open Graph URLs.

## Design system

Everything lives in `index.css`, driven by CSS custom properties:

| Layer | Notes |
|-------|-------|
| **Surfaces** | `--primary-bg` through `--surface-3`, charcoal and forest surfaces with fine dividing rules |
| **Accent** | `--accent-color` citron for primary actions, links and keyboard focus |
| **Domain hues** | `--d-llm`, `--d-speech`, `--d-docai`, `--d-vision`, `--d-ml`, `--d-learn`, `--d-apps` - each card sets `--domain` once and its pill, top rule and hover glow all follow |
| **Type** | System sans-serif for text, Georgia for the homepage surname and monospace for metadata |
| **Motion** | Shared easings (`--ease-out-expo`, `--ease-spring`), all disabled under `prefers-reduced-motion` |

<details>
<summary>Featured cover artwork and generation prompt</summary>

The built-in ImageGen tool created the [speech article cover](assests/speech-study.webp) with this prompt.

> Landscape 3:2 editorial cover art about speaker diarization. A single flowing sound wave sculpted from extremely fine parallel luminous citron and pale sage filaments. It folds over itself in three large asymmetric overlapping loops, like a long-exposure oscilloscope trace or a bent translucent ribbon. Near-black forest background, understated film grain, crisp etched line details, deep shadow and beautiful dimensionality. The waveform sweeps horizontally edge to edge across the middle with the tallest loop in the center, leaving clean dark areas at the top and bottom. A restrained scientific print. No text, numbers, axes, lettering, UI or logos.

</details>

## site.js

The shared script handles navigation, search and domain filters, scroll reveals, code copying, reading progress, the article contents list and the screenshot viewer. The public GitHub Pages origin also loads GoatCounter for page views and outbound clicks. All pages can be read with scripting disabled.

## Adding a new project

1. Create `projects/project-N.html` from an existing page as the template
2. Drop screenshots into `projects/resources/project-N/` and generate `.webp` versions
3. Add a card to the `.projects-grid` in `all-projects.html`:
   - set `data-domain` to one of the seven domains and `--domain` to the matching hue variable
   - fill `data-search` with the title, domain, stack and a one-line hook so search finds it
4. If the domain is new, add a chip to `.filter-chips` and a hue token to `index.css`
5. Run `python tools/site_meta.py` to refresh the sitemap and feed. Update `llms.txt` by hand if the project belongs in the guide

No build step. Edit, commit, push.

## Adding a blog post

1. Create `blogs/blog-N.html` from an existing post as the template; it uses the same `page-header`, `toc`, `content-section`, `code-block`, `content-table` and `content-figure` pieces as a project page
2. Put the header image and figures in `blogs/resources/blog-N/`. Charts are plain SVG so they stay crisp and small; give each one a real `alt`
3. Add a card to the grid in `all-blogs.html` (the filter root uses `data-filter-noun="posts"`, everything else works exactly like the projects grid)
4. If it should be featured on the landing page, update the dated links in the `#writing` section of `index.html`
5. Run `python tools/site_meta.py` to update the sitemap and Atom feed. Add the post to `llms.txt` by hand

The first five articles draw on [ggml-inference-lab](https://github.com/inboxpraveen/ggml-inference-lab). Later articles cover Kavach PII and production model selection.

## Local development

Open `index.html` in any browser - it works straight off the filesystem, no server needed. Regenerating the sitemap and feed requires Python 3 and Git.

## House style

Plain, specific sentences. No em dashes anywhere on the site; a colon, a comma or a full stop does the job. Every number in a post is measured or traced to a dated source, and the tables say which.

## Contact

- **Email:** inboxpraveen.17@gmail.com
- **LinkedIn:** [linkedin.com/in/praveen-kumar-inbox](https://www.linkedin.com/in/praveen-kumar-inbox/)
- **GitHub:** [github.com/inboxpraveen](https://github.com/inboxpraveen)
- **Hugging Face:** [huggingface.co/inboxpraveen](https://huggingface.co/inboxpraveen)
- **PyPI:** [pypi.org/user/inboxpraveen](https://pypi.org/user/inboxpraveen/)
- **X:** [x.com/InboxPraveen](https://x.com/InboxPraveen)

## License

© 2026 Praveen Kumar. All rights reserved.
