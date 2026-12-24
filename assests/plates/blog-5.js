/* Who spoke when: four people at a round table. The meeting runs round the table top as a ring of blocks.
   Each block wears the look of the speaker the system picked, and each turn carries that speaker's number. */
(function () {
    const { ease, clamp, TAU } = Engrave;
    const TOP = 1.5, SEAT = 3.3, RING = 1.86, SLOT = 46;
    const SEATS = [-1.13, 1.13, 2.36, -2.36]; // where each person sits, seen from above, 0 is nearest to the reader
    // The meeting: who really speaks, and for how many windows.
    const TURNS = [[0, 6], [1, 4], [2, 5], [0, 4], [3, 6], [1, 4], [2, 4], [3, 5]];
    // What the system decides at each threshold: one speaker number for every turn.
    const HEARD = [[1, 1, 1, 1, 1, 1, 1, 1], [1, 2, 1, 1, 4, 2, 1, 4], [1, 2, 3, 1, 4, 2, 3, 4], [1, 2, 3, 5, 4, 2, 3, 4], [1, 2, 3, 5, 4, 6, 7, 8]];
    const NAMES = ['far too low', 'a bit low', 'about right', 'a bit high', 'far too high'];
    const NOTES = [
        'The threshold is far too low. Every voice counts as the same one, so the whole meeting goes to speaker 1.',
        'A bit low. Two people are merged into one speaker, and every turn of one of them is now wrong.',
        'About right. Four people get four numbers, so you can read round the table who spoke when.',
        'A bit high. One person is split into two speakers, which costs less than merging two people.',
        'Far too high. Every turn gets a new number, so nobody is recognised when they speak again.'
    ];
    const LOOK = [{ tone: -.12 }, { fill: 'ink', tone: -.12 }, { fill: 'spot' }, { tone: -.12 }]; // the fourth one also wears stripes
    // The meeting starts at the far side of the table and runs clockwise.
    const angle = (k) => Math.PI - k / SLOT * TAU;
    const OWNER = [0, 0, 1, 2, 3, 0, 1, 2, 3]; // speaker number to look. Numbers above 4 are fragments and get a cap.

    Engrave.plate('blog-5', {
        title: 'Four people sit round a table with a microphone in the middle. A ring of blocks on the table shows the meeting in order, and each block matches the person who was speaking',
        view: { at: [-.1, 1.42, 0], dist: 15.2, yaw: .1, pitch: .66, fov: .5, aspect: 1.2, radius: 4.6, centre: [0, 1.2, 0], floor: 6.5, sun: [-.5, .9, .55] },
        still: 0,
        setup(E) {
            const G = E.geo, M = E.M.id(), blocks = [], signs = [], rnd = E.random(11); let k = .5;
            TURNS.forEach(([who, n], turn) => {
                for (let i = 0; i < n; i++) blocks.push({ turn, who, a: angle(k + i), h: .16 + Math.pow(Math.sin((i + .7) / (n + .4) * Math.PI), .7) * (.24 + rnd() * .22), up: 0, voice: 0 });
                signs.push({ a: angle(k + (n - 1) / 2), from: k - .5, to: k + n - .5, n: HEARD[2][turn], turnk: 1 }); k += n + 1;
            });
            const arm = (x) => G.tube((t) => { const a = [x * .5, 1.98, .06], b = [x * .74, 1.52, .3], c = [x * .4, 1.62, .98], u = 1 - t; return [0, 1, 2].map((q) => u * u * a[q] + 2 * u * t * b[q] + t * t * c[q]); }, (t) => .15 - t * .05, 18, 10);
            return {
                blocks, signs,
                body: G.lathe([[0, .86], [.44, .86], [.52, .96], [.5, 1.3], [.47, 1.6], [.53, 1.88], [.5, 2.08], [.36, 2.23], [.18, 2.3], [.15, 2.4], [.15, 2.55]], 32),
                arms: G.merge([[arm(1), M], [arm(-1), M]], 'hull'),
                back: G.tube((t) => { const a = Math.PI + (t - .5) * 2.5; return [Math.sin(a) * .66, 1.72, Math.cos(a) * .66]; }, .06, 24, 8),
                table: G.lathe([[0, TOP - .2], [2.4, TOP - .2], [2.52, TOP - .15], [2.55, TOP - .06], [2.5, TOP], [0, TOP]], 72, { smooth: false }),
                leg: G.lathe([[1.15, 0], [1.15, .08], [.8, .16], [.34, .3], [.22, .55], [.22, .9], [.4, 1.12], [.7, 1.3]], 36),
                neck: G.tube((t) => [0, .1 + t * .8, Math.sin(t * 1.5) * .22], .045, 16, 8),
                clock: 0, touched: -99, level: 2, hand: 9.4, spin: 0, who: -1, show: 0, note: ''
            };
        },
        busy(stage) { const s = stage.state; return s.spin > 0 || s.show > 0 || s.signs.some((q) => q.turnk < 1); },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            // The hand walks through the meeting. It slows to a stroll when nobody asked for it.
            const fast = s.spin > 0 ? Math.min(s.spin, dt * 5.2) : 0; s.spin -= fast;
            s.hand = (s.hand + fast + (stage.moving && !fast && t - s.touched > 9 ? dt * 1.5 : 0)) % SLOT;
            s.show = Math.max(0, s.show - dt);
            const now = s.signs.findIndex((q) => s.hand >= q.from && s.hand < q.to), talker = now < 0 ? -1 : TURNS[now][0], heard = HEARD[s.level], still = stage.opts.passive;
            g.ground(30);

            g.mesh(s.leg, { hatch: 0 });
            g.mesh(s.table, { hatch: 0, tone: -.08 });
            for (const r of [RING - .36, RING + .34]) g.at(0, TOP + .002, 0, () => g.line(s.circle || (s.circle = Array.from({ length: 72 }, (_, i) => [Math.sin(i / 72 * TAU), 0, Math.cos(i / 72 * TAU)])).map((p) => [p[0] * r, 0, p[2] * r]), { closed: true, width: 1, alpha: .55 }));

            // The people
            SEATS.forEach((a, i) => {
                const lean = s.lean || (s.lean = [0, 0, 0, 0]); lean[i] += ((i === talker ? 1 : 0) - lean[i]) * (1 - Math.exp(-dt * 6));
                const mat = { ...LOOK[i], hatch: 0 }, over = stage.input.over === i; if (over) mat.tone = (mat.tone || 0) - .12;
                g.push().move(Math.sin(a) * SEAT, 0, Math.cos(a) * SEAT).ry(a + Math.PI);
                g.cyl(.4, .07, {}); g.at(0, .07, 0, () => g.cyl(.08, .66, { hatch: Math.PI / 2 })); g.at(0, .72, 0, () => g.cyl(.52, .14, { tone: .12 }));
                g.mesh(s.back, { fill: 'ink' }); for (const q of [-.55, .55]) g.at(Math.sin(Math.PI + q) * .66, .78, Math.cos(Math.PI + q) * .66, () => g.cyl(.045, .94, { fill: 'ink' }));
                g.move(0, .8, 0).rx(.035 + lean[i] * .1).move(0, -.8, 0);
                g.mesh(s.body, mat); g.mesh(s.arms, mat);
                if (i === 3) for (const [y, r] of [[1.12, .515], [1.4, .49], [1.68, .485], [1.95, .53]]) g.at(0, y, 0, () => { g.scale(1, 1.6, 1); g.ring(r, .045, { fill: 'ink' }); });
                for (const x of [-.4, .4]) g.at(x, 1.62, .98, () => g.ball(.115, { tone: -.12 }));
                g.at(0, 2.72 + lean[i] * .03 * Math.sin(s.clock * 9), .02, () => { g.ball(.35, { tone: -.12, hatch: 0 }); if (!still) g.hit(i, .5); });
                g.at(0, 1.7, 0, () => { if (!still) g.hit(i, .6); });
                g.pop();
            });

            // A new threshold turns the changed blocks and numbers over
            s.signs.forEach((q, i) => {
                if (q.n !== heard[i]) { q.was = q.n; q.n = heard[i]; q.turnk = 0; }
                q.turnk = Math.min(1, q.turnk + dt / .55);
            });
            // The meeting, one block for each short window of speech
            s.blocks.forEach((b) => {
                const v = heard[b.turn], q = s.signs[b.turn], shown = q.turnk < .5 ? q.was : v, look = OWNER[shown], live = b.turn === now;
                const want = (s.show > 0 && b.who === s.who ? .34 : 0) + (live ? .05 : 0); b.up += (want - b.up) * (1 - Math.exp(-dt * 8));
                const h = b.h * (1 + (live ? Math.sin(s.clock * 11 + b.a * 40) * .12 : 0)), w = .2, d = .46;
                g.push().ry(b.a).move(0, TOP + b.up, RING);
                if (q.turnk < 1) g.move(0, h / 2, 0).rx(ease(q.turnk) * Math.PI).move(0, -h / 2, 0);
                g.box(w, h, d, { ...LOOK[look], hatch: Math.PI / 2 });
                if (look === 3) for (let k = .07; k < h - .03; k += .13) g.at(0, k, 0, () => g.box(w + .02, .055, d + .02, { fill: 'ink' }));
                if (shown > 4) g.at(0, h, 0, () => g.box(w + .03, .07, d + .03, { fill: look === 1 ? 'paper' : 'ink' }));
                g.pop();
            });
            // A number stands behind each turn
            s.signs.forEach((q, i) => {
                const r = 1.24, yaw = stage.cam.yaw + stage.input.yaw + stage.input.sx * .16;
                g.push().move(Math.sin(q.a) * r, TOP, Math.cos(q.a) * r).ry(yaw + (q.turnk < 1 ? ease(q.turnk) * TAU : 0));
                g.cyl(.13, .04, { fill: 'ink' }); g.cyl(.03, .34, { fill: 'ink' });
                g.at(0, .54, 0, () => { g.rx(-.45); g.push().rx(Math.PI / 2); g.cyl(.25, .06, { mid: true, tone: i === now ? 0 : -.15, fill: i === now ? 'ink' : 'paper' }); g.pop(); g.at(0, 0, .045, () => g.text(q.turnk < .5 ? q.was : q.n, { size: .4, weight: 800, color: i === now ? 'paper' : 'ink', back: i === now ? 'ink' : 'paper' })); });
                g.pop();
            });

            // The microphone, and the hand that shows where in the meeting we are
            g.at(0, TOP, 0, () => {
                g.cyl(.42, .1, { fill: 'ink' }); g.mesh(s.neck, { fill: 'ink' });
                g.at(0, .98, .25, () => { g.ball(.2, { tone: .25, hatch: 0 }); g.push().rx(1.2); g.ring(.2, .03, { fill: 'ink' }); g.pop(); });
                g.push().ry(angle(s.hand)).move(0, .115, 0); g.at(0, 0, .75, () => g.box(.07, .04, 1.36, { fill: 'spot' })); g.cyl(.12, .06, { fill: 'spot' }); g.pop();
            });
        },
        pick(i, stage) {
            const s = stage.state, said = HEARD[s.level].filter((_, k) => TURNS[k][0] === i); s.touched = stage.t; s.who = i; s.show = 2.6;
            s.note = said[0] === said[1] ? 'This person speaks twice. The system calls them speaker ' + said[0] + ' both times.' : 'This person speaks twice. The system calls them speaker ' + said[0] + ' and then speaker ' + said[1] + '.';
        },
        note(stage) { const s = stage.state; return s.note || (s.touched < 0 ? 'Each number is a speaker the system heard, in order round the table. Change the threshold and see who gets mixed up.' : NOTES[s.level]); },
        controls: [
            { type: 'range', label: 'Clustering threshold', min: 0, max: 4, step: 1, value: 2, format: (v) => NAMES[Math.round(v)], set(v, stage) { const s = stage.state; s.level = clamp(Math.round(v), 0, 4); s.note = ''; s.touched = stage.t; } },
            { label: 'Play the meeting', run(stage) { const s = stage.state; s.spin = SLOT; s.note = ''; s.touched = stage.t; } }
        ]
    });
})();
