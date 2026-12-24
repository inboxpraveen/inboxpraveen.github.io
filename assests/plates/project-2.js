/* Docuvera360: a laboratory balance that weighs an answer against its source.
   A join counted the same value 32 times. The guard takes the repeats off until the beam is level. */
(function () {
    const { ease, smooth, mix } = Engrave;
    const PIVOT = 5.35, ARM = 2.4, HANG = 3.1, COINS = 32, THICK = .066, COIN = .49, TOP = 1.2, FRONT = 1.15;
    const DRAWER = -1.74, OUT = 1.3, PLATE = 1.78;
    const lean = (n) => .29 * Math.tanh((n - 1) / 8);
    const calm = (s) => Math.abs(s.v) < .004 && Math.abs(s.a - lean(s.n)) < .002;

    function check(s) {
        if (s.mode !== 'wrong') return;
        s.mode = 'check'; s.gap = .5;
        s.note = 'The guard counts the rows a second way and takes every repeat off the pan.';
    }
    function ask(s) {
        if (s.mode === 'check' || s.mode === 'fill') return;
        s.mode = 'fill'; s.gap = .5; s.note = 'The query joins suppliers to their orders, so the same credit limit is counted again and again.';
    }

    Engrave.plate('project-2', {
        title: 'A brass laboratory balance. A stack of 32 coins from the query pulls the left pan down against the single coin from the source',
        view: { at: [0, 3.08, 0], dist: 16.5, yaw: -.24, pitch: .2, fov: .5, aspect: 1.2, radius: 5, centre: [0, 2.9, 0], floor: 7, sun: [-.5, .8, .75] },
        still: 0,
        setup(E) {
            const G = E.geo, M = E.M;
            // A third value marks a sharp shoulder on the turned part.
            const turn = (p, seg) => G.lathe(p.flatMap((q) => q[2] ? [q.slice(0, 2), q.slice(0, 2)] : [q]), seg || 40, { turns: 8 });
            const put = (x, y, z, sx, sy, sz) => { const m = M.id(); m[0] = sx || 1; m[5] = sy || sx || 1; m[10] = sz || sx || 1; m[12] = x; m[13] = y; m[14] = z; return m; };
            const bar = (a, b, r) => [G.tube((t) => E.V.mix(a, b, t), r, 1, 10), M.id()];
            const gear = (n, r, d) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i % 2 ? r : r - d; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return G.extrude(p); };
            const beam = [], hi = .46, lo = -.3;
            for (const k of [-1, 1]) {
                beam.push(bar([k * ARM, 0, 0], [0, hi, 0], .065), bar([k * ARM, 0, 0], [0, lo, 0], .065));
                for (const u of [.28, .55, .78]) beam.push(bar([k * ARM * u, hi * (1 - u), 0], [k * ARM * u, lo * (1 - u), 0], .04));
            }
            beam.push(bar([0, hi, 0], [0, lo, 0], .08), [G.sphere(16), put(0, hi, 0, .1)], [G.sphere(16), put(0, lo, 0, .1)]);
            // The bow is wide enough for the stack to stand inside it.
            const half = .84, side = 2.05, bow = G.tube((t) => {
                const L = side + 1.4, d = t * 2 * L, u = d > L ? 2 * L - d : d, k = d > L ? 1 : -1;
                if (u < side) return [k * half, u, 0];
                const a = (u - side) / 1.4 * Math.PI / 2; return [k * half * Math.cos(a), side + .68 * Math.sin(a), 0];
            }, .04, 72, 10);
            return {
                clock: 0, touched: -99, wait: 2.4, mode: 'wrong', n: COINS, a: lean(COINS), v: 0, gap: 0, fly: [], bin: 0, open: 0, flip: 0, flag: 0, note: '',
                beam: G.merge(beam, 'hull'), bow,
                column: turn([[.74, 0, 1], [.74, .1, 1], [.66, .16, 1], [.6, .16, 1], [.44, .24], [.3, .4], [.26, .56], [.34, .62, 1], [.34, .72, 1], [.24, .78], [.21, .95], [.17, 2.2], [.15, 3.1], [.15, 3.16, 1], [.25, 3.2, 1], [.25, 3.28, 1], [.18, 3.32], [.2, 3.44], [.34, 3.56], [.36, 3.62, 1], [.36, 3.7, 1], [0, 3.7]]),
                pan: turn([[0, 0], [.5, .015], [.74, .06], [.86, .16], [.92, .17], [.93, .2], [.9, .215], [.84, .2], [.72, .11], [.5, .07, 1], [0, .07]], 48),
                foot: turn([[.2, 0], [.27, .04], [.27, .1, 1], [.12, .1, 1], [.12, .2]], 24),
                knurl: gear(26, 1, .09), knob: turn([[.07, 0], [.05, .06], [.06, .1], [.13, .15], [.14, .21], [.1, .26], [0, .28]], 24),
                coin: turn([[0, 0], [COIN - .02, 0, 1], [COIN, .012, 1], [COIN, THICK - .012, 1], [COIN - .02, THICK, 1], [COIN - .1, THICK, 1], [COIN - .11, THICK - .01, 1], [0, THICK - .01]], 36)
            };
        },
        busy(stage) { const s = stage.state; return s.mode === 'check' || s.mode === 'fill' || s.fly.length > 0 || s.mode === 'right' && s.flag < 1 || !calm(s); },
        draw(g, t, s, stage, dt) {
            s.clock += dt; s.gap -= dt;
            if (stage.moving && t - s.touched > 9 && (s.mode === 'wrong' || s.mode === 'right')) { s.wait -= dt; if (s.wait < 0) { if (s.mode === 'wrong') check(s); else ask(s); s.wait = 5; } }
            const to = (k, goal, rate) => s[k] + Math.sign(goal - s[k]) * Math.min(Math.abs(goal - s[k]), dt * rate);
            s.open = to('open', s.mode === 'check' || s.mode === 'right' ? 1 : 0, 1.8);
            s.flip = to('flip', s.mode === 'right' ? 1 : 0, 1.5);
            s.flag = to('flag', s.mode === 'right' && s.flip === 1 ? 1 : 0, 1.7);
            // Coins leave from the top of the stack, or arrive on it.
            if (s.gap < 0 && dt && s.mode === 'check' && s.n > 1) { s.n--; s.fly.push({ i: s.n, k: 0 }); s.gap = .085; }
            if (s.gap < 0 && dt && s.mode === 'fill' && s.open === 0 && s.n + s.fly.length < COINS) { s.bin = 0; s.fly.push({ i: s.n + s.fly.length, k: 0, back: true }); s.gap = .07; }
            s.fly.forEach((f) => { f.k += dt / (f.back ? .5 : .75); if (f.k >= 1) { if (f.back) s.n++; else s.bin++; } });
            s.fly = s.fly.filter((f) => f.k < 1);
            if (s.mode === 'check' && s.n === 1 && !s.fly.length && calm(s)) { s.mode = 'right'; s.wait = 5; s.note = 'One coin on each side. 2,403,208 agrees with the source, so that is the figure that gets published.'; }
            if (s.mode === 'fill' && s.n === COINS && calm(s)) { s.mode = 'wrong'; s.wait = 3; s.note = 'The total reads 76,144,777, about 32 times too much. Nothing goes out until the count is checked.'; }
            s.v += ((lean(s.n) - s.a) * 11 - s.v * 2.6) * dt; s.a += s.v * dt;
            const tilt = s.a, end = (k) => [k * ARM * Math.cos(tilt), PIVOT + k * ARM * Math.sin(tilt)];

            g.ground(30);
            // Case with a drawer, on levelling feet
            for (const x of [-3.2, 3.2]) for (const z of [-.85, .85]) g.at(x, 0, z, () => g.mesh(s.foot, { fill: 'ink' }));
            g.at(0, .18, 0, () => { g.box(7.2, .12, 2.5, { hatch: 0 }); g.at(0, .12, 0, () => g.box(7, .78, 2.3, { hatch: 0 })); g.at(0, .9, 0, () => g.box(7.2, .12, 2.5, { hatch: 0 })); });
            const z = FRONT + s.open * OUT;
            g.at(DRAWER, .36, 0, () => {
                g.at(0, 0, FRONT + .003, () => g.box(3.36, .66, .012, { fill: 'ink' }));
                if (s.open > .02) {
                    g.at(0, .02, z - (z - FRONT) / 2, () => { g.box(3.1, .05, z - FRONT, {}); for (const k of [-1, 1]) g.at(k * 1.57, 0, 0, () => g.box(.07, .52, z - FRONT, { hatch: Math.PI / 2 })); });
                }
                g.at(0, 0, z + .05, () => { g.box(3.3, .62, .1, { hatch: 0 }); for (const k of [-.85, .85]) g.at(k, .31, .05, () => { g.rx(Math.PI / 2); g.mesh(s.knob, { fill: 'ink' }); }); });
                for (let i = 0; i < s.bin; i++) { const p = binAt(i); g.at(p[0] - DRAWER, .07 + (p[1] - .43) * mix(.72, 1, s.open), p[2] - (1 - s.open) * OUT, () => g.mesh(s.coin, { fill: 'spot' })); }
            });
            // The figure, on a card that turns over once it has been checked
            g.at(PLATE, .69, FRONT, () => {
                g.box(3.16, .7, .02, { mid: true, fill: 'ink' });
                for (const k of [-1, 1]) g.at(k * 1.62, 0, .06, () => g.ball(.07, {}));
                const q = ease(s.flip);
                g.move(0, 0, .06 + Math.sin(q * Math.PI) * .36).rx(q * Math.PI);
                g.box(3.06, .62, .05, { mid: true });
                if (q > .5) g.rx(Math.PI);
                ['Credit', 'limits'].forEach((w, i) => g.at(-1.42, .11 - i * .22, .04, () => g.text(w, { size: .21, align: 'left', weight: 550 })));
                g.at(1.4, -.015, .04, () => g.text(q > .5 ? '2,403,208' : '76,144,777', { size: .39, align: 'right', weight: 750 }));
            });

            // Column, with a fork that carries the beam
            g.at(0, TOP, 0, () => g.mesh(s.column, { hatch: 0 }));
            for (const k of [-1, 1]) g.at(0, 4.88, k * .2, () => g.box(.3, 1.12, .07, { hatch: Math.PI / 2 }));
            g.at(0, 6, 0, () => { g.box(.42, .09, .56, {}); g.at(0, .09, 0, () => { g.cyl(.1, .06, {}); g.at(0, .16, 0, () => g.ball(.12, {})); }); });
            g.at(0, PIVOT, .24, () => { g.rx(Math.PI / 2); g.cyl(.17, .08, { fill: 'ink' }); g.at(0, .08, 0, () => g.cyl(.08, .07, {})); });
            // Scale behind the needle
            g.at(0, TOP + .95, .24, () => { g.box(2.3, .5, .05, { hatch: 0 }); });
            const reach = PIVOT - TOP - 1.17, tick = (a, r0, r1, w) => g.line([r0, r1].map((r) => [Math.sin(a) * r, PIVOT - Math.cos(a) * r, .275]), { width: w });
            for (let i = -8; i <= 8; i++) tick(i * .042, reach - .1, reach + (i % 4 ? .02 : .12), i ? 1.4 : 2.6);

            // Beam, needle and the two nuts that trim it
            g.push().move(0, PIVOT, 0).rz(tilt);
            g.mesh(s.beam, { hatch: 0 });
            for (const k of [-1, 1]) g.at(k * ARM, 0, 0, () => { g.ball(.12, { fill: 'ink' }); g.at(k * .2, 0, 0, () => { g.box(.3, .06, .06, { mid: true }); g.push().move(k * .1, 0, 0).ry(Math.PI / 2).scale(.13, .13, .12).mesh(s.knurl, {}).pop(); }); });
            g.at(0, -reach / 2, .3, () => g.box(.045, reach, .02, { mid: true, fill: 'ink' }));
            g.at(0, 0, .3, () => { g.rx(Math.PI / 2); g.cyl(.1, .06, { mid: true, fill: 'ink' }); });
            g.pop();

            // Pans hang straight down whatever the beam does.
            for (const k of [-1, 1]) {
                const [x, y] = end(k);
                g.push().move(x, y - HANG, 0);
                g.at(0, 0, 0, () => g.mesh(s.pan, { hatch: 0 }));
                g.at(0, .17, 0, () => g.mesh(s.bow, { hatch: 0 }));
                g.at(0, 3, 0, () => { g.rx(Math.PI / 2); g.ring(.11, .03, { fill: 'ink' }); });
                g.at(0, 0, .95, () => { g.box(1.44, .42, .05, { mid: true, tone: -.1 }); for (const e of [-.62, .62]) g.at(e, .15, .03, () => g.ball(.03, { fill: 'ink' })); g.at(0, 0, .04, () => g.text(k < 0 ? 'Query' : 'Source', { size: .34, weight: 750 })); });
                const n = k < 0 ? s.n : 1;
                for (let i = 0; i < n; i++) g.at(Math.sin(i * 2.4) * .018, .07 + i * THICK, Math.cos(i * 1.7) * .018, () => g.mesh(s.coin, { fill: i ? 'spot' : 'ink' }));
                if (k < 0 && !stage.opts.passive) for (let i = 0; i < 4; i++) g.at(0, .3 + i * n * THICK / 4, .3, () => g.hit('stack', .6));
                g.pop();
            }
            const [px, py] = end(-1), pile = (i) => [px, py - HANG + .07 + i * THICK, 0];
            s.fly.forEach((f) => {
                const q = ease(f.k), a = pile(f.i), b = f.back ? [px - .4, a[1] + .9, 2.6] : binAt(f.i - 1, true), from = f.back ? b : a, goal = f.back ? a : b;
                g.push().move(mix(from[0], goal[0], q), mix(from[1], goal[1], f.back ? q : q * q) + (f.back ? 0 : Math.sin(q * Math.PI) * .35), mix(from[2], goal[2], f.back ? q : Math.sqrt(q)));
                g.rx(f.back ? 0 : Math.sin(q * Math.PI) * .5).scale(f.back ? smooth(0, .3, f.k) + .001 : 1); g.mesh(s.coin, { fill: f.i ? 'spot' : 'ink' }); g.pop();
            });

            // A flag goes up when the figure has been checked.
            g.at(0, 6.25, 0, () => { g.cyl(.03, .64, { fill: 'ink' }); if (s.flag > .01) { const q = ease(s.flag); g.at(.03, .39, 0, () => { g.push().scale(q, 1, 1).move(.72, 0, 0).box(1.44, .46, .04, { mid: true, fill: 'spot' }).pop(); if (q > .9) g.at(.72, 0, .035, () => g.text('Checked', { size: .3, weight: 750, color: 'paper', back: 'spot' })); }); } });
        },
        pick(id, stage) { const s = stage.state; s.touched = stage.t; s.wait = 1; if (id === 'stack') check(s); },
        note(stage) { const s = stage.state; return s.note && s.touched >= 0 ? s.note : 'The query counted the same credit limits about 32 times, and the pan drops. Check the count to take the repeats off.'; },
        controls: [
            { label: 'Check the count', run(stage) { const s = stage.state; s.touched = stage.t; s.wait = 1; if (s.mode === 'right') s.note = 'This figure has already been checked. Ask again to see the wrong one come in.'; check(s); } },
            { label: 'Ask again', run(stage) { const s = stage.state; s.touched = stage.t; s.wait = 1; if (s.mode === 'wrong') s.note = 'The answer is still waiting on the pan. Check the count first.'; ask(s); } }
        ]
    });

    // Repeats land in three piles in the open drawer.
    function binAt(i) { const c = i % 3, r = Math.floor(i / 3); return [DRAWER + (c - 1) * 1.01 + Math.sin(i * 2.1) * .03, .43 + r * THICK, FRONT + .66 + Math.cos(i * 3.3) * .04]; }
})();
