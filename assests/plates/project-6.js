/* HabitFlow: one habit as a chain between two bollards, one link for each day.
   A missed day is an open link and the chain sags there. The unbroken run up to today is the streak. */
(function () {
    const { ease, mix, clamp, V } = Engrave;
    const N = 14, LEFT = -3.8, RIGHT = 3.8, HOOK = 3.3, FLOOR = .34, PITCH = .598, WIRE = .084, STEP = 1 / 120;
    const PLAN = ['tick', 'fill', 'tick', 'skip', 'tick', 'tick'];
    const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

    function streak(s) {
        let n = 0;
        while (n < N && s.days[N - 1 - n].done) n++;
        return n;
    }
    const say = (n) => n + (n === 1 ? ' day' : ' days');

    // A hanging chain of points with fixed distances between them. The two ends stay on their hooks.
    function swing(s, dt) {
        for (s.owed = Math.min(.05, s.owed + dt); s.owed >= STEP; s.owed -= STEP) {
            const p = s.points;
            for (let i = 1; i < N; i++) {
                const a = p[i], w = [0, 1, 2].map((k) => (a.now[k] - a.old[k]) * .985);
                a.old = a.now.slice();
                a.now = [a.now[0] + w[0], a.now[1] + w[1] - 9 * STEP * STEP, (a.now[2] + w[2]) * .9995];
            }
            for (let i = 1; i < N; i++) p[i].now[1] = Math.max(p[i].now[1], FLOOR + .85);
            for (let r = 0; r < 24; r++) for (let i = 0; i < N; i++) {
                const a = p[i].now, b = p[i + 1].now, d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, long = PITCH * (1 + .2 * s.days[i].open);
                const pull = (d - long) / d, wa = i ? (i === N - 1 ? 1 : .5) : 0, wb = i === N - 1 ? 0 : i ? .5 : 1;
                for (let k = 0; k < 3; k++) { const v = (b[k] - a[k]) * pull; a[k] += v * wa; b[k] -= v * wb; }
            }
        }
    }
    function pluck(s, i, up) { for (const k of [i, i + 1]) if (k > 0 && k < N) { s.points[k].old[1] -= up * .02; s.points[k].old[2] -= .014; } }

    function toggle(stage, i) {
        const s = stage.state, d = s.days[i], was = streak(s); if (s.shift) return;
        d.done = !d.done; pluck(s, i, d.done ? 1 : -1); s.ring = 2.4;
        const n = streak(s);
        s.note = d.done ? 'You filled in a forgotten day. ' + (n > was ? 'The streak grows to ' + say(n) + '.' : 'The streak is still ' + say(n) + '.')
            : 'That day is missed now, so its link is open. ' + (n < was ? 'The streak drops to ' + say(n) + '.' : 'The streak is still ' + say(n) + '.');
    }
    // The chain moves along by one link and today takes the last place.
    function today(s, done) {
        if (s.shift) return;
        const last = s.days[N - 1];
        s.gone = s.days.shift(); s.days.push({ day: (last.day + 1) % 7, odd: !last.odd, done, open: done ? 0 : 1 });
        s.shift = 1; s.ring = 2.6;
        s.note = done ? 'Today is done. One more link holds, and the streak is ' + say(streak(s)) + '.' : 'Today went by without a tick. Its link is open and the streak starts again from zero.';
    }

    Engrave.plate('project-6', {
        title: 'A chain hanging between two bollards with a link for every day. One link is open where a day was missed, and the links after it are coloured to show the current streak',
        view: { at: [.05, 2.2, 0], dist: 19, yaw: .24, pitch: .2, fov: .5, aspect: 1.2, radius: 5.6, centre: [0, 1.6, 0], floor: 8, sun: [-.5, .8, .75] },
        still: 0,
        setup(E) {
            const G = E.geo, R = .19, half = (PITCH + 4 * WIRE) / 2 - WIRE - R;
            // A long link: two half circles joined by straight sides
            const loop = (t) => {
                const arc = Math.PI * R, side = half * 2, all = 2 * (arc + side); let d = ((t % 1) + 1) % 1 * all;
                if (d < side) return [-half + d, 0, R]; d -= side;
                if (d < arc) { const a = d / R; return [half + Math.sin(a) * R, 0, Math.cos(a) * R]; } d -= arc;
                if (d < side) return [half - d, 0, -R]; d -= side;
                const a = d / R; return [-half - Math.sin(a) * R, 0, -Math.cos(a) * R];
            };
            // A missed day: the same link with one side cut and its end bent out
            const bent = [[half + .32, R + .3], [half + .27, .12], [half + .1, -R * .82], [half - .06, -R], [0, -R], [-half, -R], [-half - R * .72, -R * .7], [-half - R, 0], [-half - R * .72, R * .7], [-half, R], [-half + .12, R + .01]];
            const hook = (t) => {
                const n = bent.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), u = f - i, q = [bent[Math.max(0, i - 1)], bent[i], bent[i + 1], bent[Math.min(n, i + 2)]];
                const c = (k) => .5 * (2 * q[1][k] + (q[2][k] - q[0][k]) * u + (2 * q[0][k] - 5 * q[1][k] + 4 * q[2][k] - q[3][k]) * u * u + (3 * q[1][k] - q[0][k] - 3 * q[2][k] + q[3][k]) * u * u * u);
                return [c(0), 0, c(1)];
            };
            const s = {
                hook: G.tube(hook, (t) => WIRE * (t < .02 || t > .98 ? .55 : 1), 60, 12),
                link: G.tube(loop, WIRE, 56, 12, true),
                bollard: G.lathe([[.78, 0], [.78, .16], [.66, .24], [.52, .32], [.44, .55], [.4, 1.2], [.37, 2.3], [.38, 2.62], [.5, 2.68], [.5, 2.82], [.38, 2.88], [.38, 3.16], [.5, 3.22], [.5, 3.32], [.3, 3.42], [.27, 3.5], [.4, 3.62], [.48, 3.82], [.46, 4.02], [.34, 4.2], [.16, 4.3], [0, 4.32]], 40),
                clock: 0, owed: 0, touched: -99, wait: 3, shift: 0, gone: null, ring: 0, turns: 0, note: '', days: [], points: []
            };
            for (let i = 0; i < N; i++) { const done = i !== 5; s.days.push({ day: i % 7, odd: i % 2 === 1, done, open: done ? 0 : 1 }); }
            for (let i = 0; i <= N; i++) { const u = i / N, q = [mix(LEFT, RIGHT, u), HOOK - 4 * u * (1 - u) * 1.8, 0]; s.points.push({ now: q, old: q.slice() }); }
            for (let i = 0; i < 600; i++) swing(s, 1 / 60);
            s.points.forEach((p) => { p.old = p.now.slice(); });
            s.owed = 0;
            return s;
        },
        busy(stage) { const s = stage.state; return s.shift > 0 || s.ring > 0; },
        draw(g, t, s, stage, dt) {
            s.clock += dt; s.ring = Math.max(0, s.ring - dt); s.shift = Math.max(0, s.shift - dt / .8);
            if (stage.moving && !s.shift && t - s.touched > 9) {
                s.wait -= dt;
                if (s.wait < 0) {
                    const what = PLAN[s.turns++ % PLAN.length];
                    if (what === 'fill') { let i = N - 1; while (i >= 0 && s.days[i].done) i--; if (i >= 0) toggle(stage, i); } else today(s, what === 'tick');
                    s.wait = 3.2;
                }
            }
            swing(s, dt);
            g.ground(30);
            g.at(0, 0, 0, () => { g.box(10, .16, 2.1, { hatch: 0 }); g.at(0, .16, 0, () => g.box(9.76, FLOOR - .16, 1.86, { hatch: 0 })); });
            for (const k of [-1, 1]) g.at(k * (RIGHT + .5), FLOOR, 0, () => {
                g.mesh(s.bollard, { hatch: 0 });
                // The eye that holds the chain
                g.at(-k * .44, HOOK - FLOOR, 0, () => { g.rx(Math.PI / 2); g.ring(.15, .06, { fill: 'ink' }); });
            });

            const n = streak(s), k = ease(s.shift);
            const place = (u) => { u = clamp(u, 0, N); const i = Math.min(N - 1, Math.floor(u)); return V.mix(s.points[i].now, s.points[i + 1].now, u - i); };
            [s.gone].concat(s.days).forEach((d, j) => {
                const i = j - 1; if (!d || i < 0 && !s.shift) return;
                const a = place(i + k), b = place(i + 1 + k), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], m = V.mix(a, b, .5);
                d.open = clamp(d.open + (d.done ? -1 : 1) * dt / .3, 0, 1);
                const size = i === N - 1 ? 1 - k * .9 : i < 0 ? k + .001 : 1, over = stage.input.over === i, on = i >= N - n, broken = d.open > .5;
                g.push().move(...m);
                g.push().ry(-Math.atan2(dz, dx)).rz(Math.atan2(dy, Math.hypot(dx, dz))).rx(broken ? 1.35 : d.odd ? 1.12 : -.42).scale(size);
                g.mesh(broken ? s.hook : s.link, on ? { fill: 'spot' } : broken ? { fill: 'ink' } : { tone: over ? -.1 : .06 });
                g.pop();
                if (size > .5) {
                    g.line([[0, -.1, .1], [0, -.36, .2]], { width: 1.5 });
                    g.at(0, -.52, .2, () => { g.push().rx(Math.PI / 2).cyl(.205, .05, { mid: true, tone: over ? .05 : -.18, fill: broken ? 'ink' : 'paper' }).pop(); g.at(0, -.005, .04, () => g.text(WEEK[d.day], { size: .3, weight: 750, color: broken ? 'paper' : 'ink' })); });
                }
                if (!stage.opts.passive && !s.shift) { g.hit(i, .32); g.at(0, -.52, .2, () => g.hit(i, .24)); }
                g.pop();
            });

            // The count, on a cast plate
            g.at(RIGHT + .5, 1.72, .46, () => {
                g.push().rx(Math.PI / 2).cyl(.74, .1, { mid: true, fill: 'ink' }).pop();
                g.push().move(0, 0, .04).rx(Math.PI / 2).cyl(.66, .1, { mid: true, tone: -.2 }).pop();
                g.at(0, .13, .105, () => g.text(n, { size: .82, weight: 800 }));
                g.at(0, -.36, .105, () => g.text(n === 1 ? 'day' : 'days', { size: .27, weight: 650 }));
            });
        },
        pick(i, stage) { const s = stage.state; s.touched = stage.t; toggle(stage, i); },
        note(stage) { const s = stage.state; return s.touched >= 0 && s.note ? s.note : 'One link for each day. The open link is a missed day, so the streak counts from there. Click a link to change that day.'; },
        controls: [
            { label: 'Tick today', run(stage) { stage.state.touched = stage.t; today(stage.state, true); } },
            { label: 'Skip today', run(stage) { stage.state.touched = stage.t; today(stage.state, false); } }
        ]
    });
})();
