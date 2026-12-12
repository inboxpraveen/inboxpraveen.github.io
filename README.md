# Portfolio Website - Praveen Kumar

A personal portfolio with an illustrated view of Bengaluru and light and dark themes. Static HTML, one stylesheet, one script. No framework, no bundler, no build step.

**Live:** [inboxpraveen.github.io](https://inboxpraveen.github.io)

<p align="center">
  <a href="https://inboxpraveen.github.io"><img src="assests/readme/home.webp" alt="Praveen Kumar’s portfolio with a Bengaluru skyline and three featured projects" width="900"></a>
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

- **Homepage** with local time in Bengaluru, three selected projects, brief questions about my work, an interactive speaker scoring comparison, recent writing and contact details
- **Day and night** both the sun in the illustration and the button in the header switch the theme. The site remembers the choice in local storage when available. The birds have a separate pause button.
- **Filterable project grid** with seven categories, text search (press <kbd>/</kbd>) and a live result count. On smaller screens a dropdown replaces the category buttons and keeps the selection when the device rotates.
- **Project categories** group the directory by domain. A project can appear in several categories. Each card lists the tools used on that project
- **Project pages** cover motivation, architecture, screenshots, code walkthroughs and challenges. Each has an automatic table of contents and reading progress indicator. Click a screenshot on desktop or use **Expand** on touchscreens.
- **Writing** - eight long-form technical articles that reuse the project page layout, with a searchable index, charts served as SVG, experiment scripts and source material linked from the articles
- **Monochrome SVG icon set** injected from a single sprite, so nothing depends on how a given OS draws emoji
- **WebP screenshots** keep the project pages small. Original PNGs are kept alongside the previews
- **Accessible by default** - skip link, `main` landmark, `aria-current` navigation, visible focus rings, a keyboard-operable lightbox and content that can be read with scripting disabled
- **Respects `prefers-reduced-motion`** throughout
- **Findable** - every page has a canonical URL, Open Graph and Twitter cards, and JSON-LD: a consistent author identity across the pages, WebSite on the landing page, ProfilePage on About, CollectionPage on the two indexes, BlogPosting with breadcrumbs on posts, SoftwareSourceCode with breadcrumbs on projects. the metadata script generates the sitemap and Atom feed. The repository also includes robots.txt and a hand-written llms.txt guide
- **No build dependencies**. The site serves fonts and illustrations locally and deploys straight to GitHub Pages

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
│   ├── check_responsive.py # Optional Playwright layout and touch checks
│   └── site_meta.py        # Regenerates sitemap.xml and feed.xml from the pages
├── assests/
│   ├── favicon.ico
│   ├── portfolio.png       # Social sharing preview
│   ├── bengaluru.webp      # Skyline below the animated birds
│   ├── fonts/              # Latin WOFF2 files and their OFL licenses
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

The stylesheet defines both palettes, spacing and type sizes. Newsreader and DM Sans are self-hosted under the SIL Open Font License. The Bengaluru illustration was generated with OpenAI image generation. The sun, moon, stars and birds are independent CSS and SVG elements. The project covers use line drawings in `recall.svg`, `signal.svg` and `sheets.svg`.

The two scoring conventions on the homepage use the first three rows of the [speaker diarization results](blogs/blog-5.html). Both views use the same scale. Selecting a convention updates the bars, the numbers and the description. The comparison also works with JavaScript disabled.

## site.js

The shared script handles navigation, search and domain filters, code copying, reading progress, the article contents list and the screenshot viewer. The public GitHub Pages origin also loads GoatCounter for page views and outbound clicks. All pages can be read with scripting disabled.

## Checking responsive layouts

The optional checks cover every page except the résumé redirect. They check page width, media bounds, homepage icon and button alignment, and touch interactions with filters and figures. The script starts a temporary local server and shuts it down when it finishes.

```sh
python -m pip install playwright
python -m playwright install chromium
python tools/check_responsive.py
```

## Adding a new project

1. Create `projects/project-N.html` from an existing page as the template
2. Drop screenshots into `projects/resources/project-N/` and generate `.webp` versions
3. Add a card to the `.projects-grid` in `all-projects.html`:
   - set `data-domain` to the project category or a comma-separated list of categories
   - fill `data-search` with the title, domain, stack and a one-line hook so search finds it
4. If the domain is new, add a filter button to `.filter-chips`
5. Run `python tools/site_meta.py` to refresh the sitemap and feed. Update `llms.txt` by hand if the project belongs in the guide

No build step. Edit, commit, push.

## Adding a blog post

1. Create `blogs/blog-N.html` from an existing post as the template; it uses the same `page-header`, `toc`, `content-section`, `code-block`, `content-table` and `content-figure` pieces as a project page
2. Put the header image and figures in `blogs/resources/blog-N/`. Charts are plain SVG so they stay crisp and small; give each one a real `alt`
3. Add a card to the grid in `all-blogs.html` (the filter root uses `data-filter-noun="posts"`, everything else works exactly like the projects grid)
4. If it should be featured on the landing page, update the dated links in the `#writing` section of `index.html`
5. Run `python tools/site_meta.py` to update the sitemap and Atom feed. Add the post to `llms.txt` by hand

The first five articles draw on [ggml-inference-lab](https://github.com/inboxpraveen/ggml-inference-lab). Later articles cover Kavach PII, production model selection and [procedural memory in relock](blogs/blog-9.html).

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
