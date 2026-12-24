/* The About page's career as an elevated metro line. Four stations, newest on the left,
   and past the last one the viaduct is still being built. */
(function () {
    const STOPS = [['2025', -9], ['2023', -3], ['2020', 3], ['2016', 9]], DECK = 3.05;
    const { smooth, mix } = Engrave;
    Engrave.plate('metro', {
        title: 'An elevated metro line with four stations marked 2016, 2020, 2023 and 2025. A train stops at one of them, and beyond 2025 a crane is lowering the next piece of track',
        view: {
            // Wide screens line the stations up with the text below. Narrow ones follow the train.
            fit: (aspect, cam) => aspect > 1.9 ? { at: [0, 3.35, 0], dist: (cam.span || 26.5) / 2 / (Math.tan(.16) * aspect) } : { at: [cam.x || 0, 3.95, 0], dist: 4.5 / (Math.tan(.16) * Math.min(aspect, 1.6)) },
            dist: 30, yaw: 0, pitch: .1, fov: .32, sway: .05, low: .02, radius: 13.5, centre: [0, 2.5, 0], shadow: 2048, sun: [-.45, .8, .75], heavy: true
        },
        still: 0,
        setup(E) {
            const { geo } = E, r = E.random(11);
            const roof = geo.grid(18, 1).set((u, v) => [(v - .5) * 4, 1.62 + Math.sin(Math.PI * u) * .62, -Math.cos(Math.PI * u) * 1.3]); roof.outline = 'hull';
            const frond = geo.grid(9, 2).set((u, v) => [u * 1.15, .42 * Math.sin(u * 2.4) - .62 * u * u, (v - .5) * .3 * Math.sin(Math.PI * Math.min(1, u * .94 + .06))]); frond.outline = 'hull';
            const cap = geo.extrude([[-.3, 0], [.3, 0], [.95, .42], [.95, .55], [-.95, .55], [-.95, .42]]);
            const nose = geo.extrude([[-1.2, 0], [1.12, 0], [1.24, .3], [.98, .92], [.78, 1.04], [-1.2, 1.04]]);
            const trunk = geo.tube((t) => [Math.sin(t * 1.3) * .35, t * 2.3, 0], (t) => .085 - t * .03, 14, 8);
            const rider = geo.lathe([[.07, 0], [.075, .28], [.105, .36], [.125, .52], [.1, .6], [.035, .63], [.035, .66], [.075, .71], [.075, .79], [0, .84]], 12);
            const palms = [-10.6, -7.5, -4.4, -1.4, .3, 4.6, 7.3, 11.2, 13.4, 16.8, 19.5].map((x, i) => ({ x: x + r() * .6, z: i % 3 ? 2 + r() : -2.6 - r(), s: .72 + r() * .4, a: r() * 6 }));
            const town = []; for (let i = 0; i < 27; i++) town.push([-23 + i * 1.85 + r() * .6, .8 + r() * 1.5, 1 + r() * .8, -7 - r() * 3, r() < .4]);
            return { roof, frond, cap, nose, trunk, rider, palms, town, x: STOPS[0][1], v: 0, target: 0, open: 1, clock: 0 };
        },
        busy(stage) { const s = stage.state, d = STOPS[s.target][1] - s.x; return Math.abs(d) > .01 || Math.abs(s.v) > .01 || s.open < .99; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            // Pull away gently, brake into the station.
            const goal = STOPS[s.target][1], d = goal - s.x;
            if (dt) {
                const top = Math.min(7.5, Math.sqrt(2 * 3.4 * Math.abs(d)) + .02), want = Math.abs(d) < .004 ? 0 : Math.sign(d) * top;
                if (s.open < .05 || Math.abs(d) < .3) s.v += Math.max(-6 * dt, Math.min(6 * dt, want - s.v));
                const step = s.v * dt; s.x = Math.abs(step) > Math.abs(d) && Math.sign(step) === Math.sign(d) ? goal : s.x + step; if (s.x === goal) s.v = 0;
                const at = s.x === goal; s.open += ((at ? 1 : 0) - s.open) * Math.min(1, dt * (at ? 3 : 9));
            }
            stage.cam.x = s.x;
            const night = g.pal.dark, pane = night ? { fill: 'spot' } : { fill: 'ink' };
            g.at(0, -.1, 0, () => g.box(80, .1, 26, { tone: g.pal.dark ? .62 : -.2 }));
            for (const [x, h, w, z, tank] of s.town) g.at(x, 0, z, () => { g.box(w, h, 1.2, { hatch: Math.PI / 2, tone: -.05 }); if (tank) g.at(w * .2, h, 0, () => g.cyl(.18, .3, { seg: 14 })); });

            // Viaduct
            const L = 36, mid = 7.1;
            for (let x = -9; x <= 24; x += 3) g.at(x, 0, 0, () => { g.box(1, .16, 1, {}); g.cyl(.3, 2.2, { hatch: Math.PI / 2, seg: 20 }); g.at(0, 2.18, 0, () => { g.ry(Math.PI / 2); g.scale(1, 1, .56); g.mesh(s.cap, {}); }); });
            g.at(mid, DECK - .32, 0, () => { g.box(L, .32, 1.9, { tone: .05 }); for (const z of [-.95, .95]) g.at(0, .32, z, () => g.box(L, .26, .09, {})); });
            for (const z of [-.42, .42]) g.line([[mid - L / 2, DECK + .06, z], [mid + L / 2, DECK + .06, z]], { width: 2 });
            // The part still being built
            const end = mid - L / 2;
            for (let i = 0; i < 7; i++) for (const y of [DECK - .24, DECK - .08]) { const z = -.8 + i * .266; g.line([[end, y, z], [end - .5 - (i % 3) * .12, y - .02, z]], { width: 1.4 }); }
            g.at(-12.9, 0, -1.9, () => {
                g.box(1.2, .2, 1.2, {}); for (const a of [-.16, .16]) for (const b of [-.16, .16]) g.at(a, 0, b, () => g.box(.06, 6.3, .06, {}));
                for (let i = 0; i < 9; i++) g.line([[-.16, i * .7, .2], [.16, i * .7 + .7, .2], [-.16, i * .7 + .7, .2]], { width: 1.2 });
                g.at(0, 6.3, 0, () => { g.box(.5, .42, .5, { fill: 'ink' }); g.at(.35, .42, 0, () => g.box(3.7, .14, .22, {})); g.at(-1.3, .1, 0, () => g.box(.5, .5, .4, { tone: .3 })); g.line([[0, 1.15, 0], [2.1, .56, 0]], { width: 1.6 }); g.line([[0, 1.15, 0], [-1.45, .56, 0]], { width: 1.6 }); g.box(.08, 1.2, .08, {}); });
            });
            const swing = Math.sin(s.clock * .9) * .05;
            g.at(-11.75, 6.75, -1.9 * .4, () => { g.rz(swing); g.line([[0, 0, 0], [0, -2.4, 0]], { width: 1.4 }); g.line([[-.55, -3.05, 0], [0, -2.4, 0], [.55, -3.05, 0]], { width: 1.4 }); g.at(0, -3.36, 0, () => g.box(1.25, .32, 1.6, { fill: 'spot' })); });

            // Stations
            STOPS.forEach(([year, x], i) => g.at(x, DECK, 0, () => {
                const here = s.target === i && s.open > .5;
                g.at(0, 0, -1.35, () => g.box(4, .34, .8, {}));
                for (const k of [-1.7, 1.7]) { for (const z of [-1.28, 1.24]) g.at(k, -.1, z, () => g.box(.09, 1.78, .09, {})); }
                g.mesh(s.roof, { tone: .16, hatch: Math.PI / 2 });
                for (const [y, z] of [[1.62, 1.3], [2.2, .42], [2.235, -.12]]) g.line([[-2, y, z], [2, y, z]], { width: z > 1 ? 2.2 : 1.5 });
                for (const k of [-2, 2]) { const a = []; for (let n = 0; n <= 14; n++) a.push([k, 1.62 + Math.sin(Math.PI * n / 14) * .62, -Math.cos(Math.PI * n / 14) * 1.3]); g.line(a, { width: 2.2 }); }
                g.at(0, 1.42, 1.42, () => { g.box(1.7, .66, .07, { fill: here ? 'spot' : 'ink' }); g.at(0, .33, .05, () => g.text(year, { size: .56, weight: 800, color: here ? 'deep' : 'paper' })); g.hit(i, .8); });
                g.at(0, .5, .6, () => g.hit(i, 1.1));
                g.at(-1.1, .34, -1.3, () => g.mesh(s.rider, { tone: .25 })); if (i !== 1) g.at(.75 + i * .2, .34, -1.42, () => g.mesh(s.rider, {}));
            }));

            // Train
            g.at(s.x, DECK + .07, 0, () => {
                for (const k of [1, -1]) {
                    g.push(); if (k < 0) g.ry(Math.PI);
                    g.at(1.26, .12, 0, () => { g.push().scale(1, 1, 1.02); g.mesh(s.nose, {}); g.pop(); });
                    for (const z of [.52, -.52]) {
                        g.at(1.05, .3, z, () => g.box(2.02, .11, .02, { fill: 'spot' }));
                        for (const x of [.3, 1.06, 1.76]) g.at(x, .55, z, () => g.box(.42, .36, .02, pane));
                        for (const x of [.68, 1.42]) { g.at(x, .16, z, () => g.box(.3, .8, .012, night ? { fill: 'spot' } : { tone: .5 })); for (const m of [-1, 1]) g.at(x + m * (.075 + s.open * .13), .16, z * 1.02, () => g.box(.15, .8, .02, {})); }
                    }
                    g.at(2.4, .62, 0, () => { g.rz(.4); g.box(.02, .36, .8, pane); });
                    for (const x of [.45, 1.9]) g.at(x, 0, 0, () => g.box(.5, .14, .8, { fill: 'ink' }));
                    g.pop();
                }
                g.at(0, .16, 0, () => g.box(.16, .86, .86, { tone: .5 }));
            });

            // Coconut palms along the road
            for (const p of s.palms) g.at(p.x, 0, p.z, () => {
                g.scale(p.s); g.ry(p.a); g.mesh(s.trunk, { tone: .2 }); g.move(.337, 2.3, 0);
                for (let i = 0; i < 9; i++) g.push().ry(i * .7 + Math.sin(s.clock * .7 + p.a + i) * .03).rz(Math.sin(s.clock * .9 + i * 2 + p.a) * .035 + (i % 2) * .22).mesh(s.frond, { tone: i % 2 ? .1 : .25, hatch: Math.PI / 2 }).pop();
                for (let i = 0; i < 3; i++) g.at(Math.cos(i * 2.1) * .11, -.1, Math.sin(i * 2.1) * .11, () => g.ball(.085, { tone: .3 }));
            });
        },
        pick(i, stage) { stage.state.target = i; }
    });
})();
