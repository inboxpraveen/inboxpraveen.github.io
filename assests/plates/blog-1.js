/* Tokens per second on one laptop: a rowing shell whose crew are threads.
   The big rowers are P-cores. Smaller E-core rowers take longer over a stroke, and nobody may start the next one until all are done. */
(function () {
    const { ease, smooth, mix, clamp } = Engrave;
    // Threads and decode speed (tg128, tokens per second) from the sweep in the article.
    const RUNS = [[1, 24.6], [2, 42.4], [4, 53.2], [6, 56.6], [8, 56.6], [12, 49.4], [16, 43.6]];
    const PITCH = .98, SMALL = .76, NEAR = .76, STROKE = 1.9, DRIVE = .4, DECK = .4, LOCK = 1.0, REACH = 1.75;
    const seatX = (i) => i < 8 ? i * PITCH : 8 * PITCH - .12 + (i - 8) * NEAR;
    const tail = -1.95, nose = (seats) => seatX(seats - 1) + 1.75;

    // Where a rower is in the stroke: bent is 1 at the catch and 0 at the finish, wet is 1 while the blade pulls.
    function pose(p, slow, wait) {
        const pull = DRIVE * (1 - wait), end = slow ? pull + wait : pull, go = pull + wait;
        if (p < end) { const k = p / end; return { bent: 1 - smooth(0, 1, k), wet: smooth(0, .1, k) * (1 - smooth(.9, 1, k)) }; }
        return { bent: smooth(go + .03, .985, p), wet: 0 };
    }
    // A round bar from a to b: a matrix for a cylinder that stands on the origin. Writes into out, because it runs hundreds of times a frame.
    function bar(a, b, r, out) {
        const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.sqrt(x * x + y * y + z * z), f = Math.sqrt(x * x + y * y) || 1e-6;
        out[0] = y / f * r; out[1] = -x / f * r; out[2] = 0; out[3] = 0; out[4] = x; out[5] = y; out[6] = z; out[7] = 0;
        out[8] = -x * z / f / l * r; out[9] = -y * z / f / l * r; out[10] = f / l * r; out[11] = 0; out[12] = a[0]; out[13] = a[1]; out[14] = a[2]; out[15] = 1; return out;
    }
    const INK = { fill: 'ink' }, PLAIN = {}, SPOT = { fill: 'spot' }, LEG = { hatch: Math.PI / 2 };

    Engrave.plate('blog-1', {
        title: 'A long racing shell with eight rowers in the middle of a stroke. A flag at the stern reads 56.6 tokens per second',
        view: { at: [.2, .72, 0], dist: 19.8, yaw: .62, pitch: .42, fov: .5, aspect: 1.2, radius: 6.6, centre: [0, .4, 0], floor: 9, sun: [-.6, .8, .35] },
        still: 0,
        setup(E) {
            const G = E.geo, rnd = E.random(7), s = {
                shell: G.grid(56, 20), body: G.lathe([[0, 0], [.15, .01], [.18, .1], [.165, .28], [.215, .5], [.2, .58], [.09, .65], [.07, .72]], 28),
                blade: G.extrude([[0, -.05], [.12, -.1], [.62, -.12], [.66, .1], [.12, .08], [0, .03]]),
                stick: G.cylinder(12), taper: G.cylinder(12, .76), dot: G.sphere(14),
                clock: 0, touched: -99, pick: 4, seats: 8, p: .2, way: 0, marks: [1.6, 6.1], streaks: [], tmp: E.M.id(), bar: E.M.id()
            };
            s.shell.outline = 'hull';
            // Seat, stays and oarlock of one place, for each side of the boat
            s.place = [-1, 1].map((side) => G.merge([[G.box(), new Float32Array([.62, 0, 0, 0, 0, .03, 0, 0, 0, 0, .16, 0, 0, .015, 0, 1])], ...[-.72, -.25].map((x) => [s.stick, bar([x, -.05, .3 * side], [-.5, .27, LOCK * side], .022, new Float32Array(16))]), [s.dot, new Float32Array([.06, 0, 0, 0, 0, .06, 0, 0, 0, 0, .06, 0, -.5, .27, LOCK * side, 1])]]));
            s.here = Array.from({ length: 16 }, (_, i) => i < 8 ? 1 : 0); s.speed = 56.6; s.late = 0;
            for (let i = 0; i < 34; i++) s.streaks.push([rnd() * 14, (i / 33 * 2 - 1) * 5.2 + (rnd() - .5) * .3, .4 + rnd() * .9]);
            return s;
        },
        busy(stage) { const s = stage.state, n = RUNS[s.pick][0]; return Math.abs(s.seats - Math.max(8, n)) > .01 || s.here.some((h, i) => Math.abs(h - (i < n ? 1 : 0)) > .01); },
        draw(g, t, s, stage, dt) {
            const n = RUNS[s.pick][0], k = 1 - Math.exp(-dt * 3.2);
            s.clock += dt; s.speed += (RUNS[s.pick][1] - s.speed) * k; s.seats += (Math.max(8, n) - s.seats) * k;
            if (Math.abs(s.seats - Math.max(8, n)) < .003) s.seats = Math.max(8, n);
            s.here = s.here.map((h, i) => { const to = i < n ? 1 : 0; return clamp(h + Math.sign(to - h) * dt / .6, 0, 1); });
            // Past eight threads the stroke gets longer by the time the fast rowers spend waiting.
            s.late += ((n > 8 ? 1 - RUNS[s.pick][1] / 56.6 : 0) - s.late) * k; const late = s.late;
            const old = s.p; s.p = (s.p + dt / STROKE * (1 - late)) % 1; s.way += dt * s.speed / 56.6 * 2.7;
            const done = DRIVE * (1 - late) + late;
            if (old < done && s.p >= done) { s.marks.pop(); s.marks.unshift(0); }
            s.marks = s.marks.map((m) => m + dt * s.speed / 56.6 * 2.7);

            const long = nose(s.seats) - tail, size = 12 / long * .98, mid = (nose(s.seats) + tail) / 2;
            if (s.shell.long !== long) {
                s.shell.long = long;
                s.shell.set((u, v) => { const e = Math.min(u * long / 2.3, (1 - u) * long / 2.7, 1), w = Math.pow(Math.sin(e * Math.PI / 2), .8), a = -v * Math.PI * 2, y = Math.sin(a); return [tail + u * long, DECK * .5 + (y > 0 ? .16 : .2) * y * mix(.35, 1, w) + (1 - w) * .12, Math.cos(a) * (.36 * w + .012)]; });
            }
            const limb = (geo, a, b, r, mat) => { g.push(); Engrave.M.mul(g.m, bar(a, b, r, s.bar), s.tmp); g.m.set(s.tmp); g.mesh(geo, mat).pop(); }, dot = (p, r, mat) => g.push().move(...p).scale(r).mesh(s.dot, mat).pop();
            g.ground(34);

            // Water going past
            s.streaks.forEach((q) => { const x = 7 - ((q[0] + s.way) % 14), a = smooth(-7, -5, x) * (1 - smooth(5, 7, x)); if (a > .02) g.line([[x - q[2], .01, q[1]], [x - q[2] * .3, .01, q[1] + .03], [x, .01, q[1]]], { width: 1.3, alpha: a * .5 }); });
            for (const [z, from, to] of [[-4.1, -5.6, 3], [4.1, -2.9, 5.2]]) for (let i = 0; i < 4; i++) {
                const span = to - from, x = to - ((i * span / 4 + s.way) % span), b = smooth(from, from + .7, x) * (1 - smooth(to - .7, to, x));
                g.push().move(x, 0, z).scale(b + .001); g.at(0, .1, 0, () => { g.ball(.2, { hatch: 0 }); g.ring(.2, .035, { fill: 'ink' }); }); g.pop();
            }

            g.push().scale(size).move(-mid, 0, 0);
            g.mesh(s.shell, { fill: 'ink' });
            const floor = seatX(s.seats - 1) + .55;
            g.at((floor - .98) / 2, DECK - .06, 0, () => g.box(floor + .98, .05, .46, { hatch: 0 }));
            for (let i = 0; i < 16; i++) {
                if (i >= s.seats - .5) continue;
                const slow = i > 7, side = i % 2 ? 1 : -1, h = s.here[i], f = slow ? SMALL : 1, q = pose(s.p, slow, late), c = q.bent;
                g.push().move(seatX(i), DECK, 0).scale(f);
                g.mesh(s.place[i % 2], INK);
                const lock = [-.5, .27, LOCK * side], turn = mix(-.5, .52, c);
                if (h > 0) {
                    const e = ease(h);
                    g.push().move(...lock).scale(e * .999 + .001);
                    const down = Math.asin((lock[1] + DECK / f - mix(.26, .04, q.wet)) / REACH), ax = Math.sin(turn), az = Math.cos(turn) * side, at = (d) => [ax * d * Math.cos(down), -Math.sin(down) * d, az * d * Math.cos(down)];
                    limb(s.stick, at(-.98), at(REACH), .028, PLAIN); limb(s.stick, at(-.98), at(-.55), .04, INK);
                    g.push().move(...at(REACH - .04)).ry(Math.atan2(ax, az) - Math.PI / 2).rz(-down).rx(mix(1.35, 0, smooth(0, .5, q.wet))).scale(1, 1.25, .035); g.mesh(s.blade, { fill: 'spot' }); g.pop();
                    const grip = [at(-.93), at(-.7)].map((p) => [p[0] + lock[0], p[1] + lock[1], p[2] + lock[2]]);
                    g.pop();
                    // Rower, facing the stern
                    g.push().move(0, (1 - e) * .9, 0).scale(e + .001);
                    const hip = [mix(.1, -.25, c), .13, 0], lean = mix(.38, -.42, c), top = .6, mat = slow ? SPOT : PLAIN;
                    for (const z of [-.1, .1]) {
                        const foot = [-.72, .1, z], d = (hip[0] - foot[0]) / 2, knee = [foot[0] + d, .13 + Math.sqrt(Math.max(.0004, .1764 - d * d)), z * 1.25];
                        limb(s.taper, [hip[0], hip[1], z * .9], knee, .08, LEG); dot(knee, .064, PLAIN); limb(s.taper, knee, foot, .061, LEG); g.push().move(foot[0] - .03, .04, z).box(.08, .17, .1, INK).pop();
                    }
                    g.push().move(hip[0], .05, 0).rz(-lean);
                    g.mesh(s.body, mat); g.at(-.015, .85, 0, () => g.ball(.165, mat));
                    g.push().ry(.85).move(0, .37, .222); g.text(slow ? 'E' : 'P', { size: slow ? .45 : .42, weight: 800, color: slow ? 'paper' : 'ink', back: slow ? 'spot' : 'paper' }); g.pop();
                    g.pop();
                    for (const z of [-1, 1]) {
                        const sh = [hip[0] + Math.sin(lean) * top, .05 + Math.cos(lean) * (top - .05), z * .2], hand = grip[z * side > 0 ? 1 : 0], away = Math.hypot(hand[0] - sh[0], hand[1] - sh[1], hand[2] - sh[2]);
                        const bend = Math.sqrt(Math.max(0, .1 - away * away / 4)), el = [(sh[0] + hand[0]) / 2 + bend * .55, (sh[1] + hand[1]) / 2 - bend * .75, (sh[2] + hand[2]) / 2 + z * bend * .4];
                        dot(sh, .07, mat); limb(s.taper, sh, el, .057, PLAIN); dot(el, .046, PLAIN); limb(s.taper, el, hand, .046, PLAIN); dot(hand, .055, PLAIN);
                    }
                    g.pop();
                    // The swirl each blade leaves behind
                    s.marks.forEach((m) => {
                        const x = -.5 - Math.sin(.5) * REACH - m / size / f, z = side * (LOCK + REACH * .86), a = (1 - smooth(1.2, 5, m)) * e, r = .16 + m * .05; if (a < .03 || m < .02) return;
                        const ring = []; for (let j = 0; j < 12; j++) ring.push([x + Math.cos(j / 6 * Math.PI) * r * 1.5, (.012 - DECK * size) / size / f, z + Math.sin(j / 6 * Math.PI) * r]); g.line(ring, { width: 1.4, alpha: a * .8, closed: true });
                    });
                }
                g.pop();
            }
            g.pop();

            // The flag stays the same size whatever the length of the boat.
            g.push().move((tail + .75 - mid) * size, .3 * size, 0); g.cyl(.035, 3.5, { fill: 'ink' }); g.at(0, 3.52, 0, () => g.ball(.08, { fill: 'ink' }));
            g.move(0, 2.75, 0).ry(stage.cam.yaw + stage.input.yaw); g.at(1.42, 0, 0, () => { g.box(2.8, 1.3, .04, { mid: true, hatch: Math.PI / 2, tone: -.55 }); g.at(0, .17, .035, () => g.text(RUNS[s.pick][1].toFixed(1), { size: .92, weight: 800, both: true })); g.at(0, -.42, .035, () => g.text('tokens per second', { size: .31, weight: 650, both: true })); });
            g.pop();
        },
        note(stage) {
            const s = stage.state, [n, v] = RUNS[s.pick]; if (s.touched < 0) return 'Each rower is a thread. Eight P-cores pull together. Add more threads and slower E-core rowers get in.';
            const lead = 'In one quiet run, ' + n + (n > 1 ? ' threads' : ' thread') + ' gave ' + v + ' tokens per second. ';
            return lead + (n < 6 ? 'Every rower you add helps.' : n === 6 ? 'Two more rowers will not make it any faster.' : n === 8 ? 'One for each P-core. This is as fast as it goes.' : n === 12 ? 'The E-cores finish last, and the other eight have to wait.' : 'It is the Windows default on this laptop. The P-cores finish first and wait.');
        },
        controls: [{ type: 'range', label: 'Threads', min: 0, max: RUNS.length - 1, step: 1, value: 4, format: (v) => String(RUNS[v][0]), set(v, stage) { const s = stage.state; s.pick = clamp(Math.round(v), 0, RUNS.length - 1); s.touched = stage.t; } }]
    });
})();
