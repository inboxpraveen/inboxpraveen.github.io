"""Exercise the portfolio's responsive layouts with Playwright and Chromium."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
SIZES = [
    (320, 640, 125), (360, 800, 100), (375, 812, 100), (390, 844, 150),
    (412, 915, 100), (800, 360, 100), (768, 1024, 100), (1024, 768, 100),
    (1440, 900, 100), (1920, 1080, 100),
]


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass


def check_layout(page, base):
    paths = [*ROOT.glob("*.html"), *ROOT.glob("blogs/*.html"), *ROOT.glob("projects/*.html")]
    for path in sorted(paths):
        if path.name == "resume.html":  # PDF redirect
            continue
        route = path.relative_to(ROOT).as_posix()
        page.goto(base + route)
        page.evaluate("document.fonts.ready")
        for width, height, scale in SIZES:
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("size => document.documentElement.style.fontSize = size + '%'", scale)
            context = f"{route} at {width}x{height}, {scale}% text"
            # Mobile browsers can widen the layout viewport to accommodate overflow.
            assert page.evaluate("document.documentElement.scrollWidth") <= width + 1, context
            outside = page.evaluate("""() => {
                const elements = document.querySelectorAll('.site-nav, .site-footer, .content-figure :is(img, .figure-svg), .flow, .stage, .stage-panel, pre');
                // A chart is redrawn in the page's colours and its <img> is then hidden. The shelf scrolls sideways.
                return [...elements].filter(el => el.checkVisibility() && !el.closest('.shelf')).flatMap(el => {
                    const r = el.getBoundingClientRect();
                    const fits = r.height > 0 && r.left >= -1 && r.right <= innerWidth + 1;
                    return fits ? [] : [[el.outerHTML.slice(0, 120), r.left, r.right, r.height]];
                });
            }""")
            assert not outside, (context, outside)
            if scale == 100:
                split = page.evaluate("""() => [...document.querySelectorAll('h1, h2, h3')].filter(h => h.checkVisibility()).flatMap(h => {
                    const words = [], walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
                    for (let node; node = walk.nextNode();) for (const m of node.data.matchAll(/[^\\s-]+/g)) {
                        const range = document.createRange();
                        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
                        if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) words.push(m[0]);
                    }
                    return words;
                })""")
                assert not split, (context, split)
            if width == 360:
                shifted = page.evaluate("""async () => {
                    const figures = [...document.querySelectorAll('.content-figure img')].filter(img => img.checkVisibility());
                    const heights = figures.map(img => img.offsetHeight);
                    figures.forEach(img => img.loading = 'eager');
                    await Promise.all(figures.map(img => img.decode()));
                    return figures.filter((img, i) => img.checkVisibility() && Math.abs(img.offsetHeight - heights[i]) > 2)
                                  .map(img => img.currentSrc);
                }""")
                assert not shifted, (context, shifted)
            if route == "index.html":
                assert page.evaluate("""() => {
                    const buttons = [...document.querySelectorAll('.intro-actions a')];
                    const icons = [...document.querySelectorAll('.intro-socials .icon')];
                    const centers = icons.map(el => {
                        const rect = el.getBoundingClientRect();
                        return rect.top + rect.height / 2;
                    });
                    return icons.length === 4 && Math.max(...centers) - Math.min(...centers) < 1 &&
                        buttons.every(el => el.offsetHeight >= 44 && el.offsetHeight === buttons[0].offsetHeight);
                }"""), context
        print(f"Passed {route}")


def check_touch(page, base):
    page.set_viewport_size({"width": 360, "height": 800})
    page.goto(base)
    page.locator(".mobile-menu").tap()
    page.locator('#navLinks a[href="all-projects.html"]').tap()
    page.locator(".filter-select").select_option("speech-audio")
    page.set_viewport_size({"width": 1024, "height": 768})
    expect(page.locator('[data-filter="speech-audio"]')).to_have_attribute("aria-pressed", "true")
    page.set_viewport_size({"width": 360, "height": 800})
    expect(page.locator(".filter-select")).to_have_value("speech-audio")
    page.goto(base + "projects/project-16.html")
    page.locator(".content-figure :is(img, .figure-svg):visible").first.tap()
    expect(page.locator("dialog")).to_be_hidden()
    page.locator(".lightbox-trigger:visible").first.tap()
    expect(page.locator("dialog")).to_be_visible()
    page.locator(".lightbox-close").tap()
    expect(page.locator("dialog")).to_be_hidden()


if __name__ == "__main__":
    handler = partial(Handler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/"
        browser = playwright.chromium.launch()
        try:
            page = browser.new_page(is_mobile=True, has_touch=True, reduced_motion="reduce")
            page.set_default_timeout(90000)  # Without a graphics card the first drawing takes a while.
            check_layout(page, base)
            check_touch(page, base)
        finally:
            browser.close()
            server.shutdown()
