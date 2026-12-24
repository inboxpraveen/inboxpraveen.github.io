/* Py Internals: Python objects as balloons, names as turned pegs.
   A name only holds a string. Two strings can hold one balloon, and a balloon nobody holds floats off. */
(function () {
    const { ease, smooth, mix, clamp } = Engrave;
    const PLANK = .62, NECK = PLANK + .62, KNOT = 3.4, SLATE = 2.42;
    const PEGS = { a: -2.75, b: -.5 };
    const CODE = ['a = [1, 2]', 'b = a', 'b.append(3)', 'b = [7]', 'del a'];
    const shown = (o) => '[' + o.v.join(', ') + ']';
    const holders = (s, o) => ['a', 'b'].filter((n) => s.pegs[n].to === o);

    function tie(s, n, o) {
        const p = s.pegs[n]; p.from = p.end.slice(); p.k = 0; p.to = o;
        s.objects.forEach((q) => { if (!q.gone && q !== o && !holders(s, q).length) q.gone = .001; });
    }
    function make(s, v, n) {
        const o = { v, x: PEGS[n], y: NECK + .3, born: 0, gone: 0, pulse: 0, plain: v.length < 2, seed: s.made++ % 9 };
        s.objects.push(o);
        // Fast clicking must not pile up balloons that are already leaving.
        while (s.objects.length > 6) s.objects.splice(s.objects.findIndex((q) => q.gone), 1);
        return o;
    }
    const lost = (o) => 'Nothing holds ' + shown(o) + ' now, so it floats away. That is garbage collection.';
    function restart(s) { tie(s, 'a', null); tie(s, 'b', null); s.line = -1; s.stuck = false; s.note = 'Two names and nothing tied to them yet. Press Next line.'; }
    function next(s) {
        if (s.stuck || s.line >= CODE.length - 1) return restart(s);
        const a = s.pegs.a.to, b = s.pegs.b.to, i = s.line + 1, needs = [null, 'a', 'b', null, 'a'][i];
        if (needs && !s.pegs[needs].to) { s.stuck = true; s.note = 'The next line needs ' + needs + ', but ' + needs + ' holds nothing now. Python would stop here. Press Start over.'; return; }
        s.line = i;
        if (i === 0) { tie(s, 'a', make(s, [1, 2], 'a')); s.note = 'Python makes the list [1, 2] and the name a holds on to it.'; }
        if (i === 1) { tie(s, 'b', a); s.note = 'b = a does not copy the list. Now two names hold the same one.'; }
        if (i === 2) { b.v.push(3); b.pulse = 1; s.note = holders(s, b).length > 1 ? 'b.append(3) changes the one list both names hold, so a sees the 3 as well.' : 'b.append(3) changes the list that b holds.'; }
        if (i === 3) { tie(s, 'b', make(s, [7], 'b')); s.note = b && b.gone ? lost(b) : b ? 'b lets go and holds a new list. The old one stays, because a still holds it.' : 'b holds a new list.'; }
        if (i === 4) { tie(s, 'a', null); s.note = a.gone ? lost(a) : 'a lets go. The list stays, because b still holds it.'; }
    }

    Engrave.plate('project-13', {
        title: 'Two wooden pegs named a and b, each with a string tied to the same balloon. The balloon reads [1, 2] and a small slate shows the line of Python that did it',
        view: { at: [.05, 3.42, 0], dist: 16, yaw: -.2, pitch: .15, fov: .5, aspect: 1.2, radius: 5.2, centre: [0, 2.8, 0], floor: 7.5, sun: [-.5, .85, .7] },
        still: 0,
        setup(E) {
            const G = E.geo;
            // Rubber: full at the top, drawn in to a neck, with a rolled lip under the knot.
            const skin = [[.15, 0], [.17, .04], [.09, .1], [.08, .16], [.16, .28], [.42, .58], [.78, 1.02], [1.05, 1.5], [1.17, 1.95], [1.13, 2.36], [.93, 2.75], [.6, 3.02], [.26, 3.15], [0, 3.18]];
            const fine = []; // Catmull-Rom through the points, for an even curve
            for (let i = 0; i < skin.length - 1; i++) for (let j = 0; j < 4; j++) {
                const p = [skin[Math.max(0, i - 1)], skin[i], skin[i + 1], skin[Math.min(skin.length - 1, i + 2)]], t = j / 4;
                fine.push([0, 1].map((k) => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t)));
            }
            fine.push([0, 3.18]);
            const s = {
                balloon: G.lathe(fine, 48, { turns: 8 }),
                peg: G.lathe([[.46, 0], [.46, .1], [.36, .16], [.3, .3], [.2, .46], [.16, .62], [.2, .74], [.33, .84], [.38, .98], [.33, 1.13], [.18, 1.23], [0, 1.26]], 32),
                foot: G.lathe([[.2, 0], [.3, .06], [.3, .16], [.22, .22]], 24),
                clock: 0, touched: -99, wait: 2.6, made: 0, line: 1, stuck: false, note: '', objects: [], pegs: {}
            };
            const o = make(s, [1, 2], 'a'); o.born = 1; o.x = (PEGS.a + PEGS.b) / 2 + .5; o.y = KNOT;
            for (const n of ['a', 'b']) s.pegs[n] = { to: o, k: 1, from: [o.x, o.y, 0], end: [o.x, o.y, 0] };
            return s;
        },
        busy(stage) { const s = stage.state; return s.pegs.a.k < 1 || s.pegs.b.k < 1 || s.objects.some((o) => o.gone || o.born < 1 || o.pulse > 0); },
        draw(g, t, s, stage, dt) {
            s.clock += dt; const c = s.clock;
            if (stage.moving && t - s.touched > 9) { s.wait -= dt; if (s.wait < 0) { next(s); s.wait = s.line < 0 ? 1.8 : 3.6; } }
            g.ground(30);

            // The plank that everything is turned and pegged into
            g.at(0, .16, 0, () => { g.box(7.7, PLANK - .16, 1.5, { hatch: 0 }); });
            for (const x of [-3.35, 3.35]) for (const z of [-.45, .45]) g.at(x, 0, z, () => g.mesh(s.foot, { fill: 'ink' }));

            // Balloons
            s.objects.forEach((o) => {
                const who = holders(s, o), n = who.length;
                o.born = Math.min(1, o.born + dt / 1.1); o.pulse = Math.max(0, o.pulse - dt / .9);
                if (o.gone) o.gone += dt / 3;
                const home = n ? who.reduce((x, k) => x + PEGS[k], 0) / n + (n > 1 ? .5 : o.plain ? .95 : .5) : o.x;
                const k = 1 - Math.exp(-dt * 2.6);
                o.x += (home - o.x) * k; if (!o.gone) o.y += (KNOT + (o.plain ? -.25 : 0) - o.y) * k;
                const up = o.gone ? smooth(0, 1, o.gone) : 0, lean = Math.sin(c * .8 + o.seed * 2) * .035;
                o.at = [o.x + Math.sin(c * .55 + o.seed) * .07 + up * .5, o.y + Math.sin(c * .9 + o.seed) * .05 + up * 2.5, -up * 6];
                const size = ease(o.born * .9 + .1) * (o.plain ? .86 : 1.08 + (o.v.length - 2) * .05 + Math.sin(o.pulse * Math.PI) * .045) * (1 - smooth(0, 1, up)) + .001;
                g.push().move(...o.at).rz(lean + up * .12).scale(size);
                g.mesh(s.balloon, o.plain ? { tone: -.05, hatch: 0 } : { fill: 'spot', hatch: 0 });
                // The lettering turns with the reader, so the value can always be read.
                const yaw = stage.cam.yaw + stage.input.yaw + stage.input.sx * .16; g.ry(Math.atan2(Math.sin(yaw) * 15 - o.at[0], Math.cos(yaw) * 15 - o.at[2]));
                g.at(0, 1.86, 1.19, () => g.text(shown(o), { size: o.v.length > 2 ? .52 : .66, weight: 750, color: o.plain ? 'ink' : 'paper', back: o.plain ? 'paper' : 'spot' }));
                const shine = []; for (let i = 0; i <= 8; i++) { const a = 2 + i * .085, w = Math.sqrt(Math.max(0, 1 - Math.pow((a - 1.95) / 1.25, 2))) * 1.17; shine.push([-w * .74, a + .02, w * .69]); }
                g.line(shine, { width: 2.6, color: o.plain ? 'ink' : 'paper', alpha: o.plain ? .5 : .9 });
                g.pop();
                if (o.gone) g.line([0, .33, .66, 1].map((q) => [o.at[0] + Math.sin(c * 2 + q * 3) * .06 * q, o.at[1] - q * .8 * size, o.at[2]]), { width: 1.4, alpha: 1 - smooth(.6, 1, up) });
            });
            s.objects = s.objects.filter((o) => o.gone < 1);

            // Pegs and their strings
            for (const n of ['a', 'b']) {
                const p = s.pegs[n], x = PEGS[n], over = stage.input.over === n;
                p.k = Math.min(1, p.k + dt / .75);
                const q = ease(p.k), goal = p.to ? p.to.at : [x + 1, PLANK + .03, .3], side = n === 'a' ? -.04 : .04;
                p.end = [mix(p.from[0], goal[0], q), mix(p.from[1], goal[1], q), mix(p.from[2], goal[2], q) + Math.sin(q * Math.PI) * .7];
                g.at(x, PLANK, 0, () => {
                    g.mesh(s.peg, { hatch: 0, tone: over ? -.1 : .06 });
                    for (const y of [.57, .64]) g.at(0, y, 0, () => g.ring(.19, .035, { fill: 'ink' }));
                });
                g.at(x, .39, .75, () => { g.box(.66, .44, .05, { mid: true, tone: -.12 }); g.at(0, .015, .04, () => g.text(n, { size: .52, weight: 800 })); });
                if (!stage.opts.passive) { g.at(x, NECK, .1, () => g.hit(n, .55)); g.at(x, .4, .7, () => g.hit(n, .4)); }
                const a = [x + Math.sign(p.end[0] - x) * .17, NECK - .02, .1], e = p.end, bow = Math.sign(e[0] - x) || 1, held = clamp((e[1] - NECK) / 1.5, 0, 1);
                // The string leaves sideways, so it clears the head of the peg.
                const m = [bow * Math.max(bow * mix(a[0], e[0], mix(.6, .8, held)), bow * x + .5), mix(PLANK + .5, mix(a[1], e[1], .3), held), .1 + Math.sin(c * 1.3 + x) * .05 * held + (1 - held) * .35], pts = [];
                for (let i = 0; i <= 22; i++) { const u = i / 22, w = 1 - u; pts.push([w * w * a[0] + 2 * w * u * m[0] + u * u * (e[0] + side), Math.max(PLANK + .03, w * w * a[1] + 2 * w * u * m[1] + u * u * e[1]), w * w * a[2] + 2 * w * u * m[2] + u * u * e[2]]); }
                g.line(pts, { width: 2.2 });
                if (p.to && p.k > .9) g.at(e[0], e[1] + .1 * ease(p.to.born), e[2], () => g.ring(.1, .035, { fill: 'ink' }));
            }

            // The slate with the program
            const night = g.pal.dark;
            g.push().move(SLATE, PLANK, -.05).ry(-.06);
            for (const x of [-.85, .85]) g.at(x, 0, 0, () => g.box(.16, .42, .22, { hatch: Math.PI / 2 }));
            g.move(0, .34, 0).rx(-.1);
            g.box(2.5, 2.5, .16, { hatch: Math.PI / 2 });
            g.at(0, .13, .06, () => g.box(2.24, 2.24, .06, night ? { bare: true } : { fill: 'ink', tone: .1 }));
            g.at(0, -.04, .16, () => g.box(2.62, .1, .3, {}));
            CODE.forEach((line, i) => g.at(0, 2.06 - i * .405, .092, () => {
                const on = i === s.line;
                if (on) g.at(0, 0, .02, () => g.box(2.24, .38, .05, { mid: true, fill: 'spot' }));
                g.at(-1, .01, on ? .058 : .012, () => g.text(line, { size: .295, mono: true, align: 'left', weight: on ? 700 : 500, color: night && !on ? 'ink' : 'paper', back: on ? 'spot' : night ? 'paper' : 'ink' }));
            }));
            g.pop();
        },
        pick(n, stage) {
            const s = stage.state, o = s.pegs[n].to; s.touched = stage.t; s.wait = .5;
            if (!o) { s.note = 'The name ' + n + ' holds nothing right now.'; return; }
            tie(s, n, null);
            s.note = o.gone ? lost(o) : 'You let go of ' + n + '. The list stays, because ' + holders(s, o)[0] + ' still holds it.';
        },
        note(stage) { return stage.state.touched >= 0 && stage.state.note ? stage.state.note : 'Two names, one list. Step through the program, or click a peg to make it let go of its string.'; },
        controls: [
            { label: 'Next line', run(stage) { const s = stage.state; s.touched = stage.t; s.wait = .5; next(s); } },
            { label: 'Start over', run(stage) { const s = stage.state; s.touched = stage.t; s.wait = .5; restart(s); } }
        ]
    });
})();
