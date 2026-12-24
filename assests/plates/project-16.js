/* relock: a padlock whose body is the agent's rules.
   Two trusted failures open it, the stale rule slides out to the history pile and its replacement goes in. */
(function () {
    const W = 3.7, H = .66, D = 1.25, GAP = .05, LONG = 2.3;
    const RULES = [
        ['file writer', ['Latin-1', 'UTF-8']],
        ['payments', ['dollars', 'cents']],
        ['list users', ['first page is 1', 'first page is 0']],
        ['orders', ['MM/DD/YYYY', 'YYYY-MM-DD']]
    ];
    const { ease, smooth, mix } = Engrave;

    function fail(stage, i, byHand) {
        const s = stage.state, r = s.rules[i];
        if (s.swap) return;
        r.shake = stage.t; r.strikes++;
        if (byHand) s.touched = stage.t;
        const old = r.text, name = RULES[i][0];
        if (r.strikes < 2) { s.note = 'The ' + name + ' API rejected "' + old + '". One trusted failure is on record. Another will change the rule.'; return; }
        r.strikes = 0;
        begin(stage, i, RULES[i][1][old === RULES[i][1][0] ? 1 : 0]);
        s.note = 'Second trusted failure. "' + old + '" moves to the history and "' + s.swap.next + '" becomes version ' + (r.version + 1) + '.';
    }
    function begin(stage, i, next) { const s = stage.state; s.swap = { i, next, from: s.clock }; }

    Engrave.plate('project-16', {
        title: 'A padlock made of four rules. When a rule fails twice it slides out to a history pile and a corrected version takes its place',
        view: { at: [1.1, 1.75, 0], dist: 14.2, yaw: -.42, pitch: .24, fov: .5, aspect: 1.2, radius: 5.4, floor: 7, sun: [-.5, .85, .75], centre: [1, 1.4, 0] },
        still: 0,
        setup(E) {
            const bow = E.geo.tube((t) => { const a = Math.PI * t; return [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0]; }, .2, 40, 16);
            return { bow, clock: 0, touched: -99, next: 3, wait: 1.6, swap: null, history: [], hint: null, note: '',
                rules: RULES.map((r) => ({ text: r[1][0], version: 1, strikes: 0, shake: -9 })) };
        },
        busy(stage) { const s = stage.state; return !!s.swap || !!s.hint || s.clock - s.poked < .8; },
        draw(g, t, s, stage, dt) {
            s.clock += dt; const c = s.clock;
            // Left alone, it demonstrates itself.
            if (stage.moving && !s.swap && (t - s.touched > 9 || s.touched < 0)) { s.wait -= dt; if (s.wait < 0) { const r = s.rules[s.next]; fail(stage, s.next); s.wait = s.swap ? 3.4 : 1.1; if (s.swap) s.next = (s.next + 3) % 4; } }
            const p = s.swap ? Math.min(1, (c - s.swap.from) / LONG) : 0;
            const open = s.swap ? smooth(0, .18, p) * (1 - smooth(.84, 1, p)) : 0;
            g.ground(26);
            const slab = (text, name, version, mat, old) => {
                g.box(W, H, D, mat);
                const ink = mat.fill === 'spot' ? 'deep' : 'ink';
                g.at(-W / 2 + .2, H / 2, D / 2 + .012, () => g.text(name, { size: .2, align: 'left', weight: 500, color: ink }));
                g.at(W / 2 - .2, H / 2, D / 2 + .012, () => g.text(text, { size: .31, align: 'right', weight: 750, color: ink }));
                if (old) g.line([[W / 2 - .2 - text.length * .152, H / 2 + .02, D / 2 + .02], [W / 2 - .16, H / 2 + .02, D / 2 + .02]], { width: 2.4, color: ink });
            };
            s.rules.forEach((r, i) => {
                const y = i * (H + GAP), k = Math.max(0, 1 - (c - r.shakeAt) / .45) || 0, jolt = Math.sin(c * 60) * .05 * k;
                if (r.shake !== r.seen) { r.seen = r.shake; r.shakeAt = c; s.poked = c; }
                const mine = s.swap && s.swap.i === i;
                if (!mine) {
                    g.at(jolt, y, 0, () => { slab(r.text, RULES[i][0], r.version, r.version > 1 ? { fill: 'spot' } : {}); g.at(0, H / 2, D / 2, () => g.hit(i, .45)); });
                    if (r.strikes) g.at(W / 2 + .3, y + H / 2, D / 2, () => g.line([[0, -.2, 0], [.1, .2, 0]], { width: 4, color: 'spot' }));
                    return;
                }
                const out = ease((p - .16) / .42), pileY = s.history.length * .3;
                g.push().move(mix(0, 4.25, out), mix(y, 0, smooth(.45, 1, out)) + Math.sin(out * Math.PI) * .5 + pileY * smooth(.6, 1, out), mix(0, .2, out)).scale(mix(1, .74, out), mix(1, .44, out), mix(1, .74, out));
                slab(r.text, RULES[i][0], r.version, r.version > 1 ? { fill: 'spot' } : { }, out > .5); g.pop();
                const into = ease((p - .42) / .4);
                g.at(mix(-6.2, 0, into), y, 0, () => slab(s.swap.next, RULES[i][0], r.version + 1, { fill: 'spot' }));
            });
            s.history.forEach((h, i) => g.push().move(4.25 + h.x, i * .3, .2 + h.z).ry(h.a).scale(.74, .44, .74) && (slab(h.text, h.name, h.version, {}, true), g.pop()));
            if (s.swap && p >= 1) {
                const r = s.rules[s.swap.i], n = s.filed = (s.filed || 0) + 1;
                // Filed a little unevenly, like a real pile.
                s.history.push({ text: r.text, name: RULES[s.swap.i][0], version: r.version, x: Math.sin(n * 2.1) * .07, z: Math.cos(n * 3.7) * .05, a: Math.sin(n * 5.3) * .05 });
                if (s.history.length > 7) s.history.shift();
                r.text = s.swap.next; r.version++; s.swap = null;
            }
            // Shackle
            const top = 4 * H + 3 * GAP;
            for (const k of [-1, 1]) g.at(k * 1.05, top, 0, () => g.cyl(.32, .1, {}));
            g.at(-1.05, top + .1 + open * .5, 0, () => { g.ry(-open * .55); g.move(1.05, 0, 0); for (const k of [-1, 1]) g.at(k * 1.05, -.5, 0, () => g.cyl(.2, 1.25, { hatch: 0 })); g.at(0, .74, 0, () => g.mesh(s.bow, {})); });
            // An untrusted hint arrives, and bounces.
            if (s.hint) {
                const h = (c - s.hint) / 1.5, hit = smooth(0, .45, h), back = smooth(.45, 1, h);
                g.push().move(mix(-6, -2.5, hit) - back * 1.4, mix(3.2, 1.6, hit) - back * 1.55, 1.1 + back * .9).rz(-.2 + back * 1.7).ry(.35);
                g.box(1.3, .9, .05, { mid: true }); g.at(0, .14, .04, () => g.text('try ASCII', { size: .24, weight: 700 })); g.at(0, -.18, .04, () => g.text('from a web page', { size: .15, weight: 500 })); g.pop();
                if (h > 1.6) s.hint = null;
            }
        },
        pick(i, stage) { fail(stage, i, true); },
        note(stage) { return stage.state.note && stage.state.touched >= 0 ? stage.state.note : 'Click a rule to have its API reject the old version. Drag to turn the lock.'; },
        controls: [
            { label: 'Fail a call', run(stage) { const s = stage.state; if (s.swap) return; const i = s.rules.findIndex((r) => r.strikes) ; const k = i >= 0 ? i : s.next; fail(stage, k, true); if (s.swap) s.next = (k + 3) % 4; } },
            { label: 'Offer a bad hint', run(stage) { const s = stage.state; s.hint = s.clock; s.touched = stage.t; s.note = 'A web page suggests a different encoding. It is not trusted evidence, so it carries no weight.'; } },
            { label: 'Roll back', run(stage) {
                const s = stage.state, h = s.history[s.history.length - 1]; s.touched = stage.t;
                if (s.swap) return;
                if (!h) { s.note = 'Nothing to roll back yet. Fail a call twice first.'; return; }
                const i = RULES.findIndex((r) => r[0] === h.name); begin(stage, i, h.text);
                s.note = 'Rolling back copies "' + h.text + '" into a new version, so the history still shows what happened.';
            } }
        ]
    });
})();
