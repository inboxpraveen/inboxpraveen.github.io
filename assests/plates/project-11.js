/* Autoencoders and Decoders: an hourglass that pours a picture instead of sand.
   The neck only holds the code, 32 numbers, and the picture is built again underneath, a little softer. */
(function () {
    const { ease, smooth, mix, clamp } = Engrave;
    const AXLE = 3.42, MID = 1.52, STEP = .17, FALL = 1.5, EVERY = .075;
    // Eleven by eleven tiles with the corners off. # dark, + grey, . light
    const PICTURES = [
        ['   #####   ', '  #######  ', ' ######### ', ' ###...### ', '##.......##', '#..#...#..#', '#....+....#', '#....+....#', ' +.#...#.+ ', '  +.###.+  ', '   ++.++   '],
        ['   #####   ', '  #######  ', ' ######### ', ' ##..#..## ', '##.......##', '##.#...#.##', '##...+...##', '##.......##', ' #..###..# ', '  #.....#  ', '   ##.##   '],
        ['   +++++   ', '  +++++++  ', ' +.......+ ', ' .##...##. ', '...........', '..#.....#..', '.....+.....', '..##+++##..', ' ###...### ', '  #######  ', '   #####   ']
    ];
    const DARK = { '#': 1, '+': .45, '.': 0 };
    const GLASS = [[.28, 0], [.28, .4], [.36, .55], [.6, .74], [.96, .96], [1.24, 1.2], [1.38, 1.52], [1.34, 1.86], [1.12, 2.18], [.9, 2.34]];
    const curve = (pts, n) => { const out = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]], t = j / n; out.push([0, 1].map((k) => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t))); } out.push(pts[pts.length - 1]); return out; };

    // Every tile knows how dark it is going in and, averaged with its neighbours, coming out.
    function load(tiles, n) {
        const at = (r, c) => { const k = (PICTURES[n][r] || '')[c]; return k === undefined || k === ' ' ? -1 : DARK[k]; };
        tiles.forEach((q) => {
            let sum = 0, m = 0; for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const v = at(q.r + a, q.c + b); if (v >= 0) { sum += v; m++; } }
            const v = Math.max(0, at(q.r, q.c)); q.next = [v, mix(v, sum / (m || 1), .42)];
        });
    }
    const flipIn = (s) => { s.tiles.forEach((q) => { q.dark = q.next[0]; q.soft = mix(q.next[0], q.next[1], s.noise ? .6 : 1); }); };

    Engrave.plate('project-11', {
        title: 'An hourglass on a swivel stand. A picture of a face made of small tiles pours through a neck that holds 32 beads and is built again below',
        view: { at: [0, 3.12, 0], dist: 16, yaw: -.3, pitch: .16, fov: .5, aspect: 1.2, radius: 4.6, centre: [0, 3, 0], floor: 7.5, sun: [-.5, .85, .75] },
        still: 0,
        setup(E) {
            const G = E.geo, tiles = [], rnd = Engrave.random(11);
            for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) if (PICTURES[0][r][c] !== ' ') tiles.push({ r, c, x: (c - 5) * STEP, y: (5 - r) * STEP, w: rnd() - .5, u: rnd() * 6.28 });
            // The bottom row goes first, from the middle outwards, and lands first.
            tiles.sort((a, b) => b.r - a.r || Math.abs(a.c - 5) - Math.abs(b.c - 5)).forEach((q, i) => { q.go = i * EVERY; });
            const fine = [], seed = G.sphere(6), many = Engrave.random(5);
            for (let i = 0; i < 512; i++) { const a = many() * 6.28, d = Math.sqrt(many()) * .2, m = E.M.id(); m[0] = m[5] = m[10] = .036; m[12] = Math.cos(a) * d; m[13] = (i / 511 - .5) * .92; m[14] = Math.sin(a) * d; fine.push([seed, m]); }
            const s = {
                tiles, clock: 0, touched: -99, flow: tiles.length * EVERY * .455, end: tiles.length * EVERY + FALL, picture: 0, noise: false, wantNoise: false, turn: 0, queue: false, run: false, rest: 0, note: '',
                strays: Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, d = .2 + .68 * Math.sqrt((i + .5) / 16); return { x: Math.cos(a) * d, y: Math.sin(a) * d, a: rnd() * 3 }; }),
                glass: curve(GLASS, 5), beads512: G.merge(fine, 'none'),
                cap: G.lathe([[0, 0], [1.62, 0], [1.78, .05], [1.84, .15], [1.78, .25], [1.6, .3], [1.5, .38], [1.36, .42], [0, .42]], 56, { turns: 10 }),
                post: G.lathe([[.15, 0], [.15, .1], [.08, .18], [.075, .5], [.12, .95], [.14, 1.35], [.1, 1.9], [.07, 2.15], [.16, 2.27], [.16, 2.45], [.07, 2.6], [.1, 2.85], [.14, 3.35], [.12, 3.75], [.075, 4.2], [.08, 4.52], [.15, 4.6], [.15, 4.7]], 20),
                leg: G.lathe([[.3, 0], [.3, .12], [.2, .22], [.13, .5], [.17, 1], [.19, 1.5], [.13, 2.3], [.12, 2.7], [.2, 2.85], [.2, 2.95]], 24)
            };
            load(tiles, 0); flipIn(s); return s;
        },
        busy(stage) { const s = stage.state; return s.queue || s.turn > 0 || s.run; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            const done = s.flow >= s.end;
            if (s.queue) { s.flow += dt * 6; if (done && dt) { s.queue = false; s.turn = .0001; s.picture = s.wantNoise ? 0 : (s.picture + 1) % PICTURES.length; load(s.tiles, s.picture); } }
            else if (s.turn) {
                const was = s.turn; s.turn += dt / 2.2;
                if (was < .5 && s.turn >= .5) { s.noise = s.wantNoise; flipIn(s); }
                if (s.turn >= 1) { s.turn = 0; s.flow = -.5; s.rest = 0; s.run = t - s.touched < 9; }
            } else if (!done) { if (s.run || stage.moving) s.flow += dt * (s.run ? 1.15 : .7); }
            else if (dt) { s.run = false; if (stage.moving && t - s.touched > 9) { s.rest += dt; if (s.rest > 3) { s.wantNoise = false; s.queue = true; } } }
            s.flow = Math.min(s.flow, s.end);

            g.ground(30);
            // Stand: a stepped plinth, two turned uprights and an axle at the height of the neck
            g.box(5.7, .32, 2.5, { hatch: 0 }); g.at(0, .32, 0, () => g.box(5.4, .14, 2.2, { hatch: 0 }));
            g.at(0, .155, 1.262, () => g.text('3,072 numbers in, 3,072 out', { size: .25, weight: 700 }));
            for (const k of [-1, 1]) {
                g.at(k * 2.35, .46, 0, () => { g.mesh(s.leg, {}); });
                g.at(k * 2.35, AXLE, 0, () => { g.rz(Math.PI / 2); g.cyl(.24, .36, { mid: true, fill: 'ink' }); });
                g.at(k * 2.05, AXLE, 0, () => { g.rz(Math.PI / 2); g.cyl(.075, .7, { mid: true, tone: .2 }); });
            }
            const half = s.turn ? ease(s.turn) * Math.PI : 0;
            // A crank on the left turns the whole glass over.
            g.at(-2.5, AXLE, 0, () => { g.rx(half + 2.2); g.rz(Math.PI / 2); g.cyl(.07, .3, { tone: .2 }); g.at(0, .26, 0, () => { g.box(.12, .07, .8, { mid: true, tone: .1 }); g.at(0, 0, .34, () => { g.cyl(.075, .42, { fill: 'ink' }); }); }); });

            g.push().move(0, AXLE, 0).rx(half);
            for (const k of [-1, 1]) {
                g.push(); if (k < 0) g.rx(Math.PI); g.at(0, 2.34, 0, () => g.mesh(s.cap, { hatch: 0 })); g.pop();
                for (const z of [-.62, .62]) g.at(k * 1.44, -2.35, z, () => g.mesh(s.post, {}));
                g.at(k * 1.44, 0, 0, () => { g.box(.2, .26, 1.24, { mid: true, tone: .06 }); g.at(k * .12, 0, 0, () => { g.rz(Math.PI / 2); g.cyl(.2, .1, { mid: true }); }); });
            }
            // Only outlines for the glass: its two sides as seen from here, a few rings and a glint
            const yaw = stage.cam.yaw + stage.input.yaw + stage.input.sx * .16, pitch = stage.cam.pitch + stage.input.pitch, vx = Math.sin(yaw) * Math.cos(pitch), vz = Math.cos(half) * Math.cos(yaw) * Math.cos(pitch) - Math.sin(half) * Math.sin(pitch), side = Math.atan2(vz, vx);
            const wall = (a, k, from, to, o) => g.line(s.glass.slice(from, to).map(([r, y]) => [Math.cos(a) * r, y * k, Math.sin(a) * r]), o);
            for (const k of [-1, 1]) {
                for (const a of [-1, 1]) wall(side + a * Math.PI / 2, k, 0, 99, { width: 2.4 });
                wall(side + 1.02, k, 20, 38, { width: 3, alpha: .3 }); wall(side + .86, k, 24, 33, { width: 1.6, alpha: .3 });
                for (const [r, y] of [[.28, .4], [.92, 2.33]]) g.line(Array.from({ length: 40 }, (_, i) => [Math.cos(i / 40 * 6.283) * r, y * k, Math.sin(i / 40 * 6.283) * r]), { closed: true, width: 1.1, alpha: .7 });
            }
            // The code in the neck
            const run = clamp(s.flow, 0, s.end) * .3;
            if (s.noise) { g.push().ry(run * 3); g.mesh(s.beads512, { fill: 'spot' }); g.pop(); }
            else for (let i = 0; i < 32; i++) { const p = (i / 32 + run) % 1, a = i * 2.4, y = (.5 - p) * .92; g.at(Math.cos(a) * .135, y, Math.sin(a) * .135, () => g.ball(.082 * smooth(0, .06, p) * smooth(1, .94, p) + .001, { fill: 'spot' })); }
            g.pop();
            g.at(.92, AXLE, 0, () => {
                g.at(0, 0, -.04, () => { g.rz(Math.PI / 2); g.cyl(.03, 1.2, { mid: true, fill: 'ink' }); }); g.box(.86, .52, .05, { mid: true, tone: -.1 });
                g.at(0, .105, .04, () => g.text(s.noise ? '512' : '32', { size: .3, weight: 800, color: 'spot' })); g.at(0, -.14, .04, () => g.text('numbers', { size: .17, weight: 700 }));
            });

            // Tiles. While the glass turns the picture stays upright, like a seat on a big wheel.
            const cy = Math.cos(half), cz = Math.sin(half), swap = s.turn ? smooth(.35, .65, s.turn) : 0;
            const place = (q, k) => {
                if (s.turn) return [q.x, -MID * cy + q.y, -MID * cz, 1, swap * Math.PI * 2];
                if (k <= 0) return [q.x, MID + q.y, 0, 1, 0];
                if (k >= 1) return [q.x, -MID + q.y, 0, 1, 0];
                if (k < .42) { const u = k / .42; return [q.x * (1 - smooth(0, .8, u)) + Math.sin(q.u) * .1 * u, mix(MID + q.y, .5, u * u), Math.sin(u * Math.PI) * .3, mix(1, .3, smooth(.3, 1, u)), u * q.w * 5]; }
                if (k < .55) return [0, 0, 0, 0, 0]; // it is numbers now
                const u = (k - .55) / .45; return [mix(Math.sin(q.u) * .1, q.x, smooth(.1, 1, u)), mix(-.5, -MID + q.y, 1 - Math.pow(1 - u, 2.2)), Math.sin(u * Math.PI) * .3, mix(.3, 1, smooth(0, .7, u)), (1 - u) * q.w * 5];
            };
            g.push().move(0, AXLE, 0);
            s.tiles.forEach((q) => {
                const k = (s.flow - q.go) / FALL, [x, y, z, size, a] = place(q, k), v = s.turn ? s.turn < .5 ? q.soft : q.dark : k > .5 ? q.soft : q.dark;
                if (size < .01) return;
                g.push().move(x, y, z); if (s.turn) g.ry(a); else g.rz(a); g.scale(size);
                g.box(STEP * .94, STEP * .94, .09, v > .68 ? { mid: true, fill: 'ink', tone: (v - 1) * .5 } : { mid: true, tone: g.pal.dark ? .5 - v * .6 : v * .95 - .1, hatch: Math.PI / 4 }); g.pop();
            });
            // Noise goes in with the picture and does not come out.
            const spin = s.turn ? smooth(.5, .75, s.turn) : 1;
            if (s.noise) s.strays.forEach((q, i) => {
                const k = s.turn ? 0 : (s.flow - (q.y / STEP + 5) / 10 * s.tiles.length * EVERY * .9) / (FALL * .42), u = clamp(k, 0, 1); if (u >= 1) return;
                g.at(mix(q.x, 0, smooth(0, .8, u)), mix((s.turn ? -MID * cy : MID) + q.y, .5, u * u), (s.turn ? -MID * cz : 0) + .13 + Math.sin(u * Math.PI) * .2, () => { g.rz(q.a + u * 4).scale((1 - smooth(.5, 1, u)) * spin + .001); g.box(.17, .17, .07, { mid: true, fill: i % 2 ? 'ink' : 'paper', tone: i % 2 ? 0 : -.2 }); });
            });
            g.pop();
        },
        note(stage) { return stage.state.note || 'A picture goes in at the top. Only 32 numbers fit through the neck, and the picture is rebuilt from them below, a little softer.'; },
        controls: [
            { label: 'Turn it over', run(stage) { const s = stage.state; s.touched = stage.t; if (s.queue || s.turn) return; s.wantNoise = false; s.queue = true; s.note = 'A new picture goes through. The code is 96 times smaller than the image, so fine detail is lost.'; } },
            { label: 'Add noise', run(stage) { const s = stage.state; s.touched = stage.t; if (s.queue || s.turn) return; s.wantNoise = true; s.queue = true; s.note = 'Stray tiles go in and do not come out. The denoising model learned that, with a wider code of 512 numbers.'; } }
        ]
    });
})();
