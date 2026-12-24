/* Movie Recommendation System: a clockwork orrery of film reels.
   The chosen film sits on the column. Every arm is as long as its film is unlike the one in the middle. */
(function () {
    const { ease, TAU } = Engrave;
    // Title, match with Spirited Away in percent, genres, degrees round from the first arm
    const FILMS = [
        ["Kiki's Delivery Service", 80, 'Both are animation, family and fantasy.', 0],
        ['My Neighbor Totoro', 74, 'Both are animation, family and fantasy.', -98],
        ['The Secret World of Arrietty', 70, 'Both are animation, family and fantasy.', 70],
        ['The Tale of The Princess Kaguya', 68, 'It shares animation and fantasy, but it is a drama.', -58],
        ["Howl's Moving Castle", 67, 'It shares animation and fantasy, but it is an adventure.', 32],
        ['Castle in the Sky', 65, 'It shares animation and fantasy, but it is an adventure.', -136]
    ];
    const reach = (i) => (100 - FILMS[i][1]) * .114, level = (i) => 2.46 - i * .22, FACE = .84, GEAR = .98, slot = (i) => FILMS[i][3] * Math.PI / 180;
    const PINION = [1.13, 1.13], MESH = Math.atan2(-PINION[1], PINION[0]);

    function show(s, i) {
        s.pick = i; let d = (FACE - slot(i) - s.turn) % TAU; if (d < -.3) d += TAU; if (d > Math.PI * 1.7) d -= TAU;
        s.from = s.turn; s.by = d; s.k = 0;
        s.note = FILMS[i][0] + ' is a ' + FILMS[i][1] + '% match. ' + FILMS[i][2];
    }

    Engrave.plate('project-3', {
        title: 'A clockwork orrery. A large film reel for Spirited Away stands in the middle and six smaller reels circle it, the most similar films on the shortest arms',
        view: { at: [0, 3.36, 0], dist: 18.6, yaw: 0, pitch: .29, fov: .5, aspect: 1.2, radius: 5.2, centre: [0, 2.8, 0], floor: 7, sun: [-.5, .8, .8] },
        still: 0,
        setup(E) {
            const G = E.geo, M = E.M;
            const turn = (p, seg) => G.lathe(p.flatMap((q) => q[2] ? [q.slice(0, 2), q.slice(0, 2)] : [q]), seg || 40, { turns: 8 });
            const put = (x, y, z, k) => { const m = M.id(); m[0] = m[5] = m[10] = k || 1; m[12] = x; m[13] = y; m[14] = z; return m; };
            const cog = (n, r, d) => { const p = []; for (let i = 0; i < n; i++) for (const [o, q] of [[-.3, r - d], [-.16, r], [.16, r], [.3, r - d]]) { const a = (i + .5 + o) / n * TAU; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return G.extrude(p); };
            const arm = (i) => { const R = reach(i), w = .28; return G.merge([
                [G.tube((t) => { const L = R + .55 - w, u = t * (L + w * 1.571); if (u < L) return [0, 0, u - .55]; const a = (u - L) / w; return [0, w - Math.cos(a) * w, R - w + Math.sin(a) * w]; }, .055, 48, 12), M.id()],
                [turn([[.3, -.1, 1], [.3, .1, 1], [.2, .1]], 28), M.id()], [G.sphere(20), put(0, 0, -.6, .15)]], 'hull'); };
            return {
                clock: 0, touched: -99, wait: 3, name: 0, turn: FACE, from: FACE, by: 0, k: 1, pick: 0, note: '',
                flange: flange(E), film: G.cylinder(48), arms: FILMS.map((f, i) => arm(i)),
                rim: G.torus(.035, 10, 64), wheel: cog(48, 1.2, .1), pinion: cog(16, .45, .1),
                base: turn([[2.15, 0, 1], [2.2, .06], [2.2, .16, 1], [2.08, .22, 1], [2.02, .3], [1.98, .44], [2.02, .5, 1], [2.1, .54, 1], [2.1, .62, 1], [0, .62]], 72),
                foot: turn([[0, 0], [.14, .01], [.24, .08], [.26, .17], [.2, .26], [.14, .3]], 24),
                column: turn([[.44, 0, 1], [.44, .08, 1], [.3, .16], [.2, .3], [.17, .42], [.17, 2.5], [.24, 2.56, 1], [.24, 2.66, 1], [.15, 2.72], [.12, 2.95], [.2, 3.02, 1], [.2, 3.1, 1], [0, 3.1]], 36),
                stem: turn([[.055, 0], [.05, .1], [.1, .13], [.1, .17], [.05, .2], [.045, .42]], 16),
                knob: turn([[.05, 0], [.05, .05], [.11, .12], [.13, .26], [.09, .36], [0, .38]], 20)
            };
        },
        busy(stage) { return stage.state.k < 1; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            if (stage.moving && t - s.touched > 9) { s.wait -= dt; if (s.wait < 0) { show(s, (s.pick + 1) % FILMS.length); s.wait = 7; } }
            if (s.k < 1) { s.k = Math.min(1, s.k + dt / 2.4); s.turn = s.from + s.by * ease(s.k); if (s.k === 1) s.turn %= TAU; }
            s.name = s.k > .5 ? s.pick : s.name;
            const yaw = stage.cam.yaw + stage.input.yaw + stage.input.sx * .16;
            // Two flanges with the film wound between them
            const reel = (r, spin, main) => {
                g.push().scale(r).rz(spin);
                for (const z of [-.15, .15]) g.push().move(0, 0, z).mesh(s.flange, { fill: main ? 'spot' : 'paper' }).rx(Math.PI / 2).mesh(s.rim, { fill: main ? 'spot' : 'paper' }).pop();
                g.push().rx(Math.PI / 2).move(0, -.13, 0).scale(.8, .26, .8).mesh(s.film, { fill: 'ink', tone: .1 }).pop();
                g.push().move(0, 0, .17).rx(Math.PI / 2); g.cyl(.24, .06, {}); g.cyl(.1, .13, { fill: 'ink' }); g.pop();
                for (let i = 0; i < 3; i++) g.push().rz(i * TAU / 3 + .3).move(.17, 0, .24).box(.07, .07, .02, { mid: true, fill: 'ink' }).pop();
                g.pop();
            };

            g.ground(30);
            for (let i = 0; i < 4; i++) g.push().ry(i * TAU / 4 + .78).move(0, 0, 1.75).mesh(s.foot, { fill: 'ink' }).pop();
            g.at(0, .24, 0, () => g.mesh(s.base, { hatch: 0 }));
            // Nameplate for the film that was picked
            const name = FILMS[s.name][0];
            g.push().move(0, .57, 2.3); for (const x of [-1.2, 1.2]) g.at(x, 0, -.3, () => { g.rx(Math.PI / 2); g.cyl(.05, .3, { fill: 'ink' }); });
            g.box(3.3, .42, .06, { mid: true, fill: 'spot' }); g.at(0, 0, .042, () => g.text(name, { size: Math.min(.27, 6.1 / name.length), weight: 750, color: 'paper', back: 'spot' })); g.pop();
            // The train that turns the arms
            const flat = (geo, h, a, mat) => g.push().ry(a).rx(-Math.PI / 2).scale(1, 1, h).mesh(geo, mat).pop();
            g.at(0, GEAR, 0, () => { flat(s.wheel, .13, s.turn, {}); g.at(0, .065, 0, () => { g.ring(.92, .02, { fill: 'ink' }); g.cyl(.62, .05, {}); }); });
            const roll = -MESH + Math.PI + (-MESH - TAU / 96 - s.turn) * 3;
            g.at(PINION[0], GEAR, PINION[1], () => { flat(s.pinion, .15, roll, {}); g.at(0, .07, 0, () => { g.cyl(.24, .05, {}); g.cyl(.1, .13, { fill: 'ink', seg: 16 }); }); });
            // Crank on the side of the base
            g.push().move(0, .56, 0).ry(1.02).move(0, 0, 1.98).rx(Math.PI / 2);
            g.cyl(.24, .12, { fill: 'ink' }); g.cyl(.07, .42, {}); g.move(0, .4, 0).ry(roll * .5); g.cyl(.13, .12, {});
            g.at(.24, .06, 0, () => g.box(.6, .07, .14, { mid: true })); g.at(.46, .08, 0, () => g.mesh(s.knob, { fill: 'ink' }));
            g.pop();
            g.at(0, .86, 0, () => { g.scale(1, 1.1, 1); g.mesh(s.column, { hatch: 0 }); });

            // The chosen film
            g.push().move(0, 4.42, 0).ry(yaw);
            g.box(2.36, .46, .12, { mid: true }); g.at(0, 0, .075, () => g.text('Spirited Away', { size: .33, weight: 750 }));
            for (const k of [-1, 1]) g.at(k * .07, 0, -.26, () => g.box(.1, 1.6, .06, { hatch: Math.PI / 2 }));
            g.at(0, .1, -.13, () => g.box(.3, .2, .3, { mid: true }));
            g.at(0, 1.42, 0, () => { reel(1.16, -s.turn * .5 + .2, true); if (!stage.opts.passive) g.hit('main', 1); });
            g.pop();

            FILMS.forEach((f, i) => {
                const a = s.turn + slot(i), R = reach(i), y = level(i), hot = s.pick === i;
                g.push().move(0, y, 0).ry(a).mesh(s.arms[i], { hatch: 0 }).pop();
                g.push().move(Math.sin(a) * R, y + .27, Math.cos(a) * R).ry(yaw);
                g.mesh(s.stem, { hatch: 0 });
                g.at(0, .32, .07, () => { g.box(.82, .36, .06, { mid: true, fill: hot ? 'spot' : 'paper' }); g.at(0, -.005, .042, () => g.text(f[1] + '%', { size: .29, weight: 750, color: hot ? 'paper' : 'ink', back: hot ? 'spot' : 'paper' })); });
                g.at(0, 1.04, 0, () => { reel(.56, s.turn * 2 + i, false); if (!stage.opts.passive) g.hit(i, .75); });
                g.pop();
            });
        },
        pick(id, stage) {
            const s = stage.state; s.touched = stage.t; s.wait = 1;
            if (id === 'main') s.note = 'Spirited Away is the film being searched. Its genres are animation, family and fantasy.'; else show(s, id);
        },
        note(stage) { const s = stage.state; return s.note && s.touched >= 0 ? s.note : 'Spirited Away is in the middle. The more alike a film is, the shorter its arm. Click a reel to bring it round.'; },
        controls: [
            { label: 'Next film', run(stage) { const s = stage.state; s.touched = stage.t; s.wait = 1; show(s, (s.pick + 1) % FILMS.length); } },
            { label: 'Closest match', run(stage) { const s = stage.state; s.touched = stage.t; s.wait = 1; show(s, 0); } }
        ]
    });

    // A reel side: a disc of radius 1 with five round windows cut right through it.
    function flange(E) {
        const N = 5, C = .6, H = .245, IN = .12, half = Math.PI / N, T = .025, d = { pos: [], nor: [], uv: [], idx: [] };
        const quad = (p, n) => { const b = d.pos.length / 3; p.forEach((q) => { d.pos.push(...q); d.nor.push(...n); d.uv.push(q[0], q[1] + q[2]); }); d.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
        const corner = [Math.atan2(Math.sin(half), Math.cos(half) - C), Math.atan2(IN * Math.sin(half), IN * Math.cos(half) - C)], list = [];
        for (let i = 0; i < 40; i++) list.push(-Math.PI + (i + .5) / 40 * TAU);
        corner.forEach((c) => list.push(c, -c)); list.sort((a, b) => a - b);
        const edge = (f) => {
            const c = Math.cos(f), n = Math.sin(f), hits = [];
            const ring = (r, near) => { const b = C * c, q = b * b - C * C + r * r; if (q >= 0) { const u = near ? -b - Math.sqrt(q) : -b + Math.sqrt(q); if (u > 0) hits.push(u); } };
            ring(1); ring(IN, true);
            for (const k of [-1, 1]) { const den = n * Math.cos(half) - k * c * Math.sin(half), u = k * C * Math.sin(half) / den; if (u > 1e-6 && isFinite(u)) hits.push(u); }
            const u = Math.min(...hits); return [C + c * u, n * u];
        };
        for (let k = 0; k < N; k++) {
            const co = Math.cos(k * 2 * half), si = Math.sin(k * 2 * half), at = (p, z) => [p[0] * co - p[1] * si, p[0] * si + p[1] * co, z];
            list.forEach((f, i) => {
                const h = list[(i + 1) % list.length], p = [C + Math.cos(f) * H, Math.sin(f) * H], q = [C + Math.cos(h) * H, Math.sin(h) * H], P = edge(f), Q = edge(h), m = (f + h + (h < f ? TAU : 0)) / 2 + k * 2 * half;
                quad([at(p, T), at(P, T), at(Q, T), at(q, T)], [0, 0, 1]); quad([at(p, -T), at(q, -T), at(Q, -T), at(P, -T)], [0, 0, -1]);
                quad([at(p, -T), at(p, T), at(q, T), at(q, -T)], [-Math.cos(m), -Math.sin(m), 0]);
            });
        }
        return new E.Geo(d);
    }
})();
