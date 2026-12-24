/* MoM AI: talk goes in as sound, minutes come out on paper.
   The meeting is made up. Decisions and tasks are printed, small talk is not. */
(function () {
    const { mix, ease, smooth } = Engrave;
    const TALK = {
        decision: [['We launch on Friday', 0], ['Keep the old API until March', 1], ['One dashboard, not three', 0], ['Hire a second tester', 1]],
        task: [['Speaker 1 updates the docs', 1], ['Speaker 0 books the room', 0], ['Speaker 1 calls the vendor', 1], ['Speaker 0 fixes the login page', 0]],
        chat: [['Is anyone else hungry?', 1], ['You are on mute', 0], ['That was my dog, sorry', 1], ['Can you see my screen?', 0]]
    };
    const SCRIPT = ['decision', 'chat', 'task', 'task', 'chat', 'decision'];
    const TAPE = -5.5, SLOT = -1.15, SPEED = 1.55, ROW = .33;

    function say(stage, kind) {
        const s = stage.state, list = TALK[kind], n = s.used[kind] = (s.used[kind] || 0) + 1, [text, who] = list[(n - 1) % list.length];
        const rnd = Engrave.random(n * 31 + kind.length * 7), bars = [];
        const count = 13 + Math.floor(rnd() * 5);
        for (let i = 0; i < count; i++) bars.push(.18 + Math.pow(Math.sin((i + .6) / count * Math.PI), .6) * (.35 + rnd() * .75));
        const back = s.clips.length ? Math.min(TAPE, s.clips[s.clips.length - 1].x - s.clips[s.clips.length - 1].bars.length * .15 - .55) : TAPE;
        s.clips.push({ kind, text, who, bars, x: back });
    }
    // Every page has the same two sections. A new line goes into its own section and pushes the rest down.
    function print(s, kind, text) {
        if (s[kind].length > 3) { s.filed.push({ rows: rows(s), at: s.clock }); if (s.filed.length > 4) s.filed.shift(); s.decision = []; s.task = []; }
        s[kind].push({ text, born: s.clock });
    }
    const HEADS = [{ text: 'Decisions', head: true }, { text: 'Action items', head: true }];
    const rows = (s) => [HEADS[0], ...s.decision, HEADS[1], ...s.task];

    Engrave.plate('project-8', {
        title: 'A machine that takes in speech as a strip of sound and prints the decisions and tasks on paper. Small talk goes in and nothing comes out',
        view: { at: [-1.3, 1.7, 0], dist: 15.4, yaw: .3, pitch: .3, fov: .5, aspect: 1.2, radius: 6.4, floor: 8, sun: [-.55, .8, .7], centre: [0, 1.4, 0] },
        still: 0,
        setup() {
            const s = { clips: [], decision: [{ text: 'Move the demo to Tuesday', born: -9 }], task: [{ text: 'Speaker 0 sends the invite', born: -9 }], feed: 4, filed: [], used: {}, clock: 0, step: 0, wait: 0, touched: -99, hum: 0, said: '' };
            const stage = { state: s }; say(stage, 'decision'); s.clips[0].x = -2.1; say(stage, 'chat'); say(stage, 'task'); s.step = 3;
            return s;
        },
        busy(stage) { const s = stage.state; return s.clips.length > 0 || Math.abs(s.feed - rows(s).length) > .01; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            if (stage.moving && t - s.touched > 7) { s.wait -= dt; if (s.wait < 0 && s.clips.length < 3) { say(stage, SCRIPT[s.step++ % SCRIPT.length]); s.wait = 1.2; } }
            const sheet = rows(s); s.feed = s.feed > sheet.length ? sheet.length : Math.min(sheet.length, s.feed + dt * 2.4); s.hum = Math.max(0, s.hum - dt * 1.4);
            g.ground(30);
            // The strip of sound
            g.at((TAPE + SLOT) / 2, .92, .1, () => g.box(SLOT - TAPE, .05, 1.1, {}));
            for (const x of [-4.9, -2.7]) g.at(x, 0, .1, () => { g.cyl(.3, .06, {}); g.cyl(.07, .92, { hatch: Math.PI / 2 }); });
            // A microphone listens at the far end
            g.at(-5.95, 0, .1, () => { g.cyl(.42, .07, {}); g.cyl(.05, 1.75, { hatch: Math.PI / 2 }); g.at(0, 1.75, 0, () => { g.rz(-1.15); g.cyl(.13, .5, { hatch: Math.PI / 2 }, .2); g.at(0, .5, 0, () => { g.cyl(.24, .07, { fill: 'spot' }); g.at(0, .26, 0, () => g.ball(.25, { tone: .3 })); }); }); });
            s.clips.forEach((c) => {
                c.x += dt * SPEED;
                c.bars.forEach((h, i) => { const x = c.x - i * .15; if (x > SLOT - .05 || x < TAPE + .08) return; g.at(x, .97 + h * .42, .1, () => g.box(.085, h * .84, .5, { mid: true, fill: c.who ? 'spot' : 'paper', hatch: Math.PI / 2, tone: c.who ? 0 : .25 })); });
                if (c.x > SLOT && !c.in) { c.in = true; s.touch = c; }
                if (c.x > SLOT && c.x - c.bars.length * .15 < SLOT) s.hum = 1;
            });
            while (s.clips.length && s.clips[0].x - s.clips[0].bars.length * .15 > SLOT) { const c = s.clips.shift(); if (c.kind === 'chat') s.said = '"' + c.text + '" is small talk, so the minutes leave it out.'; else { print(s, c.kind, c.text); s.said = '"' + c.text + '" goes down as ' + (c.kind === 'decision' ? 'a decision.' : 'an action item.'); } }
            // The machine
            const jig = Math.sin(s.clock * 46) * .012 * s.hum;
            g.at(.55, jig, 0, () => {
                g.box(3.4, 1.7, 2.3, { hatch: 0 });
                g.at(0, 1.7, -.1, () => g.box(2.9, .22, 1.5, { tone: .1 }));
                g.at(-1.71, .78, .1, () => g.box(.1, .75, 1.35, { fill: 'ink' }));
                for (const [i, x] of [[0, -1.05], [1, .1]]) g.at(x + .05, .95, 1.16, () => { g.rx(Math.PI / 2); g.cyl(.44, .08, {}); g.ry(s.clock * (i ? 1.3 : 1.6) * (.25 + s.hum)); g.at(0, .08, 0, () => { g.cyl(.34, .03, { fill: 'spot' }); for (let k = 0; k < 3; k++) g.push().ry(k * 2.094).move(.17, .03, 0).box(.2, .03, .07, { fill: 'paper' }).pop(); g.cyl(.09, .07, {}); }); });
                g.at(1.18, 1.05, 1.15, () => { for (let k = 0; k < 4; k++) g.at(0, -k * .19, 0, () => g.box(.5, .1, .05, { fill: s.hum > .1 && Math.floor(s.clock * 9) % 4 >= 3 - k ? 'spot' : 'ink' })); });
                for (const x of [-1.4, 1.4]) for (const z of [-.85, .85]) g.at(x, -.02, z, () => g.cyl(.14, .06, { fill: 'ink' }));
                // The sheet
                const up = Math.max(.5, s.feed * ROW + .42), W = 2.55;
                g.at(0, 1.86, -.1, () => {
                    g.rx(-.13); g.box(W, up, .035, { bare: true });
                    sheet.forEach((r, i) => {
                        r.slot = r.slot === undefined || r.head && s.fresh !== s.filed.length ? i : mix(r.slot, i, dt ? 1 - Math.exp(-dt * 9) : 0);
                        const y = (s.feed - r.slot) * ROW - .06; if (y < .1) return;
                        g.at(-W / 2 + .16, y + .08, .022, () => g.text(r.text, { size: r.head ? .225 : .178, align: 'left', weight: r.head ? 800 : 550, alpha: r.head ? 1 : smooth(.1, .5, s.clock - r.born) }));
                    });
                    s.fresh = s.filed.length;
                });
            });
            // Finished pages
            s.filed.forEach((p, i) => {
                const k = ease((s.clock - p.at) / 1.1), rest = i * .045;
                g.push().move(mix(.55, 3.7, k), mix(3.4, .03 + rest, k) + Math.sin(k * Math.PI) * .7, mix(-.1, 1.05, k)).ry(mix(0, .22 + Math.sin(i * 4) * .1, k)).rx(mix(-.13, -Math.PI / 2, k));
                g.box(2, 2.6, .03, { mid: true, bare: true });
                p.rows.forEach((r, j) => g.at(-.86, 1.1 - j * .245, .022, () => g.text(r.text, { size: r.head ? .18 : .142, align: 'left', weight: r.head ? 800 : 550 }))); g.pop();
            });
        },
        note(stage) { return stage.state.touched >= 0 && stage.state.said ? stage.state.said : 'Sound goes in on the left. Decisions and tasks come out on paper.'; },
        controls: [
            { label: 'Make a decision', run(stage) { stage.state.touched = stage.t; say(stage, 'decision'); } },
            { label: 'Take on a task', run(stage) { stage.state.touched = stage.t; say(stage, 'task'); } },
            { label: 'Make small talk', run(stage) { stage.state.touched = stage.t; say(stage, 'chat'); } }
        ]
    });
})();
