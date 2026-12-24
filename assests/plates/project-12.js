/* Skin Cancer Detection: a jointed loupe over seven kinds of image, one dish each, and a pile where the data piles up.
   The blots are drawings. Ten of the sixteen dishes are nevi, which is the "over 60%" the project had to work around. */
(function () {
    const { ease, smooth, mix, clamp, TAU } = Engrave;
    const NAMES = ['Actinic keratoses', 'Basal cell carcinoma', 'Dermatofibroma', 'Benign keratosis-like lesions', 'Melanoma', 'Vascular lesions', 'Melanocytic nevi'];
    const NEVI = 6, PILE = 10, ARC = 3.15, STEP = .42, THICK = .17, DECK = .86, TRAY = DECK + .1, BACK = -1.75;
    const LENS = 1.12, FACE = .72, UPPER = 2.15, LOWER = 2.15, SHOULDER = DECK + 1.75;
    const spot = (i) => (i - 3) * STEP, tall = (i) => i === NEVI ? PILE * THICK : THICK;

    function look(s, i) {
        if (s.k > .5) s.last = s.pick;
        s.pick = i; s.from = s.at; s.k = 0; s.always = 0;
        s.note = i === NEVI ? 'Melanocytic nevi make up over 60% of the images, so ten of these sixteen dishes are nevi. The other six types share the rest.'
            : 'This dish is for ' + NAMES[i].toLowerCase() + ', one of the six smaller types.' + ' The blots are drawings, and the project is not a diagnosis.';
    }

    Engrave.plate('project-12', {
        title: 'A jointed magnifying loupe over seven glass dishes, one for each lesion type in the data. Six types have one dish and melanocytic nevi has a pile of ten',
        view: { at: [.08, 1.95, 0], dist: 17.3, yaw: -.16, pitch: .46, fov: .5, aspect: 1.2, radius: 5.2, centre: [0, 1.6, 0], floor: 7.5, sun: [-.55, .85, .6] },
        still: 0,
        setup(E) {
            const G = E.geo, M = E.M, rnd = E.random(12);
            const turn = (p, seg) => G.lathe(p.flatMap((q) => q[2] ? [q.slice(0, 2), q.slice(0, 2)] : [q]), seg || 40, { turns: 8 });
            const put = (x, y, z, k, d) => { const m = M.id(); m[0] = m[5] = k || 1; m[10] = d || k || 1; m[12] = x; m[13] = y; m[14] = z; return m; };
            const slab = (w, d, r) => { const p = []; for (const [x, y, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 6; i++) { const b = (a + i / 6) * Math.PI / 2; p.push([x * (w / 2 - r) + Math.cos(b) * r, y * (d / 2 - r) + Math.sin(b) * r]); } return G.extrude(p); };
            const gear = (n, d) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i % 2 ? 1 : 1 - d; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return G.extrude(p); };
            // A soft uneven outline
            const blob = (wave, long) => { const a = rnd() * 6, b = rnd() * 6, p = []; for (let i = 0; i < 40; i++) { const f = i / 40 * TAU, r = 1 + wave * Math.sin(f * 2 + a) + wave * .8 * Math.sin(f * 3 + b) + wave * .5 * Math.sin(f * 5 + a); p.push([Math.cos(f) * r * (long || 1), Math.sin(f) * r]); } return G.extrude(p, { centre: [0, 0] }); };
            const at = (list, wave, d) => G.merge(list.map(([x, y, r]) => [blob(wave), put(x, y, 0, r, d)]));
            const around = (n, r, size, jitter) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = r + (rnd() - .5) * (jitter || 0); return [Math.cos(a) * q, Math.sin(a) * q, size * (1 + (rnd() - .5) * (jitter || 0) * 2)]; });
            const flecks = []; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * .74; flecks.push([Math.cos(a) * r, Math.sin(a) * r, .05 + rnd() * .055]); }
            const lattice = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = (i + (j & 1) * .5) * .19, y = j * .165; if (Math.hypot(x, y) < .5) lattice.push([x, y, .045]); }
            const pale = .05, dark = .09;
            return {
                clock: 0, touched: -99, wait: 3, pick: 2, last: 2, from: spot(2), at: spot(2), k: 1, always: 0, note: '',
                // Each kind has a wide pale part and small dark marks.
                pale: [at([[-.24, .2, .4], [.3, -.12, .36], [-.1, -.42, .22]], .1, pale), at([[0, 0, .62]], .05, pale), at([[0, 0, .72]], .04, pale), at([[-.3, .3, .3], [.22, .36, .32], [-.42, -.2, .28], [.08, -.12, .32], [.5, -.08, .25], [-.08, -.54, .26], [.4, -.46, .24]], .05, pale), at([[-.1, .06, .58], [.42, -.34, .26]], .16, pale), at([[-.3, .26, .34], [.34, .1, .3], [-.12, -.42, .28]], .03, pale), at([[0, 0, .64]], .025, pale)],
                dark: [at(flecks, .2, dark), at(around(7, .44, .085, .1).concat([[.05, .02, .12]]), .06, dark), at([[0, 0, .27]].concat(around(14, .54, .05)), .05, dark), at([[-.3, .3, .1], [.22, .36, .12], [-.42, -.2, .09], [.08, -.12, .13], [.5, -.08, .08], [-.08, -.54, .1], [.4, -.46, .08]], .08, dark), at([[-.26, .16, .24], [.14, -.1, .17], [.46, -.38, .11], [-.02, .42, .08]], .2, dark), at([[-.3, .26, .19], [.34, .1, .16], [-.12, -.42, .14]], .05, dark), at(lattice, .03, dark)],
                body: slab(8, 5.1, .5), lid: slab(8.14, 5.24, .55), knurl: gear(26, .09),
                tray: G.lathe([[ARC - .68, 0], [ARC + .68, 0], [ARC + .68, .1], [ARC - .68, .1], [ARC - .68, 0]], 48, { smooth: false, arc: STEP * 6 }), end: G.cylinder(36),
                foot: turn([[.3, 0], [.38, .05], [.38, .14, 1], [.26, .18, 1], [.26, .26]], 28),
                dish: turn([[0, 0], [.5, 0, 1], [.54, .03], [.54, THICK - .01, 1], [.49, THICK - .01, 1], [.48, .05, 1], [0, .05]], 44),
                stand: turn([[.8, 0, 1], [.8, .1, 1], [.7, .18, 1], [.5, .2, 1], [.3, .3], [.2, .5], [.17, .8], [.16, 1.3], [.26, 1.36, 1], [.26, 1.48, 1], [.16, 1.52, 1], [.16, 1.58, 1], [0, 1.58]], 40),
                rim: G.torus(.085, 14, 80), inner: G.torus(.03, 10, 72)
            };
        },
        busy(stage) { const s = stage.state; return s.k < 1 || s.always > 0 && s.always < 1; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            if (stage.moving && t - s.touched > 9) { s.wait -= dt; if (s.wait < 0) { look(s, (s.pick + 1) % NAMES.length); s.wait = 4.6; } }
            s.k = Math.min(1, s.k + dt / 1.7); if (s.always) s.always = Math.min(1, s.always + dt / 1.6);
            const q = ease(s.k); s.at = mix(s.from, spot(s.pick), q);
            const live = !stage.opts.passive;

            g.ground(30);
            for (const x of [-3.3, 3.3]) for (const z of [-1.95, 1.95]) g.at(x, 0, z, () => g.mesh(s.foot, { fill: 'ink' }));
            g.push().move(0, .5, 0).rx(-Math.PI / 2).scale(1, 1, .52).mesh(s.body, { hatch: 0 }).pop();
            g.push().move(0, DECK - .06, 0).rx(-Math.PI / 2).scale(1, 1, .12).mesh(s.lid, { hatch: 0 }).pop();
            // The front says which type is under the glass.
            const seen = s.k > .5 ? s.pick : s.last;
            g.at(0, .5, 2.56, () => { g.box(4.7, .44, .05, { mid: true, fill: 'ink' }); g.at(0, 0, .04, () => g.text(seen === NEVI ? 'Melanocytic nevi, over 60%' : NAMES[seen], { size: .29, weight: 700, color: 'paper' })); });

            g.push().move(0, 0, BACK);
            g.push().move(0, DECK, 0).ry(-STEP * 3).mesh(s.tray, { tone: .08 }).pop();
            for (const k of [-1, 1]) g.push().ry(k * STEP * 3).move(0, DECK, ARC).scale(.68, .097, .68).mesh(s.end, { tone: .08 }).pop();
            NAMES.forEach((name, i) => {
                g.push().ry(spot(i)).move(0, TRAY, ARC);
                const n = i === NEVI ? PILE : 1;
                for (let j = 0; j < n; j++) {
                    const lit = i === NEVI && s.always > j / (n + 1), u = j * 1.9;
                    g.at(j ? Math.sin(u) * .025 : 0, j * THICK, j ? Math.cos(u) * .025 : 0, () => { g.mesh(s.dish, { fill: lit ? 'spot' : 'paper' }); if (live) g.hit(i, .5); });
                }
                g.at(0, tall(i) - THICK + .075, 0, () => { g.ry(-spot(i)).rx(-Math.PI / 2).scale(.52, .52, .4); g.mesh(s.pale[i], { tone: .16 }); g.move(0, 0, .04); g.mesh(s.dark[i], { fill: 'ink' }); });
                g.pop();
            });

            // The glass rises to clear the pile before it gets there.
            const rise = smooth(spot(5) + .02, spot(6) - .12, s.at) * (PILE - 1) * THICK;
            const c = [Math.sin(s.at) * ARC, TRAY + 1.72 + rise + Math.sin(q * Math.PI) * .16, Math.cos(s.at) * ARC - .35];
            const up = [0, Math.cos(FACE), -Math.sin(FACE)], grip = [c[0], c[1] + up[1] * (LENS + .3), c[2] + up[2] * (LENS + .3)];
            // Two-bar arm: shoulder on the stand, elbow, and the clamp that holds the ring
            const turnTo = Math.atan2(grip[0], grip[2]), flat = Math.hypot(grip[0], grip[2]), h = grip[1] - SHOULDER, d = Math.min(Math.hypot(flat, h), UPPER + LOWER - .01);
            const lift = Math.atan2(h, flat) + Math.acos(clamp((d * d + UPPER * UPPER - LOWER * LOWER) / (2 * d * UPPER), -1, 1));
            const ex = Math.cos(lift) * UPPER, ey = Math.sin(lift) * UPPER, drop = Math.atan2(h - ey, flat - ex);
            g.at(0, DECK, 0, () => g.mesh(s.stand, { hatch: 0 }));
            const joint = (r) => g.push().rz(Math.PI / 2).push().move(0, -.19, 0).cyl(r, .38, { fill: 'ink' }).pop().push().move(0, .27, 0).rx(Math.PI / 2).scale(r * .92, r * .92, .16).mesh(s.knurl, {}).pop().push().move(0, -.23, 0).cyl(r * .6, .06, {}).pop().pop();
            const bar = (len) => { for (const k of [-.12, .12]) g.at(k, 0, len / 2, () => g.box(.07, .15, len, { mid: true, hatch: 0 })); g.at(0, 0, len / 2, () => g.box(.2, .06, .12, { mid: true, fill: 'ink' })); };
            g.push().move(0, SHOULDER, 0).ry(turnTo);
            g.at(0, -.2, 0, () => g.box(.15, .28, .2, { mid: true })); joint(.2);
            g.push().rx(-lift); bar(UPPER); g.pop();
            g.push().move(0, ey, ex); joint(.17); g.push().rx(-drop); bar(LOWER); g.pop(); g.pop();
            g.pop();

            // The loupe, turned towards the reader
            g.push().move(...c).rx(-FACE);
            g.at(0, LENS + .3, 0, () => joint(.13));
            g.at(0, LENS + .06, 0, () => g.box(.14, .26, .12, { fill: 'ink' }));
            g.push().rx(Math.PI / 2);
            g.at(0, -.06, 0, () => g.cyl(LENS, .1, { seg: 64 }));
            g.sized(s.rim, LENS, LENS * 1.5, LENS, {}); g.at(0, .07, 0, () => g.sized(s.inner, LENS - .1, LENS - .1, LENS - .1, { fill: 'ink' }));
            g.pop();
            g.at(0, 0, .07, () => {
                const grow = s.k < 1 ? Math.max(Math.abs(q * 2 - 1), .001) : 1;
                g.push().scale(1.18 * grow, 1.18 * grow, 1); g.mesh(s.pale[seen], { fill: 'spot' }); g.move(0, 0, .03); g.mesh(s.dark[seen], { fill: 'ink' }); g.pop();
                const shine = []; for (let i = 0; i <= 12; i++) { const a = 2.1 + i * .07; shine.push([Math.cos(a) * .93, Math.sin(a) * .93, .02]); } g.line(shine, { width: 2.6, alpha: .6 });
            });
            g.pop();
            g.pop();
        },
        pick(i, stage) { const s = stage.state; s.touched = stage.t; s.wait = 1; look(s, i); },
        note(stage) { const s = stage.state; return s.note && s.touched >= 0 ? s.note : 'Seven lesion types, but over 60% of the images are nevi. Click a dish to look closer. This is a classifier project, not a diagnosis.'; },
        controls: [
            { label: 'Next dish', run(stage) { const s = stage.state; s.touched = stage.t; s.wait = 1; look(s, (s.pick + 1) % NAMES.length); } },
            { label: 'Always answer nevi', run(stage) { const s = stage.state; s.touched = stage.t; s.wait = 1; if (s.pick !== NEVI) look(s, NEVI); s.always = .001; s.note = 'A model that only ever says nevi is right on over 60% of the images and misses every other type. Accuracy alone hides that.'; } }
        ]
    });
})();
