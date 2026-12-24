/* A spectrogram as terrain: frequency runs left to right, time runs into the distance.
   The sound is either the visitor's microphone, analysed in the page and never stored,
   or five vowels made from a buzz and three resonances. */
(function () {
    const NX = 120, NZ = 46, WIDE = 15, DEEP = 9.5, { clamp } = Engrave;
    // First three formants, in Hz, for the vowels in "father, bed, see, go, food" (adult male averages).
    const VOWELS = [['ah', 730, 1090, 2440], ['eh', 530, 1840, 2480], ['ee', 270, 2290, 3010], ['oh', 570, 840, 2410], ['oo', 300, 870, 2240]];
    const LOW = 90, HIGH = 6000, hz = (u) => LOW * Math.pow(HIGH / LOW, u);

    // What a voice looks like when nobody is speaking: harmonics of a gliding pitch under moving formants.
    function idle(u, t) {
        const beat = t * .62, i = Math.floor(beat), f = beat - i, a = VOWELS[i % 5], b = VOWELS[(i + 1) % 5], k = Engrave.smooth(.55, 1, f), freq = hz(u), pitch = 128 + 26 * Math.sin(t * .9);
        const loud = .25 + .75 * Math.pow(Math.sin(Math.min(1, f * 1.15) * Math.PI), .5); let e = 0;
        for (let n = 1; n < 4; n++) { const c = a[n] + (b[n] - a[n]) * k, w = 60 + c * .075; e += Math.exp(-Math.pow((freq - c) / w, 2) * .5) * [0, 1, .72, .5][n]; }
        const comb = .62 + .38 * Math.cos(freq / pitch * 6.283);
        return clamp((e * comb + .12 * Math.exp(-u * 5) * comb) * loud, 0, 1);
    }

    async function listen(stage, source) {
        const s = stage.state;
        stop(stage);
        const ctx = s.ctx || (s.ctx = new (window.AudioContext || window.webkitAudioContext)());
        await ctx.resume();
        const an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .55; an.minDecibels = -92; an.maxDecibels = -24;
        if (source === 'mic') {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            ctx.createMediaStreamSource(stream).connect(an); s.off = () => stream.getTracks().forEach((x) => x.stop());
        } else {
            const t0 = ctx.currentTime + .05, buzz = ctx.createOscillator(), out = ctx.createGain(), sum = ctx.createGain(); buzz.type = 'sawtooth'; out.gain.value = 0; sum.gain.value = .9;
            buzz.frequency.setValueAtTime(118, t0); buzz.frequency.linearRampToValueAtTime(146, t0 + 1.6); buzz.frequency.linearRampToValueAtTime(104, t0 + 3.9);
            for (let n = 1; n < 4; n++) { const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9 + n * 2; const q = ctx.createGain(); q.gain.value = [0, 1, .6, .35][n]; VOWELS.forEach((v, i) => { f.frequency.setTargetAtTime(v[n], t0 + i * .78, .045); }); buzz.connect(f); f.connect(q); q.connect(sum); }
            VOWELS.forEach((v, i) => { out.gain.setTargetAtTime(.55, t0 + i * .78, .03); out.gain.setTargetAtTime(.04, t0 + i * .78 + .58, .05); });
            sum.connect(out); out.connect(an); const level = ctx.createGain(); level.gain.value = .32; out.connect(level); level.connect(ctx.destination);
            buzz.start(t0); buzz.stop(t0 + 4.2); buzz.onended = () => { if (s.an === an) stop(stage); }; s.off = () => { try { buzz.stop(); } catch (e) { /* already ended */ } };
        }
        s.an = an; s.kind = source; s.bins = new Uint8Array(an.frequencyBinCount); s.rate = ctx.sampleRate; stage.poke();
    }
    function stop(stage) { const s = stage.state; if (s.off) s.off(); s.off = s.an = s.kind = null; if (s.mic) { s.mic.textContent = 'Use my microphone'; s.mic.setAttribute('aria-pressed', 'false'); } }

    Engrave.plate('voice', {
        title: 'A landscape drawn from sound. Ridges are the resonances of a voice, moving into the distance as time passes',
        view: { at: [0, .35, -.9], dist: 13, yaw: 0, pitch: .5, fov: .56, aspect: 2.1, sway: .22, radius: 8, sun: [-.75, .62, .3] },
        still: 3.4,
        setup(E, stage) {
            const rows = [], geo = E.geo.grid(NX, NZ);
            for (let j = 0; j <= NZ; j++) { const r = new Float32Array(NX + 1); for (let i = 0; i <= NX; i++) r[i] = idle(i / NX, 3.4 - j * .055); rows.push(r); }
            return { rows, geo, due: 0 };
        },
        busy(stage) { return !!stage.state.an; },
        draw(g, t, s, stage, dt) {
            s.due += dt; const STEP = .055;
            while (s.due > STEP) {
                s.due -= STEP; const r = s.rows.pop();
                if (s.an) { s.an.getByteFrequencyData(s.bins); for (let i = 0; i <= NX; i++) { const f = hz(i / NX) / (s.rate / 2) * s.bins.length, a = Math.floor(f), v = s.bins[a] + (s.bins[a + 1] - s.bins[a]) * (f - a); r[i] = Math.pow(v / 255, 1.7) * 1.15; } }
                else for (let i = 0; i <= NX; i++) r[i] = idle(i / NX, t);
                s.rows.unshift(r);
            }
            const slide = s.due / STEP, tall = 2.5, at = (i, j) => { const fade = Math.min(1, i / 5, (NX - i) / 5), far = 1 - j / NZ * .35; return s.rows[j][i] * tall * fade * far; };
            const x = (i) => (i / NX - .5) * WIDE, z = (j) => DEEP * .42 - (j + slide - 1) / NZ * DEEP;
            s.geo.set((u, v) => { const i = Math.round(u * NX), j = NZ - Math.round(v * NZ); return [x(i), at(i, j) - .015, z(j)]; });
            g.mesh(s.geo, { tone: -.55 });
            for (let j = 0; j <= NZ; j++) { const l = []; for (let i = 0; i <= NX; i++) l.push([x(i), at(i, j), z(j)]); g.line(l, { width: j === 0 ? 2.6 : 1.35 - j / NZ * .6, color: j === 0 ? 'spot' : 'ink', alpha: 1 - Math.max(0, j / NZ - .55) * 1.9, lift: .0016 }); }
            const front = z(0) + .42;
            for (const f of [100, 300, 1000, 3000]) { const u = Math.log(f / LOW) / Math.log(HIGH / LOW); g.at((u - .5) * WIDE, 0, front, () => { g.line([[0, 0, -.32], [0, 0, -.1]], { width: 1.6 }); g.label(f < 1000 ? f + ' Hz' : f / 1000 + ' kHz', { size: 14, weight: 600 }); }); }
        },
        note(stage) { const s = stage.state; return s.fail || (s.kind === 'mic' ? 'Listening. Sound is analysed in this tab and is not recorded or sent anywhere.' : s.kind ? 'Five vowels, built from one buzz and three resonances.' : 'Low sounds are on the left, high sounds on the right. The front edge is now.'); },
        controls: [
            { label: 'Use my microphone', async run(stage, b) {
                const s = stage.state; s.mic = b; s.fail = '';
                if (s.kind === 'mic') return stop(stage);
                try { await listen(stage, 'mic'); b.textContent = 'Stop listening'; b.setAttribute('aria-pressed', 'true'); }
                catch (e) { stop(stage); s.fail = 'No microphone available, or permission was declined. The vowels still work.'; stage.poke(); }
            } },
            { label: 'Hear five vowels', run(stage) { stage.state.fail = ''; listen(stage, 'vowels').catch(() => { stage.state.fail = 'This browser would not start audio.'; stage.poke(); }); } }
        ]
    });
})();
