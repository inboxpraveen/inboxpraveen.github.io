/* ThinkLess: a model railway with one set of points. Wagons are an agent's decisions.
   Kinds it has learned take the short loop through the Local shed. New kinds go the long way through the LLM tunnel. */
(function () {
    const { ease, smooth, mix, clamp } = Engrave;
    const W = -2.2, E0 = 1.9, F = 1.75, RO = 1.75, RI = .875, A = -W, HALF = Math.PI;
    const LONG = A * 2 + E0 * 2 + HALF * RO * 2, SHORT = A * 2 + HALF * RI * 2;
    const STOP = 1.3, SPACE = 1.08, SPEED = 1.9, KINDS = ['cube', 'ball', 'cone', 'ring', 'star'], KNOWN = 2;
    const MOUTH = A + E0 + RO * 1.485, OUT = A * 2 + E0 * 2 + HALF * RO - (.85 - W); // where the long loop enters and leaves the hill

    // Distance along a loop to a place and a heading. Both loops share the front straight, from 0 to A.
    function rail(short, d) {
        const R = short ? RI : RO, x1 = short ? 0 : E0, z0 = F - R, run = x1 - W; d = Math.max(0, d);
        if (d <= run) return [W + d, F, 0]; d -= run;
        if (d <= HALF * R) { const a = d / R; return [x1 + Math.sin(a) * R, z0 + Math.cos(a) * R, a]; } d -= HALF * R;
        if (d <= run) return [x1 - d, z0 - R, HALF]; d -= run;
        const a = Math.min(HALF, d / R); return [W - Math.sin(a) * R, z0 - Math.cos(a) * R, HALF + a];
    }
    const send = (s, odd) => {
        if (s.orders.length > 1) return;
        const planned = s.orders.concat(s.wagons.filter((w) => w.run && !w.short).map((w) => w.kind));
        if (odd) {
            let k = KINDS.findIndex((_, i) => !s.learned[i] && !planned.includes(i));
            if (k < 0) k = KINDS.findIndex((_, i) => !s.learned[i]);
            if (k < 0) { s.learned = KINDS.map((_, i) => (i < KNOWN ? 1 : 0)); k = KNOWN; s.note = 'It had learned them all, so the shelf is cleared to start again.'; } else s.note = '';
            s.orders.push(k);
        } else {
            // Prefer the kind it learned last, because that is the one that used to go the long way.
            const known = KINDS.map((_, i) => i).filter((i) => s.learned[i]); s.note = '';
            s.orders.push(s.latest !== null ? s.latest : known[s.turn++ % known.length]); s.latest = null;
        }
    };

    Engrave.plate('thinkless', {
        title: 'A model railway with two loops that part at a set of points. One wagon takes the short loop through a shed marked Local. Another heads for a tunnel marked LLM',
        view: { at: [.52, .95, 0], dist: 18.6, yaw: -.16, pitch: .64, fov: .5, aspect: 1.2, radius: 5.2, centre: [0, .5, 0], floor: 7, sun: [-.5, .85, .5] },
        still: 0,
        setup(E) {
            const G = E.geo, M = E.M, bars = [], ties = [], box = G.box();
            const side = (short, o, a, b, y) => G.tube((t) => { const p = rail(short, mix(a, b, t)); return [p[0] + Math.sin(p[2]) * o, y, p[1] + Math.cos(p[2]) * o]; }, .035, 120, 6);
            for (const o of [-.2, .2]) { bars.push([side(false, o, 0, LONG, .115), M.id()]); bars.push([side(true, o, A, SHORT, .115), M.id()]); }
            for (const [short, len, from] of [[false, LONG, 0], [true, SHORT, A + .75]]) {
                const n = Math.round((len - from) / .33);
                for (let i = 0; i < n; i++) {
                    const p = rail(short, from + (i + .5) * (len - from) / n), c = Math.cos(p[2]), q = Math.sin(p[2]);
                    if (short && i * .33 > SHORT - from - .6) continue;
                    // A sleeper lies across the track: a box .11 by .07 by .62, turned to the heading.
                    ties.push([box, [.11 * c, 0, -.11 * q, 0, 0, .07, 0, 0, .62 * q, 0, .62 * c, 0, p[0], .045, p[1], 1]]);
                }
            }
            const roof = G.extrude([[-.72, 0], [.72, 0], [0, .52]]), star = [];
            for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .11 : .25; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
            const arch = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI; arch.push([Math.cos(a) * .42, .5 + Math.sin(a) * .42]); } arch.push([-.42, 0], [.42, 0]);
            return {
                rails: G.merge(bars, 'hull'), ties: G.merge(ties, 'edges'), roof, star: G.extrude(star, { centre: [0, 0] }), arch: G.extrude(arch, { centre: [0, .4] }),
                vault: G.tube((t) => { const a = t * Math.PI; return [Math.cos(a) * .49, .5 + Math.sin(a) * .49, 0]; }, .075, 24, 8),
                hill: G.lathe([[1, 0], [.99, .3], [.95, .75], [.84, 1.2], [.66, 1.52], [.42, 1.74], [.18, 1.84], [0, 1.86]], 40),
                tree: G.lathe([[.05, 0], [.05, .14], [.27, .14], [.13, .42], [.2, .42], [.08, .68], [.13, .68], [0, .98]], 18, { smooth: false }),
                cone: G.lathe([[0, 0], [.25, 0], [.25, .03], [.02, .5], [0, .5]], 28),
                clock: 0, touched: -99, wait: 1.5, step: 0, turn: 0, orders: [], learned: [1, 1, 0, 0, 0], latest: null, blade: 1, want: 1, note: '',
                wagons: [{ short: true, d: 7.95, run: true, kind: 0, load: 1 }, { short: false, d: 4.75, run: true, kind: 2, load: 1 }]
            };
        },
        busy(stage) { const s = stage.state; return s.orders.length > 0 || s.wagons.some((w) => w.run || w.loading); },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            if (stage.moving && t - s.touched > 9 && !s.orders.length) { s.wait -= dt; if (s.wait < 0) { send(s, s.step++ % 2 === 0); s.wait = 2.5; } }
            const loop = (w) => (w.short ? SHORT : LONG);
            s.wagons.forEach((w, i) => {
                const o = s.wagons[1 - i];
                if (w.run) {
                    // Keep clear of the wagon in front, and let whoever is nearer go first where the loops join.
                    const left = loop(w) - w.d, ahead = o.d - w.d, there = o.run ? loop(o) - o.d : 99;
                    let clear = !(ahead > 0 && ahead < SPACE && (o.short === w.short || w.d < A + 1)) && !(!o.run && left + o.d < SPACE);
                    if (left < 2.5 && o.short !== w.short && (there < left || (there === left && i))) clear = false;
                    if (o.run && left < 1.5 && o.d < A && left + o.d < SPACE) clear = false;
                    if (clear) w.d += dt * SPEED;
                    if (w.d >= loop(w)) {
                        w.d -= loop(w); w.run = false;
                        if (!w.short && !s.learned[w.kind]) { s.learned[w.kind] = .001; s.latest = w.kind; if (s.touched >= 0) s.note = 'The LLM dealt with the ' + KINDS[w.kind] + '. In this drawing one example is enough. The real library needs at least 600 or so calls and two tests. Send a routine one and see where it goes.'; }
                    }
                } else if (w.loading) {
                    w.load = Math.min(1, w.load + dt / .7);
                    if (w.load === 1 && s.blade === s.want) {
                        w.loading = false; w.run = true;
                        if (s.touched >= 0) s.note = w.short ? 'It knows what to do with a ' + KINDS[w.kind] + ', so this one stays local.' : 'It has never seen a ' + KINDS[w.kind] + ', so the points send it to the LLM.';
                    }
                } else {
                    w.load = Math.max(0, w.load - dt / .5);
                    const goal = !o.run && o.d > w.d ? o.d - SPACE : STOP; w.d = Math.min(Math.max(goal, w.d), w.d + dt * SPEED);
                    if (w.d >= STOP && w.load === 0 && s.orders.length && !(o.run && o.d < A + 1.6)) { w.kind = s.orders.shift(); w.short = !!s.learned[w.kind]; w.loading = true; s.want = w.short ? 1 : 0; }
                }
            });
            s.blade += clamp(s.want - s.blade, -dt / .55, dt / .55);
            s.learned.forEach((v, i) => { if (v) s.learned[i] = Math.min(1, v + dt / .9); });
            const local = ease(s.blade);
            g.ground(30);
            // Everything stands on the board, and the board stands on the floor.
            g.push().move(0, .51, 0);

            // The board and the track
            g.at(.1, -.34, -.02, () => g.box(9.1, .34, 5.5, { hatch: 0, bare: true }));
            for (const x of [-4.1, 4.25]) for (const z of [-2.3, 2.25]) g.at(x, -.5, z, () => g.cyl(.24, .17, { fill: 'ink' }));
            g.mesh(s.ties, { tone: .28 }); g.mesh(s.rails, { fill: 'ink' });

            // The hill with its two tunnel mouths
            g.push().move(2.6, 0, -1.3).scale(1.86, 1, 1.32).mesh(s.hill, { hatch: .4, tone: .05 }).pop();
            for (const [x, z, k] of [[2.1, -1.1, .95], [2.85, -1.55, 1.1], [3.3, -.95, .75]]) g.at(x, 1.5, z, () => { g.scale(k); g.mesh(s.tree, { fill: 'ink' }); });
            for (const [x, z, a] of [[3.64, .15, 0], [.85, -1.75, -Math.PI / 2]]) {
                g.push().move(x, 0, z).ry(a);
                g.at(0, 0, -.45, () => { g.box(1.32, 1.24, .9, { hatch: 0, tone: .02 }); g.at(0, 1.24, 0, () => g.box(1.46, .12, 1.02, {})); });
                g.push().scale(1, 1, .03).mesh(s.arch, { fill: 'deep' }).pop(); g.mesh(s.vault, { tone: -.1 });
                g.pop();
            }
            g.at(3.64, 1.36, .1, () => { g.box(1.3, .56, .1, { fill: 'ink' }); g.at(0, .28, .064, () => g.text('LLM', { size: .5, weight: 800, color: 'paper' })); });

            // The shed on the short loop
            g.at(-1.1, 0, 0, () => {
                g.box(1.75, .98, 1.12, { hatch: Math.PI / 2 });
                g.at(0, .98, 0, () => { g.ry(Math.PI / 2); g.sized(s.roof, 1, 1, 1.98, { fill: 'ink', tone: -.1 }); });
                for (const e of [-1, 1]) g.push().move(e * .88, 0, 0).ry(e * Math.PI / 2).scale(.92, .92, .03).mesh(s.arch, { fill: 'deep' }).pop();
                g.at(.45, 1.1, -.2, () => g.box(.2, .6, .2, {}));
                g.at(0, .36, .58, () => { g.box(1.5, .52, .06, { tone: -.2 }); g.at(0, .26, .045, () => g.text('Local', { size: .44, weight: 800 })); });
            });

            // What it has learned so far, on a shelf in front of the shed
            const thing = (kind, size, mat) => {
                g.push().scale(size);
                if (kind === 0) g.box(.36, .36, .36, mat); if (kind === 1) g.at(0, .22, 0, () => g.ball(.22, mat)); if (kind === 2) g.mesh(s.cone, mat);
                if (kind === 3) g.at(0, .23, 0, () => { g.rx(Math.PI / 2); g.ring(.16, .07, mat); }); if (kind === 4) g.at(0, .21, 0, () => g.sized(s.star, 1, 1, .15, mat));
                g.pop();
            };
            g.at(-1.1, 0, 1.0, () => {
                g.box(2.3, .16, .42, { tone: .05 });
                KINDS.forEach((_, i) => g.at(-.9 + i * .45, .16, 0, () => { g.cyl(.17, .02, { fill: 'ink' }); if (s.learned[i]) g.at(0, .02 + (1 - ease(s.learned[i])) * .5, 0, () => thing(i, .8 * ease(s.learned[i]) + .001, { tone: -.05 })); }));
            });

            // The points: two blades that swing, a lever and a signal
            for (const o of [-.2, .2]) {
                const pts = []; for (let i = 0; i <= 8; i++) { const d = A + i * .12, p = rail(false, d), q = rail(true, d), z = mix(p[1] + o, q[1] + Math.cos(q[2]) * o, local), x = mix(p[0], q[0] + Math.sin(q[2]) * o, local); pts.push([x, .165, z]); }
                g.line(pts, { width: 4, color: 'spot' });
            }
            g.at(.62, 0, 2.36, () => { g.box(.6, .14, .34, { fill: 'ink' }); g.at(0, .1, 0, () => { g.rz(mix(-.6, .6, local)); g.cyl(.045, .8, { fill: 'ink' }); g.at(0, .84, 0, () => g.ball(.12, { fill: 'spot' })); }); if (!stage.opts.passive) g.at(0, .5, 0, () => g.hit('lever', .5)); });
            g.at(1.72, 0, .72, () => {
                g.cyl(.2, .1, { fill: 'ink' }); g.cyl(.06, 1.95, { hatch: Math.PI / 2 }); g.at(0, 1.95, 0, () => g.ball(.1, { fill: 'ink' }));
                g.at(0, 1.68, .09, () => { g.rz(mix(.7, 0, local)); g.at(-.42, 0, 0, () => { g.box(.86, .22, .05, { mid: true, fill: 'spot' }); }); g.at(-.68, 0, .03, () => g.box(.07, .22, .02, { mid: true })); g.push().rx(Math.PI / 2); g.cyl(.08, .08, { fill: 'ink' }); g.pop(); });
            });

            // The wagons
            s.wagons.forEach((w) => {
                if (w.run && !w.short && w.d > MOUTH + .5 && w.d < OUT - .5) return;
                const p = rail(w.short, w.d);
                g.push().move(p[0], .15, p[1]).ry(p[2]);
                for (const x of [-.24, .24]) for (const z of [-.2, .2]) g.at(x, .1, z, () => { g.rx(Math.PI / 2); g.cyl(.11, .06, { mid: true, fill: 'ink' }); });
                g.at(0, .13, 0, () => { g.box(.82, .09, .5, { fill: 'ink' }); g.at(0, .09, 0, () => { g.box(.8, .06, .48, {}); for (const x of [-.38, .38]) g.at(x, .06, 0, () => g.box(.05, .13, .48, {})); }); });
                if (w.load > 0) g.at(0, .28 + (1 - ease(w.load)) * (w.loading ? .9 : .3), 0, () => { g.ry(-p[2]); thing(w.kind, 1.12 * ease(w.load) + .001, { fill: 'spot', hatch: 0 }); });
                g.pop();
            });
            g.pop();
        },
        pick(id, stage) { const s = stage.state; s.touched = stage.t; s.note = 'The lever follows what has been learned. Known kinds go to the shed, new ones to the tunnel.'; },
        note(stage) { return stage.state.note || 'Wagons are decisions. Routine ones take the short loop, and odd ones go to the LLM so it can learn from the answer.'; },
        controls: [
            { label: 'Send a routine one', run(stage) { const s = stage.state; s.touched = stage.t; send(s, false); } },
            { label: 'Send an odd one', run(stage) { const s = stage.state; s.touched = stage.t; send(s, true); } }
        ]
    });
})();
