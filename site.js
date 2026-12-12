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

    /* Apply the saved palette before the first paint. Storage may be blocked. */
    var page = document.documentElement;
    try {
        if (localStorage.getItem('pk-theme') === 'dark') page.dataset.theme = 'dark';
    } catch (err) { /* Use the paper palette. */ }

    function initTheme() {
        var button = $('.theme-toggle');
        var sun = $('.sun');
        if (!button) return;

        function label() {
            var dark = page.dataset.theme === 'dark';
            var action = dark ? 'Switch to light mode' : 'Switch to dark mode';
            button.setAttribute('aria-label', action);
            button.title = action;
            if (sun) {
                sun.setAttribute('aria-label', action);
                sun.title = action;
            }
            $('use', button).setAttribute('href', dark ? '#i-sun' : '#i-moon');
        }

        function swap() {
            page.dataset.theme = page.dataset.theme === 'dark' ? 'light' : 'dark';
            try { localStorage.setItem('pk-theme', page.dataset.theme); }
            catch (err) { /* The change still applies to this page. */ }
            label();
        }

        function switchTheme(event) {
            if (!document.startViewTransition || motionQuery.matches) return swap();
            var rect = event.currentTarget.getBoundingClientRect();
            page.style.setProperty('--origin-x', rect.left + rect.width / 2 + 'px');
            page.style.setProperty('--origin-y', rect.top + rect.height / 2 + 'px');
            document.startViewTransition(swap);
        }
        button.hidden = false;
        label();
        button.addEventListener('click', switchTheme);
        if (sun) {
            sun.disabled = false;
            sun.addEventListener('click', switchTheme);
        }
    }

    function initCity() {
        var city = $('.city');
        if (!city) return;

        var clock = $('[data-local-time]');
        var formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit'
        });
        function tick() {
            var now = new Date();
            clock.dateTime = now.toISOString();
            clock.textContent = formatter.format(now) + ' IST';
            clock.hidden = false;
            setTimeout(tick, 60000 - now.getSeconds() * 1000);
        }
        tick();

        var control = $('.motion-control', city);
        function updateMotion() {
            control.hidden = motionQuery.matches;
            var paused = city.classList.contains('paused');
            var action = paused ? 'Play animation' : 'Pause animation';
            control.setAttribute('aria-label', action);
            control.title = action;
            $('use', control).setAttribute('href', paused ? '#i-play' : '#i-pause');
        }
        control.addEventListener('click', function () {
            city.classList.toggle('paused');
            updateMotion();
        });
        motionQuery.addEventListener('change', updateMotion);
        updateMotion();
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

    /* Animate on arrival without hiding links while the visitor scrolls or tabs. */
    function initEntrances() {
        if (motionQuery.matches || !window.IntersectionObserver || !Element.prototype.animate) return;
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                observer.unobserve(entry.target);
                if (motionQuery.matches) return;
                entry.target.animate([
                    { opacity: .75, transform: 'translateY(16px)' },
                    { opacity: 1, transform: 'none' }
                ], { duration: 520, easing: 'cubic-bezier(.22,.7,.22,1)' });
            });
        });
        $$('.work-grid, .note-row, .split, .timeline-item, .hero-content').forEach(function (el) {
            observer.observe(el);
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
       Project filtering — domain chips + free-text search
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
            boxImg.src = img.currentSrc || img.src;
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
            media.after(trigger);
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

    function boot() {
        initAnalytics();
        injectSprite();
        initNav();
        initTheme();
        initCity();
        initEmail();
        initEntrances();
        initContentControls();
        initYear();
        initFilter();
        initProgress();
        initBackToTop();
        initLightbox();
        initToc();
        document.documentElement.classList.add('js-ready');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
