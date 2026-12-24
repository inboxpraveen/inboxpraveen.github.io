/* Easy-vLLM: will it fit? Every block is one GiB of a Qwen3-8B deployment.
   Weights are 15.3 GiB in bf16 and 8.8 GiB in FP8, where the embeddings stay 16-bit. The KV cache is 144 KiB a token, which is 22.5 GiB for 32 requests of 5,120 tokens. */
(function () {
    const GPUS = [['RTX 4090', 24, 4, 3], ['L40S', 48, 4, 3], ['H100', 80, 5, 4]];
    const WEIGHTS = 15.3, WEIGHTS_FP8 = 8.8, PER_REQUEST = 22.5 / 32;
    const { mix, smooth } = Engrave;
    const size = (s) => ({ w: s.fp8w ? WEIGHTS_FP8 : WEIGHTS, k: s.requests * PER_REQUEST / (s.fp8 ? 2 : 1) });

    Engrave.plate('project-15', {
        title: 'Blocks of model weights and KV cache dropping into a graphics card. Blocks that do not fit pile up above the rim',
        view: { at: [.85, 1.55, .1], dist: 18.6, yaw: .5, pitch: .4, fov: .5, aspect: 1.2, radius: 6.4, floor: 8.5, sun: [-.6, .9, .45], centre: [0, 1.6, 0] },
        still: 0,
        setup() { return { gpu: 0, requests: 32, fp8: false, fp8w: false, blocks: Array.from({ length: 38 }, (_, i) => ({ y: Math.floor(i / 12) * .92, v: 0 })), rim: 2, wide: 4, deep: 3, spin: 0 }; },
        busy(stage) { const s = stage.state; return s.falling || Math.abs(s.rim - GPUS[s.gpu][1] / GPUS[s.gpu][2] / GPUS[s.gpu][3]) > .01; },
        draw(g, t, s, stage, dt) {
            const [name, gib, nx, nz] = GPUS[s.gpu], { w, k } = size(s), total = w + k, nw = Math.round(w), n = Math.min(96, Math.round(total)), cap = gib / nx / nz;
            const e = 1 - Math.exp(-dt * 7);
            s.rim = mix(s.rim, cap, e); s.wide = mix(s.wide, nx, e); s.deep = mix(s.deep, nz, e); s.spin += dt * 9;
            while (s.blocks.length < n) s.blocks.push({ y: 7 + (s.blocks.length % 13) * .5 + s.blocks.length * .06, v: 0 });
            s.blocks.length = n; s.falling = false;
            const U = .92, X = s.wide * U, Z = s.deep * U;
            g.ground(34);
            // The card: board, backplate, bracket and two fans
            g.at(.9, .12, 0, () => {
                g.box(X + 3.6, .3, Z + 1, { tone: .1 });
                g.at(-(X + 3.6) / 2 - .06, -.1, 0, () => g.box(.1, 1.1, Z + 1.3, { tone: .25 }));
                for (let i = 0; i < 9; i++) g.at(-1 + i * .22, -.02, (Z + 1) / 2 + .1, () => g.box(.14, .16, .24, { fill: 'spot' }));
                g.at((X + 3.6) / 2 - 1.18, .3, 0, () => { g.cyl(1, .22, { tone: .05 }); g.at(0, .22, 0, () => { g.cyl(.86, .02, { tone: .6 }); g.ry(s.spin); for (let i = 0; i < 9; i++) g.at(0, .03, 0, () => { g.ry(i * .698); g.at(.5, 0, 0, () => g.rx(.5).box(.62, .03, .26, {})); }); }); g.at(0, .22, 0, () => g.cyl(.24, .12, {})); });
            });
            g.at(-.9, .42, 0, () => {
                // The rim shows the card's memory
                const h = s.rim * U, x = X / 2 + .07, z = Z / 2 + .07;
                for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.at(a * x, 0, b * z, () => g.box(.1, h, .1, { tone: .2 }));
                g.line([[-x, h, -z], [x, h, -z], [x, h, z], [-x, h, z]], { closed: true, width: 3, lift: .002 });
                s.blocks.forEach((b, i) => {
                    const layer = Math.floor(i / (nx * nz)), j = i % (nx * nz), floor = layer * U;
                    if (b.y > floor) { b.v += dt * 26; b.y = Math.max(floor, b.y - b.v * dt); if (b.y > floor) s.falling = true; else b.v = 0; } else if (b.y < floor) { b.y = Math.min(floor, b.y + dt * 6); s.falling = true; }
                    const over = i >= gib;
                    g.at((j % nx - (nx - 1) / 2) * U + (over ? Math.sin(i * 2.4) * .06 : 0), b.y, (Math.floor(j / nx) - (nz - 1) / 2) * U + (over ? Math.cos(i * 3.1) * .06 : 0), () => { if (over) g.ry(Math.sin(i * 5) * .16); g.box(U * .93, U * .93, U * .93, i < nw ? { hatch: i % 2 ? 0 : 1.57 } : { fill: 'spot' }); });
                });
                if (stage.w > 460) g.at(X / 2 + .45, h, Z / 2, () => g.label(gib + ' GiB', { size: 15, align: 'left', weight: 700 }));
            });
        },
        note(stage) {
            const s = stage.state, { w, k } = size(s), gpu = GPUS[s.gpu], fits = w + k <= gpu[1];
            return 'Qwen3-8B: ' + w.toFixed(1) + ' GiB of weights and ' + k.toFixed(1) + ' GiB of KV cache. ' + (fits ? 'The blocks fit on the ' + gpu[0] + ' with ' + (gpu[1] - w - k).toFixed(1) + ' GiB left, before the runtime and the 10% vLLM leaves free.' : 'Over by ' + (w + k - gpu[1]).toFixed(1) + ' GiB on the ' + gpu[0] + '. vLLM still starts, and the requests that do not fit wait their turn.');
        },
        controls: [
            { type: 'choice', label: 'Graphics card', options: GPUS.map((x) => x[0]), value: 0, set(i, stage) { stage.state.gpu = i; } },
            { type: 'range', label: 'Requests at once', min: 1, max: 64, value: 32, set(v, stage) { stage.state.requests = v; } },
            { label: 'FP8 cache', run(stage, b) { stage.state.fp8 = !stage.state.fp8; b.setAttribute('aria-pressed', stage.state.fp8); } },
            { label: 'FP8 weights', run(stage, b) { stage.state.fp8w = !stage.state.fp8w; b.setAttribute('aria-pressed', stage.state.fp8w); } }
        ]
    });
})();
