/* Teaching a model Hindi: a small potted tree with an English trunk and a Hindi branch grafted on.
   Each stage of the training lets the new branch grow further. */
(function () {
    const { ease, smooth, mix, clamp } = Engrave;
    const STAGES = ['Stock model', 'New vocabulary', 'New embeddings', 'Continued pretraining', 'Fine-tuning', 'Reinforcement learning'];
    const NOTES = [
        'The stock model only learned English. Hindi text costs it 2.35 bits per character, and lower is better.',
        '16,000 Hindi tokens go in. A Hindi word drops from 5.32 tokens to 1.31.',
        'The new tokens get starting values. Hindi reads worse for now, at 3.62 bits per character.',
        'After 68 minutes of mostly Hindi text it is at 1.25 bits per character. English got worse, 0.87 to 1.09, so a leaf fell.',
        'It practises on questions with answers. Now it gets 0.925 of the Hindi reviews right.',
        'A script checks its answers and rewards the good ones. It gets 0.945 of the reviews right.'
    ];
    const SIZE = [.02, .5, .56, .87, .91, .93]; // how far the grafted branch has grown at each stage
    const JOINT = [.98, 3.02, .1], LEAN = -.62;
    // Leaves: letter, where the stalk leaves the branch, angle, size, and for the Hindi ones the stage at which they open.
    const ENGLISH = [
        ['A', 'apple', [-2.62, 4.72, .06], .95, 1.12], ['B', 'ball', [-2.2, 4.5, .12], 2.35, 1.02], ['C', 'cat', [-1.72, 4.22, .1], .1, 1.08],
        ['D', 'dog', [-1.3, 3.82, .16], 2.2, 1], ['E', 'egg', [-.82, 4.98, .04], .28, 1.1], ['F', 'fish', [-.72, 4.42, .1], -.95, .92]    ];
    const HINDI = [
        ['क', 'कमल', 'lotus', [1.62, 2.98, .06], -.35, 1.2, 2.2], ['म', 'मछली', 'fish', [1.36, 2.36, .1], .85, 1.08, 2.25], ['अ', 'अनार', 'pomegranate', [2.05, 1.34, .08], -.98, 1.2, 2.1],
        ['र', 'रथ', 'chariot', [1.5, 1.12, .14], -2.05, 1.02, 2], ['ह', 'हाथी', 'elephant', [-.1, 2.3, .06], .25, 1.12, 2.35], ['स', 'सेब', 'apple', [.02, 1.72, .12], 1.25, .98, 2.2],
        ['न', 'नल', 'tap', [1.2, 1.86, .12], -1.12, 1.02, 3.2], ['भ', 'भालू', 'bear', [.92, 1.42, .12], .62, .86, 3.1]
    ];
    const FRUIT = [[1.06, .98, .16], [.24, 1.53, .16]];

    // A smooth line through a few points.
    const through = (pts) => (t) => {
        const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n, i + 2)]];
        return [0, 1, 2].map((k) => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * u + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * u * u + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * u * u * u));
    };

    // While it grows again, the slider and the caption name the stage on show.
    const shown = (s) => (s.again ? Math.floor(s.grown) : s.goal);

    Engrave.plate('blog-4', {
        title: 'A small tree in a pot. The trunk and the left branch carry leaves with English letters. A second branch is bound onto the trunk and its leaves carry Hindi letters',
        view: { at: [.1, 3.36, 0], dist: 16.2, yaw: .12, pitch: .16, fov: .5, aspect: 1.2, radius: 4.8, centre: [0, 2.9, 0], floor: 6.5, sun: [-.5, .85, .75] },
        still: 0,
        setup(E) {
            const G = E.geo, I = E.M.id();
            const limb = (pts, r0, r1, power, foot) => { const at = through(pts); return G.tube(at, (t) => mix(r0, r1, Math.pow(t, power || 1)) + (foot || 0) * Math.exp(-t * 11), 44, 16); };
            const edge = []; // a leaf: pointed at the tip, round near the stalk
            for (let i = 0; i <= 14; i++) { const t = i / 14; edge.push([Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .85) * .37, .14 + t]); }
            const leaf = edge.concat(edge.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
            return {
                leaf: G.extrude(leaf, { centre: [0, .6] }),
                pot: G.lathe([[0, .1], [.98, .1], [1.06, .16], [1.3, .62], [1.4, .8], [1.58, .82], [1.62, .9], [1.62, 1.04], [1.56, 1.1], [1.42, 1.1], [1.38, .98]], 48, { smooth: false }),
                soil: G.lathe([[1.42, .98], [1.1, 1.06], [.6, 1.16], [0, 1.2]], 40),
                trunk: G.merge([
                    [limb([[0, .55, 0], [0, 1.4, 0], [-.07, 2.15, 0], [-.46, 2.95, 0], [-1.25, 3.72, 0], [-2.05, 4.35, 0], [-2.68, 4.76, 0]], .5, .07, .75, .4), I],
                    [limb([[-.5, 3, 0], [-.68, 3.7, 0], [-.7, 4.4, 0], [-.84, 5.02, 0]], .2, .055), I],
                    [limb([[.04, 1.8, 0], [.3, 2.35, 0], [.68, 2.72, .04], JOINT], .34, .27), I]
                ], 'hull'),
                scion: G.merge([
                    [limb([[-.14, -.2, 0], [.3, .42, 0], [.72, 1.05, 0], [1.2, 1.9, 0], [1.64, 3, 0]], .25, .05, .8), I],
                    [limb([[.5, .72, 0], [1.05, .98, .04], [1.6, 1.12, .06], [2.08, 1.36, .06]], .13, .045), I],
                    [limb([[.62, .92, 0], [.42, 1.34, .03], [.1, 1.68, .05], [-.12, 2.34, .05]], .13, .045), I]
                ], 'hull'),
                fruit: G.lathe([[0, -.5], [.1, -.5], [.2, -.46], [.25, -.33], [.21, -.18], [.1, -.08], [0, -.07]], 24),
                clock: 0, touched: -99, wait: 7, goal: 3, grown: 3, replay: false, again: false, pulse: null, note: ''
            };
        },
        busy(stage) { const s = stage.state; return s.replay || Math.abs(s.grown - s.goal) > .001 || !!s.pulse; },
        draw(g, t, s, stage, dt) {
            s.clock += dt; const c = s.clock;
            // Left alone, the branch now and then grows again from the bare graft.
            if (stage.moving && t - s.touched > 9) { s.wait -= dt; if (s.wait < 0) { s.replay = s.again = true; s.note = ''; s.wait = 15; } }
            const goal = s.replay ? 0 : s.goal, step = dt * (goal < s.grown ? 2.4 : .75);
            s.grown = Math.abs(goal - s.grown) <= step ? goal : s.grown + Math.sign(goal - s.grown) * step;
            if (s.replay && s.grown === 0) s.replay = false; else if (!s.replay && s.grown === s.goal) s.again = false;
            if (s.pulse) { s.pulse.k += dt / .9; if (s.pulse.k >= 1) s.pulse = null; }
            const n = s.grown, i = Math.min(4, Math.floor(n)), size = mix(SIZE[i], SIZE[i + 1], ease(n - i));
            g.ground(30);

            for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; g.at(Math.sin(a) * .86, 0, Math.cos(a) * .86, () => g.cyl(.17, .14, { fill: 'ink' })); }
            g.mesh(s.pot, { hatch: 0, tone: .04 });
            g.mesh(s.soil, { fill: 'ink', tone: .1 });
            g.mesh(s.trunk, { hatch: 1.2, tone: .1 });            g.at(-2.68, 4.76, 0, () => g.ball(.07, { tone: .1 })); g.at(-.84, 5.02, 0, () => g.ball(.055, { tone: .1 }));

            // The cut on the trunk, and the tape that holds the new branch in it
            g.push().move(...JOINT).rz(LEAN);
            g.at(0, -.06, 0, () => g.cyl(.275, .08, { tone: -.2 }));
            const tape = smooth(.05, .8, n);
            if (tape > .01) for (let k = 0; k < 6; k++) g.at(0, -.4 + k * .115, 0, () => { g.rz(k % 2 ? .1 : -.06); g.ring(.31 * mix(.8, 1, tape), .085 * tape, { fill: 'spot' }); });
            g.pop();

            const blade = (id, letter, a, k, dark, seed) => {
                const flick = s.pulse && s.pulse.id === id ? Math.sin(s.pulse.k * Math.PI * 4) * (1 - s.pulse.k) * .3 : 0, over = stage.input.over === id;
                g.rz(a + Math.sin(c * 1.1 + seed) * .03 + flick);
                g.line([[0, -.02, 0], [0, .2 * k, 0]], { width: 2.4 });
                g.push().scale(mix(.45, 1, k) * k + .001, k + .001, 1);
                g.sized(s.leaf, 1, 1, .055, dark ? { fill: 'ink', tone: over ? -.18 : 0, hatch: a } : { tone: over ? -.2 : -.08, hatch: a });
                g.pop();
                if (k > .5) {
                    g.line([[0, .18 * k, .034], [0, .3 * k, .034]], { width: 1.4, color: dark ? 'paper' : 'ink', alpha: .7 });
                    g.line([[0, .92 * k, .034], [0, 1.06 * k, .034]], { width: 1.4, color: dark ? 'paper' : 'ink', alpha: .7 });
                    g.at(0, .6 * k, .042, () => { g.rz(-a * .86); g.text(letter, { size: .45 * k, weight: 750, color: dark ? 'paper' : 'ink', back: dark ? 'ink' : 'paper', alpha: smooth(.5, .9, k) }); if (!stage.opts.passive) g.hit(id, .42); });
                }
            };
            // English leaves. One of them drops while the model reads Hindi.
            ENGLISH.forEach(([letter, , p, a, z], j) => {
                const f = letter === 'D' ? smooth(2.25, 3, n) : 0;
                g.push().move(mix(p[0], -2.15, f) + Math.sin(f * 9) * .25 * (1 - f), mix(p[1], .06, f * f), mix(p[2], .75, f)).ry(f * .3).rx(-1.42 * smooth(.55, 1, f)).scale(z);
                blade('e' + j, letter, mix(a, .5, f), 1, false, j * 1.7); g.pop();
            });
            // The Hindi branch, growing out of the joint
            g.push().move(...JOINT).scale(size);
            if (n > .02) g.mesh(s.scion, { hatch: 1.2, tone: -.08 });
            if (n > .3) for (const p of [[1.64, 3, 0, .05], [2.08, 1.36, .06, .045], [-.12, 2.34, .05, .045]]) g.at(p[0], p[1], p[2], () => g.ball(p[3], { tone: -.08 }));
            HINDI.forEach(([letter, , , p, a, z, open], j) => {
                const k = Math.max(open > 3 ? 0 : .3 * smooth(1.2, 2, n), smooth(open, open + .75, n)); if (k < .01) return;
                g.push().move(...p).scale(z); blade('h' + j, letter, a, k, true, j * 2.1 + 1); g.pop();
            });
            FRUIT.forEach((p, j) => { const k = smooth(4.1 + j * .3, 4.7 + j * .3, n); if (k > .01) g.at(p[0], p[1], p[2], () => { g.rz(Math.sin(c * 1.3 + j) * .05); g.line([[0, .02, -.1], [0, -.1 * k, 0]], { width: 2 }); g.scale(k * 1.15); g.mesh(s.fruit, { fill: 'spot', hatch: 0 }); }); });
            g.pop();
        },
        pick(id, stage) {
            const s = stage.state, j = +id.slice(1); s.touched = stage.t; s.pulse = { id, k: 0 };
            s.note = id[0] === 'h' ? HINDI[j][0] + ' is for ' + HINDI[j][1] + ', ' + HINDI[j][2] + '.' : ENGLISH[j][0] + ' is for ' + ENGLISH[j][1] + '.';
        },
        note(stage) { const s = stage.state; return s.note || (s.touched < 0 ? 'An English model with a Hindi branch grafted on. Slide through the training and watch it grow.' : NOTES[shown(s)]); },
        controls: [
            { type: 'range', label: 'Training stage', min: 0, max: 5, step: 1, value: 3, format: (v) => STAGES[Math.round(v)], now: (stage) => shown(stage.state), set(v, stage) { const s = stage.state; s.goal = clamp(Math.round(v), 0, 5); s.replay = s.again = false; s.note = ''; s.touched = stage.t; } },
            { label: 'Grow it again', run(stage) { const s = stage.state; s.replay = s.again = true; s.note = ''; s.touched = stage.t; } }
        ]
    });
})();
