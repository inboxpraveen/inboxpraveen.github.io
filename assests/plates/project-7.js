/* AudioFP: a turntable that looks for one short pattern in a long recording.
   Time runs along the groove, so every mark lights exactly when the needle gets to it. */
(function () {
    const { ease, smooth, mix, clamp, TAU } = Engrave;
    const LONG = 120, TURNS = 4.5, OUTER = 2.3, INNER = 1.2, DECK = 1.02, TOP = DECK + .47; // the record's surface
    const HUB = [-1.12, .12], POST = [2.72, -1.95], REACH = 4.55, SPAN = 1.6;
    const TIMES = [10, 31, 70, 100], CLIP = 30, clock = (t) => Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0');
    // The pattern: a few peaks, always the same distance apart. [along the groove, across it]
    const PINS = [[-.46, .12], [-.27, -.17], [-.04, .2], [.13, -.08], [.31, .17], [.47, -.15]];

    const dx = HUB[0] - POST[0], dz = HUB[1] - POST[1], GAP = Math.hypot(dx, dz), TOHUB = Math.atan2(dx, dz);
    const radius = (t) => mix(OUTER, INNER, t / LONG), along = (t) => TAU * TURNS * t / LONG;
    const armAt = (r) => TOHUB + Math.acos(clamp((GAP * GAP + REACH * REACH - r * r) / (2 * GAP * REACH), -1, 1));
    const needle = (yaw) => Math.atan2(POST[0] + Math.sin(yaw) * REACH - HUB[0], POST[1] + Math.cos(yaw) * REACH - HUB[1]);
    const platter = (t) => needle(armAt(radius(t))) - along(t);
    const REST = armAt(3.18);

    // Lift the arm, carry it over, and bring the right part of the record round under it.
    function seek(s, t, next) {
        const goal = t === null ? s.turn - 1.2 : platter(t); let end = goal;
        while (end > s.turn - 1.2) end -= TAU;
        s.move = { k: 0, yaw: s.yaw, turn: s.turn, toYaw: t === null ? REST : armAt(radius(t)), toTurn: t === null ? goal : end, t, next };
        s.mode = 'move';
    }
    function search(s) { s.found = TIMES.map(() => 0); s.clip = 0; s.kind = 'pattern'; seek(s, 4, 'play'); s.note = 'The needle runs through the whole recording and listens for the pattern on the small tile.'; }
    function identify(s) { s.found = TIMES.map(() => 0); s.clip = 0; s.kind = 'clip'; seek(s, CLIP, 'listen'); s.note = 'Now it only has a three second clip. Which recording is it from, and where in it?'; }

    Engrave.plate('project-7', {
        title: 'A turntable playing one long recording. The same small cluster of pins stands in four places on the record, and two of them have been found',
        view: { at: [.12, .62, .1], dist: 16.6, yaw: -.12, pitch: .7, fov: .5, aspect: 1.2, radius: 5.2, centre: [0, .6, 0], floor: 7.5, sun: [-.6, .9, .45] },
        still: 0,
        setup(E) {
            const G = E.geo, M = E.M, rnd = E.random(7);
            const turn = (p, seg) => G.lathe(p.flatMap((q) => q[2] ? [q.slice(0, 2), q.slice(0, 2)] : [q]), seg || 40, { turns: 8 });
            const put = (x, y, z, sx, sy, sz, a) => { const m = M.id(), c = Math.cos(a || 0), n = Math.sin(a || 0); m[0] = c * sx; m[2] = -n * sx; m[5] = sy; m[8] = n * sz; m[10] = c * sz; m[12] = x; m[13] = y; m[14] = z; return m; };
            const slab = (w, d, r) => { const p = []; for (const [x, y, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 6; i++) { const b = (a + i / 6) * Math.PI / 2; p.push([x * (w / 2 - r) + Math.cos(b) * r, y * (d / 2 - r) + Math.sin(b) * r]); } return G.extrude(p); };
            const gear = (n, d) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i % 2 ? 1 : 1 - d; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return G.extrude(p); };
            const pin = G.cylinder(12, .7), box = G.box(), dots = [], pins = [], tile = [];
            for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; dots.push([box, put(Math.sin(a) * 2.725, .16, Math.cos(a) * 2.725, .1, .12, .05, a)]); }
            // Everything else that was said on the recording
            const spot = (t) => [Math.sin(along(t)) * radius(t), Math.cos(along(t)) * radius(t)];
            for (let i = 0; i < 130; i++) { const t = 1 + rnd() * 117, [x, z] = spot(t); if (TIMES.some((q) => { const c = spot(q + SPAN / 2); return Math.hypot(c[0] - x, c[1] - z) < .72; })) continue; pins.push([pin, put(x, 0, z, .028, .045, .028)]); }
            PINS.forEach(([a, b]) => tile.push([pin, put(a, 0, b, .078, .13, .078)]));
            const groove = []; for (let i = 0; i <= 260; i++) { const t = i / 260 * LONG, [x, z] = spot(t); groove.push([x, .004, z]); }
            const s = {
                clock: 0, touched: -99, wait: 0, mode: 'play', kind: 'pattern', t: 44.6, clip: 0, found: [1, 1, 0, 0], ping: 0, lift: 0, move: null, note: '',
                body: slab(7.6, 5.9, .42), lid: slab(7.72, 6.02, .46), knurl: gear(30, .07), groove, dots: G.merge(dots), pins: G.merge(pins), cluster: G.merge(tile), tile: slab(1.5, 1.16, .14), pad: slab(1.2, .56, .14),
                foot: turn([[.34, 0], [.4, .05], [.4, .12, 1], [.26, .16, 1], [.26, .24]], 28),
                platter: turn([[2.5, 0, 1], [2.7, .03], [2.72, .08, 1], [2.72, .27, 1], [2.66, .32, 1], [0, .32]], 72),
                record: turn([[0, 0], [2.5, 0, 1], [2.54, .035], [2.5, .07, 1], [0, .07]], 72),
                label: turn([[.86, 0, 1], [.86, .012, 1], [0, .012]], 40),
                spindle: turn([[.07, 0], [.07, .12], [.04, .18], [0, .19]], 16),
                post: turn([[.66, 0, 1], [.66, .09, 1], [.56, .13, 1], [.44, .13, 1], [.4, .2], [.38, .5, 1], [.3, .54, 1], [.3, .6, 1], [0, .6]], 40),
                stick: G.tube((q) => [Math.sin(q * TAU) * .2 * smooth(0, .15, q) * (1 - smooth(.88, 1, q)), -.1 * smooth(.5, 1, q), mix(-.35, REACH - .52, q)], .062, 48, 12),
                shell: G.extrude([[-.13, -.3], [.13, -.3], [.2, -.05], [.2, .3], [-.2, .3], [-.2, -.05]])
            };
            s.yaw = armAt(radius(s.t)); s.turn = s.face = platter(s.t);
            return s;
        },
        busy(stage) { return stage.state.mode !== 'rest'; },
        draw(g, t, s, stage, dt) {
            s.clock += dt; s.ping = Math.max(0, s.ping - dt / .7);
            if (s.mode === 'rest') { if (stage.moving && t - s.touched > 9) s.wait -= dt; if (s.wait < 0) { if (s.kind === 'clip') search(s); else identify(s); } }
            if (s.mode === 'play' && dt) {
                s.t += dt * 6.4;
                TIMES.forEach((q, i) => { if (!s.found[i] && s.t > q + SPAN && s.t < q + SPAN + 3) { s.found[i] = 1; s.ping = 1; s.note = 'Found it at ' + clock(q) + '. ' + (s.found.every((f) => f) ? 'That makes four strong matches in two minutes.' : i === 3 ? 'That is the last one on this recording.' : 'It keeps listening, because the pattern may come round again.'); } });
                if (s.t >= 112) { s.wait = 3.5; seek(s, null, 'rest'); }
            }
            if (s.mode === 'listen' && dt) { s.t += dt * 1.3; s.clip = clamp((s.t - CLIP) / 3, 0, 1); if (s.clip === 1) { s.ping = 1; s.wait = 4.5; s.note = 'Three seconds is usually enough. The answer names the recording and where in it the clip starts.'; seek(s, null, 'rest'); } }
            if (s.mode === 'move') {
                const m = s.move; m.k = Math.min(1, m.k + dt / 1.9); const q = ease(clamp((m.k - .18) / .64, 0, 1));
                s.yaw = mix(m.yaw, m.toYaw, q); s.turn = mix(m.turn, m.toTurn, 1 - Math.pow(1 - m.k, 2)); s.lift = smooth(0, .18, m.k) * (1 - smooth(.82, 1, m.k));
                if (m.k === 1) { s.mode = m.next; if (m.t !== null) s.t = m.t; s.turn %= TAU; }
            } else if (s.mode !== 'rest') { s.yaw = armAt(radius(s.t)); s.turn = platter(s.t); s.lift = 0; }
            const press = !stage.opts.passive;

            g.ground(30);
            for (const x of [-3.1, 3.1]) for (const z of [-2.3, 2.3]) g.at(x, 0, z, () => g.mesh(s.foot, { fill: 'ink' }));
            g.push().move(0, .24 + .33, 0).rx(-Math.PI / 2).scale(1, 1, .66).mesh(s.body, { hatch: 0 }).pop();
            g.push().move(0, DECK - .06, 0).rx(-Math.PI / 2).scale(1, 1, .12).mesh(s.lid, { hatch: 0 }).pop();

            // Platter and record
            g.push().move(HUB[0], DECK, HUB[1]);
            g.cyl(2.82, .05, { fill: 'ink', seg: 72 });
            g.move(0, .08, 0).ry(s.turn); g.mesh(s.platter, { hatch: 0 }); g.mesh(s.dots, { fill: 'ink' });
            g.at(0, .32, 0, () => g.mesh(s.record, { fill: 'ink' }));
            g.move(0, .39, 0);
            g.line(s.groove, { width: 1.1, color: 'paper', alpha: .42 });
            for (const r of [2.47, 1.02]) g.line(ringOf(r), { width: 1.1, color: 'paper', alpha: .42, closed: true });
            g.mesh(s.pins, {});
            g.mesh(s.label, { bare: true }); g.mesh(s.spindle, { fill: 'ink' });
            g.push().ry(-s.face).rx(-Math.PI / 2); g.at(0, .36, .02, () => g.text('Track 2', { size: .36, weight: 750 })); g.at(0, -.4, .02, () => g.text('2:00', { size: .3, weight: 550 })); g.pop();
            if (s.kind === 'pattern') TIMES.forEach((q, i) => {
                const a = along(q + SPAN / 2), r = radius(q + SPAN / 2), hot = s.found[i];
                g.push().ry(a).move(0, 0, r);
                pattern(g, s, hot);
                if (press) g.hit(i, .55);
                g.pop();
            });
            if (s.clip) { const p = []; for (let i = 0; i <= 14; i++) { const u = CLIP + 3 * s.clip * i / 14; p.push([Math.sin(along(u)) * radius(u), .02, Math.cos(along(u)) * radius(u)]); } for (const e of [0, .02]) g.push().move(0, e, 0).line(p, { width: 4, color: 'spot' }).pop(); }
            g.pop();

            // Tone arm: post, bearing, weight, tube and head
            g.push().move(POST[0], DECK, POST[1]); g.mesh(s.post, { hatch: 0 });
            g.move(0, .6, 0).ry(s.yaw);
            for (const k of [-1, 1]) g.at(k * .2, 0, 0, () => { g.box(.08, .34, .26, { hatch: Math.PI / 2 }); g.at(k * .04, .2, 0, () => { g.rz(-k * Math.PI / 2); g.cyl(.07, .05, { fill: 'ink' }); }); });
            g.move(0, .2, 0).rx(-s.lift * .09);
            g.at(0, 0, 0, () => g.box(.2, .22, .34, { mid: true, fill: 'ink' }));
            g.mesh(s.stick, { hatch: 0 });
            g.at(0, 0, -.42, () => { g.rx(-Math.PI / 2); g.cyl(.12, .14, { fill: 'ink' }); });
            g.push().move(0, 0, -.8).scale(.31, .31, .5).mesh(s.knurl, {}).pop();
            g.at(0, 0, -1.05, () => { g.rx(-Math.PI / 2); g.cyl(.22, .07, { fill: 'ink' }); });
            g.push().move(0, -.1, REACH - .24);
            g.push().rx(-Math.PI / 2).scale(1, -1, .07).mesh(s.shell, { hatch: 0 }).pop();
            g.at(0, -.17, .03, () => g.box(.24, .16, .36, { fill: 'ink' }));
            g.push().move(.2, .02, .12).rz(-.35).box(.24, .035, .06, {}).pop();
            g.at(0, -.32, .24, () => g.cyl(.012, .16, { fill: 'spot' }, .03));
            g.pop(); g.pop();
            // Where the arm rests
            g.push().move(POST[0], DECK, POST[1]).ry(REST).move(Math.sin(2.6 / (REACH - .17) * TAU) * .2, 0, 2.25); g.cyl(.14, .06, {}); g.cyl(.06, .6, { hatch: 0 }); g.at(0, .6, 0, () => { g.box(.32, .07, .14, { fill: 'ink' }); for (const k of [-.13, .13]) g.at(k, .07, 0, () => g.box(.06, .16, .14, { fill: 'ink' })); }); g.pop();

            // The tile shows what is being looked for.
            g.push().move(2.78, DECK, 1.9);
            g.push().move(0, .05, 0).rx(-Math.PI / 2).scale(1, 1, .1).mesh(s.tile, { bare: true }).pop();
            g.at(0, .1, -.14, () => {
                if (s.kind === 'pattern') pattern(g, s, true);
                else { const p = []; for (let i = 0; i <= 12; i++) p.push([mix(-.45, .45, i / 12), .02, .12 - Math.sin(i / 12 * Math.PI) * .2]); for (const e of [0, .02]) g.push().move(0, e, 0).line(p, { width: 4, color: 'spot' }).pop(); }
            });
            g.at(0, .112, .36, () => { g.rx(-Math.PI / 2); g.text(s.kind === 'pattern' ? 'Pattern' : '3 seconds', { size: .29, weight: 700 }); });
            g.pop();

            // The front lists the times.
            g.push().move(0, .56, 2.96);
            if (s.kind === 'pattern') TIMES.forEach((q, i) => g.at(-2.72 + i * 1.32, 0, 0, () => {
                const hot = s.found[i], bump = hot && s.ping && (i === 3 || !s.found[i + 1]) ? Math.sin(s.ping * Math.PI) * .1 : 0;
                g.box(1.16, .48, .03, { mid: true, fill: 'ink' });
                if (hot) { g.at(0, 0, .03 + bump, () => { g.box(1.08, .4, .05, { mid: true, fill: 'spot' }); g.at(0, -.01, .04, () => g.text(clock(q), { size: .38, weight: 750, color: 'paper', back: 'spot' })); }); }
                if (press) g.hit(i, .45);
            }));
            else g.at(-.74, 0, 0, () => {
                g.box(5.12, .48, .03, { mid: true, fill: 'ink' });
                if (s.clip === 1) g.at(0, 0, .03 + Math.sin(s.ping * Math.PI) * .1, () => { g.box(5.04, .4, .05, { mid: true, fill: 'spot' }); g.at(0, -.01, .04, () => g.text('Track 2, from 0:30', { size: .38, weight: 750, color: 'paper', back: 'spot' })); });
            });
            g.at(2.82, 0, 0, () => { g.rx(Math.PI / 2); g.cyl(.3, .06, { fill: 'ink' }); g.push().move(0, .14, 0).rx(Math.PI / 2).ry(0).scale(.24, .24, .2).mesh(s.knurl, {}).pop(); });
            g.pop();
        },
        pick(i, stage) { const s = stage.state; s.touched = stage.t; if (s.kind !== 'pattern') return; seek(s, TIMES[i] - 2.5, 'play'); s.note = 'Playing from the match at ' + clock(TIMES[i]) + '.'; },
        note(stage) { const s = stage.state; return s.note && s.touched >= 0 ? s.note : 'One long recording, one short pattern. Every place the needle hears it lights up. Click a time to play from there.'; },
        controls: [
            { label: 'Find the pattern', run(stage) { stage.state.touched = stage.t; search(stage.state); } },
            { label: 'Identify a clip', run(stage) { stage.state.touched = stage.t; identify(stage.state); } }
        ]
    });

    // Once found, the pins stand on a bright pad.
    function pattern(g, s, hot) {
        if (hot) g.push().move(0, .02, 0).rx(-Math.PI / 2).scale(1, 1, .04).mesh(s.pad, { fill: 'spot' }).pop();
        g.mesh(s.cluster, {}); g.line(PINS.map((p) => [p[0], .1, p[1]]), { width: 2.4, color: 'paper', alpha: hot ? 1 : .7 });
    }
    function ringOf(r) { const p = []; for (let i = 0; i < 72; i++) p.push([Math.sin(i / 72 * TAU) * r, .004, Math.cos(i / 72 * TAU) * r]); return p; }
})();
