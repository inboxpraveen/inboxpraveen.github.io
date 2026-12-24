/* CleanFrame: a recipe is a bar that rides over the table. Behind it every cell has one spelling and one type.
   A row that fails validation is held in a tray. A file whose columns have changed stops the bar. */
(function () {
    const { mix, ease, smooth } = Engrave;
    const COLS = [['signup_date', 2.15], ['amount_inr', 1.85], ['city', 1.95]], ROW = .82, GAP = .09;
    const X = COLS.map((c, i) => COLS.slice(0, i).reduce((a, b) => a + b[1] + GAP, 0) + c[1] / 2), WIDE = X[2] + COLS[2][1] / 2;
    const JAN = [
        ['31/01/2024', '₹1,20,000', 'Bangalore', '2024-01-31', '120000.0', 'Bengaluru'],
        ['2024-02-03', '4500', 'BLR', '2024-02-03', '4500.0', 'Bengaluru'],
        ['1 Jan 2024', '₹1200', 'bengaluru', '2024-01-01', '1200.0', 'Bengaluru'],
        ['12/02/2024', '-450', 'Mumbai', '2024-02-12', '-450.0', 'Mumbai', true],
        ['2024-01-19', '₹88,000', 'MUMBAI', '2024-01-19', '88000.0', 'Mumbai']
    ];
    const FEB = [
        ['3 Feb 2024', '₹9,500', 'BLR', '2024-02-03', '9500.0', 'Bengaluru'],
        ['17/02/2024', '61000', 'mumbai', '2024-02-17', '61000.0', 'Mumbai'],
        ['2024-02-21', '₹2,40,000', 'Bangalore', '2024-02-21', '240000.0', 'Bengaluru'],
        ['24/02/2024', '₹700', 'bengaluru', '2024-02-24', '700.0', 'Bengaluru'],
        ['28 Feb 2024', '-12', 'MUMBAI', '2024-02-28', '-12.0', 'Mumbai', true]
    ];
    const LONG = 5.2;
    function start(s, file, drift) {
        const r = Engrave.random(file * 17 + 5), rows = file % 2 ? FEB : JAN;
        s.rows = rows.map((v) => ({ v, off: [0, 1, 2].map(() => [(r() - .5) * .16, (r() - .5) * .16, (r() - .5) * .16, r() * .1]) }));
        s.file = file; s.drift = drift; s.at = 0; s.rest = 0; s.arrive = 0;
    }
    Engrave.plate('project-14', {
        title: 'A table of untidy cells. A bar sweeps across it and leaves every date, amount and city in one consistent form, holding one bad row back',
        view: { at: [1.05, .1, .1], dist: 17.6, yaw: -.3, pitch: .8, fov: .5, aspect: 1.2, radius: 5.8, floor: 7.4, sun: [-.65, .8, .35], centre: [0, .3, 0] },
        still: 0,
        setup() { const s = { runs: 0, held: 0, touched: false }; start(s, 0, false); s.at = .52; s.arrive = 1; return s; },
        busy(stage) { const s = stage.state; return s.arrive < 1 || (s.at < 1 && !s.stuck); },
        draw(g, t, s, stage, dt) {
            const n = s.rows.length, deep = n * (ROW + GAP);
            s.arrive = Math.min(1, s.arrive + dt * 1.1);
            s.stuck = s.drift && s.at > .1;
            if (s.arrive >= 1 && !s.stuck) s.at = Math.min(1, s.at + dt / LONG);
            if (s.at >= 1 || s.stuck) { s.rest += dt; if (stage.moving && s.rest > (s.stuck ? 7 : 3.6)) start(s, s.file + 1, false); }
            g.ground(26); g.move(-WIDE / 2, 0, 0);
            const front = -deep / 2 - .95, back = deep / 2 + .75, bar = mix(front, back, smooth(0, 1, s.at));
            // Table and headings
            g.at(WIDE / 2, -.16, 0, () => g.box(WIDE + .7, .14, deep + 2.2, { tone: .02, bare: true }));
            COLS.forEach((c, i) => { const odd = s.drift && i === 1; g.at(X[i], 0, front + .22, () => { g.push().rx(-Math.PI / 2); g.text(odd ? 'Amt (INR)' : c[0], { size: .27, weight: 800, color: odd ? 'spot' : 'ink' }); g.pop(); }); });
            s.rows.forEach((row, i) => {
                const z = (i - (n - 1) / 2) * (ROW + GAP), bad = row.v[6], drop = (1 - ease(s.arrive * 1.6 - i * .12)) * 5;
                const done = smooth(z - .1, z + .35, bar), hold = bad ? ease((bar - z - .7) / 1.5) : 0;
                COLS.forEach((c, j) => {
                    const o = row.off[j], k = 1 - done, changed = row.v[j] !== row.v[j + 3], flat = .34;
                    g.push().move(X[j] + o[0] * k + hold * (WIDE + 1.05 - X[j] + (j - 1) * .1), drop + o[3] * k + Math.sin(hold * Math.PI) * 1 + hold * (j * .36 - .12), mix(z + o[1] * k, 1.35, hold)).ry(o[2] * 1.5 * k + hold * (.1 + j * .06));
                    g.box(mix(c[1], 1.95, hold), flat, ROW, { fill: done > .5 && changed && !bad ? 'spot' : 'paper', tone: bad && done > .5 ? .35 : 0, bare: !(done > .5 && changed && !bad) });
                    g.move(0, flat + .012, 0).rx(-Math.PI / 2);
                    g.text(done > .5 ? row.v[j + 3] : row.v[j], { size: .31, weight: done > .5 ? 700 : 500, color: done > .5 && changed && !bad ? 'deep' : 'ink' }); g.pop();
                });
            });
            // Quarantine tray
            g.at(WIDE + 1.55, -.16, 1.35, () => { g.box(2.35, .1, 1.35, { tone: .12 }); for (const [x, z, w, d] of [[0, .65, 2.35, .07], [0, -.65, 2.35, .07], [1.15, 0, .07, 1.35], [-1.15, 0, .07, 1.35]]) g.at(x, 0, z, () => g.box(w, .36, d, {})); g.at(0, .1, .86, () => { g.rx(-Math.PI / 2); g.text('quarantine', { size: .25, weight: 700 }); }); });
            // The recipe bar
            g.at(WIDE / 2, 0, bar, () => {
                for (const k of [-1, 1]) g.at(k * (WIDE / 2 + .2), -.02, 0, () => { g.box(.16, 1.1, .3, {}); g.at(0, .13, 0, () => { g.rz(Math.PI / 2); g.ry(bar * 3); g.cyl(.17, .26, { mid: true, fill: 'ink' }); }); });
                g.at(0, .82, 0, () => { g.box(WIDE + .72, .46, .42, { fill: 'ink' }); g.at(0, .23, .215, () => g.text('customer.recipe.yaml', { size: .27, weight: 700, mono: true, color: 'paper' })); });
                g.at(0, .62, 0, () => g.box(WIDE, .2, .07, { hatch: Math.PI / 2, tone: .3 }));
                if (s.stuck) { const w = Math.sin(t * 9) * .06 * Math.max(0, 1 - s.rest); g.at(WIDE / 2 - .3, 1.28, 0, () => { g.rz(w); g.cyl(.04, 1.05, {}); g.at(.42, .8, 0, () => { g.box(.86, .5, .04, { fill: 'spot', mid: true }); g.at(0, 0, .03, () => g.text('drift', { size: .27, weight: 800, color: 'deep' })); }); }); }
            });
        },
        note(stage) {
            const s = stage.state;
            if (s.stuck) return 'Column "Amt (INR)" is new, an 82% match to "amount_inr". The run stops here for someone to look at.';
            if (s.at >= 1) return 'Three spellings of Bengaluru are now one. The row with a negative amount is held back with its reason.';
            return s.file ? 'A new month, the same recipe, and no AI calls.' : 'The bar is a saved recipe. It rewrites each cell it passes.';
        },
        controls: [
            { label: 'Next month’s file', run(stage) { const s = stage.state; start(s, s.file + 1, false); } },
            { label: 'Rename a column', run(stage) { const s = stage.state; start(s, s.file + 1, true); } }
        ]
    });
})();
