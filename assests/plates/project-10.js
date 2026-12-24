/* FIFA Player Recommendation: table football. The chosen player has the front rod.
   Behind him are the five players closest to him in playing style, and the shirt number is the order. */
(function () {
    const { ease, smooth, mix, V } = Engrave;
    // Names and order as they are printed on the project page.
    const PICKS = [
        { name: 'Rodri', full: 'Rodri', near: ['Locatelli', 'Merino', 'Tchouaméni', 'Rice', 'Guimarães'] },
        { name: 'van Dijk', full: 'Virgil van Dijk', near: ['Rüdiger', 'Akanji', 'Hancko', 'Casale', 'Aké'] }
    ];
    const ORDINAL = ['closest', 'second closest', 'third closest', 'fourth closest', 'fifth closest'];
    const HALF = 3.85, DEEP = 2.9, ROD = 1.98, BACK = -1.3, FRONT = 1.72, GAP = 1.5, FLOOR = .5, STAR = 1.2, TIME = 2.8;
    const spot = (i) => (i - 2) * GAP;

    // Pass to one of the five and get the ball back.
    function pass(stage, i) {
        const s = stage.state; if (s.play || s.swap) return;
        s.play = .0001; s.to = i;
        const p = PICKS[s.who];
        s.note = p.near[i] + ' is the ' + ORDINAL[i] + ' match for ' + p.full + ', comparing how they play across 35 attributes.';
    }

    Engrave.plate('project-10', {
        title: 'A table football pitch with two rods. One wooden player stands alone in front, and the five players most like him stand in a row behind him, numbered from the closest',
        view: { at: [-.06, 1.35, 0], dist: 19.1, yaw: -.2, pitch: .44, fov: .5, aspect: 1.2, radius: 5.6, centre: [0, 1, 0], floor: 8, sun: [-.5, .85, .7] },
        still: 0,
        setup(E) {
            const G = E.geo;
            return {
                // Turned legs, drawn in to a peg that the foot block sits on
                legs: G.lathe([[0, -1.24], [.19, -1.23], [.17, -1.05], [.15, -.85], [.2, -.6], [.27, -.42], [.3, -.3], [0, -.28]], 28),
                shirt: G.extrude([[-.36, -.36], [.36, -.36], [.4, .1], [.62, .06], [.66, .34], [.42, .56], [.16, .62], [-.16, .62], [-.42, .56], [-.66, .34], [-.62, .06], [-.4, .1]], { centre: [0, .1] }),
                head: G.lathe([[.1, 0], [.11, .08], [.2, .16], [.27, .3], [.28, .44], [.22, .6], [.1, .68], [0, .7]], 28),
                grip: G.lathe([[.1, 0], [.17, .04], [.2, .2], [.17, .5], [.2, .82], [.15, .95], [0, .98]], 24),
                clock: 0, touched: -99, wait: 2.4, turns: 0, who: 0, next: 0, play: 0, to: 0, swap: 0, roll: 0, note: ''
            };
        },
        busy(stage) { const s = stage.state; return s.play > 0 || s.swap > 0; },
        draw(g, t, s, stage, dt) {
            s.clock += dt;
            if (stage.moving && !s.play && !s.swap && t - s.touched > 9) { s.wait -= dt; if (s.wait < 0) { pass(stage, s.turns++ % 5); s.wait = 1.6; } }
            if (s.play) { s.play += dt / TIME; if (s.play >= 1) s.play = 0; }
            if (s.swap) { s.swap += dt / 1.3; if (s.swap > .5) s.who = s.next; if (s.swap >= 1) s.swap = 0; }
            const p = s.play, pick = PICKS[s.who], spin = ease(s.swap) * Math.PI * 2;
            g.ground(30);

            // The table: a tray with a thick rim at both sides and a goal at the far end
            g.at(0, .12, 0, () => g.box(HALF * 2, FLOOR - .12, DEEP * 2, { hatch: 0 }));
            for (const x of [-1, 1]) for (const z of [-1, 1]) g.at(x * (HALF - .3), 0, z * (DEEP - .4), () => g.cyl(.3, .12, { fill: 'ink' }));
            const wall = { hatch: 0 }, y = FLOOR + .012;
            for (const x of [-1, 1]) { g.at(x * (HALF + .13), .12, 0, () => g.box(.26, 2.2, DEEP * 2, wall)); g.at(x * (HALF + .13), 2.32, 0, () => g.box(.38, .1, DEEP * 2 + .1, {})); }
            for (const x of [-1, 1]) g.at(x * (HALF + 1.7) / 2, FLOOR, -DEEP + .12, () => g.box(HALF - 1.7, 1.75, .24, wall));
            g.at(0, FLOOR, -DEEP + .12, () => { g.at(0, 1.4, 0, () => g.box(3.4, .35, .24, wall)); g.at(0, 0, -.08, () => g.box(3.4, 1.4, .06, { fill: 'ink' })); for (const x of [-1.7, 1.7]) g.at(x, 0, .14, () => g.cyl(.07, 1.44, { tone: -.2 })); g.at(0, 1.4, .14, () => { g.rz(Math.PI / 2); g.cyl(.07, 3.54, { mid: true, tone: -.2 }); }); });

            // Pitch markings
            const arc = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; arc.push([Math.cos(a) * 1.3, y, DEEP - Math.sin(a) * 1.3]); }
            g.line([[-2.5, y, -DEEP + .26], [-2.5, y, -.55], [2.5, y, -.55], [2.5, y, -DEEP + .26]], { width: 1.8 });
            g.line(arc, { width: 1.8 });

            // One figure, hanging from the rod at the origin
            const man = (name, n, star, over) => {
                const mat = star ? { fill: 'spot', hatch: 0 } : { tone: over ? 0 : -.12, hatch: 0 }, col = star ? 'deep' : 'ink', back = star ? 'spot' : 'paper';
                g.mesh(s.legs, { hatch: 0, tone: .05 });
                g.at(0, -1.24, .06, () => g.box(.4, .24, .5, { fill: 'ink' }));
                g.sized(s.shirt, 1.08, 1, .46, mat);
                g.at(0, .6, 0, () => g.mesh(s.head, { hatch: 0 }));
                g.at(0, star ? .2 : .33, .243, () => g.text(name, { size: star ? .3 : name.length > 9 ? .205 : .225, weight: 800, color: col, back }));
                if (n) g.at(0, -.05, .243, () => g.text(n, { size: .5, weight: 800, color: col, back }));
            };
            const rod = (z, turn, side, men) => {
                g.push().move(0, ROD, z);
                g.push().rz(Math.PI / 2).cyl(.075, HALF * 2 + 1.1, { mid: true, tone: -.2 }).pop();
                g.push().move(side * (HALF + .5), 0, 0).rz(-side * Math.PI / 2).mesh(s.grip, { fill: 'ink' }).pop();
                for (const x of [-1, 1]) g.push().move(x * HALF, 0, 0).rz(Math.PI / 2).cyl(.17, .1, { mid: true, fill: 'ink' }).pop();
                g.rx(turn); men(); g.pop();
            };
            // Back, through the ball, and home again
            const kick = (from) => { const u = (p - from) / .2; return u <= 0 || u >= 1 ? 0 : u < .4 ? ease(u / .4) * .7 : u < .6 ? mix(.7, -.8, (u - .4) / .2) : -.8 * ease((1 - u) / .4); };
            rod(BACK, -kick(.36) - spin, 1, () => pick.near.forEach((n, i) => g.at(spot(i), 0, 0, () => { man(n, i + 1, false, stage.input.over === i); if (!stage.opts.passive) for (const h of [-.8, 0, .8]) g.at(0, h, .2, () => g.hit(i, .5)); })));
            rod(FRONT, kick(0) + spin, -1, () => g.at(spot(STAR), 0, 0, () => man(pick.name, 0, true)));

            // The ball goes to the matched player and comes straight back.
            const home = [spot(STAR) - .5, FLOOR + .2, FRONT - .25], away = [spot(s.to), FLOOR + .2, BACK + .56];
            const there = p < .46 ? smooth(.1, .42, p) : 1 - smooth(.46, .8, p);
            const b = V.mix(home, away, s.play ? there : 0);
            g.push().move(...b).ry(Math.atan2(away[0] - home[0], away[2] - home[2])).rx(there * V.sub(away, home)[2] / .2);
            g.ball(.2, { tone: -.2 }); g.ring(.2, .02, { fill: 'ink' }); g.pop();
        },
        pick(i, stage) { const s = stage.state; s.touched = stage.t; pass(stage, i); },
        note(stage) { const s = stage.state; return s.touched >= 0 && s.note ? s.note : 'The five players closest to ' + PICKS[s.who].full + ' in playing style, nearest first. Click one to pass him the ball.'; },
        controls: [
            { type: 'choice', label: 'Player', options: ['Rodri', 'Virgil van Dijk'], value: 0, now: (stage) => stage.state.next || 0, set(i, stage) {
                const s = stage.state; s.touched = stage.t; if (i === s.next) return;
                s.next = i; s.swap = .0001; s.play = 0; s.note = '';
            } },
            { label: 'Pass the ball', run(stage) { const s = stage.state; s.touched = stage.t; pass(stage, s.play || s.swap ? s.to : s.turns++ % 5); } }
        ]
    });
})();
