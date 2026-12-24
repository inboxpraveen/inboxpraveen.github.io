/* contextsearch: an oak card catalogue. A search pulls one drawer and the best cards rise.
   A left tab means the words matched, a right tab means the meaning matched. The card with both tabs rises highest. */
(function () {
    const { ease, smooth, mix } = Engrave;
    const COL = 2.6, ROW = 1.18, FOOT = .62, DEEP = 2.5, OUT = 3.1, CARD = 2.24, TALL = 1.34, LONG = 2.8;
    const LETTERS = ['A to E', '', 'F to K', 'L to P', 'Q to S', 'T to Z'];
    // The files and passages are made up.
    const SEARCH = [
        { ask: 'refund late delivery', best: { name: 'refund-policy.md', page: 1, text: 'If an order is late' }, words: 'delivery-times.md', sense: 'money-back.md' },
        { ask: 'reset my password', best: { name: 'reset-guide.pdf', page: 2, text: 'To reset a password' }, words: 'password-rules.md', sense: 'locked-out.docx' },
        { ask: 'printer error E204', best: { name: 'printer.pdf', page: 12, text: 'E204: out of paper' }, words: 'E204-tickets.txt', sense: 'empty-tray.md' }
    ];
    // Which card in the drawer does what: [slot from the front, kind, how far it rises]
    const RISE = [[2, 'words', .4], [5, 'sense', .72], [10, 'best', 1.44]];
    const WHY = {
        words: (q) => 'This card has the words you typed, so keyword search picked it. Semantic search did not.',
        sense: (q) => 'This card means something close to "' + q.ask + '", so semantic search picked it. Keyword search did not.',
        best: (q) => 'Keyword search and semantic search both picked this card. A card on both lists rises to the top.'
    };

    function search(stage, i) {
        const s = stage.state;
        s.next = i; s.run = .0001; s.note = 'Searching for "' + SEARCH[i].ask + '". Click a raised card to see why it came up.';
    }

    Engrave.plate('project-1', {
        title: 'A wooden library card cabinet with one long drawer pulled out. A few cards stand above the rest, and the highest one was picked by its words and by its meaning',
        view: { at: [.22, 2.95, .6], dist: 15.4, yaw: -.5, pitch: .33, fov: .5, aspect: 1.2, radius: 5.6, centre: [0, 1.9, .4], floor: 8, sun: [-.75, .8, .6] },
        still: 0,
        setup(E) {
            const G = E.geo;
            return {
                pull: G.lathe([[.05, 0], [.05, .09], [.075, .13], [.13, .17], [.145, .22], [.11, .27], [0, .29]], 20),
                foot: G.lathe([[.13, 0], [.2, .05], [.22, .16], [.15, .24], [.2, .3], [.24, .34]], 24),
                clock: 0, touched: -99, wait: 3.5, query: 0, next: 0, run: 0, note: '', lift: {}
            };
        },
        busy(stage) { const s = stage.state; return s.run > 0 || Object.keys(s.lift).some((k) => s.lift[k] > 0); },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            if (stage.moving && !s.run && t - s.touched > 9) { s.wait -= dt; if (s.wait < 0) { search(stage, (s.query + 1) % 3); s.wait = 5.5; } }
            if (s.run) s.run += dt / LONG;
            const p = Math.min(1, s.run);
            if (s.run && p > .36) s.query = s.next;
            if (s.run >= 1) s.run = 0;
            const q = SEARCH[s.query], up = s.run ? 1 - smooth(0, .16, p) + smooth(.72, 1, p) : 1;
            const slide = OUT * (s.run ? 1 - .62 * (smooth(.1, .34, p) - smooth(.4, .64, p)) : 1);
            g.ground(30);

            // Cabinet
            const W = COL * 2 + .3, H = ROW * 3 + .22;
            for (const x of [-1, 1]) for (const z of [-DEEP + .4, -.3]) g.at(x * (W / 2 - .35), 0, z, () => g.mesh(s.foot, {}));
            g.at(0, .34, -DEEP / 2, () => g.box(W + .22, .28, DEEP + .2, { hatch: 0 }));
            g.at(0, FOOT, -DEEP / 2 - .03, () => g.box(W, H, DEEP - .06, { hatch: 0 }));
            g.at(0, FOOT + H, -DEEP / 2, () => { g.box(W + .16, .09, DEEP + .14, {}); g.at(0, .09, 0, () => g.box(W + .34, .13, DEEP + .32, { hatch: 0 })); });

            // Drawer fronts, each with a brass label holder and a pull
            const front = (label) => {
                g.box(COL - .14, ROW - .14, .12, { hatch: 0, tone: -.05 });
                g.at(0, .66, .13, () => { g.box(1.52, .46, .05, { mid: true, fill: 'ink' }); g.at(0, 0, .03, () => g.box(1.4, .34, .02, { mid: true, tone: -.2, bare: true })); g.at(0, -.005, .052, () => g.text(label, { size: label.length > 6 ? .2 : .24, weight: 700 })); });
                g.at(0, .2, .05, () => { g.rx(Math.PI / 2); g.mesh(s.pull, { fill: 'ink', tone: -.2 }); });
            };
            const at = (i) => [((i % 2) - .5) * COL, FOOT + .18 + (2 - Math.floor(i / 2)) * ROW];
            LETTERS.forEach((l, i) => { const [x, y] = at(i); if (l) g.at(x, y, -.04, () => front(l)); });

            // The open drawer
            const [dx, dy] = at(1), wide = COL - .24;
            g.at(dx, dy - .02, -.03, () => g.box(COL - .1, ROW - .1, .02, { fill: 'ink', tone: .2 }));
            g.push().move(dx, dy, slide);
            const body = slide + .1;
            g.at(0, .05, -body / 2, () => g.box(wide, .05, body, {}));
            for (const k of [-1, 1]) g.at(k * wide / 2, .05, -body / 2, () => g.box(.07, .62, body, { hatch: 0 }));
            front('Best matches');
            // Cards. A wave runs through them while the drawer comes out.
            for (let i = 14; i >= 0; i--) {
                const z = -.24 - i * .2; if (z < -slide + .04) continue;
                const r = RISE.find((c) => c[0] === i), kind = r && r[1], best = kind === 'best';
                const wave = s.run ? Math.exp(-Math.pow((p - .5) * 24 - i * .55, 2) * .35) : 0;
                const id = 'c' + i, over = r && stage.input.over === id && !s.run;
                if (s.lift[id]) s.lift[id] = Math.max(0, s.lift[id] - dt / .7);
                const y = .1 - .13 + (r ? r[2] * up : Math.sin(i * 7.3) * .018) + (over ? .05 : 0) + Math.sin((s.lift[id] || 0) * Math.PI) * .12;
                g.push().move(Math.sin(i * 5.1) * .012, y, z).rx(-.1 + wave * .32);
                const mat = best ? { fill: 'spot' } : { tone: -.16, bare: true }, col = best ? 'deep' : 'ink';
                // A raised card is long enough to stay in the drawer.
                const tail = r ? Math.min(.8, r[2] * up) : 0;
                g.at(0, -tail, 0, () => g.box(CARD, TALL - .32 + tail, .03, mat));
                const tab = (side, word) => g.at(side * (CARD / 4 - .01), TALL - .325, 0, () => { g.box(CARD / 2 - .06, .22, .03, mat); g.at(0, .1, .028, () => g.text(word, { size: .19, weight: 750, color: col, back: best ? 'spot' : 'paper' })); });
                if (kind === 'words' || best) tab(-1, 'words');
                if (kind === 'sense' || best) tab(1, 'meaning');
                if (r && up > .05) {
                    const line = (str, row, o) => g.at(-CARD / 2 + .1, TALL - .44 - row, .028, () => g.text(str, { size: .185, align: 'left', weight: 550, color: col, back: best ? 'spot' : 'paper', ...o }));
                    if (best) {
                        line(q.best.name, .02, { weight: 800, size: .21 });
                        line('page ' + q.best.page, .26, { size: .19 });
                        line(q.best.text, .48, { size: .19 });
                    } else line(q[kind], 0, { weight: 700, size: .2 });
                    if (!stage.opts.passive) for (const k of [-.5, 0, .5]) g.at(k, TALL - (best ? .5 : .28), .03, () => g.hit(id, best ? .4 : .2));
                }
                g.pop();
            }
            g.pop();

            // The question stands on top of the cabinet
            g.push().move(-1.32, FOOT + H + .22, -.8).ry(-.12);
            g.box(2.6, .12, .5, { hatch: 0 });
            g.at(0, .1, 0, () => { g.rx(-.12); g.box(2.86, .92, .05, { tone: -.12, bare: true }); g.at(-1.26, .68, .04, () => g.text('Search', { size: .2, align: 'left', weight: 550 })); g.at(-1.26, .34, .04, () => g.text(q.ask, { size: .26, align: 'left', weight: 800 })); });
            g.pop();
        },
        pick(id, stage) {
            const s = stage.state, r = RISE.find((c) => 'c' + c[0] === id); s.touched = stage.t;
            if (!r || s.run) return;
            s.lift[id] = 1; s.note = WHY[r[1]](SEARCH[s.query]);
        },
        note(stage) { const s = stage.state; return s.touched >= 0 && s.note ? s.note : 'Some cards rise for their words, some for their meaning. The card with both tabs rises highest. Click one to see why.'; },
        controls: [
            { type: 'choice', label: 'Search for', options: ['Late delivery', 'Password', 'Error code'], value: 0, now: (stage) => stage.state.next || 0, set(i, stage) { const s = stage.state; s.touched = stage.t; if (i !== s.next || !s.run) search(stage, i); } }
        ]
    });
})();
