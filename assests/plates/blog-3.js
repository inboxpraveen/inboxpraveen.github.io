/* Where the bandwidth line ends: whole silicon wafers in a rack, like records.
   The wafer is not cut up: 84 dies' worth of silicon stay wired together. A model too big for one wafer is spread over several, and a token walks through them in order. */
(function () {
    const { ease, smooth, mix, clamp } = Engrave;
    const RAD = 1.8, FIELD = RAD * 1.42, COLS = 12, ROWS = 7, SEAT = 2.37, FACE = .062, LONG = 5.2;
    // Wafer counts from the article: the first two are Cerebras's own, the last is the article's sum at 4-bit storage.
    const MODELS = [
        ['8B', 1, 'Llama 3.1 8B', 'Llama 3.1 8B fits on one wafer at 16-bit, so its token never has to leave the silicon.'],
        ['70B', 4, 'Llama 3.1 70B', 'Llama 3.1 70B needs four wafers. Each holds 20 of its 80 layers, and the token visits them in order.'],
        ['Kimi K2.6', 14, 'Kimi K2.6', 'A trillion parameters. By the arithmetic in this article, Kimi K2.6 fills 14 wafers at 4-bit storage.']
    ];
    // Routes over the dies as [column, row]. The mesh only joins neighbours, so there are no diagonal hops.
    const walk = (...c) => { const out = [c[0]]; for (let i = 1; i < c.length; i++) { let [x, y] = out[out.length - 1]; while (x !== c[i][0] || y !== c[i][1]) { x += Math.sign(c[i][0] - x); if (x === c[i][0] && out[out.length - 1][0] === x) y += Math.sign(c[i][1] - y); out.push([x, y]); } } return out; };
    const FIRST = walk([0, 2], [3, 2], [3, 5], [7, 5], [7, 3], [11, 3]), UP = walk([11, 3], [9, 3], [9, 5], [8, 5], [8, 6]), DOWN = walk([8, 6], [10, 6], [10, 4], [11, 4], [11, 3]);
    // In a full rack only the top of a raised wafer shows, so the token keeps to the upper rows.
    const HIGH = [walk([0, 2], [3, 2], [3, 5], [11, 5]), walk([11, 5], [8, 5], [8, 6]), walk([8, 6], [10, 6], [10, 5], [11, 5])];
    const route = (n, i) => (n > 9 ? HIGH : [FIRST, UP, DOWN])[i ? 2 - i % 2 : 0];
    const die = ([c, r]) => [((c + .5) / COLS - .5) * FIELD, ((r + .5) / ROWS - .5) * FIELD];
    const slot = (n, i) => n < 2 ? .6 : (.5 - i / (n - 1)) * LONG * .8;
    const JUMP = 3;
    // Where the token is after h hops: which wafer, how far along it, and how far into the jump to the next.
    function find(n, h) { let i = 0; for (;; i++) { const len = route(n, i).length - 1; if (h <= len || i === n - 1) return { i, at: Math.min(h, len), jump: 0 }; h -= len; if (h < JUMP) return { i, at: len, jump: h / JUMP }; h -= JUMP; } }
    const length = (n) => { let h = 0; for (let i = 0; i < n; i++) h += route(n, i).length - 1 + (i < n - 1 ? JUMP : 0); return h; };

    Engrave.plate('blog-3', {
        title: 'Four round silicon wafers standing in a rack like records, next to one ordinary chip at the same scale. A bright bead crosses one wafer from die to die',
        view: { at: [.35, 1.93, .1], dist: 15.2, yaw: .82, pitch: .26, fov: .5, aspect: 1.2, radius: 4.8, centre: [0, 1.8, 0], floor: 7.5, sun: [.35, .8, .8] },
        still: 0,
        setup(E) {
            const G = E.geo, pts = [], cut = Math.acos(1.56 / RAD);
            for (let i = 0; i <= 80; i++) { const a = -Math.PI / 2 + cut + i / 80 * (Math.PI * 2 - cut * 2); pts.push([Math.cos(a) * RAD, Math.sin(a) * RAD]); }
            const lines = []; for (let i = 0; i <= COLS; i++) { const x = (i / COLS - .5) * FIELD; lines.push([[x, -FIELD / 2], [x, FIELD / 2]]); } for (let i = 0; i <= ROWS; i++) { const y = (i / ROWS - .5) * FIELD; lines.push([[-FIELD / 2, y], [FIELD / 2, y]]); }
            const s = { clock: 0, touched: -99, model: 1, hop: 0, going: true, rest: 0, peek: -1, note: '', disc: G.extrude(pts, { centre: [0, 0] }), lines: [1, -1].map((k) => lines.map((l) => l.map((p) => [p[0], p[1], k * (FACE + .004)]))), wafers: [] };
            for (let i = 0; i < 14; i++) s.wafers.push({ z: slot(4, Math.min(i, 3)), here: i < 4 ? 1 : 0, up: 0 });
            s.hop = route(4, 0).length - 1 + JUMP + 5.4; s.wafers[1].up = 1;
            return s;
        },
        busy(stage) { const s = stage.state, n = MODELS[s.model][1]; return s.going && s.touched >= 0 || s.wafers.some((w, i) => Math.abs(w.here - (i < n ? 1 : 0)) > .01); },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            const night = g.pal.dark, n = MODELS[s.model][1], end = length(n), k = 1 - Math.exp(-dt * 6);
            if (s.going) { s.hop += dt * (n > 9 ? 10 : 6.5); if (s.hop >= end + 2) { s.going = false; s.rest = 0; } }
            else if (stage.moving && s.peek < 0 && t - s.touched > 9) { s.rest += dt; if (s.rest > 1.4) { s.hop = 0; s.going = true; } }
            if (s.peek >= 0 && stage.moving && t - s.touched > 9) s.peek = -1;
            const on = find(n, Math.min(s.hop, end)), show = s.going || s.hop > 0;
            g.ground(30);

            // Rack: a plinth, two notched rails and end bars
            g.at(.72, 0, .2, () => g.box(4.2, .32, LONG + 1.2, { hatch: 0 }));
            for (const x of [-.86, .86]) g.at(x, .32, 0, () => g.box(.26, .62, LONG + .35, { hatch: 0 }));
            for (const z of [-1, 1]) g.at(0, .32, z * (LONG / 2 + .05), () => g.box(1.5, .44, .22, { hatch: 0 }));
            g.push().move(0, .67, LONG / 2 + .23); g.box(2.1, .54, .07, { mid: true, tone: -.12 }); g.at(0, 0, .045, () => g.text(MODELS[s.model][2], { size: .27, weight: 750 })); g.pop();

            // Wafers
            s.wafers.forEach((w, i) => {
                w.here += ((i < n ? 1 : 0) - w.here) * k; w.z += (slot(n, Math.min(i, n - 1)) - w.z) * k;
                const lift = i === s.peek || n > 1 && (s.peek < 0 && s.going && s.hop < end + .5 && i === (on.jump > .5 ? on.i + 1 : on.i));
                w.up += ((lift ? 1 : 0) - w.up) * (1 - Math.exp(-dt * (n > 9 ? 14 : 8)));
                w.y = SEAT + w.up * (n > 9 ? 1.05 : .62);
                if (w.here < .01) return;
                for (const x of [-.86, .86]) g.at(x, .94, w.z, () => g.box(.27, .02, .12 * w.here, { mid: true, fill: 'ink' }));
                // Two rods push the wafer in use up out of its slot.
                if (w.up > .02) for (const x of [-.6, .6]) g.at(x, .32, w.z, () => g.cyl(.05, w.y - 1.56 - .32, { fill: 'ink' }));
                g.push().move(0, w.y, w.z).scale(w.here);
                g.sized(s.disc, 1, 1, .09, { tone: -.12, hatch: Math.PI / 4 });
                // By day the dies are dark with pale lines between them, at night the other way round.
                g.box(FIELD, FIELD, FACE * 2, night ? { mid: true, bare: true } : { mid: true, fill: 'ink', tone: -.05, hatch: Math.PI / 4 });
                const back = Math.cos(stage.cam.yaw + stage.input.yaw + stage.input.sx * .16) < 0 ? 1 : 0;
                s.lines[back].forEach((l) => g.line(l, { width: 1.1, color: night ? 'ink' : 'paper', alpha: .7 }));
                if (!stage.opts.passive) for (const [x, y] of [[0, 1.2], [1.1, .6], [1.1, -.5], [0, 0], [-1, 0]]) g.at(x, y, 0, () => g.hit(i, .5));
                // Dies the token has just crossed stay lit for a moment.
                if (show && i === on.i) route(n, i).forEach((d, j) => { const age = on.at - j; if (age < 0 || age > 5 || s.hop > end + 1) return; const [x, y] = die(d); g.at(x, y, FACE, () => g.box(FIELD / COLS * .84 * (1 - age / 8), FIELD / ROWS * .88 * (1 - age / 8), .03, { mid: true, fill: 'spot' })); });
                g.pop();
                if (n === 4 && i < 4) g.at(1.005, .63, w.z, () => { g.ry(Math.PI / 2); g.at(0, .15, 0, () => g.text('layers', { size: .2, weight: 600, alpha: w.here })); g.at(0, -.1, 0, () => g.text((i * 20 + 1) + ' to ' + (i * 20 + 20), { size: .25, weight: 750, alpha: w.here })); });
            });

            // The token
            if (show && s.hop < end + 2) {
                const r = route(n, on.i), a = die(r[Math.floor(on.at)]), b = die(r[Math.min(r.length - 1, Math.ceil(on.at))]), f = ease(on.at % 1), w = s.wafers[on.i], gone = clamp((s.hop - end) / 2, 0, 1);
                let p = [mix(a[0], b[0], f), w.y + mix(a[1], b[1], f), w.z + FACE + .1 + Math.sin(f * Math.PI) * .1];
                if (on.jump) {
                    const v = s.wafers[on.i + 1], c = die(route(n, on.i + 1)[0]), q = ease(on.jump), arc = Math.sin(q * Math.PI), side = on.i % 2 ? 0 : 1, from = p;
                    const hopTo = (e) => { const h = Math.sin(e * Math.PI); return [mix(from[0], c[0], e) + h * (side ? .95 : 0), mix(from[1], v.y + c[1], e) + h * (side ? 0 : .75), mix(from[2], v.z + FACE + .1, e)]; };
                    p = hopTo(q); const tail = []; for (let i = 0; i <= 10; i++) tail.push(hopTo(q * i / 10)); g.line(tail, { width: 2.4, color: 'spot', alpha: .4 + arc * .6 });
                }
                g.at(p[0], p[1] + gone * .5, p[2], () => g.ball(.165 * (1 - gone) + .001, { fill: 'spot' }));
            }

            // One ordinary chip, drawn to the same scale
            g.push().move(2.34, .32, 2.12);
            g.cyl(.47, .1, {}); g.at(0, .1, 0, () => g.cyl(.38, .05, { fill: 'ink' }));
            g.at(0, .15, 0, () => { g.ry(.9); g.move(0, .02, .22).rx(-.95); g.box(.72, .72, .06, { tone: -.1 }); g.at(0, .36, .04, () => g.box(FIELD * .1327, FIELD * .1327, .04, night ? { mid: true, bare: true } : { mid: true, fill: 'ink' })); });
            g.pop();
            g.at(2.835, .165, 2.05, () => g.ry(Math.PI / 2).text('H100 die, same scale', { size: .21, weight: 700 }));
        },
        pick(i, stage) {
            const s = stage.state, n = MODELS[s.model][1]; if (i >= n) return; s.touched = stage.t; s.peek = s.peek === i ? -1 : i; s.going = false; s.hop = 0; s.rest = 0;
            s.note = n === 4 ? 'Wafer ' + (i + 1) + ' holds layers ' + (i * 20 + 1) + ' to ' + (i * 20 + 20) + '. The other three wait while a token is here.' : n === 1 ? 'One wafer is 84 dies of silicon, wired together instead of cut apart.' : 'Wafer ' + (i + 1) + ' of 14 holds a few whole layers. The cut always falls between layers.';
        },
        note(stage) { const s = stage.state; return s.touched >= 0 && s.note ? s.note : 'A whole wafer next to one ordinary chip. A 70B model fills four, and its token hops from die to die, then on to the next wafer.'; },
        controls: [
            { type: 'choice', label: 'Model', options: MODELS.map((m) => m[0]), value: 1, set(i, stage) { const s = stage.state; s.model = i; s.touched = stage.t; s.peek = -1; s.hop = 0; s.going = true; s.note = MODELS[i][3]; } },
            { label: 'Send a token', run(stage) { const s = stage.state; s.touched = stage.t; s.peek = -1; s.hop = 0; s.going = true; s.note = MODELS[s.model][1] > 1 ? 'One token is on one wafer at a time. The wafers it is not on have to wait for it.' : MODELS[s.model][3]; } }
        ]
    });
})();
