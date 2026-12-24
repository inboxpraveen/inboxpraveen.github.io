/* Portfolio website: a copper plate on an engraver's sandbag, and the burin that cuts the home page picture into it.
   The picture is Vidhana Soudha. A print pulled from the plate hangs behind it, mirrored, as real prints are. */
(function () {
    const { ease, smooth, mix, clamp } = Engrave;
    const W = 6.3, H = 3.9, TILT = -.92, SHEET = [5.9, 3.75], SEAT = [0, 1.95, .35], HANG = [0, 3.55, -2.25];

    // The picture, as strokes in plate coordinates.
    function drawing() {
        const list = [], WATER = -.62;
        const add = (order, pts, width) => {
            // Long lines are cut in shorter passes, so the work moves across the plate from left to right.
            const long = Math.abs(pts[pts.length - 1][0] - pts[0][0]);
            if (pts.length === 2 && long > .9) {
                const n = Math.ceil(long / .8), [a, b] = pts;
                for (let i = 0; i < n; i++) add(order, [[mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)], [mix(a[0], b[0], (i + 1) / n), mix(a[1], b[1], (i + 1) / n)]], width);
                return;
            }
            list.push({ pts, width: width || 1.5, key: Math.floor((pts.reduce((q, p) => q + p[0], 0) / pts.length + 3) / .8) * 100 + order });
        };
        const arc = (x, y, rx, ry, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = mix(a, b, i / n); return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
        const box = (o, x, y, w, h, width) => add(o, [[x, y], [x, y + h], [x + w, y + h], [x + w, y], [x, y]], width);
        // An onion dome on a drum, with a finial.
        const dome = (o, x, y, r) => {
            box(o, x - r * .92, y, r * 1.84, r * .5);
            for (let i = 1; i < 6; i++) add(o + 1, [[x - r * .92 + i * r * .307, y + r * .08], [x - r * .92 + i * r * .307, y + r * .42]], 1);
            const top = y + r * .5, side = (k) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [x + k * r * Math.sqrt(Math.max(0, 1 - Math.pow(t * 1.06 - .2, 2) / (t < .19 ? 1 : .74))), top + t * r * 1.28]; });
            add(o, side(-1).concat(side(1).reverse()), 1.9);
            for (const k of [-.55, .1, .55]) add(o + 1, side(k).slice(0, 12), 1);
            add(o, [[x, top + r * 1.26], [x, top + r * 1.75]], 1.8);
            add(o, arc(x, top + r * 1.5, r * .12, r * .12, 0, 6.283, 8), 1.4);
        };
        // Wings: three storeys of arched windows between a plinth and a deep cornice
        for (const k of [-1, 1]) {
            const x0 = k < 0 ? -2.5 : .74, w = 1.76;
            box(10, x0, WATER + .16, w, 1.02, 1.9);
            for (const y of [.42, .46, .1, -.2]) add(11, [[x0 - (y > .4 ? .05 : 0), y], [x0 + w + (y > .4 ? .05 : 0), y]], y > .4 ? 1.6 : 1);
            for (let c = 0; c < 8; c++) for (let f = 0; f < 3; f++) {
                const x = x0 + .13 + c * .2, y = -.4 + f * .3;
                add(12, [[x, y], [x, y + .11], [x + .025, y + .155], [x + .05, y + .17], [x + .075, y + .155], [x + .1, y + .11], [x + .1, y]], 1.2);
                add(13, [[x + .05, y + .01], [x + .05, y + .14]], 1.8);
            }
            dome(14, k * 2.24, .46, .19); dome(14, k * 1.02, .46, .15);
        }
        // The middle: twelve tall columns, a pediment block and the great dome
        box(20, -.7, .56, 1.4, .16, 1.9); box(20, -.74, .5, 1.48, .06);
        for (let i = 0; i < 12; i++) { const x = -.62 + i * .1127; add(21, [[x, -.36], [x, .5]], i % 11 ? 2.3 : 2.6); }
        add(20, [[-.7, -.46], [-.7, .5]], 1.9); add(20, [[.7, -.46], [.7, .5]], 1.9);
        box(22, -.46, .72, .92, .16, 1.6);
        dome(23, 0, .88, .4);
        // Steps down to the water
        for (let i = 0; i < 4; i++) add(24, [[-.72 - i * .05, -.36 - i * .05], [.72 + i * .05, -.36 - i * .05]], 1.3);
        add(8, [[-2.85, WATER + .16], [-2.5, WATER + .16]], 1.4); add(8, [[2.5, WATER + .16], [2.85, WATER + .16]], 1.4);
        // The lake: level strokes, closer and darker under the building
        const rnd = Engrave.random(7);
        for (let r = 0; r < 11; r++) for (let x = -2.85 + rnd() * .3; x < 2.7;) {
            const w = .22 + rnd() * .5, y = WATER + .06 - r * .097, e = Math.min(2.85, x + w);
            add(30 + r, [[x, y], [e, y]], (Math.abs(x + w / 2) < .5 + r * .01 ? 2.4 : 1.5) - r * .05); x = e + .05 + rnd() * .12 * (1 + r * .3);
        }
        // The sun, on the left of the plate and so on the right of the print
        add(5, arc(-1.62, 1.22, .24, .24, 0, 6.283, 28), 1.8);
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(6, [[-1.62 + Math.cos(a) * .31, 1.22 + Math.sin(a) * .31], [-1.62 + Math.cos(a) * (i % 2 ? .4 : .46), 1.22 + Math.sin(a) * (i % 2 ? .4 : .46)]], 1.4); }
        // Three birds
        for (const [x, y, z] of [[1.15, 1.42, .16], [1.55, 1.24, .12], [1.75, 1.5, .1]]) add(7, [[x - z, y + z * .3], [x - z * .5, y + z * .5], [x, y], [x + z * .5, y + z * .5], [x + z, y + z * .3]], 1.6);
        list.sort((a, b) => a.key - b.key);
        // One clock runs through cutting and through the short lifts between strokes.
        let at = 0, pen = list[0].pts[0];
        list.forEach((q) => {
            const d = Math.hypot(q.pts[0][0] - pen[0], q.pts[0][1] - pen[1]); q.lift = at; at += .05 + d * .4; q.from = at; q.marks = [0];
            for (let i = 1; i < q.pts.length; i++) q.marks.push(q.marks[i - 1] + Math.hypot(q.pts[i][0] - q.pts[i - 1][0], q.pts[i][1] - q.pts[i - 1][1]));
            at += q.marks[q.marks.length - 1]; q.to = at; pen = q.pts[q.pts.length - 1];
        });
        return { list, total: at };
    }
    // The part of a stroke cut after a length d, and the point reached.
    function part(q, d) {
        const out = [q.pts[0]]; let i = 1;
        while (i < q.pts.length && q.marks[i] <= d) out.push(q.pts[i++]);
        if (i < q.pts.length) { const k = (d - q.marks[i - 1]) / (q.marks[i] - q.marks[i - 1] || 1); out.push([mix(q.pts[i - 1][0], q.pts[i][0], k), mix(q.pts[i - 1][1], q.pts[i][1], k)]); }
        return out;
    }
    // Damp paper: it bellies a little and its lower corners curl towards you.
    const paper = (x, y) => { const v = (y + SHEET[1] / 2) / SHEET[1], u = x / SHEET[0] * 2, low = Math.pow(1 - v, 3); return [x * (1 - low * u * u * .05), y + low * (.16 + .3 * u * u), .12 * Math.cos(u * 1.4) * (1 - v) + low * (.35 + .55 * u * u)]; };
    const onPaper = (p) => { const c = paper(-p[0] * .93, p[1] * .93); c[2] += .022; return c; };

    function pull(s) {
        if (s.sheets.length > 1 || s.flip) return;
        s.sheets.push({ cut: s.cut, k: 0, mine: s.mine.map((m) => m.map(onPaper)) });
    }
    function turnOver(s) { if (!s.flip) { s.flip = .001; s.finish = false; s.goal = null; } }

    // Where the pointer meets the plate, in plate coordinates.
    function under(stage) {
        const i = stage.input, c = stage.cam, V = Engrave.V;
        if (i.px === undefined || !c.eye) return null;
        const d = V.add(V.add(V.scale(c.fwd, -1), V.scale(c.right, (i.px / stage.w * 2 - 1) * c.f * stage.w / stage.h)), V.scale(c.up, (1 - i.py / stage.h * 2) * c.f));
        const cs = Math.cos(TILT), sn = Math.sin(TILT), local = (v) => [v[0], v[1] * cs + v[2] * sn, v[2] * cs - v[1] * sn];
        const o = local(V.sub(c.eye, SEAT)), r = local(d), k = (.075 - o[2]) / r[2], x = o[0] + r[0] * k, y = o[1] + r[1] * k;
        return k > 0 && Math.abs(x) < W / 2 - .16 && Math.abs(y) < H / 2 - .16 ? [x, y] : null;
    }

    Engrave.plate('project-9', {
        title: 'A copper plate resting on a leather sandbag. A burin is cutting a picture of the Vidhana Soudha into it, line by line, and a finished print hangs behind',
        view: { at: [.15, 2.42, 0], dist: 16.8, yaw: -.24, pitch: .3, fov: .5, aspect: 1.2, radius: 5.2, centre: [0, 2.2, 0], floor: 8, sun: [-.5, .85, .7] },
        still: 0,
        setup(E) {
            const G = E.geo, art = drawing();
            const bag = G.lathe([[0, 0], [1.6, .01], [1.95, .1], [2.18, .32], [2.24, .6], [2.18, .9], [2.05, 1.3], [1.95, 1.8], [1.6, 2.4], [0, 3.2]], 64, { turns: 12 });
            // The plate presses its own shape into the sand.
            for (let i = 0, p = bag.d.pos; i < p.length; i += 3) p[i + 1] = Math.min(p[i + 1], SEAT[1] - .09 / Math.sin(-TILT) + (SEAT[2] - p[i + 2] - .15) / Math.tan(-TILT));
            const at = art.list.find((q) => q.pts.length > 12 && q.pts[0][0] > .8 && q.pts[0][0] < 1.1);
            const s = {
                art, bag, clock: 0, touched: -99, cut: mix(at.from, at.to, .72), goal: null, finish: false, flip: 0, rest: 0, note: '', mine: [], hand: null, away: 0, curl: .85,
                sheets: [{ cut: art.total, k: 1, mine: [] }],
                sheet: G.grid(28, 24).set((u, v) => paper((u - .5) * SHEET[0], (.5 - v) * SHEET[1])), edge: [],
                handle: G.lathe([[.1, 0], [.13, .05], [.13, .2], [.17, .3], [.19, .55], [.24, .8], [.36, 1], [.42, 1.18], [.38, 1.36], [.22, 1.48], [0, 1.51]], 32),
                shaving: G.tube((q) => { const a = q * 14, r = .04 + q * .13; return [Math.cos(a) * r, q * .5, Math.sin(a) * r]; }, (q) => .034 * (1 - q * .5), 90, 6)
            };
            s.sheet.outline = 'hull';
            for (const [a, b] of [[[0, 1], [0, 0]], [[0, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [0, 1]]]) for (let i = 0; i < 14; i++) s.edge.push(paper((mix(a[0], b[0], i / 14) - .5) * SHEET[0], (mix(a[1], b[1], i / 14) - .5) * SHEET[1]));
            art.list.forEach((q) => { q.flat = q.pts.map((p) => [p[0], p[1], 0]); q.printed = q.pts.map(onPaper); });
            return s;
        },
        busy(stage) { const s = stage.state; return s.finish || s.goal !== null || s.flip > 0 || s.sheets.length > 1 || !!s.hand; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            const total = s.art.total, free = stage.moving && t - s.touched > 9;
            if (s.goal !== null) { s.cut += (s.goal - s.cut) * (1 - Math.exp(-dt * 7)); if (Math.abs(s.goal - s.cut) < .02) { s.cut = s.goal; s.goal = null; } }
            else if (s.finish) { s.cut = Math.min(total, s.cut + dt * total / 9); if (s.cut >= total) s.finish = false; }
            else if (free && !s.flip) {
                // Left alone it finishes the plate, prints it, turns it over and starts again.
                if (s.cut < total) { s.cut = Math.min(total, s.cut + dt * total / 75); s.rest = 0; }
                else { const before = s.rest; s.rest += dt; if (before < 1.2 && s.rest >= 1.2) pull(s); if (s.rest > 7) { s.rest = 0; turnOver(s); } }
            }
            if (s.flip) { const was = s.flip; s.flip = Math.min(1, s.flip + dt / 1.7); if (was < .5 && s.flip >= .5) { s.cut = 0; s.mine = []; } if (s.flip >= 1) s.flip = 0; }
            const fresh = s.sheets[1]; if (fresh) { fresh.k = Math.min(1, fresh.k + dt / 2.2); if (fresh.k >= 1) s.sheets.shift(); }

            // At night shading is drawn in light lines, which would drown the picture, so both surfaces stay dark.
            const bare = g.pal.dark ? .95 : 0;
            g.ground(30, -.26);
            g.at(0, -.26, -.1, () => g.box(7.3, .26, 5.1, { hatch: 0 }));
            // Drying line
            for (const x of [-3.35, 3.35]) g.at(x, 0, -2.3, () => { g.cyl(.24, .1, {}); g.cyl(.075, 5.45, { hatch: Math.PI / 2 }); g.at(0, 5.45, 0, () => g.ball(.14, { fill: 'ink' })); });
            g.at(0, 5.35, -2.3, () => { g.rz(Math.PI / 2); g.cyl(.045, 6.7, { mid: true, fill: 'ink' }); });
            for (const x of [-2.3, 2.3]) g.at(x, HANG[1] + SHEET[1] / 2 - .04, HANG[2] + .03, () => g.box(.14, .44, .2, { mid: true, tone: .12, hatch: Math.PI / 2 }));
            // A print leaves the plate face down, turns over in the air and is hung up. That is why it reads the other way round.
            s.sheets.forEach((q) => {
                const k = ease(q.k), arc = Math.sin(k * Math.PI);
                g.push().move(0, mix(SEAT[1] + .1, HANG[1], k) + arc * .15, mix(SEAT[2] + .1, HANG[2], k) + arc * 1.7).rx(TILT * (1 - ease(q.k * 1.6))).ry(Math.PI * (1 - k)).scale(1 - arc * .14);
                g.mesh(s.sheet, { tone: bare || -.1 }); g.line(s.edge, { closed: true, width: 1.5 });
                s.art.list.forEach((p) => { if (p.to <= q.cut) g.line(p.printed, { width: p.width * .85 }); });
                q.mine.forEach((m) => { if (m.length > 1) g.line(m, { width: 2 }); });
                g.pop();
            });

            g.at(0, 0, .15, () => { g.mesh(s.bag, { fill: 'ink', tone: -.1, hatch: 0 }); g.at(0, .6, 0, () => g.ring(2.23, .045, {})); });
            // The plate and everything on its face
            const over = ease(s.flip), air = Math.sin(over * Math.PI);
            g.push().move(SEAT[0], SEAT[1] + air * 1.9, SEAT[2] + air * .7).rx(TILT + over * Math.PI * 2);
            g.box(W, H, .13, { mid: true, tone: bare || -.06, hatch: 0 }); g.box(W + .03, H + .03, .07, { mid: true, fill: 'spot' });
            const rim = (z) => g.line([[-W / 2 + .13, -H / 2 + .13, z], [W / 2 - .13, -H / 2 + .13, z], [W / 2 - .13, H / 2 - .13, z], [-W / 2 + .13, H / 2 - .13, z]], { closed: true, width: 1 }); rim(.075); rim(-.075);
            g.move(0, 0, .075);
            let tip = null, up = 0, last = s.art.list[0].pts[0], live = 0;
            for (const q of s.art.list) {
                if (s.cut >= q.to) { g.line(q.flat, { width: q.width }); last = q.pts[q.pts.length - 1]; continue; }
                g.line(q.flat, { width: 1, alpha: .2 });
                if (tip) continue;
                if (s.cut >= q.from) { const p = part(q, s.cut - q.from); if (p.length > 1) g.line(p.map((c) => [c[0], c[1], .006]), { width: 3, color: 'spot' }); tip = p[p.length - 1]; live = 1; }
                else { const k = clamp((s.cut - q.lift) / (q.from - q.lift), 0, 1); tip = [mix(last[0], q.pts[0][0], k), mix(last[1], q.pts[0][1], k)]; up = Math.sin(k * Math.PI) * .1; }
            }
            s.mine.forEach((m, i) => { if (m.length > 1) g.line(m.map((c) => [c[0], c[1], .003]), { width: s.hand && i === s.mine.length - 1 ? 3 : 2.2, color: s.hand && i === s.mine.length - 1 ? 'spot' : 'ink' }); });
            if (s.hand) { tip = s.hand; up = 0; live = 1; }
            s.curl += ((live ? 1 : .55) - s.curl) * (1 - Math.exp(-dt * 6));
            // The burin rests in the air while the plate is printed or turned.
            const aim = Math.max(smooth(0, .12, s.flip) * (1 - smooth(.88, 1, s.flip)), fresh ? smooth(0, .1, fresh.k) * (1 - smooth(.6, .9, fresh.k)) : 0, tip ? 0 : 1);
            s.away += (aim - s.away) * (1 - Math.exp(-dt * 8)); const away = s.away < .004 ? 0 : s.away; tip = tip || last;
            g.pop();
            g.push().move(...SEAT).rx(TILT).move(0, 0, .075);
            g.move(mix(tip[0], 1, away), mix(tip[1], -1.5, away), up + away * 1.6);
            if (!away) g.at(-.02, .05, .02, () => { g.rx(1.15).rz(.35).scale(s.curl); g.mesh(s.shaving, { fill: 'spot' }); });
            g.rz(Math.PI + .72 - .27 * Math.max(0, tip[0]) * (1 - away)).rx(.55 + up);
            g.cyl(.012, .24, { fill: 'ink' }, .06); g.at(0, .24, 0, () => g.box(.12, 1.25, .12, { tone: .25, hatch: Math.PI / 2 }));
            g.at(0, 1.4, 0, () => { g.scale(1.12); g.mesh(s.handle, { hatch: 0, tone: .08 }); g.at(0, .1, 0, () => g.ring(.135, .035, { fill: 'spot' })); });
            g.pop();
        },
        press(stage) {
            const s = stage.state, p = under(stage); if (!p || s.flip || s.sheets.length > 1) return;
            s.hand = p; s.touched = stage.t; s.mine.push([p]); if (s.mine.length > 24) s.mine.shift();
            s.note = 'You are cutting your own line. Pull a print to see it on paper, the other way round.';
        },
        drag(stage) {
            const s = stage.state; if (!s.hand) return false;
            const p = under(stage), m = s.mine[s.mine.length - 1], q = m[m.length - 1]; s.touched = stage.t;
            if (p) { s.hand = p; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .04 && m.length < 160) m.push(p); }
            return true;
        },
        release(stage) { stage.state.hand = null; },
        note(stage) { const s = stage.state; return s.note || 'The home page picture of Vidhana Soudha, cut into copper one line at a time. Drag on the plate to cut a line yourself.'; },
        controls: [
            { type: 'range', label: 'Lines cut', min: 0, max: 100, step: 1, value: 64, format: (v) => v + '%', now: (stage) => Math.round((stage.state.goal === null ? stage.state.cut : stage.state.goal) / stage.state.art.total * 100), set(v, stage) { const s = stage.state; if (s.flip) return; s.touched = stage.t; s.finish = false; s.goal = v / 100 * s.art.total; s.note = v >= 100 ? 'Every line is cut. Pull a print.' : 'The faint lines are still to be cut.'; } },
            { label: 'Finish the plate', run(stage) { const s = stage.state; if (s.flip) return; s.touched = stage.t; s.goal = null; s.finish = s.cut < s.art.total; s.note = s.finish ? 'Cutting the rest of the picture.' : 'Every line is cut. Pull a print.'; } },
            { label: 'Pull a print', run(stage) { const s = stage.state; s.touched = stage.t; s.finish = false; pull(s); s.note = 'The paper takes the lines cut so far. It comes off the plate as a mirror image.'; } },
            { label: 'Start a new plate', run(stage) { const s = stage.state; s.touched = stage.t; turnOver(s); s.note = 'The plate is turned over. The back is blank, so the picture starts again.'; } }
        ]
    });
})();
