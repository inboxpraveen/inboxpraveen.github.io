/* Kavach PII: a scroll on two rollers. The paper runs up under a reader bar,
   and every personal value that passes the bar gets a block with its label on top. */
(function () {
    const { smooth, clamp } = Engrave;
    const WIDE = 4.9, R = .44, LOW = 1.02, HIGH = 5.72, ROW = .53, BAR = 2.6, PER = 7, SHOWN = 9.6;
    const RUN = HIGH - LOW, BEND = R * 2.4; // the straight part, then the paper goes round a roller
    // Made-up delivery notes. [field, value, label]. No label means the value belongs to nobody and stays readable.
    const note = (head, names, people, help, last) => people.flatMap((p) => [[head], [names[0], p[0], 'PERSON'], [names[1], p[1], 'PHONE'], [names[2], p[2], 'ADDRESS'], [names[3], help], [last, ''], null]);
    const PAGES = [
        note('Delivery note', ['Name', 'Phone', 'Address', 'Helpline'], [['Derek Okafor', '+1-617-555-0142', '12 Example Road'], ['Asha Rao', '+1-617-555-0199', '7 Sample Street']], '1-800-555-0100', 'Please call first.'),
        note('डिलीवरी पर्ची', ['नाम', 'फ़ोन', 'पता', 'हेल्पलाइन'], [['आशा राव', '00000 00000', '12, नमूना रोड'], ['रवि शर्मा', '00000 11111', '7, उदाहरण नगर']], '1800 000 0000', 'आने से पहले फ़ोन करें।'),
        note('Lieferschein', ['Name', 'Telefon', 'Adresse', 'Hotline'], [['Erika Muster', '030 0000 000', 'Musterweg 12'], ['Max Beispiel', '040 0000 111', 'Beispielallee 7']], '0800 000 0000', 'Bitte vorher anrufen.')
    ];
    const WHAT = { PERSON: 'a name', PHONE: 'a phone number', ADDRESS: 'an address' };

    // A place on the paper. d is 0 where it leaves the lower roller and RUN where it meets the upper one.
    function paper(d) {
        if (d < 0) { const a = -d / R; return { y: LOW - Math.sin(a) * R, z: Math.cos(a) * R, tilt: a, round: a }; }
        if (d > RUN) { const a = (d - RUN) / R; return { y: HIGH + Math.sin(a) * R, z: Math.cos(a) * R, tilt: -a, round: a }; }
        const u = d / RUN; return { y: LOW + d, z: R + Math.pow(Math.sin(u * Math.PI), 2) * .1, tilt: Math.sin(u * Math.PI * 2) * .1 * Math.PI / RUN, round: 0 };
    }
    // The line of writing on row j. The language can change part of the way down the paper.
    function read(s, j) {
        let cut = s.cuts[0]; for (const c of s.cuts) { if (j === c.from - 1) return null; if (j >= c.from) cut = c; }
        const n = PAGES[0].length; return PAGES[cut.lang][(((j - cut.from) % n) + n) % n];
    }

    Engrave.plate('blog-6', {
        title: 'A paper scroll between two wooden rollers. Names, phone numbers and addresses on it are covered by labelled blocks. A helpline number is left readable',
        view: { at: [.1, 3.16, 0], dist: 16, yaw: -.34, pitch: .2, fov: .5, aspect: 1.2, radius: 4.8, centre: [0, 3, 0], floor: 6.5, sun: [-.55, .75, .85] },
        still: 0,
        setup(E) {
            const G = E.geo, sheet = G.grid(2, 60), spiral = [];
            sheet.outline = 'hull';
            sheet.set((u, v) => { const p = paper(RUN + BEND - v * (RUN + BEND * 2)); return [(u - .5) * WIDE, p.y, p.z]; });
            for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 7, r = .17 + i / 60 * .25; spiral.push([Math.sin(a) * r, 0, Math.cos(a) * r]); }
            const edge = (x) => Array.from({ length: 40 }, (_, i) => { const p = paper(-.35 + i / 39 * (RUN + .7)); return [x, p.y, p.z + .008]; });
            return {
                sheet, spiral, rules: [edge(-WIDE / 2 + .14), edge(WIDE / 2 - .14)],
                roller: G.lathe([[0, -3.42], [.12, -3.4], [.2, -3.3], [.2, -3.18], [.1, -3.08], [.1, -2.6], [.17, -2.56], [.17, 2.56], [.1, 2.6], [.1, 3.08], [.2, 3.18], [.2, 3.3], [.12, 3.4], [0, 3.42]], 28),
                post: G.lathe([[.24, 0], [.24, .2], [.16, .3], [.14, .5], [.2, .62], [.2, 1.3], [.13, 1.42], [.12, 3], [.13, 4.5], [.2, 4.65], [.2, 5.35], [.13, 5.47], [.22, 5.6], [.27, 5.78], [.2, 5.95], [0, 6.02]], 28),
                off: 0, goal: 0, clock: 0, cuts: [{ from: 0, lang: 0 }], touched: -99, lifted: null, note: ''
            };
        },
        busy(stage) { const s = stage.state; return s.goal - s.off > .002 || !!s.lifted; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            if (s.goal > s.off) s.off = Math.min(s.goal, s.off + dt * clamp((s.goal - s.off) * 2.2, .25, 5));
            else if (stage.moving && t - s.touched > 9) { s.off += dt * .34; s.goal = s.off; }
            if (s.lifted) { s.lifted.k += dt / 3.2; if (s.lifted.k >= 1) s.lifted = null; }
            g.ground(30);

            // The stand
            g.at(0, .14, 0, () => g.box(6.5, .3, 2, { hatch: 0 }));
            for (const x of [-2.9, 2.9]) for (const z of [-.7, .7]) g.at(x, 0, z, () => g.cyl(.2, .15, { fill: 'ink' }));
            g.push().move(0, .42, 0).rx(-.13).move(0, -.42, 0);
            for (const x of [-2.86, 2.86]) g.at(x, .4, 0, () => g.mesh(s.post, { hatch: Math.PI / 2, tone: .06 }));

            // The rollers, with the paper wound on them and a crank on the lower one
            // At night the paper stays a bare dark sheet, so the writing is not lost among engraved lines.
            const spin = s.off * ROW / R, night = g.pal.dark ? 1.1 : 0;
            for (const y of [LOW, HIGH]) g.at(0, y, 0, () => {
                g.rz(-Math.PI / 2).ry(-spin);
                g.mesh(s.roller, { tone: .12, hatch: 0 });
                g.at(0, -WIDE / 2, 0, () => g.cyl(R - .015, WIDE, { tone: .02 + night, hatch: 0 }));
                for (const e of [-1, 1]) g.at(0, e * (WIDE / 2 + .006), 0, () => g.line(s.spiral, { width: 1.2 }));
                if (y === LOW) g.at(0, 3.42, 0, () => { g.cyl(.13, .09, { fill: 'ink' }); g.at(0, .05, .36, () => g.box(.17, .09, .86, { mid: true, fill: 'ink' })); g.at(0, .05, .7, () => { g.cyl(.07, .5, {}); g.at(0, .16, 0, () => g.cyl(.13, .36, { tone: .1 })); }); });
            });
            g.mesh(s.sheet, { tone: -.22 + night, hatch: 0, space: 1.4 });
            for (const r of s.rules) g.line(r, { width: 1, alpha: .45 });

            // The writing. A row climbs as the paper winds on.
            for (let j = Math.floor(s.off - 3); j <= Math.ceil(s.off + SHOWN); j++) {
                const line = read(s, j); if (!line) continue;
                const d = RUN - .3 - (j - s.off) * ROW, p = paper(d); if (p.round > 2.3 || d < -R) continue;
                const alpha = 1 - smooth(.25, .95, p.round), [field, value, label] = line, done = label && p.y > BAR + .02;
                const up = s.lifted && s.lifted.j === j ? smooth(0, .16, s.lifted.k) * (1 - smooth(.84, 1, s.lifted.k)) : 0;
                g.push().move(0, p.y, p.z).rx(p.tilt);
                if (alpha > .02) g.at(0, 0, .014, () => {
                    if (value === undefined) { g.at(-2.12, 0, 0, () => g.text(field, { size: .4, align: 'left', weight: 800, alpha })); g.line([[-2.12, -.24, 0], [2.12, -.24, 0]], { width: 1.6, alpha }); return; }
                    g.at(-2.12, 0, 0, () => g.text(field, { size: value && field.length > 8 ? .25 : .3, align: 'left', weight: 550, alpha }));
                    if (value && (!done || up)) g.at(-.64, 0, 0, () => g.text(value, { size: .31, align: 'left', weight: 750, alpha }));
                });
                if (done) {
                    const small = 1 - smooth(1.1, 2.2, p.round) + .001;
                    // A block opens like a lid, hinged along its top edge.
                    g.at(.72, .215, .02, () => {
                        g.rx(-up * 1.95).scale(1, small, small);
                        g.at(0, -.43, .085, () => g.box(3, .43, .17, { fill: 'spot', hatch: 0, tone: stage.input.over === 'b' + j ? -.15 : 0 }));
                        if (p.round < 1) g.at(0, -.215, .185, () => g.text(label, { size: .29, weight: 800, color: 'paper', back: 'spot' }));
                        if (!stage.opts.passive && p.round < .5) for (const x of [-1.1, -.37, .37, 1.1]) g.at(x, -.215, .2, () => g.hit('b' + j, .3));
                    });
                }
                g.pop();
            }

            // The reader bar, carried by the two posts
            g.at(0, BAR, 0, () => {
                for (const x of [-2.86, 2.86]) { g.at(x, 0, .42, () => g.box(.24, .34, 1, { mid: true, fill: 'ink' })); g.at(x, -.24, 0, () => g.cyl(.24, .48, { tone: .1 })); }
                g.at(0, 0, .92, () => { g.box(6.1, .56, .34, { mid: true, fill: 'ink' }); g.at(0, .02, .184, () => g.text('Kavach PII', { size: .36, weight: 750, color: 'paper' })); });
                for (const x of [-1.9, 1.9]) g.at(x, 0, 1.09, () => { g.rx(Math.PI / 2); g.cyl(.11, .05, {}); });
            });
            g.pop();
        },
        pick(id, stage) {
            const s = stage.state, j = +id.slice(1), line = read(s, j); s.touched = stage.t; if (!line || !line[2]) return;
            s.lifted = { j, k: 0 }; s.goal = s.off;
            s.note = 'Under the block is ' + WHAT[line[2]] + ', ' + line[1] + '. The model tags it ' + line[2] + '.';
        },
        note(stage) { return stage.state.note || 'Personal values are covered as they pass the bar, but the helpline belongs to nobody. Click a block to look under it.'; },
        controls: [
            { type: 'choice', label: 'Language', options: ['English', 'Hindi', 'German'], value: 0, set(i, stage) {
                // The new note starts on paper that is still wound on the lower roller.
                const s = stage.state, from = Math.ceil(s.off + SHOWN) + 1; s.touched = stage.t; s.lifted = null;
                s.cuts = s.cuts.filter((c) => c.from < from).slice(-3); s.cuts.push({ from, lang: i }); s.goal = from;
                s.note = ['A delivery note in English.', 'The same kind of note in Hindi.', 'The same kind of note in German.'][i] + ' The model works in 29 languages, and the labels stay the same.';
            } },
            { label: 'Wind the scroll', run(stage) { const s = stage.state; s.touched = stage.t; s.lifted = null; s.note = ''; s.goal = Math.min(Math.round(Math.max(s.goal, s.off)) + PER, Math.ceil(s.off) + PER * 3); } }
        ]
    });
})();
