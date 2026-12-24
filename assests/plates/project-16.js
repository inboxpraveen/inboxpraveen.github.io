/* relock: a padlock whose body is the agent's rules.
   Two trusted failures open it, the stale rule slides out to the history pile and its replacement goes in. */
(function () {
    const W = 3.7, H = .66, D = 1.25, GAP = .05, LONG = 2.3, STEP = H + GAP, PILE = 4.1;
    const RULES = [
        ['file writer', ['Latin-1', 'UTF-8']],
        ['payments', ['dollars', 'cents']],
        ['list users', ['first page is 1', 'first page is 0']],
        ['orders', ['MM/DD/YYYY', 'YYYY-MM-DD']]
    ];
    const { ease, smooth, mix } = Engrave;
    const stale = (s, i) => s.rules[i].text === RULES[i][1][0];

    function fail(stage, i) {
        const s = stage.state, r = s.rules[i], name = RULES[i][0], old = r.text;
        if (s.swap || s.spun) return;
        if (!stale(s, i)) { s.note = '"' + old + '" is current, so the ' + name + ' call goes through.'; return; }
        r.at = s.clock; r.strikes++;
        if (r.strikes < 2) { s.note = 'The ' + name + ' API rejected "' + old + '". One trusted failure is on record. Another will change the rule.'; return; }
        s.swap = { i, next: RULES[i][1][1], from: s.clock };
        s.note = 'Second trusted failure. "' + old + '" moves to the history and "' + s.swap.next + '" becomes version ' + (r.version + 1) + '.';
    }
    const waiting = (s) => { let k = s.rules.findIndex((r, i) => r.strikes && stale(s, i)); for (let i = 3; k < 0 && i >= 0; i--) if (stale(s, i)) k = i; return k; };

    Engrave.plate('project-16', {
        title: 'A padlock made of four rules. When a rule fails twice it slides out to a history pile and a corrected version takes its place',
        view: { at: [.85, 1.75, 0], dist: 14.4, yaw: -.42, pitch: .24, fov: .5, aspect: 1.2, radius: 5.4, floor: 7, sun: [-.5, .85, .75], centre: [1, 1.4, 0] },
        still: 0,
        setup(E) {
            const bow = E.geo.tube((t) => { const a = Math.PI * t; return [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0]; }, .2, 40, 16);
            return { bow, clock: 0, touched: -99, wait: .9, swap: null, spun: 0, hint: null, note: '', filed: 1,
                // It opens with one rule already corrected, so the still picture tells the story.
                history: [{ i: 3, text: 'MM/DD/YYYY', x: .05, z: .02, a: .05 }],
                rules: RULES.map((r, i) => ({ text: r[1][i === 3 ? 1 : 0], version: i === 3 ? 2 : 1, strikes: 0, at: -9 })) };
        },
        busy(stage) { const s = stage.state; return !!(s.swap || s.hint || s.spun) || s.rules.some((r) => s.clock - r.at < .5); },
        draw(g, t, s, stage, dt) {
            s.clock += dt; const c = s.clock;
            // Left alone, it corrects one rule after another, then starts again.
            if (stage.moving && !s.swap && !s.spun && t - s.touched > 9) { s.wait -= dt; if (s.wait < 0) { const k = waiting(s); if (k < 0) s.spun = c; else fail(stage, k); s.wait = k < 0 ? 2.4 : s.swap ? 3.3 : 1; } }
            const p = s.swap ? Math.min(1, (c - s.swap.from) / LONG) : 0;
            const open = s.swap ? smooth(0, .18, p) * (1 - smooth(.84, 1, p)) : 0;
            g.ground(26);
            const slab = (text, i, mat, old) => {
                g.box(W, H, D, mat);
                const ink = mat.fill === 'spot' ? 'deep' : 'ink';
                g.at(-W / 2 + .2, H / 2, D / 2 + .012, () => g.text(RULES[i][0], { size: .2, align: 'left', weight: 550, color: ink }));
                g.at(W / 2 - .2, H / 2, D / 2 + .012, () => g.text(text, { size: .31, align: 'right', weight: 750, color: ink }));
                if (old) g.line([[W / 2 - .2 - text.length * .152, H / 2 + .02, D / 2 + .02], [W / 2 - .16, H / 2 + .02, D / 2 + .02]], { width: 2.4, color: ink });
            };
            const coat = (r) => r.version > 1 ? { fill: 'spot' } : {};
            s.rules.forEach((r, i) => {
                const y = i * STEP;
                if (s.swap && s.swap.i === i) {
                    const out = ease((p - .16) / .42), into = ease((p - .42) / .4), up = s.history.length * .3;
                    g.push().move(mix(0, PILE, out), mix(y, 0, smooth(.45, 1, out)) + Math.sin(out * Math.PI) * .5 + up * smooth(.6, 1, out), mix(0, .2, out)).scale(mix(1, .74, out), mix(1, .44, out), mix(1, .74, out));
                    slab(r.text, i, coat(r), out > .5); g.pop();
                    g.at(mix(-6.2, 0, into), y, 0, () => slab(s.swap.next, i, { fill: 'spot' }));
                    return;
                }
                // Starting over turns the slabs like the rings of a combination lock.
                const q = s.spun ? ease((c - s.spun - i * .13) / 1.1) : 0;
                if (q > .25 && r.version > 1 && s.spun) { r.text = RULES[i][1][0]; r.version = 1; r.strikes = 0; }
                const k = Math.max(0, 1 - (c - r.at) / .45);
                g.push().move(Math.sin(c * 60) * .05 * k, y, 0).ry(q * Math.PI * 2);
                slab(r.text, i, coat(r)); g.pop();
                if (!stage.opts.passive) for (let n = -2; n <= 2; n++) g.at(n * .74, y + H / 2, D / 2, () => g.hit(i, .42));
                if (r.strikes) g.at(W / 2 + .3, y + H / 2, D / 2, () => g.line([[0, -.2, 0], [.1, .2, 0]], { width: 4, color: 'spot' }));
            });
            const sink = s.spun ? ease((c - s.spun) / .8) : 0;
            s.history.forEach((h, i) => { g.push().move(PILE + h.x, i * .3 * (1 - sink), .2 + h.z).ry(h.a + sink * 2).scale(.74 * (1 - sink) + .001, .44 * (1 - sink) + .001, .74 * (1 - sink) + .001); slab(h.text, h.i, {}, true); g.pop(); });
            if (s.spun && c - s.spun > 1.6) { s.spun = 0; s.history = []; s.wait = 1; }
            if (s.swap && p >= 1) {
                const r = s.rules[s.swap.i], n = ++s.filed;
                // Filed a little unevenly, like a real pile.
                s.history.push({ i: s.swap.i, text: r.text, x: Math.sin(n * 2.1) * .07, z: Math.cos(n * 3.7) * .05, a: Math.sin(n * 5.3) * .05 });
                if (s.history.length > 7) s.history.shift();
                r.text = s.swap.next; r.version++; r.strikes = 0; s.swap = null;
            }
            // Shackle
            const top = 4 * H + 3 * GAP;
            for (const k of [-1, 1]) g.at(k * 1.05, top, 0, () => g.cyl(.32, .1, {}));
            g.at(-1.05, top + .1 + open * .5, 0, () => { g.ry(-open * .55); g.move(1.05, 0, 0); for (const k of [-1, 1]) g.at(k * 1.05, -.5, 0, () => g.cyl(.2, 1.25, { hatch: 0 })); g.at(0, .74, 0, () => g.mesh(s.bow, {})); });
            // An untrusted hint arrives, and bounces.
            if (s.hint !== null) {
                const h = (c - s.hint) / 1.5, hit = smooth(0, .45, h), back = smooth(.45, 1, h);
                g.push().move(mix(-6, -2.5, hit) - back * 1.4, mix(3.2, 1.6, hit) - back * 1.55, 1.1 + back * .9).rz(-.2 + back * 1.7).ry(.35);
                g.box(1.3, .9, .05, { mid: true }); g.at(0, .14, .04, () => g.text('try ASCII', { size: .24, weight: 700 })); g.at(0, -.18, .04, () => g.text('from a web page', { size: .15, weight: 550 })); g.pop();
                if (h > 1.6) s.hint = null;
            }
        },
        pick(i, stage) { stage.state.touched = stage.t; fail(stage, i); },
        note(stage) { const s = stage.state; return s.note && s.touched >= 0 ? s.note : 'Click a rule to have its API reject the old version. Drag to turn the lock.'; },
        controls: [
            { label: 'Fail a call', run(stage) {
                const s = stage.state, k = waiting(s); s.touched = stage.t;
                if (s.swap || s.spun) return;
                if (k >= 0) return fail(stage, k);
                s.spun = s.clock || .001; s.note = 'All four rules were up to date. Starting over with the old ones.';
            } },
            { label: 'Offer a bad hint', run(stage) { const s = stage.state; s.hint = s.clock; s.touched = stage.t; s.note = 'A web page suggests a different encoding. It is not trusted evidence, so it carries no weight.'; } },
            { label: 'Roll back', run(stage) {
                const s = stage.state, h = s.history[s.history.length - 1]; s.touched = stage.t;
                if (s.swap || s.spun) return;
                if (!h || s.rules[h.i].text === h.text) { s.note = 'Nothing to roll back. Fail a call twice first.'; return; }
                s.swap = { i: h.i, next: h.text, from: s.clock };
                s.note = 'Rolling back copies "' + h.text + '" into a new version, so the history still shows what happened.';
            } }
        ]
    });
})();
