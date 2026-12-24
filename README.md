# Portfolio Website - Praveen Kumar

A personal portfolio in which every project and article has its own small 3D machine, drawn as an engraving while you watch. Static HTML, one stylesheet, one site script and one WebGL 2 renderer. No framework, no 3D library, no bundler, no build step.

**Live:** [inboxpraveen.github.io](https://inboxpraveen.github.io)

<p align="center">
  <a href="https://inboxpraveen.github.io"><img src="assests/readme/home.webp" alt="Praveen Kumar’s portfolio: an engraving of Vidhana Soudha across a lake, with the sun behind the name" width="900"></a>
</p>

## Overview

Personal portfolio for Praveen Kumar, Principal AI Engineer & Solution Architect in Bengaluru. The case studies cover speech AI, language models, OCR and document intelligence. The writing includes hands-on experiments, evaluations and analysis of published sources.

## A look around

| Selected work on the landing page | The project directory |
|---|---|
| ![A full-width panel for one project with its working drawing](assests/readme/home-work.webp) | ![The projects page: a grid of drawings with search and filters](assests/readme/projects.webp) |

| A project page | An article at night |
|---|---|
| ![A project page: name, summary and a drawing with its controls](assests/readme/project.webp) | ![An article header in the dark theme, drawn in light lines](assests/readme/blog.webp) |

| The About page | On a phone |
|---|---|
| ![My career drawn as a metro line with four stations](assests/readme/about.webp) | <img src="assests/readme/home-phone.webp" alt="The landing page at phone width" width="300"> |

## Features

- **A drawing for every piece of work.** Each one shows the main idea of its project or article and can be played with: a balance that catches a double-counted total, an hourglass whose neck holds 32 numbers, a rowing boat with one rower per thread. Figures on the drawings come from the page they belong to
- **Homepage** with Vidhana Soudha across a lake. The sun starts where the clock in Bengaluru puts it. Drag it, and taking it below the horizon turns the site to night
- **Day and night** by ink on paper or light lines on dark. The site remembers the choice in local storage when available
- **A voice landscape** built from five synthesised vowels, or from your microphone. The sound is analysed in the tab and is not recorded or sent
- **Project directory** with seven categories, text search (press <kbd>/</kbd>) and a live result count. On smaller screens a dropdown replaces the category buttons
- **Project pages** cover motivation, architecture, screenshots, code walkthroughs and challenges, with a table of contents and a reading progress bar. Architecture diagrams are HTML text, so they reflow on a phone and can be searched and copied
- **Writing**: eight long-form technical articles with a searchable index. Charts are SVG files that take on the page's inks and follow the theme
- **About** draws my career as a metro line. The toolkit links each tool to the work that used it
- **Accessible by default**: skip link, `main` landmark, `aria-current` navigation, visible focus rings, keyboard controls for the drawings and the screenshot viewer, and pages that can be read with scripting disabled
- **Respects `prefers-reduced-motion`** and has a pause button beside every moving drawing
- **Findable**: every page has a canonical URL, Open Graph and Twitter cards, and JSON-LD. The metadata script generates the sitemap and Atom feed. The repository also includes robots.txt and a hand-written llms.txt guide
- **No build dependencies**. Fonts and drawings are served locally and the site deploys straight to GitHub Pages

## Project structure

```
inboxpraveen.github.io/
├── index.html              # Landing: hero, selected work, short bio, contact
├── all-projects.html       # Filterable project grid
├── all-blogs.html          # Searchable blog index
├── about.html              # Background, how I work, toolkit, contact
├── under-dev.html          # Placeholder for write-ups still in progress
├── 404.html                # Served by GitHub Pages for unknown addresses
├── resume.html             # Redirects to the résumé PDF
├── index.css               # The whole design system (inks, type, components)
├── site.js                 # All shared behaviour, included on every page
├── sitemap.xml             # Generated: every page with its last commit date
├── feed.xml                # Generated: Atom feed of the posts
├── llms.txt                # Hand-written guide to the site
├── robots.txt
├── tools/
│   ├── covers.py            # Draws headers, share cards and README banners from the plates
│   ├── covers.json          # What each cover says and where it is saved
│   ├── diagrams.py          # Draws the architecture diagrams used in the project READMEs
│   ├── diagrams.json        # Which diagram goes to which repository
│   ├── diagrams/            # One HTML file per diagram, and their shared stylesheet
│   ├── check_responsive.py # Optional Playwright layout and touch checks
│   └── site_meta.py        # Regenerates sitemap.xml and feed.xml from the pages
├── assests/
│   ├── engrave.js          # The renderer: shapes, hatching, shadows, input
│   ├── plates/             # One file per drawing, named after its page
│   ├── favicon.ico
│   ├── favicon.svg
│   ├── portfolio.png       # Social sharing preview
│   ├── bengaluru.webp      # Hero picture for browsers without WebGL 2
│   ├── fonts/              # Latin WOFF2 files and their OFL licences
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
        └── blog-N/         # Cover (.webp for the page, .png for share cards) and figures (.svg)
```

Note: `assests/` is misspelled and stays that way - the path is baked into published Open Graph URLs.

## Design system

**Type.** Anek Latin by Ek Type, a Mumbai foundry, sets headings and interface text. Newsreader sets the reading text. Both are self-hosted under the SIL Open Font License.

**Colour.** The site has one paper, one ink and one spot colour. Each project and article brings its own set, listed at the top of `index.css`. A block takes a set with `data-ink="project-16"`, and a detail page takes it with `data-plate` on `<html>`, which `site.js` fills in from the address. Every set has a day and a night version.

**Drawings.** `assests/engrave.js` is a small WebGL 2 renderer written for this site. It turns light into line weight: a surface in shade gets thicker lines, a dark one gets a second set across the first, and nothing is ever filled with grey. At night the paper goes dark and the lines describe the light instead. One shared context draws every scene and copies the result to ordinary canvases, so a page can show 17 of them. A drawing runs only while it is on screen, and a slow machine gets fewer pixels, then half the frames, then a still picture. [How it works](projects/project-9.html) has a version you can take apart.

The homepage picture for browsers without WebGL 2 was generated with OpenAI image generation. The drawings and covers are made by code in this repository. The charts come from the repositories of the articles.

## site.js

The shared script handles navigation, themes, search and filters, the drawings and their controls, chart colours, code copying, reading progress, the contents list and the screenshot viewer. The public GitHub Pages origin also loads GoatCounter for page views and outbound clicks. All pages can be read with scripting disabled.

## Checking responsive layouts

The optional checks cover every page except the résumé redirect. They check page width, media bounds, homepage icon and button alignment, and touch interactions with filters and figures, with motion turned off. The script starts a temporary local server and shuts it down when it finishes.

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
5. Add its colours to the list at the top of `index.css`, and put `data-ink="project-N"` on the card
6. Draw it in `assests/plates/project-N.js` (see below). Until that file exists, the page shows its colours without a drawing
7. Add the page to `tools/covers.json` and run `python tools/covers.py project-N` to draw its header and share card. It needs Pillow and Playwright
8. Run `python tools/site_meta.py` to refresh the sitemap and feed. Update `llms.txt` by hand if the project belongs in the guide

No build step. Edit, commit, push.

## Drawing a plate

A plate is one file that registers a scene under the page's name:

```js
Engrave.plate('project-N', {
    title: 'What the drawing shows, for screen readers',
    view: { at: [0, 2, 0], dist: 16, yaw: .4, pitch: .3 },   // where the camera looks from
    setup(E) { return { open: 0 }; },                        // state, and shapes built once
    draw(g, t, s, stage, dt) {                               // called for every frame
        g.ground(30);
        g.at(0, 0, 0, () => g.box(4, 1, 2, { hatch: 0 }));
        g.at(0, .5, 1.02, () => g.text('label', { size: .4 }));
    },
    note(stage) { return 'One or two plain sentences for the caption.'; },
    controls: [{ label: 'Open it', run(stage) { stage.state.open = 1; } }]
});
```

`g` is a pen with `box`, `cyl`, `ball`, `ring`, `mesh`, `line` and `text`. A fill can be `paper`, `ink` or `spot`. Mark a surface that carries words with `bare: true` so it stays clear at night. `project-15.js` is a short one to start from.

## Adding a blog post

1. Create `blogs/blog-N.html` from an existing post as the template; it uses the same `page-header`, `toc`, `content-section`, `code-block`, `content-table` and `content-figure` pieces as a project page
2. Put the figures in `blogs/resources/blog-N/`. Charts are plain SVG so they stay crisp and small; give each one a real `alt`
3. Add a card to the grid in `all-blogs.html` (the filter root uses `data-filter-noun="posts"`, everything else works exactly like the projects grid)
4. If it should be featured on the landing page, update the dated links in the `#writing` section of `index.html`
5. Add its colours and draw its plate, as for a project
6. Add the post to `tools/covers.json` and run `python tools/covers.py blog-N` to draw its cover
7. Run `python tools/site_meta.py` to update the sitemap and Atom feed. Add the post to `llms.txt` by hand

The first five articles draw on [ggml-inference-lab](https://github.com/inboxpraveen/ggml-inference-lab). Later articles cover Kavach PII, production model selection and [procedural memory in relock](blogs/blog-9.html).

## Local development

Open `index.html` in any browser. It works straight off the filesystem, no server needed, though the charts keep their original colours there. Regenerating the sitemap and feed requires Python 3 and Git.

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
