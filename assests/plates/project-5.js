/* ML Algorithms from Scratch: gradient descent as a ball on a cut block of land.
   Height is the error. Every hop is one real step of the algorithm on this surface. */
(function () {
    const { ease, smooth, mix, clamp } = Engrave;
    const L = 3, BASE = .95, R = .27, STEPS = 26;
    const RATES = [.3, .5, .8, 1.4, 2, 2.8, 4, 5, 6, 7], WORDS = ['small', 'small', 'small', 'medium', 'medium', 'medium', 'large', 'large', 'too large', 'too large'];
    const STARTS = [[-2.5, -2.4], [2.6, -2.2], [2.5, 2.3], [1.6, -2.7]];
    const LOW = [.46, 1.42]; // the lowest point of h
    const h = (x, z) => .17 * Math.pow(x - .6 * Math.sin(.8 * z), 2) + .062 * (z - 1) * (z - 1) + .075 * Math.sin(1.7 * x + 1) * Math.cos(1.9 * z);
    const slope = (x, z) => { const e = .001; return [(h(x + e, z) - h(x - e, z)) / 2 / e, (h(x, z + e) - h(x, z - e)) / 2 / e]; };
    const top = (x, z) => BASE + h(x, z);
    const off = (p) => Math.max(Math.abs(p[0]), Math.abs(p[1])) > L;
    const seat = (x, z) => { const d = slope(x, z), l = Math.hypot(d[0], 1, d[1]); return [x - d[0] / l * R, top(x, z) + R / l, z - d[1] / l * R]; };

    // One step from a to b. Short ones roll along the ground, long ones leave it.
    function hop(a, b, k) {
        const x = mix(a[0], b[0], k), z = mix(a[1], b[1], k), d = Math.hypot(b[0] - a[0], b[1] - a[1]), p = seat(x, z), leap = smooth(.8, 2.2, d);
        const arc = mix(top(...a), top(...b), k) + R + Math.sin(k * Math.PI) * d * .16;
        p[1] = Math.max(p[1], mix(p[1], arc, leap)); return p;
    }
    // A step that would land outside: over the rim, then down to the table.
    function fall(f, k) {
        if (k < .5) { const q = k / .5, x = mix(f.a[0], f.rim[0], q), z = mix(f.a[1], f.rim[1], q); return [x, Math.max(top(x, z) + R, mix(top(...f.a), top(...f.rim) + .25, q) + R + Math.sin(q * Math.PI) * .3), z]; }
        const q = Math.min(1, (k - .5) / .34), b = clamp((k - .84) / .16, 0, 1), from = top(...f.rim) + .25 + R;
        return [mix(f.rim[0], f.land[0], q), mix(from, R, q * q) + Math.sin(b * Math.PI) * .22, mix(f.rim[1], f.land[1], q)];
    }
    // Picked up, moved across above the highest ground on the way, and put down.
    function carry(a, b, k) {
        let high = Math.max(a[1], b[1]); for (let i = 0; i <= 8; i++) high = Math.max(high, top(clamp(mix(a[0], b[0], i / 8), -L, L), clamp(mix(a[2], b[2], i / 8), -L, L)) + R);
        const m = ease((k - .2) / .6);
        return [mix(a[0], b[0], m), k < .5 ? mix(a[1], high + .15, smooth(0, .4, k)) : mix(high + .15, b[1], smooth(.6, 1, k)), mix(a[2], b[2], m)];
    }
    function drop(s, start) { s.lift = { from: s.ball.slice(), k: 0 }; s.start = start; s.trail = []; s.n = 0; s.hop = s.fall = null; s.at = start.slice(); s.rest = 0; s.done = ''; }
    function step(s) {
        const d = slope(...s.at), rate = RATES[s.rate], b = [s.at[0] - d[0] * rate, s.at[1] - d[1] * rate], far = Math.hypot(b[0] - s.at[0], b[1] - s.at[1]);
        const gap = Math.hypot(s.at[0] - LOW[0], s.at[1] - LOW[1]);
        if (far < .03 && gap < .4) { s.done = s.n ? 'It settles at the bottom after ' + s.n + (s.n > 1 ? ' steps.' : ' step.') : 'It is already at the bottom, so it stays there.'; return; }
        if (s.n >= STEPS) { s.done = far > .3 ? 'After ' + STEPS + ' steps it is still leaping from side to side and never settles.' : 'After ' + STEPS + ' steps it is still crawling down. The steps are too small.'; return; }
        s.n++;
        if (off(b)) {
            let t = 1; [0, 1].forEach((i) => { if (Math.abs(b[i]) > L) t = Math.min(t, (Math.sign(b[i]) * L - s.at[i]) / (b[i] - s.at[i])); });
            const rim = [0, 1].map((i) => mix(s.at[i], b[i], t)), land = rim.map((q) => Math.abs(q) > L - .001 ? Math.sign(q) * (L + .9) : q);
            s.fall = { a: s.at, rim, land, k: 0 }; return;
        }
        s.hop = { a: s.at, b, k: 0, time: mix(.24, .62, clamp(far / 2.2, 0, 1)) };
    }
    const path = (a, b, to) => { const p = []; for (let i = 0; i <= 12; i++) { const q = hop(a, b, to * i / 12); q[1] -= R * .86; p.push(q); } return p; };

    Engrave.plate('project-5', {
        title: 'A block of hilly land cut out like a slice of cake, with height lines drawn on it. A ball is stepping down from a high corner to a flag at the lowest point',
        view: { at: [.12, 1.3, 0], dist: 17.4, yaw: -.5, pitch: .5, fov: .5, aspect: 1.2, radius: 5.2, centre: [0, 1, 0], floor: 7.5, sun: [-.8, .7, .3] },
        still: 0,
        setup(E) {
            const G = E.geo, N = 40, sheet = G.grid(N, N).set((u, v) => { const x = (u * 2 - 1) * L, z = (v * 2 - 1) * L; return [x, top(x, z), z]; });
            const wall = (at) => G.grid(N, 1).set((u, v) => { const [x, z] = at((u * 2 - 1) * L); return [x, v ? .3 : top(x, z), z]; });
            sheet.outline = 'hull';
            const land = G.merge([wall((q) => [q, L]), wall((q) => [L, -q]), wall((q) => [-q, -L]), wall((q) => [-L, q])].map((p) => [p, E.M.id()]), 'edges');
            // Height lines, cut through the same triangles the surface is made of so they lie exactly on it.
            const P = sheet.d.pos, I = sheet.d.idx, cuts = [];
            for (let i = 0; i < I.length; i += 3) {
                const t = [0, 1, 2].map((j) => [P[I[i + j] * 3], P[I[i + j] * 3 + 1], P[I[i + j] * 3 + 2]]);
                for (let y = BASE + .06; y < 4; y += .27) {
                    const hit = [];
                    for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3]; if ((a[1] < y) !== (b[1] < y)) { const k = (y - a[1]) / (b[1] - a[1]); hit.push([mix(a[0], b[0], k), y + .012, mix(a[2], b[2], k)]); } }
                    if (hit.length === 2) cuts.push(hit);
                }
            }
            // Layers of soil on the cut sides
            const layers = [];
            for (const [d, n] of [[.3, 0], [.52, 1]]) for (const [ax, sg] of [[0, 1], [1, 1], [0, -1], [1, -1]]) {
                const p = []; for (let i = 0; i <= 28; i++) { const q = (i / 28 * 2 - 1) * L, e = sg * (L + .008), x = ax ? e : q, z = ax ? q : e; p.push([x, Math.max(.34, mix(top(x, z), .3, d) + Math.sin(q * 2.3 + n * 2) * .05), z]); } layers.push(p);
            }
            const s = { sheet, land, cuts, layers, clock: 0, touched: -99, rate: 3, turn: 0, start: STARTS[0], at: STARTS[0].slice(), ball: seat(...STARTS[0]), trail: [], n: 0, hop: null, fall: null, lift: null, rest: 0, done: '' };
            for (let i = 0; i < 5; i++) { step(s); s.trail.push(path(s.hop.a, s.hop.b, 1)); s.at = s.hop.b; s.hop = null; }
            s.ball = seat(...s.at); return s;
        },
        busy(stage) { const s = stage.state; return !s.done || !!s.lift; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            if (dt) {
                if (s.lift) { s.lift.k = Math.min(1, s.lift.k + dt / 1.3); s.ball = carry(s.lift.from, seat(...s.start), s.lift.k); if (s.lift.k >= 1) s.lift = null; }
                else if (s.fall) {
                    s.fall.k += dt / 1.25; s.ball = fall(s.fall, Math.min(1, s.fall.k));
                    if (s.fall.k > 1.5) { const seen = s.trail; drop(s, s.start); s.trail = seen; s.done = 'That step was too large. The ball flew off the block, so it goes back to where it started.'; }
                } else if (s.hop) {
                    s.hop.k = Math.min(1, s.hop.k + dt / s.hop.time); s.ball = hop(s.hop.a, s.hop.b, s.hop.k);
                    if (s.hop.k >= 1) { s.trail.push(path(s.hop.a, s.hop.b, 1)); s.at = s.hop.b; s.hop = null; }
                } else if (!s.done) step(s);
                else if (stage.moving && t - s.touched > 9) { s.rest += dt; if (s.rest > 2.6) { s.turn = (s.turn + 1) % STARTS.length; drop(s, STARTS[s.turn]); } }
            }
            g.ground(30);
            g.box(6.5, .3, 6.5, { fill: 'ink' });
            g.mesh(s.sheet, { hatch: 0, bare: true }); g.mesh(s.land, { hatch: 0 });
            for (const c of s.cuts) g.line(c, { width: 1, alpha: .6 });
            for (const p of s.layers) g.line(p, { width: 1, alpha: .55 });

            // The lowest point
            g.at(LOW[0], top(...LOW), LOW[1], () => {
                g.at(.02, 0, -.42, () => {
                    g.cyl(.12, .06, { fill: 'ink' }); g.cyl(.035, 2.05, { fill: 'ink' }); g.at(0, 2.07, 0, () => g.ball(.075, { fill: 'ink' }));
                    g.at(0, 1.78, 0, () => { g.ry(stage.cam.yaw + stage.input.yaw); g.at(.72, 0, 0, () => { g.box(1.42, .42, .035, { mid: true, hatch: Math.PI / 2, bare: true }); g.at(0, .01, .03, () => g.text('lowest error', { size: .23, weight: 700, both: true })); }); });
                });
            });

            // Where it has been
            const steps = s.hop ? s.trail.concat([path(s.hop.a, s.hop.b, s.hop.k)]) : s.trail;
            steps.forEach((p, i) => { g.line(p, { width: 3.2, color: 'spot', lift: .002 }); g.at(...p[0], () => g.ball(i ? .085 : .12, { fill: i ? 'spot' : 'ink' })); });
            g.at(...s.ball, () => g.ball(R, { fill: 'spot', hatch: .4 }));
        },
        // Put the ball where the visitor clicked: follow the line of sight until it goes under the ground.
        tap(stage) {
            const s = stage.state, f = stage.floor(stage.input.px, stage.input.py), e = stage.cam.eye; if (!f) return;
            for (let k = .4; k < 1; k += .002) {
                const x = mix(e[0], f[0], k), y = mix(e[1], f[1], k), z = mix(e[2], f[2], k);
                if (Math.abs(x) > L || Math.abs(z) > L || y > top(x, z)) continue;
                if (y > top(x, z) - .15) { s.touched = stage.t; drop(s, [clamp(x, -2.75, 2.75), clamp(z, -2.75, 2.75)]); }
                return;
            }
        },
        note(stage) { const s = stage.state; return s.touched >= 0 && s.done ? s.done : 'Gradient descent feels which way is down and takes a step. Change the learning rate, or click the land to drop the ball there.'; },
        controls: [
            { type: 'range', label: 'Learning rate', min: 1, max: 10, step: 1, value: 4, format: (v) => WORDS[v - 1], set(v, stage) { const s = stage.state; s.touched = stage.t; if (s.rate === v - 1) return; s.rate = v - 1; drop(s, s.start); } },
            { label: 'Drop it again', run(stage) { const s = stage.state; s.touched = stage.t; s.turn = (s.turn + 1) % STARTS.length; drop(s, STARTS[s.turn]); } }
        ]
    });
})();
