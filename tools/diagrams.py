"""Draw the architecture diagrams used in the project READMEs.

Each tools/diagrams/<slug>.html is a plain fragment of boxes and arrows. This script sets it in the
page's own ink and saves a day and a night picture into the project's folder beside this one.
tools/diagrams.json says where each one goes.

    python tools/diagrams.py                     every diagram
    python tools/diagrams.py project-7           only this one
    python tools/diagrams.py --preview out/      put copies in out/ and change nothing else

Needs Pillow and Playwright with Chromium, like tools/covers.py.
"""
import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from covers import HOST, ROOT, save, serve

PAGE = """<!doctype html><html data-theme="{theme}"><meta charset="utf-8">
<link rel="stylesheet" href="/index.css"><link rel="stylesheet" href="/tools/diagrams/diagram.css">
<main id="sheet" data-ink="{ink}">{body}</main></html>"""

SETTLE = """async () => {
  await Promise.all(['800 36px "Anek Latin"', '700 16px "Anek Latin"', '400 14px Newsreader', 'italic 400 14px Newsreader'].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
  const sheet = document.getElementById('sheet'), edge = sheet.getBoundingClientRect().right - 30;
  return [...sheet.querySelectorAll('*')].filter((el) => el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && getComputedStyle(el).display !== 'inline' || el.getBoundingClientRect().right > edge)
    .map((el) => (el.className || el.tagName) + ': ' + el.textContent.trim().slice(0, 40));
}"""


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("names", nargs="*")
    parser.add_argument("--preview", type=Path)
    args = parser.parse_args()
    listing = json.loads((ROOT / "tools" / "diagrams.json").read_text(encoding="utf-8"))
    names = args.names or list(listing)
    unknown = [n for n in names if n not in listing]
    if unknown:
        sys.exit("not in diagrams.json: " + ", ".join(unknown))
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 900, "height": 700}, device_scale_factor=2)
        page.route(HOST + "/**", serve)
        page.goto(HOST + "/")
        for name in names:
            entry = listing[name]
            body = (ROOT / "tools" / "diagrams" / f"{name}.html").read_text(encoding="utf-8")
            for theme, key in (("light", "day"), ("dark", "night")):
                page.set_content(PAGE.format(theme=theme, ink=entry["ink"], body=body), wait_until="load")
                for fault in page.evaluate(SETTLE):
                    print(f"{name}: does not fit, {fault}")
                sheet = page.locator("#sheet")
                box = sheet.bounding_box()
                shot = page.screenshot(clip={"x": 0, "y": 0, "width": round(box["width"]), "height": int(box["height"])}, full_page=True)
                size = (round(box["width"]) * 2, int(box["height"]) * 2)
                if args.preview:
                    save(shot, args.preview / f"diagram-{name}-{key}.png", size)
                else:
                    target = ROOT.parent / entry["repo"]
                    if target.is_dir():
                        save(shot, target / entry[key], size)
                        print(target / entry[key], *size)
                    else:
                        print(f"{name}: {target} is not here, skipped")
        browser.close()


if __name__ == "__main__":
    main()
