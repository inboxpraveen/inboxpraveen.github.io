/* Shared interactions for the portfolio and its project and article pages. */

(function () {
    'use strict';

    var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    var $ = function (sel, root) { return (root || document).querySelector(sel); };
    var $$ = function (sel, root) {
        return Array.prototype.slice.call((root || document).querySelectorAll(sel));
    };

    /* ---------------------------------------------------------------------
       Icon sprite
       Injected once, referenced as <svg class="icon"><use href="#i-name"/></svg>.
       --------------------------------------------------------------------- */

    var ICONS = {
        'ne': '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5 19 19 5M5 5h14v14"/>',
        'down': '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M12 3v17m-7-7 7 7 7-7"/>',
        'right': '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M3 12h18m-7-7 7 7-7 7"/>',
        'download': '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
        'moon': '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M21 13a9.15 9.15 0 0 1-10-10A9.15 9.15 0 1 0 21 13Z"/>',
        'sun': '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
        'envelope': '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4 4.5h16q2 0 2 2v11q0 2-2 2H4q-2 0-2-2v-11q0-2 2-2ZM3 6l9 7 9-7"/>',
        'copy': '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M8 9q0-1 1-1h11q1 0 1 1v11q0 1-1 1H9q-1 0-1-1ZM16 5V4q0-1-1-1H4Q3 3 3 4v11q0 1 1 1h1"/>',
        'pause': '<path d="M6 4h4v16H6zm8 0h4v16h-4z"/>',
        'play': '<path d="M6 3v18l14-9z"/>',
        'github': '<path d="M12 2A10 10 0 0 0 8.84 21.5c.5.09.68-.22.68-.48l-.01-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85l-.01 2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/>',
        'linkedin': '<path d="M6.94 8.5H3.56V21h3.38V8.5ZM5.25 3a1.96 1.96 0 1 0 0 3.91 1.96 1.96 0 0 0 0-3.91ZM20.44 21h-3.38v-6.08c0-1.45-.03-3.31-2.02-3.31s-2.33 1.58-2.33 3.21V21H9.34V8.5h3.24v1.71h.05a3.55 3.55 0 0 1 3.2-1.76c3.42 0 4.06 2.25 4.06 5.19V21Z"/>',
        'x': '<path d="M17.53 3h3.02l-6.6 7.54L21.75 21h-6.06l-4.75-6.2L5.5 21H2.47l7.06-8.07L2.25 3h6.22l4.29 5.67L17.53 3Zm-1.06 16.18h1.67L7.6 4.73H5.81l10.66 14.45Z"/>',
        'mail': '<path d="M3 5.5h18a1 1 0 0 1 1 1V18a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18V6.5a1 1 0 0 1 1-1Zm1.2 2L12 12.9l7.8-5.4H4.2ZM20 9.35l-7.43 5.14a1 1 0 0 1-1.14 0L4 9.35v8.15h16V9.35Z"/>',
        'file': '<path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7l-5-5Zm-.5 2.2L17.3 8H14a.5.5 0 0 1-.5-.5V4.2ZM8.5 12.5h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1 0-1.5Zm0 3.5h7a.75.75 0 0 1 0 1.5h-7a.75.75 0 0 1 0-1.5Z"/>',
        'calendar': '<path d="M7 2.75a.75.75 0 0 1 .75.75V5h8.5V3.5a.75.75 0 0 1 1.5 0V5H19a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h1.25V3.5A.75.75 0 0 1 7 2.75ZM4.5 10v9a.5.5 0 0 0 .5.5h14a.5.5 0 0 0 .5-.5v-9h-15Z"/>',
        'pulse': '<path d="M2.75 12.5h4.06l2.1-5.6a.9.9 0 0 1 1.7.05l2.86 9.4 1.93-4.4a.9.9 0 0 1 .82-.54h5.03a.75.75 0 0 1 0 1.5h-4.54l-2.62 5.98a.9.9 0 0 1-1.68-.1L9.57 9.5l-1.5 4a.9.9 0 0 1-.84.5H2.75a.75.75 0 0 1 0-1.5Z"/>',
        'user': '<path d="M12 3a4.25 4.25 0 1 1 0 8.5A4.25 4.25 0 0 1 12 3Zm0 1.5a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5ZM4.5 19.4c0-3.2 3.4-5.4 7.5-5.4s7.5 2.2 7.5 5.4V21H4.5v-1.6Zm1.55-.1H17.95c-.28-2.06-2.8-3.8-5.95-3.8s-5.67 1.74-5.95 3.8Z"/>',
        'tag': '<path d="M11.06 2.5H20a1.5 1.5 0 0 1 1.5 1.5v8.94a2 2 0 0 1-.59 1.42l-6.56 6.56a2 2 0 0 1-2.83 0l-8-8a2 2 0 0 1 0-2.83l6.12-6.12a2 2 0 0 1 1.42-.47Zm.35 1.5L4.58 10.8a.5.5 0 0 0 0 .7l8 8a.5.5 0 0 0 .7 0L20 12.8V4h-8.59ZM16.5 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z"/>',
        'building': '<path d="M4 2.75A.75.75 0 0 1 4.75 2h10.5a.75.75 0 0 1 .75.75V9h3.25a.75.75 0 0 1 .75.75v11.5a.75.75 0 0 1-.75.75H4.75a.75.75 0 0 1-.75-.75V2.75ZM5.5 3.5v17h9v-17h-9Zm10.5 7v10h3v-10h-3ZM7.5 6h4.5v1.5H7.5V6Zm0 3.5h4.5V11H7.5V9.5Zm0 3.5h4.5v1.5H7.5V13Zm0 3.5h4.5V18H7.5v-1.5Z"/>',
        'target': '<path d="M12 2.75a.75.75 0 0 1 .75.75v1.29a7.22 7.22 0 0 1 6.46 6.46h1.29a.75.75 0 0 1 0 1.5h-1.29a7.22 7.22 0 0 1-6.46 6.46v1.29a.75.75 0 0 1-1.5 0v-1.29a7.22 7.22 0 0 1-6.46-6.46H3.5a.75.75 0 0 1 0-1.5h1.29a7.22 7.22 0 0 1 6.46-6.46V3.5a.75.75 0 0 1 .75-.75Zm0 3.5a5.75 5.75 0 1 0 0 11.5 5.75 5.75 0 0 0 0-11.5Zm0 3a2.75 2.75 0 1 1 0 5.5 2.75 2.75 0 0 1 0-5.5Z"/>',
        'arrow-up': '<path d="M11.47 4.22a.75.75 0 0 1 1.06 0l6 6a.75.75 0 1 1-1.06 1.06l-4.72-4.72V20a.75.75 0 0 1-1.5 0V6.56l-4.72 4.72a.75.75 0 0 1-1.06-1.06l6-6Z"/>',
        'external': '<path d="M14 3.75a.75.75 0 0 1 .75-.75h5.5a.75.75 0 0 1 .75.75v5.5a.75.75 0 0 1-1.5 0V5.56l-8.22 8.22a.75.75 0 1 1-1.06-1.06L18.44 4.5h-3.69a.75.75 0 0 1-.75-.75ZM5 6h5a.75.75 0 0 1 0 1.5H5.5v11h11V14a.75.75 0 0 1 1.5 0v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/>',
        'search': '<path d="M10.75 3a7.75 7.75 0 1 1-4.72 13.9l-3.5 3.5a.75.75 0 0 1-1.06-1.06l3.5-3.5A7.75 7.75 0 0 1 10.75 3Zm0 1.5a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5Z"/>',
        'code': '<path d="M9.3 4.55a.75.75 0 0 1 .65.84l-1.8 13.3a.75.75 0 1 1-1.49-.2l1.8-13.3a.75.75 0 0 1 .84-.64Zm7.24.65a.75.75 0 0 1 .84.64l1.8 13.3a.75.75 0 1 1-1.49.2l-1.8-13.3a.75.75 0 0 1 .65-.84ZM5.03 8.47a.75.75 0 0 1 0 1.06L2.56 12l2.47 2.47a.75.75 0 1 1-1.06 1.06l-3-3a.75.75 0 0 1 0-1.06l3-3a.75.75 0 0 1 1.06 0Zm14 0a.75.75 0 0 1 1.06 0l3 3a.75.75 0 0 1 0 1.06l-3 3a.75.75 0 1 1-1.06-1.06L21.44 12l-2.47-2.47a.75.75 0 0 1 0-1.06Z"/>'
    };

    function injectSprite() {
        var parts = '';
        for (var key in ICONS) {
            if (Object.prototype.hasOwnProperty.call(ICONS, key)) {
                parts += '<symbol id="i-' + key + '" viewBox="0 0 24 24">' + ICONS[key] + '</symbol>';
            }
        }
        var wrap = document.createElement('div');
        wrap.setAttribute('aria-hidden', 'true');
        wrap.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        wrap.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + parts + '</svg>';
        document.body.insertBefore(wrap, document.body.firstChild);
        // Give symbol instances a square viewport on mobile WebKit too.
        $$('svg.icon:not([viewBox])').forEach(function (icon) {
            icon.setAttribute('viewBox', '0 0 24 24');
        });
    }

    /* Shared motion settings */

    var activeAnimation;
    motionQuery.addEventListener('change', function () {
        if (motionQuery.matches && activeAnimation) activeAnimation.cancel();
    });

    function animateChange(element, frames) {
        if (activeAnimation) activeAnimation.cancel();
        if (!element || !element.animate || motionQuery.matches) return;
        activeAnimation = element.animate(frames, { duration: 160, easing: 'ease-out' });
    }

    /* ---------------------------------------------------------------------
       Pages, inks and theme. This part runs before the first paint, so a
       project or article opens in its own colours.
       --------------------------------------------------------------------- */

    var page = document.documentElement;
    var ROOT = new URL('.', document.currentScript.src).href;

    // [key, name, page]. Projects in directory order, then articles from newest to oldest.
    var PROJECTS = [
        ['project-16', 'relock', 'projects/project-16.html'],
        ['project-15', 'Easy-vLLM', 'projects/project-15.html'],
        ['project-14', 'CleanFrame', 'projects/project-14.html'],
        ['project-2', 'Docuvera360', 'projects/project-2.html'],
        ['project-8', 'MoM AI', 'projects/project-8.html'],
        ['project-4', 'Speech Annotation Tool', 'projects/project-4.html'],
        ['project-7', 'AudioFP', 'projects/project-7.html'],
        ['project-1', 'contextsearch', 'projects/project-1.html'],
        ['project-3', 'Movie Recommendation System', 'projects/project-3.html'],
        ['project-12', 'Skin Cancer Detection', 'projects/project-12.html'],
        ['project-13', 'Py Internals', 'projects/project-13.html'],
        ['project-10', 'FIFA Player Recommendation System', 'projects/project-10.html'],
        ['project-11', 'Autoencoders & Decoders', 'projects/project-11.html'],
        ['project-5', 'ML Algorithms from Scratch', 'projects/project-5.html'],
        ['project-6', 'HabitFlow', 'projects/project-6.html'],
        ['project-9', 'Portfolio Website', 'projects/project-9.html']
    ];
    var ARTICLES = [
        ['blog-9', 'Why AI agents repeat corrected mistakes', 'blogs/blog-9.html'],
        ['blog-8', 'Which model should we use?', 'blogs/blog-8.html'],
        ['blog-6', 'Introducing Kavach PII 270M', 'blogs/blog-6.html'],
        ['blog-5', 'Who spoke when, on your own data', 'blogs/blog-5.html'],
        ['blog-4', 'Teaching a language model a language it never knew', 'blogs/blog-4.html'],
        ['blog-3', 'Where the bandwidth line ends', 'blogs/blog-3.html'],
        ['blog-2', 'Before you tune anything', 'blogs/blog-2.html'],
        ['blog-1', 'Getting the most tokens per second out of one laptop', 'blogs/blog-1.html']
    ];

    var plateKey = (location.pathname.match(/\/(?:projects|blogs)\/((?:project|blog)-\d+)(?:\.html)?$/) || [])[1];
    if (plateKey) {
        page.dataset.plate = plateKey;
        if (plateKey.indexOf('blog') === 0) page.classList.add('is-article');
    }
    if (window.WebGL2RenderingContext) page.classList.add('gl');

    var saved = null;
    try { saved = localStorage.getItem('pk-theme'); } catch (err) { /* Storage may be blocked. */ }
    page.dataset.theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

    var themeButton;
    function labelTheme() {
        if (!themeButton) return;
        var dark = page.dataset.theme === 'dark';
        var action = dark ? 'Switch to light mode' : 'Switch to dark mode';
        themeButton.setAttribute('aria-label', action);
        themeButton.title = action;
        $('use', themeButton).setAttribute('href', dark ? '#i-sun' : '#i-moon');
    }

    // The new palette spreads from the point given, usually the sun.
    function setTheme(theme, x, y) {
        if (page.dataset.theme === theme) return;
        function swap() {
            page.dataset.theme = theme;
            try { localStorage.setItem('pk-theme', theme); } catch (err) { /* Applies to this page only. */ }
            labelTheme();
            document.dispatchEvent(new CustomEvent('themechange'));
            // Redraw now so the transition captures the finished picture.
            if (window.Engrave) Engrave.stages.forEach(function (s) { if (s.visible) s.draw(0); else s.dirty = true; });
        }
        if (!document.startViewTransition || motionQuery.matches || document.hidden) return swap();
        page.style.setProperty('--origin-x', x + 'px');
        page.style.setProperty('--origin-y', y + 'px');
        page.classList.add('theme-change');
        document.startViewTransition(swap).finished.finally(function () { page.classList.remove('theme-change'); });
    }

    function initTheme() {
        themeButton = $('.theme-toggle');
        if (!themeButton) return;
        themeButton.hidden = false;
        labelTheme();
        themeButton.addEventListener('click', function () {
            var next = page.dataset.theme === 'dark' ? 'light' : 'dark';
            var event = new CustomEvent('themerequest', { detail: next, cancelable: true });
            // On the home page the sun sets first.
            if (!document.dispatchEvent(event)) return;
            var r = themeButton.getBoundingClientRect();
            setTheme(next, r.left + r.width / 2, r.top + r.height / 2);
        });
    }

    /* ---------------------------------------------------------------------
       Stages: places where a live engraving is drawn.
       <div class="stage" data-stage="project-16" data-mode="live|card"></div>
       The drawing code loads only when a stage is about to scroll into view.
       --------------------------------------------------------------------- */

    var scripts = {};
    function load(path) {
        return scripts[path] || (scripts[path] = new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = ROOT + path;
            s.onload = resolve;
            s.onerror = function () { delete scripts[path]; reject(new Error('Could not load ' + path)); };
            document.head.appendChild(s);
        }));
    }

    var swatch;
    function toRgb(css) {
        if (!swatch) {
            swatch = document.createElement('canvas');
            swatch.width = swatch.height = 1;
            swatch = swatch.getContext('2d', { willReadFrequently: true });
        }
        swatch.fillStyle = css;
        swatch.fillRect(0, 0, 1, 1);
        return Array.prototype.slice.call(swatch.getImageData(0, 0, 1, 1).data, 0, 3).map(function (v) { return v / 255; });
    }
    // Read a stage's colours from the CSS around it.
    function paletteOf(el) {
        var cache, key;
        return function () {
            var theme = page.dataset.theme;
            if (cache && key === theme) return cache;
            key = theme;
            var probe = document.createElement('i');
            probe.style.display = 'none';
            el.appendChild(probe);
            function read(name) { probe.style.color = 'var(' + name + ')'; return toRgb(getComputedStyle(probe).color); }
            cache = { paper: read('--paper'), ink: read('--ink'), spot: read('--spot'), tint: read('--wash-2'), dark: theme === 'dark' };
            cache.deep = cache.dark ? cache.paper : cache.ink;
            probe.remove();
            return cache;
        };
    }

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    var pauseButtons = [];
    function pauseButton() {
        var b = el('button', 'motion-control');
        b.type = 'button';
        b.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-pause"></use></svg>';
        b.addEventListener('click', function () { Engrave.paused = !Engrave.paused; pauseButtons.forEach(labelPause); });
        pauseButtons.push(b);
        labelPause(b);
        return b;
    }
    function labelPause(b) {
        var stopped = window.Engrave && Engrave.paused;
        b.hidden = motionQuery.matches;
        b.title = stopped ? 'Play drawings' : 'Pause drawings';
        b.setAttribute('aria-label', b.title);
        $('use', b).setAttribute('href', stopped ? '#i-play' : '#i-pause');
    }
    motionQuery.addEventListener('change', function () { pauseButtons.forEach(labelPause); });
    document.addEventListener('drawingspaused', function () { pauseButtons.forEach(labelPause); });

    // Buttons, choices and sliders a drawing asks for, as ordinary HTML controls.
    function buildPanel(panel, plate, stage) {
        var note = el('p', 'stage-note');
        note.setAttribute('role', 'status');
        note.setAttribute('aria-live', 'off');
        var controls = el('div', 'stage-controls'), follow = [];
        (plate.controls || []).forEach(function (c) {
            if (c.type === 'range') {
                var label = el('label'), out = el('span'), input = el('input');
                input.type = 'range'; input.min = c.min; input.max = c.max; input.step = c.step || 1; input.value = c.value;
                var show = function () {
                    var text = c.format ? c.format(+input.value, stage) : input.value;
                    out.textContent = c.label + ': ' + text;
                    input.setAttribute('aria-valuetext', text);
                };
                input.addEventListener('input', function () { c.set(+input.value, stage); show(); stage.kick(); });
                label.appendChild(out); label.appendChild(input); controls.appendChild(label); show();
                if (c.now) follow.push(function () {
                    var now = String(c.now(stage));
                    if (now !== input.value) { input.value = now; show(); }
                });
            } else if (c.type === 'choice') {
                var group = el('div', 'choice');
                group.setAttribute('role', 'group'); group.setAttribute('aria-label', c.label);
                c.options.forEach(function (name, i) {
                    var b = el('button', '', name);
                    b.type = 'button'; b.setAttribute('aria-pressed', String(i === (c.value || 0)));
                    b.addEventListener('click', function () {
                        $$('button', group).forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
                        c.set(i, stage); stage.kick();
                    });
                    group.appendChild(b);
                });
                controls.appendChild(group);
                var shown = c.value || 0;
                if (c.now) follow.push(function () {
                    var now = c.now(stage);
                    if (now === shown) return;
                    shown = now;
                    $$('button', group).forEach(function (o, i) { o.setAttribute('aria-pressed', String(i === now)); });
                });
            } else {
                var button = el('button', '', c.label);
                button.type = 'button';
                button.addEventListener('click', function () { c.run(stage, button); stage.kick(); });
                controls.appendChild(button);
            }
        });
        controls.appendChild(pauseButton());
        panel.appendChild(note);
        panel.appendChild(controls);
        stage.opts.onnote = function (text) { note.textContent = text; };
        // A drawing that moves on by itself says which setting it is showing.
        if (follow.length) stage.opts.onframe = function () { follow.forEach(function (f) { f(); }); };
        // Read the caption aloud after the visitor acts, not each time the drawing moves on by itself.
        var quiet;
        stage.opts.onkick = function () {
            note.setAttribute('aria-live', 'polite');
            clearTimeout(quiet);
            quiet = setTimeout(function () { note.setAttribute('aria-live', 'off'); }, 6000);
        };
        stage.poke();
    }

    // The project panels on the home page stack like cards. One that lies under the next needs no drawing.
    function covering(host) {
        var panel = host.closest('.work-panel'), next = panel && panel.nextElementSibling;
        return next && function () { return next.getBoundingClientRect().top <= panel.getBoundingClientRect().top + 1; };
    }
    function initPanels() {
        var panels = $$('.work-panel');
        if (!panels.length) return;
        window.addEventListener('scroll', function () { if (window.Engrave) Engrave.wake(); }, { passive: true });
        // Tabbing backwards into a covered panel brings it back into view.
        panels.forEach(function (panel, i) {
            var under = covering(panel.firstElementChild);
            panel.addEventListener('focusin', function () {
                if (!under || !under()) return;
                var top = panel.parentElement.getBoundingClientRect().top + window.scrollY + parseFloat(getComputedStyle(panel.parentElement).paddingTop);
                for (var n = 0; n < i; n++) top += panels[n].offsetHeight;
                window.scrollTo({ top: top, behavior: 'instant' });
            });
        });
    }

    function mount(host) {
        if (host.mounted) return host.mounted;
        var key = host.dataset.stage, live = host.dataset.mode !== 'card';
        return (host.mounted = load('assests/engrave.js').then(function () {
            return load('assests/plates/' + key + '.js');
        }).then(function () {
            var plate = Engrave.plates[key];
            var canvas = $('canvas', host) || host.appendChild(document.createElement('canvas'));
            if (live && plate.title) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', plate.title); }
            else canvas.setAttribute('aria-hidden', 'true');
            var card = live ? null : host.closest('a, article');
            var stage = Engrave.stage(canvas, plate, {
                palette: paletteOf(host),
                animate: live ? 'always' : 'hover',
                passive: !live,
                zone: card || canvas,
                covered: covering(host),
                orbit: live ? 1 : 0,
                spacing: key === 'city' ? 4.8 : live ? 4.4 : 3.7
            });
            if (!stage) throw new Error('WebGL 2 is not available');
            if (card) {
                card.addEventListener('focusin', function () { stage.focus = true; stage.poke(); });
                card.addEventListener('focusout', function () { stage.focus = false; });
                if (centred) centred.observe(host);
            }
            host.dispatchEvent(new CustomEvent('stageready', { detail: stage }));
            var panel = host.parentElement && $('.stage-panel', host.parentElement);
            if (live && panel) buildPanel(panel, plate, stage);
            return stage;
        }).catch(function (err) {
            console.warn(err.message);
            // Show the static pictures instead.
            if (!window.Engrave || !Engrave.supported()) page.classList.remove('gl');
        }));
    }

    // Without a mouse, a card moves while it is near the middle of the screen.
    var centred = window.matchMedia('(hover: none)').matches && window.IntersectionObserver ? new IntersectionObserver(function (list) {
        list.forEach(function (e) {
            var c = $('canvas', e.target);
            if (c && c.engraveStage) { c.engraveStage.focus = e.isIntersecting; c.engraveStage.poke(); }
        });
    }, { rootMargin: '-34% 0px -34% 0px' }) : null;

    function initStages(root) {
        if (!page.classList.contains('gl')) return;
        var hosts = $$('[data-stage]', root);
        if (!window.IntersectionObserver) return hosts.forEach(mount);
        var near = new IntersectionObserver(function (list) {
            list.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); mount(e.target); } });
        }, { rootMargin: '420px 300px' });
        hosts.forEach(function (h) { near.observe(h); });
    }

    // Project and article pages open with their own drawing and end on the next one.
    function initPlatePage() {
        if (!plateKey) return;
        var box = $('.page-header .container'), title = $('.page-title');
        if (!box || !title) return;

        if (!page.classList.contains('is-article')) {
            // Short names are set large, long ones shrink until their longest word fits the column.
            var name = title.textContent.trim(), longest = Math.max.apply(null, name.split(/\s+/).map(function (w) { return w.length; }));
            title.style.setProperty('--len', name.length < 10 ? name.length : Math.max(longest, 10));
        } else {
            var parts = title.textContent.trim().match(/^(.{10,90}?)([:?])\s+(.+)$/);
            if (parts) {
                title.textContent = parts[1] + (parts[2] === '?' ? '?' : '');
                if (parts[2] === ':') title.appendChild(el('span', 'sr-only', ':'));
                title.appendChild(document.createTextNode(' '));
                title.appendChild(el('span', 'subtitle', parts[3].charAt(0).toUpperCase() + parts[3].slice(1)));
            }
        }
        var wrap = el('div', 'page-stage'), stage = el('div', 'stage');
        stage.dataset.stage = plateKey;
        wrap.appendChild(stage);
        wrap.appendChild(el('div', 'stage-panel'));
        box.appendChild(wrap);

        var list = page.classList.contains('is-article') ? ARTICLES : PROJECTS;
        var i = list.findIndex(function (w) { return w[0] === plateKey; });
        if (i < 0) return;
        var next = list[(i + 1) % list.length], a = el('a', 'next-plate'), text = el('div'), art = el('div', 'stage');
        a.href = ROOT + next[2];
        a.dataset.ink = next[0];
        text.appendChild(el('span', '', list === ARTICLES ? 'Next article' : 'Next project'));
        text.appendChild(document.createTextNode(' '));
        text.appendChild(el('strong', '', next[1]));
        art.dataset.stage = next[0];
        art.dataset.mode = 'card';
        a.appendChild(text);
        a.appendChild(art);
        $('main').appendChild(a);
    }

    /* ---------------------------------------------------------------------
       About: the career line and the toolkit
       --------------------------------------------------------------------- */

    // The train goes to the role being pointed at, or on a phone the one being read.
    function initCareer() {
        var host = $('[data-stage="metro"]'), stops = $$('.timeline-item'), stage, want = 0, wait;
        if (!host || !page.classList.contains('gl')) return;
        var narrow = window.matchMedia('(max-width: 899px)');
        function go(i) {
            want = i;
            stops.forEach(function (s, n) { s.classList.toggle('is-here', n === i); });
            if (stage) { stage.state.target = i; stage.kick(); }
        }
        // Keep each station above its column at any window size.
        function align() {
            if (!stage) return;
            stage.cam.span = 24 * host.clientWidth / stops[0].parentElement.clientWidth;
            stage.poke();
        }
        host.addEventListener('stageready', function (e) {
            stage = e.detail;
            stage.opts.onpick = go;
            if (stage.moving) stage.state.x = 9;
            host.appendChild(pauseButton());
            align();
            go(want);
        });
        window.addEventListener('resize', align, { passive: true });
        stops.forEach(function (s, i) {
            s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !narrow.matches) wait = setTimeout(go, 130, i); });
            s.addEventListener('pointerleave', function () { clearTimeout(wait); });
        });
        if (window.IntersectionObserver) {
            var reading = new IntersectionObserver(function (list) {
                if (narrow.matches) list.forEach(function (e) { if (e.isIntersecting) go(stops.indexOf(e.target)); });
            }, { rootMargin: '-58% 0px -41% 0px' });
            stops.forEach(function (s) { reading.observe(s); });
        }
        go(0);
    }

    function initToolkit() {
        var box = $('.skill-groups');
        if (!box) return;
        var work = PROJECTS.concat(ARTICLES), stamps = {}, buttons = [];
        var grid = el('div', 'tool-grid'), out = el('div', 'tool-work'), title = el('p'), list = el('ul', 'tool-stamps'), more = el('p', 'tool-more');
        title.setAttribute('role', 'status');
        [title, list, more].forEach(function (n) { out.appendChild(n); });
        box.before(grid);
        grid.appendChild(box);
        var narrow = window.matchMedia('(max-width: 899px)');

        function find(key) { return work.find(function (w) { return w[0] === key; }); }
        function stamp(key) {
            if (stamps[key]) return stamps[key];
            var w = find(key), li = el('li'), a = el('a'), media = el('span', 'card-media'), stage = el('span', 'stage');
            a.href = ROOT + w[2];
            stage.dataset.stage = key;
            stage.dataset.mode = 'card';
            media.dataset.ink = key;
            media.appendChild(stage);
            if (page.classList.contains('gl')) a.appendChild(media);
            a.appendChild(el('strong', '', w[1]));
            li.appendChild(a);
            return (stamps[key] = li);
        }
        function place() {
            var chosen = buttons.find(function (b) { return b.getAttribute('aria-pressed') === 'true'; });
            if (narrow.matches) chosen.closest('.skill-group').appendChild(out); else grid.appendChild(out);
        }
        function choose(button) {
            var keys = button.parentElement.dataset.used.split(' ');
            buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
            title.textContent = 'Where I used ' + button.textContent;
            list.replaceChildren.apply(list, keys.slice(0, 4).map(stamp));
            more.replaceChildren();
            keys.slice(4).forEach(function (key, i, rest) {
                more.append(i ? (i === rest.length - 1 ? ' and ' : ', ') : 'Also ');
                var w = find(key), a = el('a', '', w[1]);
                a.href = ROOT + w[2];
                more.append(a);
            });
            more.hidden = keys.length < 5;
            place();
            initStages(list);
        }
        $$('[data-used]', box).forEach(function (li) {
            var b = el('button', '', li.textContent);
            b.type = 'button';
            b.addEventListener('click', function () { choose(b); });
            li.replaceChildren(b);
            buttons.push(b);
        });
        narrow.addEventListener('change', place);
        choose(buttons.find(function (b) { return b.textContent === 'vLLM'; }) || buttons[0]);
    }

    // How a drawing is made: the same scene pulled as four proofs, each with one more step cut into the plate.
    function initProofs() {
        $$('[data-proof]').forEach(function (figure) {
            if (!page.classList.contains('gl')) return figure.remove();
            var host = el('div', 'stage'), group = el('div', 'choice'), stage;
            var steps = [['Outline', 0, 0, 0], ['Shading', 1, 0, 0], ['Shadow', 1, 1, 0], ['Colour', 1, 1, 1]];
            var now = { cut: 1, shadow: 1, colour: 1 }, goal = steps[3], raf = 0, before;
            function step(t) {
                var k = motionQuery.matches ? 1 : Math.min(1, (t - (before || t)) / 180), left = 0;
                before = t;
                ['cut', 'shadow', 'colour'].forEach(function (name, i) {
                    now[name] += (goal[i + 1] - now[name]) * k;
                    if (Math.abs(goal[i + 1] - now[name]) < .01) now[name] = goal[i + 1]; else left++;
                });
                if (stage) stage.poke();
                raf = left ? requestAnimationFrame(step) : 0;
                if (!raf) before = 0;
            }
            host.dataset.stage = figure.dataset.proof;
            host.addEventListener('stageready', function (e) {
                stage = e.detail;
                stage.opts.animate = 'never';
                stage.opts.proof = now;
            });
            var controls = el('div', 'stage-controls');
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', 'Steps in the drawing');
            steps.forEach(function (s, i) {
                var b = el('button', '', s[0]);
                b.type = 'button';
                b.setAttribute('aria-pressed', String(i === 3));
                b.addEventListener('click', function () {
                    $$('button', group).forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
                    goal = s;
                    if (!raf) raf = requestAnimationFrame(step);
                });
                group.appendChild(b);
            });
            controls.appendChild(group);
            figure.prepend(host, controls);
        });
    }

    // A stamp grows into the page it opens.
    function initTransitions() {
        function tag(url) {
            if (!url) return;
            var path = new URL(url).pathname.replace(/\.html$/, '');
            var link = $$('.project-title a, .work-panel h3 a, .shelf a, .next-plate, .note-row a').find(function (a) {
                return a.pathname.replace(/\.html$/, '') === path;
            });
            if (!link) return;
            var card = link.closest('.project-card'), box = card ? $('.card-media', card) : link.closest('.work-panel, .next-plate, .note-row') || link;
            box.style.viewTransitionName = 'plate';
            return box;
        }
        window.addEventListener('pageswap', function (e) { if (e.viewTransition && e.activation) tag(e.activation.entry.url); });
        window.addEventListener('pagereveal', function (e) {
            if (!e.viewTransition || !window.navigation || !navigation.activation || !navigation.activation.from) return;
            var box = tag(navigation.activation.from.url);
            if (box) e.viewTransition.finished.then(function () { box.style.viewTransitionName = ''; });
        });
    }

    /* ---------------------------------------------------------------------
       Home: the sun over Bengaluru. Its place on the arc is the time of day,
       and carrying it below the horizon turns the page to night.
       --------------------------------------------------------------------- */

    function initCity() {
        var sky = $('.sky');
        if (!sky) return;
        page.classList.add('has-hero');
        var onScroll = function () { page.classList.toggle('is-scrolled', window.scrollY > sky.offsetHeight * .72); };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        var clock = $('[data-local-time]');
        var format = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
        function istHours() {
            var d = new Date(Date.now() + 5.5 * 3600e3);
            return d.getUTCHours() + d.getUTCMinutes() / 60;
        }
        (function tick() {
            var now = new Date();
            clock.dateTime = now.toISOString();
            clock.textContent = format.format(now) + ' IST';
            clock.hidden = false;
            setTimeout(tick, 60000 - now.getSeconds() * 1000);
        })();

        var host = $('[data-stage="city"]', sky), grip = $('.sun-grip', sky), label = $('.sky-note p', sky), stage;
        if (!host || !page.classList.contains('gl')) return;
        // k runs from sunrise (0) to sunset (1). At night the moon takes the same path.
        var DAWN = 6, DUSK = 18.5, NIGHT = 11.5;
        var dark = function () { return page.dataset.theme === 'dark'; };
        function hourOf(k) { return dark() ? (DUSK + k * NIGHT) % 24 : DAWN + k * (DUSK - DAWN); }
        function nowK() {
            var h = istHours(), k = dark() ? ((h - DUSK + 24) % 24) / NIGHT : (h - DAWN) / (DUSK - DAWN);
            // When it is the other half of the day in Bengaluru, start late in the afternoon.
            return k > .03 && k < .97 ? k : .74;
        }
        function clockText(k) {
            var h = hourOf(k), m = Math.round(h * 60 / 5) * 5, hh = Math.floor(m / 60) % 24, mm = m % 60;
            return (hh % 12 || 12) + ':' + String(mm).padStart(2, '0') + (hh < 12 ? ' AM' : ' PM');
        }
        var SKIES = [[0, '#f6c3a4', '#fbe3cf'], [.16, '#f0dccb', '#eef0e8'], [.4, '#cfe3e6', '#eaf0ee'], [.66, '#dbe5df', '#f1eee2'], [.84, '#f8c795', '#fae3c4'], [1, '#ee8f72', '#f7c4a0']];
        function skyAt(k, i) {
            for (var n = 1; n < SKIES.length - 1 && k > SKIES[n][0]; n++);
            var a = SKIES[n - 1], b = SKIES[n], t = Math.min(1, Math.max(0, (k - a[0]) / (b[0] - a[0])));
            return 'color-mix(in oklab, ' + b[i] + ' ' + (t * 100).toFixed(1) + '%, ' + a[i] + ')';
        }
        var k = nowK(), moved = false;
        function place(value) {
            k = Math.min(1.12, Math.max(-.12, value));
            var up = Math.sin(Math.PI * Math.min(1, Math.max(0, k))), under = k < 0 ? -k : k > 1 ? k - 1 : 0;
            var phone = sky.clientWidth < 700;
            sky.style.setProperty('--x', (.07 + k * .86).toFixed(4));
            // The moon keeps below the name, where it would be pale on pale.
            sky.style.setProperty('--y', ((phone ? .72 : .66) - up * (phone ? .27 : dark() ? .3 : .43) + under * 2.2).toFixed(4));
            if (dark()) { sky.style.setProperty('--sky', '#0c1526'); sky.style.setProperty('--sky-low', '#1a2b49'); }
            else { sky.style.setProperty('--sky', skyAt(k, 1)); sky.style.setProperty('--sky-low', skyAt(k, 2)); }
            var text = clockText(Math.min(1, Math.max(0, k)));
            // The real time is written under the drawing. This label says what to do, then follows the sun.
            if (label) label.textContent = moved ? text : dark() ? 'Drag the moon' : 'Drag the sun';
            grip.setAttribute('aria-valuenow', Math.round(Math.min(1, Math.max(0, k)) * 100));
            grip.setAttribute('aria-valuetext', text + (dark() ? ', night' : ''));
            if (!stage) return;
            var a = Math.PI * Math.min(.97, Math.max(.03, k));
            stage.sun = [-Math.cos(a) * 1.05, Math.sin(a) * .78 + .1, .5];
            stage.lamp = dark() ? [.2, .46 + up * .2, .9, 1.1] : [.3 + up * .14, .6 + up * .16, .92, 1];
            stage.glint = [(k - .5) * 19, 0, 1.5 + (1 - up) * 1.4, dark() ? 1 : .8];
            stage.state.lamps = dark() ? 2 : 0;
            stage.poke();
        }
        var move;
        function glide(to, ms, done) {
            cancelAnimationFrame(move);
            if (motionQuery.matches || document.hidden) { place(to); if (done) done(); return; }
            var from = k, start = performance.now();
            (function step(now) {
                var t = Math.min(1, (now - start) / ms), e = 1 - Math.pow(1 - t, 3);
                place(from + (to - from) * e);
                if (t < 1) move = requestAnimationFrame(step); else if (done) done();
            })(start);
        }
        function centre() { var r = grip.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
        function crossOver(side) {
            var c = centre(), next = dark() ? 'light' : 'dark';
            setTheme(next, c[0], c[1]);
            // The other light rises from the opposite horizon.
            place(side > 0 ? -.1 : 1.1);
            glide(side > 0 ? .3 : .72, 1500);
        }

        grip.hidden = false;
        grip.tabIndex = 0;
        var held = false;
        grip.addEventListener('pointerdown', function (e) { held = true; cancelAnimationFrame(move); grip.setPointerCapture(e.pointerId); e.preventDefault(); grip.focus({ preventScroll: true }); });
        grip.addEventListener('pointermove', function (e) {
            if (!held) return;
            var r = sky.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - .07) / .86, y = (e.clientY - r.top) / r.height;
            moved = true;
            // Pulling it down through the building also counts as setting.
            if (y > .8 && Math.abs(x - .5) < .5) { held = false; glide(x < .5 ? -.12 : 1.12, 380, function () { crossOver(x < .5 ? -1 : 1); }); return; }
            place(x);
            if (k <= -.05 || k >= 1.05) { held = false; crossOver(k > 1 ? 1 : -1); }
        });
        ['pointerup', 'pointercancel'].forEach(function (type) { grip.addEventListener(type, function () { held = false; if (k > 1) glide(.97, 300); if (k < 0) glide(.03, 300); }); });
        grip.addEventListener('keydown', function (e) {
            var d = { ArrowRight: .04, ArrowUp: .04, ArrowLeft: -.04, ArrowDown: -.04 }[e.key];
            if (e.key === 'Home') d = -k; if (e.key === 'End') d = 1 - k;
            if (d === undefined) return;
            e.preventDefault(); cancelAnimationFrame(move); moved = true;
            if (k + d > 1.02) crossOver(1); else if (k + d < -.02) crossOver(-1); else place(k + d);
        });
        document.addEventListener('themerequest', function (e) {
            if (!stage || window.scrollY > sky.offsetHeight * .6) return;
            e.preventDefault();
            glide(1.12, motionQuery.matches ? 0 : 620, function () { crossOver(1); });
        });
        document.addEventListener('themechange', function () { place(k); });
        window.addEventListener('resize', function () { place(k); });

        sky.addEventListener('pointerdown', function (e) {
            if (!stage || e.target.closest('button, .sun-grip')) return;
            var r = sky.getBoundingClientRect(), p = stage.floor(e.clientX - r.left, e.clientY - r.top);
            if (p && p[2] > 9.8 && p[2] < 34) { stage.ripple(p[0], p[2], 1); stage.poke(); }
        });

        place(k);
        mount(host).then(function (s) {
            if (!s) return;
            stage = s;
            var note = $('.sky-note', sky);
            note.hidden = false;
            note.appendChild(pauseButton());
            var target = k;
            place(motionQuery.matches ? target : Math.max(.02, target - .3));
            if (!motionQuery.matches) glide(target, 2200);
            window.addEventListener('scroll', function () {
                if (motionQuery.matches || window.scrollY > sky.offsetHeight) return;
                var p = window.scrollY / sky.offsetHeight;
                stage.cam.scroll = p; stage.poke();
            }, { passive: true });
        });
    }

    function initEmail() {
        var button = $('.copy-email');
        if (!button || !navigator.clipboard || !navigator.clipboard.writeText) return;
        button.hidden = false;
        var email = $('.email-link');
        var status = $('.copy-status');
        var timeout;
        button.addEventListener('click', async function () {
            try {
                await navigator.clipboard.writeText(email.textContent);
                status.textContent = 'Email copied';
            } catch (err) {
                var selection = window.getSelection();
                selection.selectAllChildren(email);
                status.textContent = 'Email selected for copying';
            }
            clearTimeout(timeout);
            timeout = setTimeout(function () { status.textContent = ''; }, 2300);
        });
    }

    function initNav() {
        var nav = $('nav.site-nav') || $('nav');
        if (!nav) return;

        var toggle = $('#mobileMenu', nav);
        var links = $('#navLinks', nav);

        if (toggle && links) {
            var mobile = window.matchMedia('(max-width: 900px), (max-width: 56.25em)');
            // Keep keyboard order aligned with the toolbar in both layouts.
            function arrangeLinks() {
                if (mobile.matches) toggle.after(links);
                else $('.nav-actions', nav).before(links);
            }
            arrangeLinks();
            var setOpen = function (open) {
                links.classList.toggle('active', open);
                toggle.classList.toggle('is-open', open);
                toggle.setAttribute('aria-expanded', String(open));
                document.body.classList.toggle('nav-open', open);
                if (open) {
                    animateChange(links, [
                        { opacity: 0.65, transform: 'translateY(-5px)' },
                        { opacity: 1, transform: 'none' }
                    ]);
                }
            };

            toggle.addEventListener('click', function (event) {
                var opening = !links.classList.contains('active');
                setOpen(opening);
                if (opening && event.detail === 0) $('a', links).focus();
            });

            document.addEventListener('click', function (e) {
                if (!links.classList.contains('active')) return;
                if (!links.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
            });

            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && links.classList.contains('active')) {
                    setOpen(false);
                    toggle.focus();
                }
            });

            $$('a', links).forEach(function (a) {
                a.addEventListener('click', function () { setOpen(false); });
            });

            nav.addEventListener('focusout', function (e) {
                if (!nav.contains(e.relatedTarget)) setOpen(false);
            });
            mobile.addEventListener('change', function () {
                setOpen(false);
                arrangeLinks();
            });
        }
    }

    /* ---------------------------------------------------------------------
       Scrollable code and tables, code copy buttons
       --------------------------------------------------------------------- */

    function initContentControls() {
        var scrollers = $$('.content-section pre, .table-container');
        function updateScroller(el) {
            if (el.scrollWidth > el.clientWidth + 1) el.tabIndex = 0;
            else el.removeAttribute('tabindex');
        }
        if (scrollers.length) {
            scrollers.forEach(updateScroller);
            if ('ResizeObserver' in window) {
                var observer = new ResizeObserver(function (entries) {
                    entries.forEach(function (entry) { updateScroller(entry.target); });
                });
                scrollers.forEach(function (el) { observer.observe(el); });
            } else {
                window.addEventListener('resize', function () { scrollers.forEach(updateScroller); });
            }
        }
        var timers = new WeakMap();
        document.addEventListener('click', function (e) {
            var btn = e.target.closest && e.target.closest('.copy-button');
            if (!btn) return;

            var block = btn.closest('.code-block');
            var pre = block && block.querySelector('pre');
            if (!pre) return;

            var done = function (ok) {
                if (!ok) {
                    var range = document.createRange();
                    range.selectNodeContents(pre);
                    var selection = window.getSelection();
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
                btn.textContent = ok ? 'Copied' : 'Code selected';
                btn.classList.toggle('copied', ok);
                clearTimeout(timers.get(btn));
                timers.set(btn, setTimeout(function () {
                    btn.textContent = 'Copy';
                    btn.classList.remove('copied');
                }, 1800));
            };

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(pre.textContent).then(function () { done(true); }, function () { done(false); });
            } else {
                done(false);
            }
        });
    }

    /* ---------------------------------------------------------------------
       Copyright year
       --------------------------------------------------------------------- */

    function initYear() {
        $$('[data-year], #copyright-year').forEach(function (el) {
            el.textContent = String(new Date().getFullYear());
        });
    }

    /* ---------------------------------------------------------------------
       Project filtering: domain chips and free-text search
       --------------------------------------------------------------------- */

    function initFilter() {
        var root = $('[data-filter-root]');
        if (!root) return;

        var chips = $$('[data-filter]', root);
        var search = $('#projectSearch', root);
        var cards = $$('[data-domain]', root);
        var results = cards.length ? cards[0].parentElement : null;
        var countEl = $('[data-filter-count]', root);
        var emptyEl = $('[data-filter-empty]', root);
        var categorySelect;

        var active = 'all';
        var noun = root.getAttribute('data-filter-noun') || 'projects';

        var slug = function (s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
        var entries = cards.map(function (card) {
            return {
                card: card,
                domains: card.getAttribute('data-domain').split(',').map(slug),
                text: [card.getAttribute('data-search'), card.textContent].join(' ').toLowerCase()
            };
        });

        var apply = function () {
            var terms = (search && search.value || '').toLowerCase().split(/\s+/).filter(Boolean);
            var shown = 0, changed = false;

            entries.forEach(function (entry) {
                var domainOk = active === 'all' || entry.domains.includes(active);
                var match = domainOk && terms.every(function (term) { return entry.text.includes(term); });
                var wasVisible = !entry.card.hidden;
                if (wasVisible !== match) changed = true;
                entry.card.hidden = !match;
                entry.card.classList.toggle('is-filtered-out', !match);
                if (match) shown++;
            });

            if (countEl) {
                var word = cards.length === 1 ? noun.replace(/s$/, '') : noun;
                countEl.textContent = shown === cards.length
                    ? cards.length + ' ' + word
                    : shown + ' of ' + cards.length + ' ' + word;
            }
            if (emptyEl) emptyEl.hidden = shown !== 0;
            if (changed && root.classList.contains('filter-ready')) {
                animateChange(shown ? results : emptyEl, [{ opacity: 0.7 }, { opacity: 1 }]);
            }
        };

        function selectDomain(value) {
            active = value;
            if (categorySelect) categorySelect.value = value;
            chips.forEach(function (chip) {
                var selected = chip.getAttribute('data-filter') === value;
                chip.classList.toggle('is-active', selected);
                chip.setAttribute('aria-pressed', String(selected));
            });
        }

        function storeDomain() {
            var url = new URL(location.href);
            url.hash = active === 'all' ? '' : active;
            try { history.replaceState(history.state, '', url); }
            catch (err) { /* Some file:// origins disallow history updates. */ }
        }

        function changeDomain(value) {
            selectDomain(value);
            apply();
            storeDomain();
        }

        // One source for both controls. Keep the filter when rotating the phone.
        if (chips.length) {
            categorySelect = document.createElement('select');
            categorySelect.className = 'filter-select';
            categorySelect.setAttribute('aria-label', 'Project category');
            chips.forEach(function (chip) {
                var value = chip.getAttribute('data-filter');
                var label = value === 'all' ? 'All categories' : chip.textContent;
                categorySelect.add(new Option(label, value));
                chip.addEventListener('click', function () { changeDomain(value); });
            });
            categorySelect.addEventListener('change', function () {
                changeDomain(categorySelect.value);
            });
            countEl.before(categorySelect);
        }

        if (search) {
            search.addEventListener('input', apply);
            search.addEventListener('keydown', function (e) {
                if (e.key === 'Escape') { search.value = ''; apply(); }
            });

            document.addEventListener('keydown', function (e) {
                if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
                if (e.target.closest('input, textarea, select, [contenteditable]')) return;
                e.preventDefault();
                search.focus();
                search.select();
            });
        }

        if (emptyEl) {
            var reset = document.createElement('button');
            reset.type = 'button';
            reset.className = 'filter-chip';
            reset.textContent = 'Clear filters';
            reset.addEventListener('click', function () {
                if (search) search.value = '';
                selectDomain('all');
                apply();
                if (chips.length) storeDomain();
                if (search) search.focus();
            });
            emptyEl.appendChild(reset);
        }

        function restoreDomain() {
            var hash = location.hash.slice(1);
            var known = chips.some(function (chip) { return chip.getAttribute('data-filter') === hash; });
            selectDomain(known ? hash : 'all');
            apply();
        }
        window.addEventListener('hashchange', restoreDomain);
        restoreDomain();
        root.classList.add('filter-ready');
    }

    /* ---------------------------------------------------------------------
       Reading progress bar (project detail pages)
       --------------------------------------------------------------------- */

    function initProgress() {
        var bar = $('[data-progress]');
        if (!bar) return;

        var update = function () {
            var max = document.documentElement.scrollHeight - window.innerHeight;
            var pct = max > 0 ? Math.min(1, window.scrollY / max) : 0;
            bar.style.transform = 'scaleX(' + pct + ')';
        };
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update, { passive: true });
        update();
    }

    /* ---------------------------------------------------------------------
       Back to top
       --------------------------------------------------------------------- */

    function initBackToTop() {
        var btn = $('[data-back-to-top]');
        if (!btn) return;

        var footer = $('.footer-grid');
        if (footer) footer.appendChild(btn);

        btn.addEventListener('click', function () {
            var homeLink = $('nav.site-nav .logo');
            if (homeLink) homeLink.focus({ preventScroll: true });
            window.scrollTo({ top: 0, behavior: motionQuery.matches ? 'auto' : 'smooth' });
        });

        var onScroll = function () {
            btn.classList.toggle('is-visible', window.scrollY > 600);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    /* ---------------------------------------------------------------------
       Screenshot lightbox (project detail pages)
       --------------------------------------------------------------------- */

    /* ---------------------------------------------------------------------
       Charts and diagrams are SVG files. Draw them into the page in its own
       inks, so they follow the paper colour and the day or night theme.
       The names of the hues stay true, because the articles refer to them.
       --------------------------------------------------------------------- */

    var CHART_INKS = {
        '--c1': '10a3c2 3987e5 4fd8ff 75bcff',
        '--c2': 'bd8630 d95926 f5b656 e5ba76 f1c76a',
        '--c3': '8266ee a99bff',
        '--c4': '37a06d 199e70 5fd6a4 4cb37e 7ed2c5',
        '--c5': 'e06b63 ff8fa8'
    };
    function chartInk(hex) {
        for (var name in CHART_INKS) if (CHART_INKS[name].indexOf(hex) >= 0) return 'var(' + name + ')';
        // Greys keep their distance from the background: near black is paper, near white is ink.
        var n = parseInt(hex, 16), y = [n >> 16, n >> 8 & 255, n & 255].reduce(function (sum, v, i) {
            return sum + Math.pow(v / 255, 2.2) * [.2126, .7152, .0722][i];
        }, 0);
        var light = 116 * Math.cbrt(Math.max(y, .0089)) - 16, share = Math.min(100, Math.round((light - 7) / 88 * 122));
        if (share >= 4 && share < 18) share = 18;
        return share < 4 ? 'var(--paper)' : share > 96 ? 'var(--ink)' : 'color-mix(in oklab, var(--ink) ' + share + '%, var(--paper))';
    }
    function recut(svg) {
        return svg.slice(svg.indexOf('<svg'))
            .replace(/#([0-9a-f]{6})\b/gi, function (all, hex) { return chartInk(hex.toLowerCase()); })
            .replace(/rgba\((\d+), ?(\d+), ?(\d+), ?([\d.]+)\)/g, function (all, r, g, b, a) {
                var hex = [r, g, b].map(function (v) { return (+v + 256).toString(16).slice(1); }).join('');
                return 'color-mix(in srgb, ' + chartInk(hex) + ' ' + Math.round(a * 100) + '%, transparent)';
            })
            .replace(/-apple-system, ?/g, '')
            .replace(/(&quot;|')?Segoe UI(&quot;|')?/g, "'Anek Latin', 'Segoe UI'")
            .replace(/letter-spacing: ?[\d.]+em/g, 'letter-spacing: 0');
    }
    function figureHost(img, markup) {
        var host = el('div', 'figure-svg'), root = host.attachShadow({ mode: 'open' });
        host.setAttribute('role', 'img');
        host.setAttribute('aria-label', img.alt || '');
        if (markup) fillFigure(root, markup);
        return host;
    }
    function fillFigure(root, markup) {
        root.innerHTML = '<style>svg { display: block; width: 100%; height: auto; margin-inline: auto; } text { font-variant-numeric: tabular-nums; } rect { rx: 0; ry: 0; }</style>' + markup;
        var svg = $('svg', root), width = svg.viewBox.baseVal.width;
        svg.style.maxWidth = Math.round(width * 1.45) + 'px';
        svg.style.minWidth = 'min(' + Math.round(Math.min(width, 620)) + 'px, var(--figure-min, 0px))';
    }
    function initFigures() {
        if (!window.fetch || !window.IntersectionObserver || !Element.prototype.attachShadow || location.protocol === 'file:') return;
        var near = new IntersectionObserver(function (list) {
            list.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); e.target.draw(); } });
        }, { rootMargin: '900px 0px' });
        $$('.content-figure img').forEach(function (img) {
            if (!/\.svg$/.test(img.getAttribute('src'))) return;
            var media = img.closest('picture') || img, sources = $$('source[media]', media);
            var host = figureHost(img);
            host.style.aspectRatio = img.getAttribute('width') + ' / ' + img.getAttribute('height');
            host.classList.toggle('is-wide', !sources.length);
            host.draw = function () {
                var small = sources.find(function (s) { return window.matchMedia(s.media).matches; });
                fetch(small ? small.srcset : img.src).then(function (r) {
                    if (!r.ok) throw new Error(r.status);
                    return r.text();
                }).then(function (text) {
                    img.recut = recut(text);
                    fillFigure(host.shadowRoot, img.recut);
                    host.style.aspectRatio = '';
                }).catch(function () { host.remove(); media.classList.remove('is-recut'); });
            };
            sources.forEach(function (s) {
                window.matchMedia(s.media).addEventListener('change', function () { if (img.recut) host.draw(); });
            });
            media.classList.add('is-recut');
            media.after(host);
            near.observe(host);
            window.addEventListener('beforeprint', function () { if (!img.recut) { host.remove(); media.classList.remove('is-recut'); } });
        });
    }

    function initLightbox() {
        var images = $$('.content-image img, .content-figure img');
        if (!images.length || !window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;

        var box, boxImg, boxCap, lastFocus;

        var build = function () {
            box = document.createElement('dialog');
            box.className = 'lightbox';
            box.setAttribute('aria-label', 'Expanded figure');
            box.innerHTML =
                '<button class="lightbox-close" type="button" aria-label="Close">&times;</button>' +
                '<img alt="">' +
                '<p class="lightbox-caption"></p>';
            document.body.appendChild(box);
            boxImg = $('img', box);
            boxCap = $('.lightbox-caption', box);

            box.addEventListener('click', function (e) {
                if (e.target === box || e.target.classList.contains('lightbox-close')) box.close();
            });
            box.addEventListener('close', function () {
                box.classList.remove('is-open');
                document.body.classList.remove('lightbox-open');
                if (lastFocus) lastFocus.focus({ preventScroll: true });
            });
        };

        var open = function (img, trigger, caption) {
            if (!box) build();
            lastFocus = trigger;
            var drawn = $('.figure-svg', box);
            if (drawn) drawn.remove();
            boxImg.hidden = !!img.recut;
            if (img.recut) boxImg.after(figureHost(img, img.recut));
            else boxImg.src = img.currentSrc || img.src;
            boxImg.alt = img.alt || '';
            boxCap.textContent = caption ? caption.textContent : '';
            boxCap.hidden = !boxCap.textContent;
            box.classList.add('is-open');
            document.body.classList.add('lightbox-open');
            box.showModal();
        };

        images.forEach(function (img) {
            if (img.closest('a, button')) return;
            var caption = $('figcaption', img.closest('.content-image, .content-figure'));
            var media = img.closest('picture') || img;
            var trigger = document.createElement('button');
            trigger.className = 'lightbox-trigger';
            trigger.type = 'button';
            trigger.setAttribute('aria-haspopup', 'dialog');
            trigger.setAttribute('aria-label', 'Expand figure' + (img.alt ? ': ' + img.alt : ''));
            trigger.innerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' +
                '<path fill="none" stroke="currentColor" stroke-width="2" d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>' +
                '<span>Expand</span>';
            media.parentElement.classList.add('expandable');
            (media.classList.contains('is-recut') ? media.nextElementSibling : media).after(trigger);
            trigger.addEventListener('click', function () { open(img, trigger, caption); });
        });
    }

    /* ---------------------------------------------------------------------
       Table of contents (article and project detail pages)
       Auto-built from the h2s so long write-ups stay navigable.
       --------------------------------------------------------------------- */

    function initToc() {
        var toc = $('[data-toc]');
        if (!toc) return;

        var heads = $$('.content-section h2');
        if (heads.length < 3) { toc.remove(); return; }

        var details = document.createElement('details');
        var summary = document.createElement('summary');
        var label = $('.toc-label', toc);
        summary.className = 'toc-label';
        summary.textContent = label ? label.textContent : 'On this page';
        if (label) label.remove();
        var wide = window.matchMedia('(min-width: 1024px)');
        details.open = wide.matches;
        wide.addEventListener('change', function () { details.open = wide.matches; });
        details.appendChild(summary);

        var list = document.createElement('ul');
        list.className = 'toc-list';

        heads.forEach(function (h, i) {
            if (!h.id) {
                var base = 'section-' + (h.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || i);
                var id = base, suffix = 2;
                while (document.getElementById(id)) id = base + '-' + suffix++;
                h.id = id;
            }
            var li = document.createElement('li');
            var a = document.createElement('a');
            a.href = '#' + h.id;
            a.textContent = h.textContent.trim();
            li.appendChild(a);
            list.appendChild(li);
        });

        list.addEventListener('click', function (e) {
            if (!wide.matches && e.target.closest('a')) details.open = false;
        });
        details.appendChild(list);
        toc.appendChild(details);

        var links = $$('a', list);
        var current, scheduled = false;
        function updateCurrent() {
            scheduled = false;
            // Match the document's anchor offset so clicking a TOC link and
            // scrolling to the same heading highlight the same section.
            var offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
            var low = 0, high = heads.length;
            while (low < high) {
                var mid = Math.floor((low + high) / 2);
                if (heads[mid].getBoundingClientRect().top <= offset + 2) low = mid + 1;
                else high = mid;
            }
            var next = links[Math.max(0, low - 1)];
            if (current === next) return;
            if (current) {
                current.classList.remove('is-current');
                current.removeAttribute('aria-current');
            }
            next.classList.add('is-current');
            next.setAttribute('aria-current', 'location');
            current = next;
        }
        function scheduleUpdate() {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(updateCurrent);
        }
        window.addEventListener('scroll', scheduleUpdate, { passive: true });
        window.addEventListener('resize', scheduleUpdate);
        details.addEventListener('toggle', scheduleUpdate);
        updateCurrent();
    }

    /* ---------------------------------------------------------------------
       Analytics (GoatCounter)
       Cookie-free page views, plus click events for outbound links, the
       resume download and the email link. Links are tagged before count.js
       loads, so it binds them on startup. Only the published portfolio should
       send analytics. Local files and preview builds never load the tracker.
       --------------------------------------------------------------------- */

    var GOATCOUNTER_ENDPOINT = 'https://inboxpraveen.goatcounter.com/count';
    var GOATCOUNTER_SCRIPT = 'https://gc.zgo.at/count.js';
    var OWN_DIRS = ['blogs', 'projects', 'assests'];

    // Event name for a link worth counting, or '' for everything else.
    function clickEventFor(a) {
        if (a.protocol === 'mailto:') return 'contact/email';
        if (a.protocol !== 'http:' && a.protocol !== 'https:') return '';
        var path = a.pathname.replace(/\/+$/, '');
        var out = 'out/' + a.hostname.replace(/^www\./, '') + path;
        if (a.hostname !== location.hostname) return out;
        if (/\.pdf$/i.test(path)) return 'download' + path.slice(path.lastIndexOf('/'));
        // Sibling project sites on this host (/Easy-vLLM/) start with a folder
        // that is not one of this site's own; the site's own pages start with
        // a file name or one of OWN_DIRS. In-page anchors are skipped because
        // GitHub Pages also serves /about for /about.html.
        var top = path.split('/')[1] || '';
        if (top && top.indexOf('.') === -1 && OWN_DIRS.indexOf(top) === -1 &&
            a.pathname !== location.pathname) return out;
        return '';
    }

    // Shown next to the event in the dashboard. Icon-only links have no text,
    // so fall back to the host rather than let count.js log their markup.
    function linkLabel(a) {
        var text = (a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim();
        return (text || a.hostname || 'link').slice(0, 80);
    }

    function initAnalytics() {
        if (location.origin !== 'https://inboxpraveen.github.io') return;
        try {
            $$('a[href]').forEach(function (a) {
                if (a.hasAttribute('data-goatcounter-click')) return;
                var name = clickEventFor(a);
                if (!name) return;
                a.setAttribute('data-goatcounter-click', name);
                a.setAttribute('data-goatcounter-title', linkLabel(a));
            });

            var s = document.createElement('script');
            s.async = true;
            s.src = GOATCOUNTER_SCRIPT;
            s.dataset.goatcounter = GOATCOUNTER_ENDPOINT;
            document.head.appendChild(s);
        } catch (e) { /* analytics must never break the page */ }
    }

    /* ---------------------------------------------------------------------
       Boot
       --------------------------------------------------------------------- */

    // Listing cards: the drawing replaces the screenshot when it can be drawn.
    function initCards() {
        if (!page.classList.contains('gl')) return;
        $$('.project-card[data-ink]').forEach(function (card) {
            var media = $('.card-media', card);
            if (!media) return;
            var stage = el('div', 'stage');
            stage.dataset.stage = card.dataset.ink;
            stage.dataset.mode = 'card';
            media.appendChild(stage);
        });
    }

    initTransitions();

    function boot() {
        initAnalytics();
        injectSprite();
        initNav();
        initTheme();
        initPlatePage();
        initCards();
        initCity();
        initCareer();
        initToolkit();
        initProofs();
        initEmail();
        initContentControls();
        initYear();
        initFilter();
        initProgress();
        initBackToTop();
        initFigures();
        initLightbox();
        initToc();
        initPanels();
        initStages();
        document.documentElement.classList.add('js-ready');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
