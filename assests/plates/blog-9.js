/* RelapseBench as a block of bars. Percentages are the ones published in the article's two figures. */
(function () {
    const MODELS = ['Claude Haiku 5.5', 'DeepSeek V4.1 Flash', 'Kimi K3', 'GPT-6 Luna', 'Qwen3.8-27B', 'Qwen3.8-Flash', 'DaisyRose-27B', 'Inkling-2-Mini'];
    const BY_MODEL = { names: ['Append notes', 'Gated append', 'relock'], cols: MODELS, rows: [[62, 60, 49, 66, 71, 47, 77, 52], [76, 63, 62, 77, 94, 60, 96, 62], [99, 100, 100, 92, 100, 92, 100, 100]] };
    const BY_LOAD = { names: ['Append notes', 'Append clause', 'Gated append', 'relock'], cols: ['Fresh session', '1.5k tokens', '4k tokens', '8k tokens'], rows: [[45, 46, 46, 60], [5, 10, 11, 52], [50, 50, 52, 74], [94, 99, 98, 98]] };
    const VIEWS = [BY_MODEL, BY_LOAD], TALL = 3.3, { mix } = Engrave;
    Engrave.plate('blog-9', {
        title: 'Bars showing how often eight models used the corrected rule under each memory strategy. The relock row is close to 100 percent throughout',
        view: { at: [-.55, 1.2, 0], dist: 18.2, yaw: -.5, pitch: .4, fov: .5, aspect: 1.2, radius: 6.4, floor: 8.2, sun: [-.7, .8, .5], centre: [0, 1, 0] },
        still: 1.2,
        setup() { return { view: 0, bars: [], age: 0, over: null }; },
        busy(stage) { return stage.state.live; },
        draw(g, t, s, stage, dt) {
            const v = VIEWS[s.view], nr = v.rows.length, nc = v.cols.length, px = s.view ? 1.6 : .98, pz = s.view ? 1.3 : 1.5, e = 1 - Math.exp(-dt * 6), still = !stage.moving && dt === 0;
            s.age += dt; s.live = false;
            const w = nc * px + .7, d = nr * pz + .5;
            s.w = s.w ? mix(s.w, w, e) : w; s.d = s.d ? mix(s.d, d, e) : d;
            g.ground(34); g.box(s.w, .16, s.d, { tone: .05 });
            g.move(0, .16, 0);
            for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
                const i = r * 8 + c, on = r < nr && c < nc, b = s.bars[i] || (s.bars[i] = { h: 0, x: 0, z: 0, k: 0 });
                const want = on ? v.rows[r][c] / 100 * TALL : 0, late = s.age > (r * .13 + c * .035), k = still ? 1 : late ? e : 0;
                const tx = on ? (c - (nc - 1) / 2) * px : b.x, tz = on ? ((nr - 1) / 2 - r) * pz : b.z;
                if (!b.k) { b.x = tx; b.z = tz; b.k = 1; }
                b.h = mix(b.h, want, k); b.x = mix(b.x, tx, k); b.z = mix(b.z, tz, k);
                if (Math.abs(b.h - want) > .004) s.live = true;
                if (b.h < .01) continue;
                const mine = on && r === nr - 1, over = stage.input.over === i;
                g.at(b.x, 0, b.z, () => { g.box(px * .66, b.h, px * .66 > .8 ? .8 : px * .66, { fill: mine ? 'spot' : 'paper', hatch: Math.PI / 2, tone: over ? .3 : mine ? 0 : .06 * r }); g.at(0, b.h * .6, 0, () => g.hit(i, .42)); if (over) { s.over = i; g.at(0, b.h + .34, 0, () => g.label(v.rows[r][c] + '%', { size: 20, weight: 800 })); } });
            }
            v.names.forEach((n, r) => g.at(-w / 2 - .15, 0, ((nr - 1) / 2 - r) * pz, () => g.label(n, { size: stage.w < 460 ? 10.5 : 14, align: 'right', weight: r === nr - 1 ? 800 : 600 })));
        },
        pick(i, stage) { stage.state.over = i; stage.state.told = true; },
        note(stage) {
            const s = stage.state, i = stage.input.over != null ? stage.input.over : s.told ? s.over : null, v = VIEWS[s.view];
            if (i != null) { const r = i >> 3, c = i % 8; if (v.rows[r] && v.rows[r][c] !== undefined) return v.cols[c] + ', ' + v.names[r] + ': ' + v.rows[r][c] + '% of calls used the corrected rule.'; }
            return s.view ? 'Correct calls as the session grows longer, all eight models together.' : 'Correct calls in the long session, one bar per model. Point at a bar to read it.';
        },
        controls: [{ type: 'choice', label: 'Group results', options: ['By model', 'By session length'], value: 0, set(i, stage) { const s = stage.state; s.view = i; s.age = 0; s.told = false; s.over = null; } }]
    });
})();
