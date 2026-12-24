"""Draw the cover pictures from the site's own drawings.

Every project and article has a plate in assests/plates. This script sets that plate beside
its title and saves the result as the page header, the share card and the README banner, so
the site and the repositories show the same picture. tools/covers.json lists what to draw.

    python tools/covers.py                    every cover inside this site
    python tools/covers.py project-1 blog-9   only these
    python tools/covers.py --repos            also the banners in the project folders beside this one
    python tools/covers.py --preview out/     put small copies in out/ and change nothing else

Needs Pillow and Playwright with Chromium. Nothing is served over a port: the browser asks for
files and this script hands them over from disk. Covers are drawn one after another in one browser.
"""
import argparse
import io
import json
import mimetypes
import sys
import time
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "http://covers.test"

PAGE = """<!doctype html><html data-theme="light"><meta charset="utf-8">
<link rel="stylesheet" href="/index.css">
<style>
  html, body { margin: 0; overflow: hidden; background: transparent; min-height: 0; }
  #cover { position: relative; overflow: hidden; background: var(--paper); color: var(--ink); }
  #cover canvas { position: absolute; top: 0; right: 0; height: 100%; }
  #words { position: absolute; left: var(--edge); top: var(--edge); bottom: var(--edge); display: flex; flex-direction: column; justify-content: center; }
  #title { font: 800 40px/.86 var(--display); letter-spacing: -.034em; text-wrap: balance; }
  #title span { display: block; white-space: nowrap; }
  #line { margin-top: .95em; font: 400 20px/1.32 var(--text); text-wrap: balance; }
  #foot { margin-top: 1.25em; white-space: nowrap; font: 600 15px/1.2 var(--display); }
  #foot.code { font-family: var(--mono); font-weight: 500; letter-spacing: -.02em; }
</style>
<div id="cover"><canvas id="art"></canvas><div id="words"><div id="title"></div><div id="line"></div><div id="foot"></div></div></div>
<script src="/assests/engrave.js"></script></html>"""

DRAW = """async (job) => {
  const $ = (id) => document.getElementById(id), root = document.documentElement;
  await Promise.all(['800 40px "Anek Latin"', '600 20px "Anek Latin"', '500 20px "Anek Latin"', '400 20px Newsreader'].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  root.dataset.theme = job.dark ? 'dark' : 'light';
  const box = $('cover'), W = job.w, H = job.h, wide = W / H;
  box.dataset.ink = job.ink; box.style.width = W + 'px'; box.style.height = H + 'px';
  const edge = Math.round(Math.min(W, H * 1.9) * .062); box.style.setProperty('--edge', edge + 'px');

  // Words first: the title is as large as its lines and its column allow.
  const share = job.words || .45, room = W * share - edge * 1.3;
  const title = $('title'); title.replaceChildren(...job.title.map((t) => { const s = document.createElement('span'); s.textContent = t; return s; }));
  $('line').textContent = job.line; $('foot').textContent = job.foot || ''; $('foot').className = job.code ? 'code' : '';
  $('foot').hidden = !job.foot;
  $('words').style.width = room + 'px'; title.style.marginLeft = 0;
  const body = Math.min(W * .0265, H * .058, room / 15.5);
  $('line').style.fontSize = body + 'px'; $('foot').style.fontSize = body * .8 + 'px';
  const wideOf = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
  for (let s = body * .8; wideOf($('foot')) > room && s > 7; s -= .25) $('foot').style.fontSize = s + 'px';
  const tallest = H * (wide > 2.3 ? .5 : .46);
  let size = Math.min(H * .3, W * .13);
  const fits = () => { title.style.fontSize = size + 'px'; return title.scrollWidth <= room + 1 && Math.max(...[...title.children].map(wideOf)) <= room && title.offsetHeight <= tallest; };
  while (!fits() && size > 14) size -= .5;
  title.style.marginLeft = -.045 * size + 'px';

  // Then the drawing, bled off the right side.
  const old = $('art'), canvas = old.cloneNode(); if (old.engraveStage) old.engraveStage.destroy(); old.replaceWith(canvas);
  const artWide = Math.round(W * (1 - share) + W * (job.overlap || .01)); canvas.style.width = artWide + 'px';
  if (!Engrave.plates[job.ink]) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/assests/plates/' + job.ink + '.js'; s.onload = ok; s.onerror = () => no(new Error('no plate ' + job.ink)); document.head.appendChild(s); });
  const plate = { ...Engrave.plates[job.ink] };
  plate.view = { ...plate.view, ...(job.view || {}) };
  const tone = (v) => { const p = document.createElement('i'); box.appendChild(p); p.style.color = 'var(' + v + ')'; const c = document.createElement('canvas').getContext('2d'); c.fillStyle = getComputedStyle(p).color; c.fillRect(0, 0, 1, 1); p.remove(); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => x / 255); };
  const pal = { paper: tone('--paper'), ink: tone('--ink'), spot: tone('--spot'), tint: tone('--wash-2'), dark: !!job.dark }; pal.deep = pal.dark ? pal.paper : pal.ink;
  const stage = Engrave.stage(canvas, plate, { palette: () => pal, animate: 'never', orbit: 1, spacing: job.spacing || 4.4, passive: !!job.passive });
  if (!stage) throw new Error('no WebGL');
  stage.draw(0);
  Object.defineProperty(stage, 'moving', { configurable: true, get: () => true });
  const run = (s) => { for (let k = 0; k < s; k += .033) { stage.t += .033; stage.pen.begin(pal); plate.draw(stage.pen, stage.t, stage.state, stage, .033); } };
  const fake = document.createElement('button');
  (job.play || []).forEach((step) => {
    if (typeof step === 'number') return run(step);
    const c = plate.controls[step[0]]; if (step.length > 1) c.set(step[1], stage); else c.run(stage, fake);
  });
  stage.draw(.033);
  Object.defineProperty(stage, 'moving', { configurable: true, get: () => false });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  stage.draw(0);
  return { size, words: $('words').scrollHeight <= $('words').clientHeight, note: plate.note ? plate.note(stage) : '' };
}"""


