/* Which model should we use: a marble run. The marbles are candidate models.
   Five gates, one for each early decision, let some of them drop. The few that are left roll into the bowl at step 6. */
(function () {
    const { ease, smooth, mix, clamp, TAU } = Engrave;
    const TURN = TAU * 2 + 2.5, HELIX = .88, HIGH = 6.05, LOW = 2.1, BALL = .175, TIME = 9.5, GAP = 1.25;
    const GATES = [
        { name: '1 Contract', a: -TAU * 2 - .8, ask: 'Step 1 asks what goes in, what comes out and what each kind of mistake costs.' },
        { name: '2 Shape', a: -TAU * 2 + .8, ask: 'Step 2 asks what kind of task it is, such as finding, comparing or writing.' },
        { name: '3 Constraints', a: -TAU - .8, ask: 'Step 3 lists latency, volume, languages, licence and where it runs. This removes the most candidates.' },
        { name: '4 Family', a: -TAU + .8, ask: 'Step 4 picks the family. An encoder reads, a decoder writes, and some models do both.' },
        { name: '5 Eval', a: -.8, ask: 'Step 5 builds a test from real inputs, before anyone looks at a model.' }
    ];
    GATES.forEach((q) => { q.side = Math.sin(q.a) < 0 ? -1 : 1; q.u = (q.a + TURN) / TURN * HELIX; });
    // Where each marble leaves the track. -1 rolls all the way to the bowl.
    const CASES = [
        { exits: [-1, -1, 2, -1, 3, 3, 2, 2, 1, 2, 1], end: 'Three encoders are left for support tickets: mmBERT-base, XLM-R base and MuRIL. Now it is time to compare them.' },
        { exits: [-1, 2, 3, -1, 0, 2, 2, -1, 2, 4, 2], end: 'The documents cannot leave the building, so outside APIs went at gate 3. Three are left: one to search, one to rerank and one to write.' }
    ];

    // The middle of the track at u in 0..1: a widening spiral, then a straight run to the bowl.
    function track(u) {
        const y = mix(HIGH, LOW, u);
        if (u <= HELIX) { const k = u / HELIX, a = -TURN + k * TURN, r = mix(.98, 1.95, k); return [Math.sin(a) * r, y, Math.cos(a) * r]; }
        return [(u - HELIX) / (1 - HELIX) * 2.45, y, 1.95];
    }
    const slot = (i) => { const a = i * 2.4, r = .1 + Math.sqrt(i) * .2; return [Math.sin(a) * r, 7.14 + r * .24, Math.cos(a) * r]; };
    // Resting places in the dish and in the bowl, worked out once for each case
    CASES.forEach((c) => {
        const n = { '-1': 0, 1: 0 }; let b = 0;
        c.rest = c.exits.map((e) => {
            if (e < 0) { const a = b++ * 2.09 + .6; return [3.3 + Math.sin(a) * .23, 1.42, 1.95 + Math.cos(a) * .23]; }
            const side = GATES[e].side, a = side * ((side > 0 ? .88 : .62) + n[side]++ * .19); return [Math.sin(a) * 2.42, .5, Math.cos(a) * 2.42];
        });
    });
    function place(c, i, T) {
        const e = c.exits[i], u = (T - i * GAP) / TIME, stop = e < 0 ? 1 : GATES[e].u;
        if (u < 0) { const k = smooth(-.07, 0, u), p = slot(i), q = track(0); return [mix(p[0], q[0], k), mix(p[1], q[1] + .06, k * k), mix(p[2], q[2], k)]; }
        const p = track(Math.min(u, stop)); p[1] += .06; if (u <= stop) return p;
        const fall = Math.min(1, (u - stop) * TIME / .75), r = c.rest[i], hop = fall >= 1 ? Math.max(0, 1 - (u - stop) * TIME / .75 + 1) : 0;
        return [mix(p[0], r[0], fall), mix(p[1], r[1], fall * fall) + Math.sin(fall * Math.PI) * .22 + Math.sin(hop * Math.PI) * .12, mix(p[2], r[2], fall) + (e < 0 ? 0 : Math.sin(fall * Math.PI) * .7)];
    }

    Engrave.plate('blog-8', {
        title: 'A marble run winding down a post past five numbered gates. Marbles drop out at the gates into a dish, and only a few reach the bowl marked 6 Shortlist',
        view: { at: [.25, 3.38, 0], dist: 18.2, yaw: .06, pitch: .26, fov: .5, aspect: 1.2, radius: 5, centre: [.2, 3.2, 0], floor: 7, sun: [-.5, .85, .7] },
        still: 0,
        setup(E) {
            const G = E.geo, cut = [[.27, .13], [.2, -.1], [0, -.2], [-.2, -.1], [-.27, .13], [-.21, .13], [-.14, -.03], [0, -.11], [.14, -.03], [.21, .13], [.27, .13]];
            const rail = G.grid(cut.length - 1, 190); rail.outline = 'hull';
            rail.set((u, v) => {
                const p = track(v), q = track(Math.min(1, v + .002)), o = track(Math.max(0, v - .002)), tx = q[0] - o[0], tz = q[2] - o[2], l = Math.hypot(tx, tz), c = cut[Math.round(u * (cut.length - 1))];
                return [p[0] + tz / l * c[0], p[1] + c[1], p[2] - tx / l * c[0]];
            });
            const arms = [], M = E.M; for (let a = -TURN + .5; a < -.2; a += 1.35) arms.push(a);
            return {
                rail, arms: arms.map((a) => ({ a, p: track((a + TURN) / TURN * HELIX) })),
                post: G.lathe([[.5, .3], [.46, .42], [.26, .56], [.17, .8], [.15, 3], [.15, 5.8], [.22, 6.1], [.2, 6.45]], 28),
                funnel: G.lathe([[.16, 6.35], [.2, 6.62], [.5, 6.86], [1.02, 7.22], [1.1, 7.24], [1.1, 7.3], [1, 7.3], [.46, 6.94], [0, 6.8]], 40),
                dish: G.lathe([[2.5, 0], [2.72, .1], [2.88, .44], [2.92, .62], [2.84, .66], [2.76, .6], [2.66, .36], [2.5, .3], [0, .3]], 64),
                bowl: G.lathe([[.5, 0], [.5, .08], [.16, .22], [.1, .5], [.1, .86], [.2, 1.04], [.5, 1.2], [.68, 1.46], [.7, 1.66], [.64, 1.67], [.59, 1.48], [.42, 1.3], [0, 1.24]], 40),
                clock: 0, touched: -99, which: 0, T: 13.5, wait: 5, lift: 1, from: null, marbles: CASES[0].exits.map((_, i) => place(CASES[0], i, 13.5)), note: '', ended: false
            };
        },
        busy(stage) { const s = stage.state; return s.lift < 1 || s.T < s.last; },
        draw(g, t, s, stage, dt) {
            s.clock += dt; const c = CASES[s.which], done = TIME + GAP * (c.exits.length - 1) + 1.5; s.last = done;
            if (s.lift < 1) s.lift = Math.min(1, s.lift + dt / 1.1); else s.T = Math.min(done, s.T + dt);
            if (s.T >= done && stage.moving && t - s.touched > 9) { s.wait -= dt; if (s.wait < 0) again(s); }
            g.ground(30);

            g.mesh(s.dish, { hatch: 0, tone: .02 });
            g.mesh(s.post, { hatch: Math.PI / 2, tone: .1 });
            for (const m of s.arms) g.push().move(0, m.p[1] - .16, 0).ry(m.a).rx(Math.PI / 2).cyl(.05, Math.hypot(m.p[0], m.p[2]), { fill: 'ink' }).pop();
            g.mesh(s.funnel, { hatch: 0, tone: -.05 });
            g.mesh(s.rail, { tone: -.1, hatch: 0 });
            g.at(1.55, 0, 1.95, () => { g.at(0, .3, 0, () => g.cyl(.17, .07, { tone: .1 })); g.at(0, .3, 0, () => g.cyl(.06, track(HELIX + (1 - HELIX) * 1.55 / 2.45)[1] - .46, { fill: 'ink' })); });

            // The marbles
            const falls = GATES.map(() => 0);
            c.exits.forEach((e, i) => {
                let p = place(c, i, s.T);
                if (s.lift < 1 && s.from) { const k = ease(clamp(s.lift * 1.5 - i * .045, 0, 1)), q = s.from[i]; p = slot(i).map((v, j) => mix(q[j], v, k) + (j === 1 ? Math.sin(k * Math.PI) * .25 : j === 2 ? Math.sin(k * Math.PI) * 1.9 : 0)); }
                else if (e >= 0) { const w = (s.T - i * GAP) - GATES[e].u * TIME; if (w > -.3 && w < .8) falls[e] = Math.max(falls[e], smooth(-.3, -.05, w) * (1 - smooth(.45, .8, w))); }
                s.marbles[i] = p; g.at(p[0], p[1], p[2], () => g.ball(BALL, { fill: 'spot', hatch: .6 }));
            });

            // The gates: an arch over the track, a flap on the outside and a name board
            GATES.forEach((q, i) => {
                const p = track(q.u), over = stage.input.over === i;
                g.push().move(...p);
                g.push().ry(q.a);
                for (const z of [-.32, .32]) g.at(0, -.12, z, () => g.box(.09, .68, .07, { fill: 'ink' }));
                g.at(0, .52, 0, () => g.box(.11, .08, .76, { fill: 'ink' }));
                g.at(0, -.1, .37, () => { g.rx(falls[i] * 1.5); g.box(.44, .3, .05, { tone: .12 }); });
                g.pop();
                g.at(q.side * 1.02, .6, .34, () => {
                    g.box(2.3, .46, .1, { fill: falls[i] > .1 || over ? 'ink' : 'paper', tone: -.1, hatch: 0 });
                    g.at(0, .23, .064, () => g.text(q.name, { size: .31, weight: 750, color: falls[i] > .1 || over ? 'paper' : 'ink', back: falls[i] > .1 || over ? 'ink' : 'paper' }));
                    if (!stage.opts.passive) for (const x of [-.8, 0, .8]) g.at(x, .23, .06, () => g.hit(i, .4));
                });
                g.pop();
            });

            // Step 6
            g.at(3.3, 0, 1.95, () => {
                g.mesh(s.bowl, { hatch: 0, tone: .04 });
                g.at(-.1, .34, .62, () => { g.at(0, -.34, -.12, () => { for (const x of [-.7, .7]) g.at(x, 0, 0, () => g.box(.1, .5, .12, { fill: 'ink' })); }); g.rx(-.12); g.box(1.9, .46, .1, { fill: 'ink' }); g.at(0, .23, .064, () => g.text('6 Shortlist', { size: .31, weight: 750, color: 'paper' })); });
            });
        },
        pick(i, stage) { const s = stage.state; s.touched = stage.t; s.note = GATES[i].ask; },
        note(stage) {
            const s = stage.state; if (s.note) return s.note;
            return s.touched >= 0 && s.T >= s.last ? CASES[s.which].end : 'Each marble is a candidate model. Five decisions drop most of them before anyone compares models at step 6.';
        },
        controls: [
            { type: 'choice', label: 'Use case', options: ['Support tickets', 'Private documents'], value: 0, set(i, stage) { const s = stage.state; s.touched = stage.t; again(s, i); } },
            { label: 'Release the marbles', run(stage) { const s = stage.state; s.touched = stage.t; again(s); } }
        ]
    });
    // Lift every marble back into the funnel and start over.
    function again(s, which) { s.from = s.marbles.map((p) => p.slice()); if (which !== undefined) s.which = which; s.lift = 0; s.T = -.7; s.wait = 5; s.note = ''; }
})();
