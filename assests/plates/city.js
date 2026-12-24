/* The Vidhana Soudha across a lake, built from primitives and lit by a sun you can move. */
Engrave.plate('city', {
    title: 'An engraving of the Vidhana Soudha in Bengaluru, seen across a lake, lit from wherever you put the sun',
    // On a phone the camera moves in on the portico and leaves the sky for the name.
    // In a short window the building sits lower and smaller, so its turrets stay clear of the name.
    view: { fit: (aspect, cam, h) => { const p = cam.scroll || 0, low = Math.min(1, Math.max(0, (640 - h) / 140)); return aspect > 1.45 ? { dist: 46 * Math.max(1, 2.05 / aspect) * (1 + .12 * low) - p * 11, at: [0, 4.25 + 1.5 * low + p * 1.4, 0] } : { dist: 62 - p * 12, at: [0, 7.1 - p * 2, 0] }; },
        at: [0, 4.25, 0], dist: 46, yaw: 0, pitch: .06, fov: .4, aspect: 2.05, sway: .11, low: .01, radius: 21, centre: [0, 3, 2], shadow: 2048, fog: [52, 112, .92], line: 1, far: 260, heavy: true },
    still: 2,
    water: { rect: [-60, 9.6, 60, 44] },
    setup(E) {
        const { geo, random } = E, r = random(7);
        const dome = geo.lathe([[.98, 0], [1.06, .1], [1.1, .28], [1.06, .5], [.93, .74], [.72, .95], [.46, 1.1], [.2, 1.18], [.07, 1.24], [.05, 1.34], [.11, 1.4], [.05, 1.46], [.02, 1.66], [0, 1.7]], 40, { turns: 9 });
        const blob = [1, 2, 3].map((seed) => {
            const g = geo.sphere(18), q = random(seed * 31), k = [q() * 6, q() * 6, q() * 6];
            const p = g.d.pos;
            for (let i = 0; i < p.length; i += 3) {
                const s = 1 + .13 * Math.sin(p[i] * 5 + k[0]) * Math.cos(p[i + 2] * 5 + k[1]) + .1 * Math.sin(p[i + 1] * 6 + k[2]);
                p[i] *= s; p[i + 1] *= s; p[i + 2] *= s;
            }
            return g;
        });
        const arch = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; arch.push([Math.cos(a) * .5, .5 + Math.sin(a) * .5]); } arch.push([-.5, -.5], [.5, -.5]);
        const archway = geo.extrude(arch), gable = geo.extrude([[-.5, 0], [.5, 0], [.32, .55], [0, .8], [-.32, .55]]);
        const hull = geo.grid(26, 10).set((u, v) => { const x = u * 2 - 1, w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.6)), .6), a = v * Math.PI; return [x * 1.7, -Math.sin(a) * .34 * w + Math.pow(Math.abs(x), 3) * .32, Math.cos(a) * .42 * w]; });
        hull.outline = 'hull';
        const trees = [];
        const plant = (x, z, s) => { const parts = []; for (let i = 0; i < 24; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 1.3, y = 1.3 + (1 - d / 1.5) * 1.05 * r() + r() * .3; parts.push([Math.cos(a) * d * 1.3, y, Math.sin(a) * d * .8, .27 + r() * .24, i % 3, r() * 6]); } trees.push({ x, z, s, parts, lean: r() - .5 }); };
        for (let i = 0; i < 9; i++) for (const side of [-1, 1]) plant(side * (6.3 + i * 2.35 + r() * .7), 6.4 + r() * 1.5, .92 + r() * .5);
        for (let i = 0; i < 6; i++) for (const side of [-1, 1]) plant(side * (16.5 + i * 2.8 + r()), 2 + r() * 3, 1.35 + r() * .5);
        const towers = []; for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 4.6 + (r() - .5) * 3; towers.push([x * 1.35, 2.6 + r() * (Math.abs(x) > 34 ? 5.6 : 3.9), 2 + r() * 2.4, -30 - r() * 22, r() < .3]); }
        const birds = []; for (let i = 0; i < 9; i++) birds.push([r() * 6.28, 3 + r() * 5, r() * 2.4, .28 + r() * .2, 5 + r() * 3]);
        const reeds = []; for (let i = 0; i < 46; i++) { const side = i % 3 ? 1 : -1; reeds.push([side * (10.5 + r() * 6), 20 + r() * 2.4, .7 + r() * 1.3, r() * 6, (r() - .5) * .9]); }
        return { dome, blob, archway, gable, hull, trees, towers, birds, reeds, boat: -6 };
    },
    draw(g, t, s) {
        const wall = { hatch: 0 }, up = { hatch: Math.PI / 2 }, night = g.pal.dark;
        // Windows are solid ink by day. At night some rooms are lit.
        const pane = (lit) => lit ? { fill: 'spot', tone: .1 } : night ? { tone: .95 } : { fill: 'ink' };
        // A bay is a pier, a tall opening on each floor, and the ledge above it.
        const wing = (x0, x1, z, floors, h, pitch) => {
            const w = x1 - x0, n = Math.round(w / pitch), p = w / n;
            g.at((x0 + x1) / 2, .7, z - 2, () => g.box(w, floors * h, 4, wall));
            for (let f = 0; f < floors; f++) {
                g.at((x0 + x1) / 2, .7 + (f + 1) * h - .14, z + .06, () => g.box(w + .16, .1, .62, { tone: -.1 }));
                for (let i = 0; i < n; i++) {
                    g.push().move(x0 + (i + .5) * p, .7 + f * h + h * .43, z + .01).scale(p * .46, h * (f === floors - 1 ? .5 : .58), .06);
                    g.mesh(f === 1 ? s.archway : g.square, pane(s.lamps && (i * 7 + f * 3 + Math.round(x0)) % 5 < s.lamps)); g.pop();
                }
            }
            for (let i = 0; i <= n; i++) g.at(x0 + i * p, .7, z + .1, () => g.box(p * .2, floors * h - .2, .22, up));
            g.at((x0 + x1) / 2, .7 + floors * h, z - .1, () => { g.box(w + .3, .16, .9, { tone: -.1 }); g.move(0, .16, 0); for (let i = 0; i < n * 2; i++) g.at(-w / 2 + (i + .5) * p / 2, 0, .1, () => g.box(p * .22, .22, .12)); });
        };
        g.square = g.square || Engrave.geo.box();
        const cupola = (x, y, z, r) => g.at(x, y, z, () => {
            g.box(r * 2.5, .22, r * 2.5); g.move(0, .22, 0);
            for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; g.at(Math.cos(a) * r * .86, 0, Math.sin(a) * r * .86, () => g.cyl(r * .11, r * 1.05, { seg: 10 })); }
            g.cyl(r * .55, r, { tone: .35, seg: 16 }); g.move(0, r * 1.05, 0); g.cyl(r * 1.2, r * .13, {}); g.move(0, r * .13, 0);
            g.sized(s.dome, r * .92, r, r * .92, { hatch: Math.PI / 2 });
        });

        // Ground, wings, pavilions
        g.at(0, 0, .4, () => g.box(60, .34, 17.6, { tone: -.12 }));
        g.at(0, .3, 0, () => g.box(33, .4, 9, {}));
        wing(-14.4, -5.4, 1.4, 3, 1.15, .82); wing(5.4, 14.4, 1.4, 3, 1.15, .82);
        for (const k of [-1, 1]) {
            wing(k * 15.4 - 1.5, k * 15.4 + 1.5, 2.1, 3, 1.25, 1); cupola(k * 15.4, 4.75, .6, .86);
            wing(k * 5.4 - 1.05, k * 5.4 + 1.05, 2.3, 3, 1.36, 1.05); cupola(k * 5.4, 5.08, 1, .74);
        }
        // Centre block with the great portico
        g.at(0, .7, .4, () => g.box(8.6, 5.1, 4.4, wall));
        for (let i = 0; i < 7; i++) g.at(-3.6 + i * 1.2, 2.9, 2.62, () => { g.push().scale(.62, 2.6, .06); g.mesh(s.archway, pane(s.lamps > 1 && i % 2)); g.pop(); });
        for (let i = 0; i < 8; i++) { const x = -3.92 + i * 1.12; for (const z of [3.1, 4.3]) g.at(x, .7, z, () => { g.box(.5, .3, .5); g.at(0, .3, 0, () => g.cyl(.2, 3.7, { hatch: Math.PI / 2, seg: 20 }, .17)); g.at(0, 3.9, 0, () => { g.box(.42, .16, .42); g.move(0, .16, 0); g.box(.62, .16, .62); }); }); }
        g.at(0, 4.9, 3.4, () => { g.box(9.3, .34, 2.9, {}); g.move(0, .34, 0); g.box(9.7, .13, 3.2, { tone: -.1 }); g.move(0, .13, 0); g.box(8.9, .55, 2.6, {}); for (let i = 0; i < 9; i++) g.at(-4 + i, .55, 1.2, () => { g.push().scale(.6, .55, .16); g.mesh(s.gable, {}); g.pop(); }); });
        g.at(0, 5.8, .2, () => { g.box(7, 1.15, 4.2, wall); for (let i = 0; i < 8; i++) g.at(-2.94 + i * .84, .55, 2.12, () => { g.push().scale(.4, .68, .05); g.mesh(s.archway, pane(s.lamps && i % 3 === 0)); g.pop(); }); g.move(0, 1.15, 0); g.box(7.4, .15, 4.6, { tone: -.1 }); });
        for (const k of [-1, 1]) cupola(k * 3, 7.1, .9, .52);
        // Drum, dome, lions
        g.at(0, 7.1, .2, () => {
            g.scale(.92, .84, .92); g.cyl(2.2, .3, {}); g.move(0, .3, 0);
            for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; g.at(Math.sin(a) * 1.92, 0, Math.cos(a) * 1.92, () => g.cyl(.12, 1.1, { seg: 10 })); }
            g.cyl(1.72, 1.1, { tone: .3 }); g.move(0, 1.1, 0); g.cyl(2.25, .2, { tone: -.1 }); g.move(0, .2, 0); g.cyl(1.9, .22, {}); g.move(0, .22, 0);
            g.sized(s.dome, 1.86, 1.72, 1.86, { hatch: Math.PI / 2 }); g.move(0, 2.1, 0);
            g.cyl(.2, .22, {}); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; g.at(Math.sin(a) * .1, .22, Math.cos(a) * .1, () => { g.box(.14, .34, .14, {}); g.at(0, .4, 0, () => g.ball(.1, {})); }); }
        });
        // Steps
        for (let i = 0; i < 13; i++) g.at(0, .3, 5.1 + (12 - i) * .2, () => g.box(6.2, .055 * (i + 1), .2 + i * .001, { tone: -.05 }));
        for (const k of [-1, 1]) { g.at(k * 3.4, .3, 6.2, () => { g.box(.5, .7, 2.9); g.at(0, .7, 1.1, () => { g.cyl(.1, .9, { seg: 10 }); g.at(0, 1.05, 0, () => g.ball(.2, { fill: s.lamps ? 'spot' : 'paper' })); }); }); }
        // Flag
        g.at(13.6, .3, 8.6, () => { g.cyl(.05, 5.2, { seg: 8 }); g.move(0, 2.1, 0); const w = []; for (const y of [3.05, 2.72, 2.4]) { const l = []; for (let i = 0; i <= 10; i++) l.push([i * .1, y + Math.sin(i * .7 - t * 4) * .05 * i / 6, Math.cos(i * .6 - t * 4) * .06]); w.push(l); } w.forEach((l) => g.line(l, { width: 1.3 })); g.line([w[0][10], w[1][10], w[2][10]], { width: 1.3 }); });

        // Trees, embankment, skyline
        for (const k of s.trees) g.at(k.x, .3, k.z, () => { g.scale(k.s); g.cyl(.11, 1.5, { tone: .3, seg: 8 }, .08); for (const p of k.parts) g.at(p[0] + Math.sin(t * .8 + k.x + p[5]) * .02, p[1], p[2], () => { g.ry(p[5]); g.scale(p[3] * 1.15, p[3] * .8, p[3]); g.mesh(s.blob[p[4]], { tone: .16, hatch: .5 + p[5] }); }); });
        g.at(0, 0, 9.3, () => { g.box(120, .42, .5, {}); for (let i = -40; i <= 40; i++) g.at(i * .75, .42, 0, () => g.box(.1, .3, .1)); g.at(0, .72, 0, () => g.box(120, .07, .16)); });
        for (const [x, h, w, z, step] of s.towers) g.at(x, 0, z, () => { g.box(w, h, w, { hatch: Math.PI / 2 }); if (step) g.at(0, h, 0, () => { g.box(w * .6, h * .2, w * .6); g.at(0, h * .2, 0, () => g.box(w * .25, h * .2, w * .25)); }); });

        // Boat
        const bx = ((s.boat + t * .32 + 17) % 34) - 17;
        g.at(bx, .1 + Math.sin(t * 1.1) * .025, 17.4, () => { g.scale(1.15);
            g.rz(Math.sin(t * .9) * .02); g.mesh(s.hull, { tone: night ? -.25 : .45 });
            g.at(0, .12, 0, () => g.box(2.3, .05, .5, { tone: .2 }));
            g.at(-.35, .16, 0, () => { const lean = Math.sin(t * 1.6) * .16; g.rz(-lean); g.cyl(.2, .5, { tone: .3, seg: 14 }, .15); g.at(0, .66, 0, () => { g.ball(.13, { tone: .4 }); g.at(0, .06, 0, () => g.cyl(.24, .1, { seg: 16 }, .03)); }); g.line([[.12, .42, .1], [.62, .2 + lean, .3], [1.15, -.35 + lean * 1.4, .55]], { width: 2 }); });
        });
        // Birds and reeds
        for (const b of s.birds) { const a = b[0] + t * .12, x = 12 + Math.cos(a) * b[1], y = 5.9 + b[2] * .45 + Math.sin(a * 2) * .25, z = -3 + Math.sin(a) * 3, f = Math.sin(t * b[4] + b[0] * 5) * (Math.sin(t * .5 + b[0]) > 0 ? .5 : .1) + .22, w = b[3]; g.at(x, y, z, () => g.line([[-w, f * w, 0], [-w * .45, f * w * .9 + .03, 0], [0, 0, 0], [w * .45, f * w * .9 + .03, 0], [w, f * w, 0]], { width: 2.1 })); }
        for (const [x, z, h, p, lean] of s.reeds) { const l = [], sw = Math.sin(t * .9 + p) * .12; for (let i = 0; i <= 7; i++) { const k = i / 7; l.push([x + (lean + sw) * k * k, h * k - .1, z]); } g.line(l, { width: 1.8 }); }
    }
});
