/* Before you tune anything: a water wheel with hanging pails.
   The stream is memory bandwidth and barely changes. The size of a pail is the bytes one token reads, so small pails tip more often. */
(function () {
    const { ease, smooth, mix, clamp, TAU } = Engrave;
    // Measured on the CPU with eight threads: megabytes read per token, tokens per second, GB/s used.
    const MODELS = [
        ['Gemma-3-1B', 1063, 34.9, 37, 'Gemma-3-1B reads 1,063 MB for every token, so its pails are big and tip slowly. The wheel is shown 50 times slower.'],
        ['Qwen3-0.6B', 633, 56.5, 36, 'Qwen3-0.6B reads 633 MB for every token. Nearly the same stream now fills more pails a second.'],
        ['Granite MoE', 458, 73.8, 34, 'This Granite has 1,421 MB in its file, but one token only reads 458 MB. The pails follow what is read.'],
        ['Mamba-130M', 141, 216.6, 31, 'Mamba-130M reads only 141 MB for every token, so it makes 216.6 a second. The wheel is still shown 50 times slower.']
    ];
    const N = 10, GAP = TAU / N, R = 1.85, HUB = 3.6, SLOW = 50, DROP = 2.62;
    const size = (i) => Math.cbrt(MODELS[i][1] / MODELS[0][1]) * .94;
    const tip = (a) => smooth(2.3, 2.75, a) * (1 - smooth(3.2, 3.8, a)) * 2.1;
    const comma = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
    // The chute under the wheel: it slopes down to the bowl on the right.
    const floor = (x) => 1.02 - (x - .2) * .16;

    Engrave.plate('blog-2', {
        title: 'A water wheel with ten hanging pails. A stream fills them at the top, and each one tips a single ball into a chute at the bottom',
        view: { at: [0, 2.98, 0], dist: 17.9, yaw: .5, pitch: .24, fov: .5, aspect: 1.2, radius: 5, centre: [0, 2.9, 0], floor: 8, sun: [-.5, .85, .75] },
        still: 0,
        setup(E) {
            const G = E.geo, place = (x, y, z, sx, sy, sz, a) => { const m = E.M.id(), c = Math.cos(a || 0), s = Math.sin(a || 0); m[0] = c * sx; m[1] = s * sx; m[4] = -s * sy; m[5] = c * sy; m[10] = sz; m[12] = x; m[13] = y; m[14] = z; return m; };
            const lie = (r0, r1, d) => { const m = E.M.id(); m[5] = 0; m[6] = 1; m[9] = -1; m[10] = 0; return [G.lathe([[r0, -d], [r1, -d], [r1, d], [r0, d], [r0, -d]], 60, { smooth: false }), m]; };
            const side = [lie(R - .13, R + .13, .05), lie(.26, .42, .09)];
            for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * TAU; side.push([G.box(), place(Math.cos(a) * 1.07, Math.sin(a) * 1.07, 0, 1.36, .13, .07, a)]); }
            return {
                clock: 0, touched: -99, model: 0, k: size(0), speed: 1, angle: GAP * .22, gate: 0, shut: false, balls: [{ t: .24, x: 1.12, y: 1.62 }, { t: 1.12, x: 1.12, y: 1.62 }],
                side: G.merge(side),
                pail: G.lathe([[0, -.7], [.36, -.7], [.37, -.68], [.49, .22], [.53, .24], [.53, .29], [.46, .29], [.36, -.58], [0, -.58]], 20, { smooth: false }),
                hoop: G.torus(.035, 8, 40),
                bowl: G.lathe([[0, 0], [.42, 0], [.42, .06], [.3, .1], [.5, .22], [.68, .44], [.74, .68], [.7, .7], [.62, .48], [.4, .26], [0, .2]], 44),
                fall: Object.assign(G.grid(6, 10).set((u, v) => [.1 + v * .5 - (1 - v) * v * .1, 6.36 - v * v * 1.16, (u - .5) * mix(.8, .42, v)]), { outline: 'hull' })
            };
        },
        busy(stage) { const s = stage.state; return stage.t - s.touched < 5; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            if (s.shut && stage.moving && t - s.touched > 9) s.shut = false;
            const m = MODELS[s.model], live = stage.moving || t - s.touched < 5, c = s.clock;
            s.k += (size(s.model) - s.k) * (1 - Math.exp(-dt * 5));
            s.gate = clamp(s.gate + (s.shut ? dt : -dt) / .6, 0, 1);
            s.speed += ((s.shut ? 0 : 1) - s.speed) * (1 - Math.exp(-dt * 3));
            if (live && dt) {
                const before = Math.floor((s.angle - DROP) / GAP); s.angle += dt * GAP * m[2] / SLOW * s.speed;
                if (Math.floor((s.angle - DROP) / GAP) > before && s.balls.length < 14) s.balls.push({ t: 0, x: 1.12 - (1 - s.k) * .2, y: 1.62 });
                if (s.angle > TAU) s.angle -= TAU;
                s.balls.forEach((b) => { b.t += dt; });
                s.balls = s.balls.filter((b) => b.t < 1.95);
            }
            g.ground(30);
            g.box(7.1, .26, 3, { hatch: 0 });

            // The channel that brings the stream
            g.push().move(-1.72, 6.18, 0).rz(-.045);
            g.box(3.7, .08, 1.02, { hatch: 0 });
            for (const z of [-.5, .5]) g.at(0, 0, z, () => g.box(3.7, .52, .08, { hatch: 0, bare: true }));
            g.at(0, .08, 0, () => g.box(3.72, .22, .88, { fill: 'ink', hatch: 0 }));
            for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = ((j / 4 + i * .13 + c * .35 * (1 - s.gate)) % 1) * 3.2 - 1.75; g.line([[x, .31, -.34 + i * .17], [x + .42, .31, -.34 + i * .17]], { width: 1.4, color: 'paper' }); }
            g.at(-.08, .25, .552, () => g.text('bandwidth used, ' + m[3] + ' GB/s', { size: .25, weight: 700 }));
            for (const z of [-.5, .5]) g.at(1.5, .5, z, () => g.box(.16, .42, .1, { hatch: Math.PI / 2 }));
            g.at(1.5, .1 + (1 - s.gate) * .26, 0, () => { g.box(.07, .46, .88, {}); });
            g.pop();
            for (const x of [-3.05, -2.1]) for (const z of [-.42, .42]) g.at(x, .26, z, () => g.box(.17, 5.95 - (x + 3) * .04, .17, { hatch: Math.PI / 2 }));
            for (const [y, a] of [[1.5, .9], [3.5, -.9]]) g.at(-2.57, y + .3, .42, () => { g.rz(a); g.box(1.5, .1, .1, { mid: true, tone: .1 }); });
            if (s.gate < .98) {
                g.push().scale(1, 1, 1 - s.gate * .97); g.mesh(s.fall, { fill: 'ink', hatch: Math.PI / 2 });
                for (let i = 0; i < 4; i++) g.line([0, .34, .67, 1].map((q) => { const v = clamp(((c * 1.5 + i * .27) % 1) * .75 + q * .25, 0, 1); return [.115 + v * .5 - (1 - v) * v * .1, 6.375 - v * v * 1.16, (i - 1.5) * .15]; }), { width: 1.5, color: 'paper' });
                g.pop();
            }

            // Bearings
            for (const z of [-1.02, 1.02]) {
                g.at(0, .26, z, () => { g.box(1.5, .16, .34, { hatch: 0 }); g.at(0, .16, 0, () => g.box(.3, HUB - .55, .22, { hatch: Math.PI / 2 })); });
                for (const k of [-1, 1]) g.at(k * .36, .78, z, () => { g.rz(k * .62); g.box(.13, .95, .14, { mid: true, hatch: Math.PI / 2 }); });
                g.at(0, HUB, z, () => { g.rx(Math.PI / 2); g.cyl(.27, .26, { mid: true }); });
            }
            g.at(0, HUB, 0, () => { g.rx(Math.PI / 2); g.cyl(.11, 2.6, { mid: true, fill: 'ink' }); });

            // The wheel
            for (const z of [-.68, .68]) g.at(0, HUB, z, () => { g.rz(-s.angle); g.mesh(s.side, { hatch: 0, tone: z > 0 ? 0 : .12 }); });
            g.at(0, HUB, 0, () => { g.rx(Math.PI / 2); g.cyl(.2, 1.3, { mid: true, tone: .1 }); });
            for (let i = 0; i < N; i++) {
                const a = (s.angle + i * GAP) % TAU, x = Math.sin(a) * R, y = HUB + Math.cos(a) * R, turn = tip(a), k = s.k;
                const full = smooth(.2, .55, a) * (1 - smooth(2.4, 2.72, a));
                g.push().move(x, y, 0);
                g.push().rx(Math.PI / 2); g.cyl(.045, 1.62, { mid: true, fill: 'ink' }); g.pop();
                g.rz(-turn + Math.sin(c * 2 + i) * .03).scale(k);
                g.mesh(s.pail, { hatch: 0 });
                for (const [h, r] of [[-.5, .4], [.02, .472]]) g.at(0, h, 0, () => g.sized(s.hoop, r, r, r, { fill: 'ink' }));
                if (full > .02) g.at(0, mix(-.55, .16, full), 0, () => g.cyl(mix(.37, .445, full), .02, { fill: 'ink' }));
                g.scale(1 / k);
                if (a > .3 && a < DROP) g.at(0, (mix(-.5, .2, full) * k) + .09 * smooth(.3, .5, a), 0, () => g.ball(.17 * smooth(.3, .5, a) + .001, { fill: 'spot' }));
                g.pop();
                // What pours out of a tipping pail
                const out = smooth(2.42, 2.55, a) * (1 - smooth(2.95, 3.15, a));
                if (out > .02) for (let j = 0; j < 7; j++) {
                    const lip = [x + Math.cos(turn) * .3 * k + Math.sin(turn) * .32 * k, y - Math.sin(turn) * .46 * k + .02], z = (j - 3) * .1 * k, f = (c * 1.7 + j * .37) % .3;
                    g.line([0, .25, .5, .75, 1].map((q) => [lip[0] + .42 * q, mix(lip[1], floor(lip[0] + .42) + .1, q * q), z]), { width: 1.2 + f * 5, alpha: out });
                }
            }

            // Tokens run down the chute into the bowl
            g.push().move(1.28, floor(1.28), 0).rz(-Math.atan(.16));
            g.box(2.14, .08, 1, { hatch: 0 }); for (const z of [-.48, .48]) g.at(0, 0, z, () => g.box(2.14, .3, .07, { hatch: 0 }));
            g.at(-1.03, 0, 0, () => g.box(.07, .3, 1, {})); g.pop();
            for (const x of [.6, 1.95]) for (const z of [-.4, .4]) g.at(x, .26, z, () => g.box(.12, floor(x) - .28, .12, { hatch: Math.PI / 2 }));
            s.balls.forEach((b) => {
                const f = .36, land = b.x + .3; let x, y;
                if (b.t < f) { const q = b.t / f; x = mix(b.x, land, q); y = mix(b.y, floor(land) + .26, q * q); }
                else if (b.t < 1.55) { const q = (b.t - f) / (1.55 - f); x = mix(land, 2.5, q * (.55 + .45 * q)); y = floor(x) + .26 + Math.abs(Math.sin(q * 7)) * .12 * (1 - smooth(0, .4, q)); }
                else { const q = (b.t - 1.55) / .4; x = mix(2.5, 3.1, q); y = mix(floor(2.5) + .26, .58, q * q); }
                g.at(x, y, 0, () => g.ball(.17, { fill: 'spot' }));
            });
            g.at(3.12, .26, 0, () => { g.sized(s.bowl, 1, .58, 1, {}); for (const [x, y, z] of [[-.2, .3, .14], [.16, .3, .2], [0, .3, -.2], [.3, .34, -.1], [.02, .5, .04]]) g.at(x, y, z, () => g.ball(.17, { fill: 'spot' })); });

            // The board
            g.push().move(-2.42, .26, 1.1).ry(.22);
            for (const x of [-.7, .7]) g.at(x, 0, -.05, () => g.box(.12, .4, .12, {}));
            g.at(0, .3, 0, () => { g.rx(-.08); g.box(2.1, 1.75, .1, { tone: -.1, hatch: 0, bare: true }); g.move(0, 0, .065);
                g.at(0, 1.5, 0, () => g.text(m[0], { size: .25, weight: 700 }));
                g.line([[-.9, 1.32, 0], [.9, 1.32, 0]], { width: 1.4 });
                g.at(0, 1.07, 0, () => g.text(comma(m[1]) + ' MB', { size: .37, weight: 800 })); g.at(0, .8, 0, () => g.text('read for one token', { size: .19, weight: 600 }));
                g.at(0, .48, 0, () => g.text(String(m[2]), { size: .37, weight: 800, color: 'spot' })); g.at(0, .2, 0, () => g.text('tokens a second', { size: .19, weight: 600 })); });
            g.pop();
        },
        note(stage) { const s = stage.state; return s.shut ? 'No stream, no tokens. However good the wheel is, it only turns as fast as memory can feed it.' : s.touched >= 0 ? MODELS[s.model][4] : 'The stream is memory bandwidth. A pail holds the bytes one token has to read, and tips out one token. Shown 50 times slower.'; },
        controls: [
            { type: 'choice', label: 'Model', options: MODELS.map((m) => m[0]), value: 0, set(i, stage) { const s = stage.state; s.model = i; s.shut = false; s.touched = stage.t; } },
            { label: 'Move the gate', run(stage) { const s = stage.state; s.shut = !s.shut; s.touched = stage.t; } }
        ]
    });
})();
