/* Speech Annotation Tool: a recording comes off a reel, is cut where it goes quiet, and the clips hang on a line.
   Each clip has a paper tag with its transcript. The sentences and their spelling mistakes are made up. */
(function () {
    const { ease, smooth, mix, clamp } = Engrave;
    // [what the machine wrote, what a person corrected it to, the corrected word]
    const TALK = [
        [['lovely', 'whether'], ['lovely', 'weather'], 'weather'],
        [['meat me', 'at noon'], ['meet me', 'at noon'], 'meet'],
        [['turn write', 'at school'], ['turn right', 'at school'], 'right'],
        [['the bus is', 'hear now'], ['the bus is', 'here now'], 'here'],
        [['a peace', 'of cake'], ['a piece', 'of cake'], 'piece'],
        [['wait four', 'the light'], ['wait for', 'the light'], 'for']
    ];
    const LEFT = -4.5, RIGHT = 4.25, TOP = 4.3, SAG = .28, WIDE = 1.74, HIGH = 1.16, PITCH = 1.94, SNIP = -2.4, FIRST = -.76, TAKE = 2.4, REEL = .46, BASKET = 3.2;
    const wire = (x) => { const u = (x - LEFT) / (RIGHT - LEFT) * 2 - 1; return TOP - SAG * (1 - u * u); };

    function clip(s, x) {
        const n = s.made++ % TALK.length, rnd = Engrave.random(n * 17 + 5), bars = [];
        for (let i = 0; i < 13; i++) bars.push(.16 + Math.pow(Math.sin((i + .5) / 13 * Math.PI), .55) * (.3 + rnd() * .55));
        return { n, bars, x, id: 'k' + s.made % 60, fixed: false, turn: 0, born: 1 };
    }
    function cut(stage) {
        const s = stage.state; if (s.cut) return;
        s.cut = .0001;
        const last = s.clips[0];
        s.note = 'The scissors cut where the recording goes quiet. The oldest clip ' + (last.fixed ? '' : 'is corrected and ') + 'goes in the basket.';
        if (!last.fixed) { last.fixed = true; last.turn = .0001; }
    }
    function fix(stage, c) {
        const s = stage.state, t = TALK[c.n];
        c.fixed = !c.fixed; c.turn = .0001;
        s.note = c.fixed ? 'A person listened and corrected the tag. It now says "' + t[2] + '".' : 'This is what the machine heard before anyone checked it. Click again for the corrected line.';
    }

    Engrave.plate('project-4', {
        title: 'A washing line with three clips of recorded sound pegged to it, each with a paper tag. One tag is corrected, and a pair of scissors is open at the next quiet part of the recording',
        view: { at: [-.4, 2.4, 0], dist: 18.2, yaw: -.3, pitch: .16, fov: .5, aspect: 1.2, radius: 6, centre: [0, 2, 0], floor: 8.5, sun: [-.5, .8, .75] },
        still: 0,
        setup(E) {
            const G = E.geo;
            const s = {
                freed: false,
                post: G.lathe([[.62, 0], [.62, .12], [.5, .2], [.2, .3], [.13, .5], [.12, 2], [.12, 4.2], [.2, 4.28], [.2, 4.36], [.1, 4.42], [.2, 4.54], [.2, 4.66], [.1, 4.78], [0, 4.8]], 28),
                stand: G.lathe([[.5, 0], [.5, .1], [.38, .18], [.12, .28], [.07, .5], [.07, 2.3], [.12, 2.34], [.12, 2.42]], 24),
                // One blade, edge along x = 0, from the screw up to the point
                blade: G.extrude([[0, -.25], [.17, -.18], [.18, .5], [.12, 1.15], [0, 1.6]], { centre: [.07, .4] }),
                arm: G.tube((t) => [mix(.07, -.25, ease(t)), -.15 - t * .46, 0], .062, 14, 10),
                grip: G.torus(.24, 12, 36),
                basket: G.lathe([[0, .04], [.62, 0], [.7, .1], [.86, .92], [.93, .98], [.86, 1.02], [.8, .92], [.64, .14], [0, .1]], 40),
                clock: 0, touched: -99, wait: 2.5, turns: 0, made: 0, cut: 0, note: '', clips: [], ribbon: [], roll: 0
            };
            for (let i = 0; i < 3; i++) s.clips.push(clip(s, FIRST + (2 - i) * PITCH));
            s.clips[0].fixed = true;
            for (let i = 0; i < 2; i++) s.ribbon.push(clip(s, 0));
            return s;
        },
        busy(stage) { const s = stage.state; return s.cut > 0 || s.clips.some((k) => k.turn > 0 || k.born < 1); },
        draw(g, t, s, stage, dt) {
            s.clock += dt; const c = s.clock;
            if (stage.moving && !s.cut && t - s.touched > 9) {
                s.wait -= dt;
                if (s.wait < 0) { const next = s.clips.find((k) => !k.fixed); if (s.turns++ % 2 && next) fix(stage, next); else cut(stage); s.wait = 3.2; }
            }
            if (s.cut) s.cut += dt / TAKE;
            const p = Math.min(1, s.cut);
            g.ground(30);

            for (const x of [LEFT, RIGHT]) g.at(x, 0, 0, () => { g.mesh(s.post, { hatch: Math.PI / 2 }); });
            const rope = []; for (let i = 0; i <= 40; i++) { const x = mix(LEFT, RIGHT, i / 40); rope.push([x, wire(x), 0]); }
            g.line(rope, { width: 2.6 });
            for (const x of [LEFT, RIGHT]) g.at(x, TOP, 0, () => { g.ring(.16, .045, { fill: 'ink' }); g.at(0, .07, 0, () => g.ring(.16, .045, { fill: 'ink' })); });

            const y0 = (x) => wire(x) - .13 - HIGH / 2;
            const peg = (x) => g.at(x, .1, 0, () => { for (const k of [-1, 1]) g.at(0, -.4, k * .06, () => { g.rx(k * -.1); g.box(.13, .56, .07, { hatch: Math.PI / 2 }); }); g.at(0, -.1, 0, () => g.box(.17, .05, .2, { fill: 'ink' })); });

            // The reel sits on the left post. The strip runs off its front to the scissors.
            const pull = ease(p / .42) * PITCH, held = s.freed ? 0 : pull, ry = y0(-3.4);
            g.push().move(LEFT, ry, 0);
            for (const y of [-HIGH / 2 - .1, HIGH / 2 + .04]) g.at(0, y, 0, () => g.cyl(REEL + .3, .07, {}));
            g.at(0, -HIGH / 2 - .02, 0, () => g.cyl(REEL, HIGH, { hatch: Math.PI / 2, tone: .08 }));
            g.at(0, HIGH / 2 + .11, 0, () => { g.ry((s.roll + pull) / REEL * .6); for (let i = 0; i < 3; i++) g.push().ry(i * Math.PI * 2 / 3).move(.49, 0, 0).cyl(.14, .012, { fill: 'ink' }).pop(); });
            g.pop();
            const end = SNIP + .1, lean = Math.atan2(REEL, end - LEFT);
            const cutAt = .56;
            // Two pieces of strip: the one waiting, and during a cut the one being pulled past the scissors
            s.ribbon.forEach((k, i) => {
                const mid = end - PITCH / 2 + .09 - i * PITCH + held, y = y0(mid);
                const from = Math.max(LEFT, mid - PITCH / 2), to = i ? mid + PITCH / 2 : mid + PITCH / 2 - (s.cut ? 0 : .02);
                if (to < LEFT + .05) return;
                const flat = smooth(end - 1.4, end + .4, mid), z = (x) => REEL * clamp((end - x) / (end - LEFT), 0, 1);
                g.push().move((from + to) / 2, y, z((from + to) / 2)).ry(lean * (1 - flat));
                g.box((to - from) / Math.cos(lean * (1 - flat)), HIGH, .035, { mid: true, tone: -.16 });
                k.bars.forEach((h, j) => { const x = mid - WIDE / 2 + .2 + j * (WIDE - .4) / 12; if (x > LEFT + .1) g.at(x - (from + to) / 2, 0, .03, () => g.box(.076, h * HIGH * .92, .05, { mid: true, fill: 'ink' })); });
                g.pop();
            });

            // Once cut, the piece gets its pegs and its tag.
            if (s.cut && p >= cutAt && !s.freed) { const k = s.ribbon.shift(); k.x = FIRST - PITCH; k.born = 0; k.slip = SNIP + .1 - PITCH / 2 + .09 + PITCH - FIRST; s.clips.push(k); s.ribbon.push(clip(s, 0)); s.freed = true; }

            // Scissors on a stand. They close across the strip where nothing is said.
            const shut = smooth(.42, .54, p) * (1 - smooth(.58, .72, p)), over = stage.input.over;
            g.at(SNIP, 0, 0, () => {
                g.mesh(s.stand, {});
                g.at(0, 2.46, 0, () => {
                    g.ry(-.74);
                    const open = mix(over === 'cut' && !s.cut ? .32 : .42, .015, shut);
                    for (const k of [-1, 1]) g.push().move(0, 0, k * .035).rz(-k * open).scale(k, 1, 1).push().scale(1, 1, .045).mesh(s.blade, { fill: 'spot', hatch: Math.PI / 2 }).pop().mesh(s.arm, { fill: 'ink' }).move(-.27, -.83, 0).rx(Math.PI / 2).scale(.25, .25, .25).mesh(s.grip, { fill: 'ink' }).pop();
                    g.at(0, 0, .06, () => { g.rx(Math.PI / 2); g.cyl(.075, .05, {}); });
                });
                if (!stage.opts.passive) for (const y of [1.5, 2.6, 3.4]) g.at(0, y, .2, () => g.hit('cut', .42));
            });

            // The clips. The oldest is on the right and leaves first.
            const paper = (k) => {
                g.box(WIDE, HIGH, .035, { mid: true, tone: -.16, bare: true });
                k.bars.forEach((h, j) => g.at(-WIDE / 2 + .2 + j * (WIDE - .4) / 12, 0, .03, () => g.box(.076, h * HIGH * .92, .05, { mid: true, fill: 'ink' })));
            };
            s.clips.forEach((k, i) => {
                k.turn = k.turn ? k.turn + dt / .8 : 0; if (k.turn >= 1) { k.turn = 0; }
                k.born = Math.min(1, k.born + dt / .6);
                const off = s.cut && i === 0 ? smooth(.12, .5, p) : 0, x = k.x + (i ? pull : 0) + (k.slip || 0) * (1 - smooth(cutAt, .9, p));
                if (off >= 1) return;
                const sway = Math.sin(c * 1.1 + k.n * 1.9) * .018 + (s.cut && i ? Math.sin(p * 20) * .05 * (1 - p) : 0);
                g.push().move(x, wire(x), 0);
                if (!off) g.at(0, (1 - ease(k.born)) * .5, 0, () => { for (const e of [-.62, .62]) peg(e); });
                g.move(mix(0, BASKET - x, off), -off * (wire(x) - 1.1) + Math.sin(off * Math.PI) * .35, Math.sin(off * Math.PI) * .7 + off * .1).rz(sway - off * .9).scale(1 - off * .45);
                g.at(0, -.13 - HIGH / 2, 0, () => paper(k));
                const ty = -.13 - HIGH - .24;
                for (const e of [-.55, .55]) g.line([[e, ty + .3, .03], [e, ty - .06, .03]], { width: 1.6 });
                // The tag turns over on its string
                const q = k.turn ? ease(k.turn) : 1, now = q < .5 ? !k.fixed : k.fixed, talk = TALK[k.n], words = talk[now ? 1 : 0], hover = over === k.id && !k.turn;
                g.push().move(0, ty, 0).ry((1 - q) * Math.PI - (q < .5 ? Math.PI : 0)).scale(1, ease(k.born) + .001, 1);
                g.at(0, -1, 0, () => g.box(WIDE, 1, .045, now ? { fill: 'spot' } : { tone: hover ? 0 : -.18, bare: !hover }));
                const col = now ? 'deep' : 'ink', back = now ? 'spot' : 'paper';
                if (k.born > .6) words.forEach((w, j) => {
                    g.at(-WIDE / 2 + .13, -.31 - j * .39, .036, () => g.text(w, { size: .3, align: 'left', weight: 700, color: col, back }));
                });
                g.pop();
                if (!stage.opts.passive && !off) for (const e of [-.5, .5]) g.at(e, ty - .5, .05, () => g.hit(k.id, .52));
                g.pop();
            });

            // Finished clips
            g.at(BASKET, 0, .1, () => {
                // A few finished clips already stick out of it
                [[-.25, -.1, .2, .16], [.22, -.25, -.28, -.12], [.05, .22, .1, .3]].forEach(([x, z, a, b], i) => { g.push().move(x, .15, z).ry(b * 2).rz(a); g.box(.62, 1.2 - i * .12, .04, { fill: i === 1 ? 'spot' : 'paper', tone: -.1 }); g.pop(); });
                g.mesh(s.basket, { hatch: Math.PI / 2 });
                for (const [y, r] of [[.3, .74], [.55, .79]]) g.at(0, y, 0, () => g.ring(r, .03, { fill: 'ink' }));
            });

            if (s.cut >= 1) {
                s.cut = 0; s.freed = false; s.roll = (s.roll + PITCH) % (Math.PI * 200);
                s.clips.shift(); s.clips.forEach((k) => { k.x += PITCH; k.slip = 0; });
            }
        },
        pick(id, stage) {
            const s = stage.state; s.touched = stage.t;
            if (id === 'cut') return cut(stage);
            const k = s.clips.find((q) => q.id === id); if (k && !k.turn && !s.cut) fix(stage, k);
        },
        note(stage) { const s = stage.state; return s.touched >= 0 && s.note ? s.note : 'The recording is cut where it goes quiet. Click a tag to swap the machine transcript for the corrected one.'; },
        controls: [
            { label: 'Cut the next clip', run(stage) { stage.state.touched = stage.t; cut(stage); } },
            { label: 'Correct a line', run(stage) {
                const s = stage.state, k = s.clips.find((q) => !q.fixed); s.touched = stage.t;
                if (s.cut) return;
                if (k) fix(stage, k); else s.note = 'Every line here is corrected. Cut the next clip to get a new one.';
            } }
        ]
    });
})();