def serve(route):
    path = route.request.url[len(HOST):].split("?")[0]
    if path == "/":
        return route.fulfill(body=PAGE, content_type="text/html")
    target = (ROOT / path.lstrip("/")).resolve()
    if not target.is_relative_to(ROOT) or not target.is_file():
        return route.fulfill(status=404, body="")
    kind = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
    route.fulfill(body=target.read_bytes(), content_type="text/javascript" if target.suffix == ".js" else kind)


def save(shot, path, size):
    """Line art over flat paper: 128 shared colours are plenty and keep a PNG small."""
    image = Image.open(io.BytesIO(shot)).convert("RGB")
    if image.size != size:
        image = image.resize(size, Image.LANCZOS)
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.suffix == ".webp":
        image.save(path, quality=86, method=6)
    else:
        image.quantize(128, method=Image.MEDIANCUT, dither=Image.NONE).save(path, optimize=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("names", nargs="*", help="slugs from tools/covers.json")
    parser.add_argument("--repos", action="store_true", help="also write the README banners in the sibling project folders")
    parser.add_argument("--preview", type=Path, help="write previews here and leave the real files alone")
    parser.add_argument("--pause", type=float, default=0, help="seconds to rest between covers")
    args = parser.parse_args()

    listing = json.loads((ROOT / "tools" / "covers.json").read_text(encoding="utf-8"))
    names = args.names or list(listing)
    unknown = [n for n in names if n not in listing]
    if unknown:
        sys.exit("not in covers.json: " + ", ".join(unknown))

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 800, "height": 450}, device_scale_factor=2)
        page.route(HOST + "/**", serve)
        faults = []
        page.on("pageerror", lambda e: faults.append(str(e)))
        page.goto(HOST + "/")
        for name in names:
            cover = listing[name]
            base = (ROOT / cover["dir"]) if "dir" in cover else None
            jobs = [(base / f, o) for f, o in cover.get("files", {}).items()]
            if args.repos and "repo" in cover:
                repo = ROOT.parent / cover["repo"]
                if repo.is_dir():
                    jobs += [(repo / f, o) for f, o in cover["repo_files"].items()]
                else:
                    print(f"{name}: {repo} is not here, skipped")
            drawn = {}
            for path, out in jobs:
                w, h, dark = out[0], out[1], "night" in out
                # Every picture is laid out about 800 wide and saved at twice that, so the lines survive scaling down.
                scale = 800 / w
                key = (w, h, dark)
                if key not in drawn:
                    job = {"ink": name, "w": 800, "h": round(h * scale), "dark": dark}
                    job.update({k: v for k, v in cover.items() if k not in ("dir", "files", "repo", "repo_files")})
                    job.update(cover.get("night" if dark else "day", {}))
                    page.set_viewport_size({"width": 800, "height": job["h"]})
                    told = page.evaluate(DRAW, job)
                    if not told["words"]:
                        print(f"{name} {w}x{h}: the words are taller than the picture")
                    drawn[key] = page.locator("#cover").screenshot()
                if args.preview:
                    save(drawn[key], args.preview / f"{name}-{w}x{h}{'-night' if dark else ''}.png", (w, h))
                else:
                    save(drawn[key], path, (w, h))
                    print(path)
            if args.pause:
                time.sleep(args.pause)
        browser.close()
        if faults:
            sys.exit("page errors: " + "; ".join(faults[:5]))


if __name__ == "__main__":
    main()
