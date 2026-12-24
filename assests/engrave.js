/* Engrave: a small WebGL2 renderer that draws solid geometry as line engraving.
   No dependencies and no textures, so it also runs straight from disk.

   One hidden WebGL context draws every stage on the page and copies the result
   into that stage's own 2D canvas. Shade is carried by line thickness: on light
   paper the lines are ink and thicken in shadow, on dark paper they are light
   and thicken where the light falls, the way a scratchboard works. */
(function () {
    'use strict';

    const TAU = Math.PI * 2;
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const mix = (a, b, t) => a + (b - a) * t;
    const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* ------------------------------------------------------------ matrices */

    const M = {
        id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
        mul(a, b, out) {
            out = out || new Float32Array(16);
            for (let c = 0; c < 4; c++) {
                const x = b[c * 4], y = b[c * 4 + 1], z = b[c * 4 + 2], w = b[c * 4 + 3];
                for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * x + a[4 + r] * y + a[8 + r] * z + a[12 + r] * w;
            }
            return out;
        },
        persp(fov, aspect, near, far) {
            const f = 1 / Math.tan(fov / 2), d = 1 / (near - far);
            return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * d, -1, 0, 0, 2 * far * near * d, 0]);
        },
        ortho(r, near, far) {
            const d = 1 / (near - far);
            return new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 * d, 0, 0, 0, (far + near) * d, 1]);
        },
        look(eye, at, up) {
            const z = V.norm(V.sub(eye, at)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
            return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
                -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1]);
        }
    };
    const V = {
        sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
        scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
        dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
        cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
        mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
    };
    const colors = new Map();
    function rgb(hex) {
        if (Array.isArray(hex)) return hex;
        let c = colors.get(hex);
        if (!c) {
            let h = hex.replace('#', '');
            if (h.length === 3) h = h.replace(/./g, '$&$&');
            const n = parseInt(h, 16);
            c = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
            colors.set(hex, c);
        }
        return c;
    }

    /* ------------------------------------------------------------- shaders */

    const HATCH = `
    // Lines at integer h. Frequency follows the screen-space derivative, so the
    // spacing stays near u_space pixels at any distance; every second line fades
    // in as the surface approaches.
    float hatch(float h, float cover, float space) {
        vec2 g = vec2(dFdx(h), dFdy(h));
        float w = max(length(g), 1e-7);
        float l = -log2(w * space);
        float n = floor(l), b = l - n;
        float s = h * exp2(n), pw = w * exp2(n);
        float period = 1. / pw;
        float wide = cover * period / (1. + b);
        float d1 = abs(fract(s + .5) - .5) / pw;
        float d2 = abs(fract(s) - .5) / pw;
        float a = clamp(wide * .5 - d1 + .5, 0., 1.) * min(1., wide * 1.4);
        float c = clamp(wide * b * .5 - d2 + .5, 0., 1.) * min(1., wide * b * 1.4);
        return max(a, c);
    }
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    `;

    const SOLID_VS = `#version 300 es
    layout(location=0) in vec3 a_pos; layout(location=1) in vec3 a_nor; layout(location=2) in vec2 a_uv;
    layout(location=3) in mat4 i_mat; layout(location=7) in vec4 i_fill; layout(location=8) in vec4 i_par;
    uniform mat4 u_vp, u_light; uniform float u_mirror;
    out vec3 v_pos, v_nor; out vec2 v_uv; out vec4 v_sh; flat out vec4 v_fill; flat out vec4 v_par;
    void main() {
        mat3 m = mat3(i_mat);
        vec3 s2 = max(vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])), 1e-9);
        vec4 p = i_mat * vec4(a_pos, 1.);
        v_pos = p.xyz; v_nor = m * (a_nor / s2); v_uv = a_uv;
        v_sh = u_light * p; v_fill = i_fill; v_par = i_par;
        p.y *= u_mirror;
        gl_Position = u_vp * p;
    }`;

    const SHADE = `
    uniform highp sampler2DShadow u_shadow; uniform vec3 u_sun, u_eye; uniform vec4 u_lamp; // ambient, key, shadow, gamma
    uniform vec4 u_fog; uniform float u_dark;
    float lit(vec3 n, vec3 pos, vec4 sh) {
        float d = dot(n, u_sun);
        vec3 q = sh.xyz / sh.w * .5 + .5;
        float s = 1.;
        if (all(greaterThan(q, vec3(0.))) && all(lessThan(q, vec3(1.)))) {
            float o = .8 / float(textureSize(u_shadow, 0).x);
            s = .25 * (texture(u_shadow, vec3(q.xy + vec2(o, o), q.z)) + texture(u_shadow, vec3(q.xy + vec2(-o, o), q.z))
                + texture(u_shadow, vec3(q.xy + vec2(o, -o), q.z)) + texture(u_shadow, vec3(q.xy - vec2(o, o), q.z)));
        }
        s = mix(1., s, u_lamp.z);
        float sky = .5 + .5 * n.y;
        return clamp(u_lamp.x * (.55 + .45 * sky) + u_lamp.y * max(d, 0.) * s, 0., 1.);
    }
    float fog(vec3 pos) { return u_fog.w * smoothstep(u_fog.x, u_fog.y, distance(pos, u_eye)); }
    `;

    const SOLID_FS = `#version 300 es
    precision highp float;
    in vec3 v_pos, v_nor; in vec2 v_uv; in vec4 v_sh; flat in vec4 v_fill; flat in vec4 v_par;
    uniform vec3 u_ink, u_paper, u_deep; uniform float u_space, u_flat, u_mirror, u_cut; uniform vec4 u_edgefade; uniform vec2 u_view;
    out vec4 o;
    ${HATCH} ${SHADE}
    void main() {
        if (u_mirror < 0. && v_pos.y < 0.) discard;
        vec3 n = normalize(v_nor);
        if (!gl_FrontFacing == (u_mirror > 0.)) n = -n;
        float light = clamp(lit(n, v_pos, v_sh) - v_par.x, 0., 1.);
        float f = fog(v_pos);
        if (u_flat > .5) { o = vec4(mix(light, 1., f), 0., 0., 1.); return; }
        float invert = u_dark * step(.5, v_par.w);
        float tone = mix(1. - light, light, invert);
        tone = pow(clamp(tone, 0., 1.), u_lamp.w);
        tone *= 1. - f;
        bool ghost = v_fill.a < .5;
        // At night the floor is a faint pool of light, not a lit sheet.
        if (ghost && u_dark > .5) tone *= .36;
        float ca = cos(v_par.y), sa = sin(v_par.y);
        float wob = .85 + .3 * noise(v_pos.xy * 3.1 + v_pos.zz * 2.3);
        float space = u_space * v_par.z;
        float h1 = dot(v_uv, vec2(sa, ca));
        float ink = hatch(h1, clamp((tone - .06) * .82, 0., .86) * wob, space);
        float deep = smoothstep(.5, .95, tone);
        if (deep > .001) ink = max(ink, hatch(dot(v_pos, vec3(.62, .55, .56)) + 7., deep * .5 * wob, space * 1.12));
        float hold = 1.;
        if (ghost) {
            if (u_edgefade.w > 0.) hold = 1. - smoothstep(u_edgefade.w * .45, u_edgefade.w, distance(v_pos, u_edgefade.xyz));
            vec2 rim = min(gl_FragCoord.xy, u_view - gl_FragCoord.xy) / u_view;
            hold *= smoothstep(0., .16, rim.x) * smoothstep(0., .12, rim.y);
        }
        ink *= hold * u_cut;
        vec3 line = mix(mix(u_deep, u_ink, step(.5, v_par.w)), u_paper, f * .55);
        vec3 base = mix(v_fill.rgb, u_paper, f * .8);
        float a = max(v_fill.a, ink);
        o = vec4(mix(base * v_fill.a, line, ink) , a);
        o.rgb = mix(base * v_fill.a, line * 1., ink); 
        if (v_fill.a < .5) o = vec4(line * ink, ink);
    }`;

    // Creases, plus edges where one neighbouring face looks at the eye and the other looks away.
    const EDGE_VS = `#version 300 es
    layout(location=0) in vec3 a_p; layout(location=1) in vec3 a_q; layout(location=2) in vec3 a_n; layout(location=9) in vec3 a_m; layout(location=10) in vec3 a_k;
    layout(location=3) in mat4 i_mat; layout(location=7) in vec4 i_fill; layout(location=8) in vec4 i_par;
    uniform mat4 u_vp; uniform vec3 u_eye; uniform vec2 u_res; uniform float u_px;
    out float v_d; flat out float v_w; out vec3 v_pos; flat out float v_weak;
    void main() {
        mat3 m = mat3(i_mat);
        vec3 s2 = max(vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])), 1e-9);
        vec3 P = (i_mat * vec4(a_p, 1.)).xyz, Q = (i_mat * vec4(a_q, 1.)).xyz;
        vec3 e = u_eye - P;
        float f0 = dot(m * (a_n / s2), e), f1 = dot(m * (a_m / s2), e);
        bool rim = f0 * f1 <= 0.;
        bool crease = a_k.z > .5 && (f0 > 0. || f1 > 0.);
        float weight = floor(i_par.w) >= 0. ? 1. : 1.;
        v_weak = i_fill.a < .5 ? 0. : 1.;
        if ((!rim && !crease) || v_weak == 0.) { gl_Position = vec4(2., 2., 2., 1.); v_d = 0.; v_w = 0.; v_pos = P; return; }
        vec4 A = u_vp * vec4(P, 1.), B = u_vp * vec4(Q, 1.);
        vec2 a = A.xy / A.w * u_res, b = B.xy / B.w * u_res;
        vec2 d = b - a; float len = length(d); d = len > 1e-4 ? d / len : vec2(1., 0.);
        v_w = (rim ? .78 : .5) * u_px;
        float r = v_w + 1.;
        vec4 C = a_k.x < .5 ? A : B;
        vec2 off = vec2(-d.y, d.x) * a_k.y * r + d * (a_k.x < .5 ? -.35 : .35) * v_w;
        C.xy += off / u_res * C.w; C.z -= .0007 * C.w;
        v_d = a_k.y * r; v_pos = a_k.x < .5 ? P : Q;
        gl_Position = C;
    }`;
    const EDGE_FS = `#version 300 es
    precision highp float;
    in float v_d; flat in float v_w; in vec3 v_pos; flat in float v_weak;
    uniform vec3 u_ink, u_paper, u_eye; uniform vec4 u_fog; out vec4 o;
    void main() {
        float f = u_fog.w * smoothstep(u_fog.x, u_fog.y, distance(v_pos, u_eye));
        float a = clamp(v_w * (1. - f * .55) + .5 - abs(v_d), 0., 1.) * (1. - f * .5);
        o = vec4(mix(u_ink, u_paper, f * .5) * a, a);
    }`;

    // Smooth forms get their contour from back faces pushed out along the normal.
    const HULL_VS = `#version 300 es
    layout(location=0) in vec3 a_pos; layout(location=1) in vec3 a_nor;
    layout(location=3) in mat4 i_mat; layout(location=7) in vec4 i_fill; layout(location=8) in vec4 i_par;
    uniform mat4 u_vp; uniform vec2 u_res; uniform float u_px; uniform vec3 u_eye;
    out vec3 v_pos;
    void main() {
        mat3 m = mat3(i_mat);
        vec3 s2 = max(vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])), 1e-9);
        vec4 p = i_mat * vec4(a_pos, 1.); v_pos = p.xyz;
        vec4 c = u_vp * p; vec4 n = u_vp * vec4(normalize(m * (a_nor / s2)), 0.);
        vec2 d = n.xy * u_res; float l = length(d);
        if (l > 1e-5) c.xy += d / l * 1.35 * u_px / u_res * c.w;
        c.z += .0004 * c.w;
        gl_Position = i_fill.a < .5 ? vec4(2., 2., 2., 1.) : c;
    }`;
    const HULL_FS = `#version 300 es
    precision highp float; in vec3 v_pos; uniform vec3 u_ink, u_paper, u_eye; uniform vec4 u_fog; out vec4 o;
    void main() { float f = u_fog.w * smoothstep(u_fog.x, u_fog.y, distance(v_pos, u_eye)); o = vec4(mix(u_ink, u_paper, f * .7), 1.); }`;

    const DEPTH_VS = `#version 300 es
    layout(location=0) in vec3 a_pos; layout(location=3) in mat4 i_mat; layout(location=7) in vec4 i_fill; uniform mat4 u_light;
    void main() { gl_Position = i_fill.a < .5 ? vec4(2., 2., 2., 1.) : u_light * i_mat * vec4(a_pos, 1.); }`;
    const DEPTH_FS = '#version 300 es\nprecision mediump float; void main() {}';

    const LINE_VS = `#version 300 es
    layout(location=0) in vec2 a_k; layout(location=1) in vec3 i_a; layout(location=2) in vec3 i_b; layout(location=3) in vec4 i_col; layout(location=4) in vec2 i_w;
    uniform mat4 u_vp; uniform vec2 u_res; uniform float u_px, u_mirror;
    out float v_d; flat out float v_w; flat out vec4 v_col; out vec3 v_pos;
    void main() {
        vec3 P = i_a, Q = i_b; P.y *= u_mirror; Q.y *= u_mirror;
        vec4 A = u_vp * vec4(P, 1.), B = u_vp * vec4(Q, 1.);
        vec2 a = A.xy / A.w * u_res, b = B.xy / B.w * u_res, d = b - a;
        float l = length(d); d = l > 1e-4 ? d / l : vec2(1., 0.);
        v_w = i_w.x * .5 * u_px; float r = v_w + 1.;
        vec4 C = a_k.x < .5 ? A : B;
        C.xy += (vec2(-d.y, d.x) * a_k.y * r + d * (a_k.x < .5 ? -.4 : .4) * v_w) / u_res * C.w;
        C.z -= i_w.y * C.w; v_d = a_k.y * r; v_col = i_col; v_pos = a_k.x < .5 ? i_a : i_b;
        gl_Position = C;
    }`;
    const LINE_FS = `#version 300 es
    precision highp float; in float v_d; flat in float v_w; flat in vec4 v_col; in vec3 v_pos;
    uniform vec3 u_paper, u_eye; uniform vec4 u_fog; out vec4 o;
    void main() {
        float f = u_fog.w * smoothstep(u_fog.x, u_fog.y, distance(v_pos, u_eye));
        float a = clamp(v_w + .5 - abs(v_d), 0., 1.) * min(1., v_w * 2.) * v_col.a * (1. - f * .7);
        o = vec4(mix(v_col.rgb, u_paper, f * .4) * a, a);
    }`;

    // Lettering on a surface. The texture holds the halo in red and the letters in green.
    const TEXT_VS = `#version 300 es
    layout(location=0) in vec2 a_k; uniform mat4 u_vp, u_m; uniform vec4 u_box; out vec2 v_uv;
    void main() {
        vec2 k = vec2(a_k.x, a_k.y * .5 + .5);
        gl_Position = u_vp * u_m * vec4(mix(u_box.xy, u_box.zw, k), 0., 1.);
        gl_Position.z -= .0004 * gl_Position.w; v_uv = vec2(k.x, 1. - k.y);
    }`;
    const TEXT_FS = `#version 300 es
    precision highp float; in vec2 v_uv; uniform sampler2D u_tex; uniform vec3 u_ink, u_halo; uniform vec2 u_amount; out vec4 o;
    void main() {
        vec2 c = texture(u_tex, v_uv, -.6).rg;
        float a = max(c.g, c.r * u_amount.y);
        o = vec4(mix(u_halo, u_ink, c.g), 1.) * a * u_amount.x;
    }`;

    const WATER_VS = `#version 300 es
    layout(location=0) in vec2 a_k; uniform mat4 u_vp; uniform vec4 u_rect; out vec3 v_pos;
    void main() { v_pos = vec3(mix(u_rect.x, u_rect.z, a_k.x), 0., mix(u_rect.y, u_rect.w, a_k.y * .5 + .5)); gl_Position = u_vp * vec4(v_pos, 1.); }`;
    const WATER_FS = `#version 300 es
    precision highp float; in vec3 v_pos;
    uniform sampler2D u_refl; uniform vec2 u_view; uniform vec3 u_ink, u_paper, u_eye; uniform float u_time, u_space, u_dark; uniform vec4 u_rip[8]; uniform vec4 u_glint;
    out vec4 o;
    ${HATCH}
    void main() {
        vec2 p = v_pos.xz;
        float swell = sin(p.x * .9 + u_time * .7) * .035 + sin(p.x * 2.3 - p.y * 1.7 + u_time * 1.1) * .022 + (noise(p * vec2(.7, 2.2) + vec2(u_time * .15, u_time * .3)) - .5) * .2;
        float ring = 0.;
        for (int i = 0; i < 8; i++) {
            float age = u_time - u_rip[i].z; if (age < 0. || age > 4.5) continue;
            float d = distance(p, u_rip[i].xy) - age * 1.5;
            ring += sin(d * 9.) * exp(-d * d * 5.) * u_rip[i].w * exp(-age * .9);
        }
        float bend = swell + ring * .28;
        vec2 uv = gl_FragCoord.xy / u_view;
        float light = texture(u_refl, uv + vec2(bend * .055 + ring * .02, bend * .02)).r;
        float far = distance(v_pos, u_eye);
        float reflected = 1. - light;
        float chop = noise(vec2(p.x * 1.1 + u_time * .12, p.y * 5.5 - u_time * .22));
        float glint = u_glint.w * exp(-pow((p.x - u_glint.x) / u_glint.z, 2.)) * smoothstep(.35, .75, chop);
        float tone = mix(.1 + reflected * .72 + chop * .16 - glint * .5, .08 + light * .0 + (1. - reflected) * .22 + chop * .12 + glint * .75, u_dark);
        if (u_dark > .5) tone += (1. - light) * -.1;
        tone += ring * .3;
        float broken = smoothstep(.02, .3, tone + (noise(vec2(p.x * 2.4 - u_time * .1, p.y * 9.)) - .5) * .5);
        float ink = hatch(p.y * 4. + bend * 2.4, clamp(tone, 0., .78), u_space) * broken;
        o = vec4(mix(u_paper, u_ink, ink), 1.);
    }`;

    /* ------------------------------------------------------------- context */

    const FACE = '"Anek Latin", system-ui, sans-serif', MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';
    let gl, glc, prog, quad, shadow, refl, dead = false;
    const FLOATS = 24;

    function program(vs, fs) {
        const p = gl.createProgram();
        [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
            const s = gl.createShader(type);
            gl.shaderSource(s, src); gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
            gl.attachShader(p, s);
        });
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
        const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
        for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name.replace('[0]', '')] = gl.getUniformLocation(p, name); }
        return { p, u };
    }

    function init() {
        if (gl || dead) return !!gl;
        try {
            glc = document.createElement('canvas');
            glc.width = glc.height = 8;
            gl = glc.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
            if (!gl) { dead = true; return false; }
            compile();
            glc.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
            glc.addEventListener('webglcontextrestored', () => { lost = false; epoch++; compile(); stages.forEach((s) => { s.dirty = true; }); wake(); });
        } catch (err) {
            console.warn('Engrave could not start', err);
            dead = true; gl = null; return false;
        }
        return true;
    }
    let lost = false, epoch = 0;

    function compile() {
        prog = {
            solid: program(SOLID_VS, SOLID_FS), edge: program(EDGE_VS, EDGE_FS), hull: program(HULL_VS, HULL_FS),
            depth: program(DEPTH_VS, DEPTH_FS), line: program(LINE_VS, LINE_FS), water: program(WATER_VS, WATER_FS), text: program(TEXT_VS, TEXT_FS)
        };
        quad = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
        quadVao = null; lineVao = null; waterVao = null; shadow = null; refl = null; words.clear();
    }

    /* Words are drawn once into a small texture and reused. */
    const words = new Map(), EM = 72;
    let slate;
    function word(str, weight, mono) {
        const key = weight + (mono ? 'm' : 's') + str; let w = words.get(key);
        if (w) { words.delete(key); words.set(key, w); return w; }
        slate = slate || document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const font = weight + ' ' + EM + 'px ' + (mono ? MONO : FACE), pad = 16;
        slate.font = font;
        const wide = Math.ceil(slate.measureText(str).width) + pad * 2, high = Math.ceil(EM * 1.3) + pad * 2, c = slate.canvas;
        c.width = wide; c.height = high;
        slate.fillStyle = '#000'; slate.fillRect(0, 0, wide, high);
        slate.font = font; slate.textBaseline = 'middle'; slate.lineJoin = 'round'; slate.lineWidth = 20; slate.strokeStyle = '#f00'; slate.fillStyle = '#0f0';
        slate.strokeText(str, pad, high / 2); slate.globalCompositeOperation = 'lighter'; slate.fillText(str, pad, high / 2); slate.globalCompositeOperation = 'source-over';
        const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
        const smoother = gl.getExtension('EXT_texture_filter_anisotropic'); if (smoother) gl.texParameterf(gl.TEXTURE_2D, smoother.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        words.set(key, w = { tex, wide: wide / EM, high: high / EM, pad: pad / EM });
        if (words.size > 180) { const old = words.keys().next().value; gl.deleteTexture(words.get(old).tex); words.delete(old); }
        return w;
    }
    // Letters measured before the page font arrived are drawn again.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (gl && !lost) words.forEach((w) => gl.deleteTexture(w.tex)); words.clear(); Engrave.refresh(); });

    function depthTarget(size) {
        if (shadow && shadow.size >= size) return shadow;
        if (shadow) { gl.deleteTexture(shadow.tex); gl.deleteFramebuffer(shadow.fb); }
        const tex = gl.createTexture(), fb = gl.createFramebuffer();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
        for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
        gl.drawBuffers([gl.NONE]);
        return (shadow = { tex, fb, size });
    }
    function reflTarget(w, h) {
        if (refl && refl.w === w && refl.h === h) return refl;
        if (refl) { gl.deleteTexture(refl.tex); gl.deleteFramebuffer(refl.fb); gl.deleteRenderbuffer(refl.rb); }
        const tex = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
        for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
        return (refl = { tex, fb, rb, w, h });
    }

    /* ------------------------------------------------------------ geometry */

    class Geo {
        // tris: {pos, nor, uv, idx}. outline: 'edges' (creases and rims), 'hull' (smooth) or 'none'.
        constructor(d, outline, dynamic) { this.d = d; this.outline = outline || 'edges'; this.dynamic = !!dynamic; this.epoch = -1; this.version = 0; this.sent = -1; }
        ready() {
            if (this.epoch !== epoch) {
                this.epoch = epoch; this.sent = -1;
                const d = this.d, vao = this.vao = gl.createVertexArray();
                gl.bindVertexArray(vao);
                this.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
                gl.bufferData(gl.ARRAY_BUFFER, d.pos.length / 3 * 32, this.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
                [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); });
                this.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib);
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(d.idx), gl.STATIC_DRAW);
                this.count = d.idx.length;
                this.inst = gl.createBuffer(); this.instances(this.inst);
                if (this.outline === 'edges') {
                    const e = edges(d);
                    this.evao = gl.createVertexArray(); gl.bindVertexArray(this.evao);
                    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, e.data, gl.STATIC_DRAW);
                    [[0, 0], [1, 12], [2, 24], [9, 36], [10, 48]].forEach(([l, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 60, o); });
                    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, e.idx, gl.STATIC_DRAW);
                    this.ecount = e.idx.length;
                    this.instances(this.inst);
                }
                gl.bindVertexArray(null);
            }
            if (this.sent !== this.version) {
                this.sent = this.version;
                const d = this.d, n = d.pos.length / 3, a = this.buf || (this.buf = new Float32Array(n * 8));
                for (let i = 0; i < n; i++) {
                    a[i * 8] = d.pos[i * 3]; a[i * 8 + 1] = d.pos[i * 3 + 1]; a[i * 8 + 2] = d.pos[i * 3 + 2];
                    a[i * 8 + 3] = d.nor[i * 3]; a[i * 8 + 4] = d.nor[i * 3 + 1]; a[i * 8 + 5] = d.nor[i * 3 + 2];
                    a[i * 8 + 6] = d.uv[i * 2]; a[i * 8 + 7] = d.uv[i * 2 + 1];
                }
                gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a);
            }
        }
        instances(buf) {
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            for (let i = 0; i < 6; i++) {
                gl.enableVertexAttribArray(3 + i);
                gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, FLOATS * 4, i * 16);
                gl.vertexAttribDivisor(3 + i, 1);
            }
        }
    }

    function edges(d) {
        const near = (x) => Math.round(x * 1e4), key = (i) => near(d.pos[i * 3]) + ',' + near(d.pos[i * 3 + 1]) + ',' + near(d.pos[i * 3 + 2]);
        const ids = new Map(), weld = [];
        for (let i = 0; i < d.pos.length / 3; i++) { const k = key(i); if (!ids.has(k)) ids.set(k, i); weld.push(ids.get(k)); }
        const at = (i) => [d.pos[i * 3], d.pos[i * 3 + 1], d.pos[i * 3 + 2]];
        const map = new Map();
        for (let i = 0; i < d.idx.length; i += 3) {
            const t = [weld[d.idx[i]], weld[d.idx[i + 1]], weld[d.idx[i + 2]]];
            if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
            const n = V.norm(V.cross(V.sub(at(t[1]), at(t[0])), V.sub(at(t[2]), at(t[0]))));
            for (let j = 0; j < 3; j++) {
                const a = t[j], b = t[(j + 1) % 3], k = a < b ? a + '_' + b : b + '_' + a;
                const e = map.get(k); if (e) e.n1 = e.n1 || n; else map.set(k, { a, b, n0: n });
            }
        }
        const out = [], idx = [];
        map.forEach((e) => {
            const open = !e.n1, n1 = e.n1 || V.scale(e.n0, -1), c = V.dot(e.n0, n1);
            if (!open && c > .9999) return;
            const p = at(e.a), q = at(e.b), crease = open || c < .82 ? 1 : 0, base = out.length / 15;
            for (const [x, y] of [[0, -1], [1, -1], [0, 1], [1, 1]]) out.push(...p, ...q, ...e.n0, ...n1, x, y, crease);
            idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        });
        return { data: new Float32Array(out), idx: new Uint32Array(idx) };
    }

    const geo = {
        box() {
            const d = { pos: [], nor: [], uv: [], idx: [] };
            for (const [n, u, v] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
                [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) {
                const b = d.pos.length / 3;
                for (const [s, t] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) {
                    d.pos.push(n[0] * .5 + u[0] * s + v[0] * t, n[1] * .5 + u[1] * s + v[1] * t, n[2] * .5 + u[2] * s + v[2] * t);
                    d.nor.push(...n); d.uv.push(s, t);
                }
                d.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
            }
            return new Geo(d);
        },
        // profile: [[radius, y], ...] from bottom to top. smooth: false keeps each band's own normal.
        lathe(profile, seg, opts) {
            opts = opts || {}; seg = seg || 32;
            const arc = opts.arc || TAU, d = { pos: [], nor: [], uv: [], idx: [] }, flat = opts.smooth === false;
            const row = (r, y, nr, ny, v) => { for (let i = 0; i <= seg; i++) { const a = i / seg * arc; d.pos.push(Math.sin(a) * r, y, Math.cos(a) * r); d.nor.push(Math.sin(a) * nr, ny, Math.cos(a) * nr); d.uv.push(i / seg * (opts.turns || 6), v); } };
            const nrm = (p, q) => { const x = q[1] - p[1], y = p[0] - q[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
            const stitch = (a, b) => { for (let i = 0; i < seg; i++) d.idx.push(a + i, a + i + 1, b + i + 1, a + i, b + i + 1, b + i); };
            let len = 0;
            if (flat) {
                for (let k = 0; k < profile.length - 1; k++) {
                    const p = profile[k], q = profile[k + 1], n = nrm(p, q), b = d.pos.length / 3, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
                    row(p[0], p[1], n[0], n[1], len); len += l; row(q[0], q[1], n[0], n[1], len); stitch(b, b + seg + 1);
                }
            } else {
                profile.forEach((p, k) => {
                    const a = nrm(profile[Math.max(0, k - 1)], profile[Math.max(1, k)]), c = nrm(profile[Math.min(k, profile.length - 2)], profile[Math.min(k + 1, profile.length - 1)]);
                    const n = [a[0] + c[0], a[1] + c[1]], l = Math.hypot(n[0], n[1]) || 1;
                    if (k) len += Math.hypot(p[0] - profile[k - 1][0], p[1] - profile[k - 1][1]);
                    row(p[0], p[1], n[0] / l, n[1] / l, len);
                    if (k) stitch((k - 1) * (seg + 1), k * (seg + 1));
                });
            }
            return new Geo(d, opts.outline || (flat ? 'edges' : 'hull'));
        },
        cylinder(seg, top) { top = top == null ? 1 : top; return geo.lathe([[0, 0], [1, 0], [top, 1], [0, 1]], seg || 32, { smooth: false }); },
        sphere(seg) { seg = seg || 28; const p = []; for (let i = 0; i <= seg / 2; i++) { const a = -Math.PI / 2 + i / (seg / 2) * Math.PI; p.push([Math.cos(a) * 1, Math.sin(a)]); } return geo.lathe(p, seg); },
        // tube radius r on a ring of radius 1. arc lets you draw part of the ring.
        torus(r, seg, ring, arc) { return geo.tube((t) => { const a = t * (arc || TAU); return [Math.sin(a), 0, Math.cos(a)]; }, r, ring || 72, seg || 14, !arc || arc >= TAU - 1e-4); },
        // path(t) -> [x,y,z] for t in 0..1; radius is a number or a function of t.
        tube(path, radius, steps, seg, closed) {
            steps = steps || 60; seg = seg || 10;
            const d = { pos: [], nor: [], uv: [], idx: [] }, R = typeof radius === 'function' ? radius : () => radius;
            let up = [0, 1, 0], prev, len = 0;
            for (let i = 0; i <= steps; i++) {
                const t = i / steps, e = 1e-3, p = path(t), T = V.norm(V.sub(path(closed ? t + e : Math.min(1, t + e)), path(closed ? t - e : Math.max(0, t - e))));
                if (Math.abs(V.dot(up, T)) > .98) up = Math.abs(T[0]) < .8 ? [1, 0, 0] : [0, 0, 1];
                const B = V.norm(V.cross(T, up)), N = V.cross(B, T); up = N;
                if (prev) len += Math.hypot(...V.sub(p, prev)); prev = p;
                for (let j = 0; j <= seg; j++) {
                    const a = j / seg * TAU, n = V.add(V.scale(N, Math.cos(a)), V.scale(B, Math.sin(a))), q = V.add(p, V.scale(n, R(t)));
                    d.pos.push(...q); d.nor.push(...n); d.uv.push(j / seg * 2, len * 2);
                }
                if (i) for (let j = 0; j < seg; j++) { const a = (i - 1) * (seg + 1) + j, b = i * (seg + 1) + j; d.idx.push(a, a + 1, b + 1, a, b + 1, b); }
            }
            return new Geo(d, 'hull');
        },
        // points: counter-clockwise [[x,y],...] outline, extruded along z from -.5 to .5. Convex, or star-shaped about its centre.
        extrude(points, opts) {
            const d = { pos: [], nor: [], uv: [], idx: [] }, n = points.length;
            const c = (opts && opts.centre) || points.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]);
            for (const z of [.5, -.5]) {
                const b = d.pos.length / 3; d.pos.push(c[0], c[1], z); d.nor.push(0, 0, z * 2); d.uv.push(c[0], c[1]);
                points.forEach((p) => { d.pos.push(p[0], p[1], z); d.nor.push(0, 0, z * 2); d.uv.push(p[0], p[1]); });
                for (let i = 0; i < n; i++) z > 0 ? d.idx.push(b, b + 1 + i, b + 1 + (i + 1) % n) : d.idx.push(b, b + 1 + (i + 1) % n, b + 1 + i);
            }
            for (let i = 0; i < n; i++) {
                const p = points[i], q = points[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l, b = d.pos.length / 3;
                [[p, .5, 0], [p, -.5, 0], [q, -.5, l], [q, .5, l]].forEach(([v, z, u]) => { d.pos.push(v[0], v[1], z); d.nor.push(nx, ny, 0); d.uv.push(u, z); });
                d.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
            }
            return new Geo(d);
        },
        // A sheet you can reshape every frame: grid.set((u, v) => [x, y, z]) with u and v in 0..1.
        grid(nx, nz) {
            const n = (nx + 1) * (nz + 1), d = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), idx: [] };
            for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i; d.uv[k * 2] = i / nx * 4; d.uv[k * 2 + 1] = j / nz * 4; if (i < nx && j < nz) d.idx.push(k, k + nx + 1, k + nx + 2, k, k + nx + 2, k + 1); }
            const g = new Geo(d, 'none', true);
            g.set = (fn) => {
                const p = d.pos, N = d.nor, w = nx + 1;
                for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const q = fn(i / nx, j / nz), k = (j * w + i) * 3; p[k] = q[0]; p[k + 1] = q[1]; p[k + 2] = q[2]; }
                for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
                    const a = (j * w + Math.max(0, i - 1)) * 3, b = (j * w + Math.min(nx, i + 1)) * 3, c = (Math.max(0, j - 1) * w + i) * 3, e = (Math.min(nz, j + 1) * w + i) * 3, k = (j * w + i) * 3;
                    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[e] - p[c], vy = p[e + 1] - p[c + 1], vz = p[e + 2] - p[c + 2];
                    const x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux, l = Math.hypot(x, y, z) || 1;
                    N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l;
                }
                g.version++; return g;
            };
            return g;
        },
        // Join finished pieces into one mesh: [[geo, matrix], ...]
        merge(parts, outline) {
            const d = { pos: [], nor: [], uv: [], idx: [] };
            parts.forEach(([g, m]) => {
                const b = d.pos.length / 3, s = g.d, n = s.pos.length / 3;
                const sx = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], sy = m[4] * m[4] + m[5] * m[5] + m[6] * m[6], sz = m[8] * m[8] + m[9] * m[9] + m[10] * m[10];
                for (let i = 0; i < n; i++) {
                    const x = s.pos[i * 3], y = s.pos[i * 3 + 1], z = s.pos[i * 3 + 2], a = s.nor[i * 3] / sx, c = s.nor[i * 3 + 1] / sy, e = s.nor[i * 3 + 2] / sz;
                    d.pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
                    d.nor.push(...V.norm([m[0] * a + m[4] * c + m[8] * e, m[1] * a + m[5] * c + m[9] * e, m[2] * a + m[6] * c + m[10] * e]));
                    d.uv.push(s.uv[i * 2], s.uv[i * 2 + 1]);
                }
                for (const i of s.idx) d.idx.push(b + i);
            });
            return new Geo(d, outline);
        }
    };
    const shared = {};
    const prim = (name, make) => shared[name] || (shared[name] = make());

    /* ----------------------------------------------- the drawing interface */

    // Handed to every scene. Calls append to a list that is drawn when the scene returns.
    class Pen {
        constructor(stage) { this.stage = stage; this.m = M.id(); this.stack = []; this.batches = new Map(); this.lines = new Float32Array(12 * 512); this.nl = 0; this.words = []; this.hits = []; }
        begin(pal) { this.pal = pal; this.m = M.id(); this.stack.length = 0; this.batches.forEach((b) => { b.n = 0; }); this.nl = 0; this.words.length = 0; this.hits.length = 0; }
        push() { this.stack.push(this.m.slice()); return this; }
        pop() { this.m = this.stack.pop(); return this; }
        at(x, y, z, fn) { this.push().move(x, y, z); fn(this); return this.pop(); }
        move(x, y, z) { const m = this.m; for (let r = 0; r < 4; r++) m[12 + r] += m[r] * x + m[4 + r] * (y || 0) + m[8 + r] * (z || 0); return this; }
        scale(x, y, z) { if (y === undefined) y = z = x; const m = this.m; for (let r = 0; r < 4; r++) { m[r] *= x; m[4 + r] *= y; m[8 + r] *= z; } return this; }
        turn(a, b, ang) { const m = this.m, c = Math.cos(ang), s = Math.sin(ang); for (let r = 0; r < 4; r++) { const p = m[a + r], q = m[b + r]; m[a + r] = p * c + q * s; m[b + r] = q * c - p * s; } return this; }
        rx(a) { return this.turn(4, 8, a); }
        ry(a) { return this.turn(8, 0, a); }
        rz(a) { return this.turn(0, 4, a); }
        color(c) { const p = this.pal; return rgb(c === undefined || c === 'paper' ? p.paper : c === 'ink' ? p.ink : c === 'spot' ? p.spot : c === 'tint' ? p.tint : c === 'deep' ? p.deep : c); }
        // mat: {fill, tone, hatch, space, ghost, bare}. tone > 0 darkens. ghost draws lines and shadow only.
        // bare is for surfaces that carry words or linework: at night they stay almost free of hatching.
        mesh(g, mat) {
            mat = mat || {};
            let b = this.batches.get(g);
            if (!b) this.batches.set(g, b = { n: 0, a: new Float32Array(FLOATS * 8) });
            if ((b.n + 1) * FLOATS > b.a.length) { const a = new Float32Array(b.a.length * 2); a.set(b.a); b.a = a; }
            const o = b.n++ * FLOATS, a = b.a, c = this.color(mat.fill), plain = mat.fill === undefined || mat.fill === 'paper' || mat.fill === 'tint';
            a.set(this.m, o);
            a[o + 16] = c[0]; a[o + 17] = c[1]; a[o + 18] = c[2]; a[o + 19] = mat.ghost ? 0 : 1;
            a[o + 20] = mat.bare && this.pal.dark ? 1.1 : mat.tone || 0; a[o + 21] = mat.hatch || 0; a[o + 22] = mat.space || 1; a[o + 23] = plain ? 1 : 0;
            return this;
        }
        sized(g, x, y, z, mat, lift) { this.push(); if (lift) this.move(0, lift, 0); this.scale(x, y, z); this.mesh(g, mat); return this.pop(); }
        // Boxes and cylinders stand on the current origin unless mat.mid is set.
        box(w, h, d, mat) { return this.sized(prim('box', geo.box), w, h, d, mat, mat && mat.mid ? 0 : h / 2); }
        cyl(r, h, mat, r2) {
            const k = r2 === undefined || r2 === r ? 1 : Math.round(r2 / r * 50) / 50, seg = mat && mat.seg || 32;
            return this.sized(prim('cyl' + seg + '_' + k, () => geo.cylinder(seg, k)), r, h, r, mat, mat && mat.mid ? -h / 2 : 0);
        }
        ball(r, mat) { return this.sized(prim('ball', () => geo.sphere(32)), r, r, r, mat); }
        ring(R, r, mat) { const k = Math.round(r / R * 100) / 100; return this.sized(prim('ring' + k, () => geo.torus(k)), R, R, R, mat); }
        // A floor that shows only the shadows falling on it.
        ground(size, y) { this.push().move(0, y || 0, 0).scale(size, 1, size); this.mesh(prim('floor', () => { const g = geo.box(); return new Geo({ pos: [-.5, 0, .5, .5, 0, .5, .5, 0, -.5, -.5, 0, -.5], nor: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], uv: [-4, 4, 4, 4, 4, -4, -4, -4], idx: [0, 1, 2, 0, 2, 3] }, 'none'); }), { ghost: true, tone: -.42 }); return this.pop(); }
        point(p) { const m = this.m; return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }
        // Polyline through 3D points. opts: {width, color, alpha, closed, lift}
        line(pts, opts) {
            opts = opts || {};
            const c = this.color(opts.color || 'ink'), w = opts.width || 1.2, al = opts.alpha === undefined ? 1 : opts.alpha, lift = opts.lift === undefined ? .001 : opts.lift;
            let p = this.point(pts[0]); const first = p, n = pts.length + (opts.closed ? 1 : 0);
            if ((this.nl + n) * 12 > this.lines.length) { const a = new Float32Array(Math.max(this.lines.length * 2, (this.nl + n) * 24)); a.set(this.lines); this.lines = a; }
            for (let i = 1; i < n; i++) {
                const q = i < pts.length ? this.point(pts[i]) : first, o = this.nl++ * 12, a = this.lines;
                a[o] = p[0]; a[o + 1] = p[1]; a[o + 2] = p[2]; a[o + 3] = q[0]; a[o + 4] = q[1]; a[o + 5] = q[2];
                a[o + 6] = c[0]; a[o + 7] = c[1]; a[o + 8] = c[2]; a[o + 9] = al; a[o + 10] = w; a[o + 11] = lift; p = q;
            }
            return this;
        }
        // Text lying in the current XY plane. size is in world units. opts: {size, align, color, alpha, weight, mono, both}
        text(str, opts) { this.words.push({ str: String(str), m: this.m.slice(), o: opts || {} }); return this; }
        // Text that always faces the reader. size is in CSS pixels.
        label(str, opts) { this.words.push({ str: String(str), m: this.m.slice(), o: opts || {}, flat: true }); return this; }
        // Make the current origin clickable: radius in world units.
        hit(id, r) { this.hits.push({ id, p: this.point([0, 0, 0]), r: r || .4 }); return this; }
    }

    /* -------------------------------------------------------------- stages */

    const stages = new Set();
    let raf = 0, last = 0, paused = false, quadVao, lineVao, lineBuf, waterVao, quality = 1, level = 0, insist = false; const load = { n: 0, sum: 0, from: 0, long: 0, on: false };
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver((list) => {
        list.forEach((e) => { const s = e.target.engraveStage; if (s) { s.visible = e.isIntersecting; if (s.visible) { s.dirty = true; wake(); } } });
    }, { rootMargin: '0px' }) : null;
    const sizer = 'ResizeObserver' in window ? new ResizeObserver((list) => { list.forEach((e) => { const s = e.target.engraveStage; if (s) { s.dirty = true; s.fit = true; } }); wake(); }) : null;

    class Stage {
        /* opts: plate, palette() -> {paper, ink, spot, tint, deep, dark}, animate: 'always' | 'hover' | 'never', spacing, orbit */
        constructor(canvas, plate, opts) {
            this.canvas = canvas; this.plate = plate; this.opts = opts || {}; this.pen = new Pen(this);
            this.ctx = canvas.getContext('2d'); this.t = plate.still || 0; this.fit = true; this.dirty = true; this.visible = !observer;
            this.state = {}; this.ripples = []; this.rip = 0;
            const v = plate.view || {};
            this.cam = { yaw: v.yaw || 0, pitch: v.pitch === undefined ? .3 : v.pitch };
            this.input = { x: 0, y: 0, sx: 0, sy: 0, inside: false, down: false, yaw: 0, pitch: 0, vy: 0, vp: 0, over: null };
            canvas.engraveStage = this;
            if (plate.setup) { const s = plate.setup(Engrave, this); if (s) this.state = s; }
            this.bind(); stages.add(this);
            if (observer) observer.observe(canvas); if (sizer) sizer.observe(canvas); wake();
        }
        get moving() { return !motionQuery.matches && !paused && (this.opts.animate === 'always' || (this.opts.animate === 'hover' && (this.input.inside || this.focus))); }
        poke() { this.dirty = true; wake(); }
        // The visitor did something: play the response to its end, even when the drawings are paused.
        kick() { this.kicked = true; this.since = this.t; this.poke(); if (this.opts.onkick) this.opts.onkick(); }
        // With reduced motion the response is worked out without showing the steps.
        settle() {
            const p = this.plate, pal = this.opts.palette();
            for (let n = 0; n < 700; n++) { this.t += .05; this.pen.begin(pal); p.draw(this.pen, this.t, this.state, this, .05); if (n > 3 && (p.busy ? !p.busy(this) : n > 60)) break; }
            this.kicked = false;
        }
        destroy() { stages.delete(this); if (observer) observer.unobserve(this.canvas); if (sizer) sizer.unobserve(this.canvas); this.canvas.engraveStage = null; }
        bind() {
            const c = this.canvas, i = this.input, zone = this.opts.zone || c, o = this.opts.orbit === undefined ? 1 : this.opts.orbit;
            const where = (e) => { const r = c.getBoundingClientRect(); i.x = clamp((e.clientX - r.left) / r.width * 2 - 1, -1.2, 1.2); i.y = clamp((e.clientY - r.top) / r.height * 2 - 1, -1.2, 1.2); i.px = e.clientX - r.left; i.py = e.clientY - r.top; };
            let moved = 0, lx = 0, ly = 0;
            zone.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { i.inside = true; where(e); wake(); } });
            zone.addEventListener('pointerleave', () => { i.inside = false; if (!i.down) { i.x = i.y = 0; i.over = null; } this.poke(); });
            zone.addEventListener('pointermove', (e) => {
                where(e);
                if (i.down) {
                    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
                    if (o && !(this.plate.drag && this.plate.drag(this, dx, dy))) { i.yaw -= dx * .009 * o; i.vy = -dx * .009 * o; if (e.pointerType !== 'touch') { i.pitch = clamp(i.pitch + dy * .006 * o, -.35, .6); } }
                }
                const h = this.find(); if (h !== i.over) { i.over = h; c.style.cursor = h != null ? 'pointer' : (o ? 'grab' : ''); }
                this.poke();
            });
            if (this.opts.passive) return;
            c.addEventListener('pointerdown', (e) => { if (e.button) return; where(e); i.down = true; moved = 0; lx = e.clientX; ly = e.clientY; i.vy = 0; try { c.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ } if (this.plate.press) { this.plate.press(this); this.kick(); } });
            const up = (e) => { if (!i.down) return; i.down = false; if (e.type === 'pointerup' && moved < 8) { const h = this.find(); if (this.plate.pick && h != null) { this.plate.pick(h, this); if (this.opts.onpick) this.opts.onpick(h); this.kick(); } else if (this.plate.tap) { this.plate.tap(this); this.kick(); } } if (this.plate.release) { this.plate.release(this); this.kick(); } this.poke(); };
            c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
            c.style.touchAction = 'pan-y'; if (o) c.style.cursor = 'grab';
        }
        find() {
            const i = this.input; let best = null, bd = 1e9;
            if (i.px === undefined) return null;
            for (const h of this.pen.hits) { const s = this.project(h.p); if (!s) continue; const e = this.project([h.p[0], h.p[1] + h.r, h.p[2]]); const r = Math.max(14, Math.abs(e[1] - s[1])), d = Math.hypot(s[0] - i.px, s[1] - i.py); if (d < r && s[2] < bd) { bd = s[2]; best = h.id; } }
            return best;
        }
        // World point to CSS pixels, plus depth.
        project(p) {
            const m = this.vp; if (!m) return null;
            const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w <= 0) return null;
            return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * this.w, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * this.h, w];
        }
        // Canvas position (CSS pixels) to the point below it on the y = 0 plane.
        floor(px, py) {
            const c = this.cam, x = px / this.w * 2 - 1, y = 1 - py / this.h * 2, f = c.f;
            const d = V.add(V.add(V.scale(c.fwd, -1), V.scale(c.right, x * f * this.w / this.h)), V.scale(c.up, y * f));
            if (d[1] > -1e-3) return null; const t = -c.eye[1] / d[1]; return V.add(c.eye, V.scale(d, t));
        }
        ripple(x, z, power) { this.ripples[this.rip++ % 8] = [x, z, this.t, power || 1]; }
        frame(dt) {
            // A heavy scene that nobody is touching runs at half rate.
            this.idle = (this.idle || 0) + dt; this.owed = (this.owed || 0) + dt;
            if (this.dirty || this.kicked) this.idle = 0;
            if (this.moving && this.owed < .03 && (level > 1 || (this.plate.view || {}).heavy) && this.idle > .8) return true;
            dt = Math.min(.05, this.owed); this.owed = 0;
            const i = this.input, k = 1 - Math.exp(-dt * 5);
            const settle = Math.abs(i.x - i.sx) + Math.abs(i.y - i.sy) + Math.abs(i.vy) * 20;
            i.sx += (i.x - i.sx) * k; i.sy += (i.y - i.sy) * k;
            if (!i.down) { i.yaw += i.vy; i.vy *= Math.exp(-dt * 4); if (Math.abs(i.vy) < 1e-5) i.vy = 0; }
            if (this.kicked && motionQuery.matches) this.settle();
            const run = this.moving || this.kicked;
            if (!run && !this.dirty && settle <= .004) return false;
            if (run) this.t += dt;
            this.dirty = false; this.draw(run ? dt : 0);
            if (this.kicked && this.t - this.since > .15 && !(this.plate.busy && this.plate.busy(this))) this.kicked = false;
            return true;
        }
        draw(dt) {
            if (lost) return;
            const c = this.canvas, dpr = Math.max(Math.min(1, window.devicePixelRatio || 1), Math.min(window.devicePixelRatio || 1, this.opts.maxDpr || 2) * quality);
            if (this.fit) { this.w = c.clientWidth; this.h = c.clientHeight; this.fit = false; const W = Math.round(this.w * dpr), H = Math.round(this.h * dpr); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } }
            const W = c.width, H = c.height; if (!W || !H) return;
            const pen = this.pen, plate = this.plate, proof = this.opts.proof;
            let pal = this.opts.palette();
            // A proof is an unfinished print: shading, shadow and colour can each be held back.
            if (proof && proof.colour < 1) pal = Object.assign({}, pal, { spot: pal.spot.map((c, k) => mix(pal.paper[k], c, proof.colour)), deep: pal.deep.map((c, k) => mix(pal.ink[k], c, proof.colour)) });
            pen.begin(pal);
            plate.draw(pen, this.t, this.state, this, dt || 0);
            const v = plate.view || {}, i = this.input, cam = this.cam;
            const sway = v.sway === undefined ? .16 : v.sway;
            const yaw = cam.yaw + i.yaw + i.sx * sway, pitch = clamp(cam.pitch + i.pitch + i.sy * sway * .5, v.low === undefined ? -.1 : v.low, 1.45);
            const fov = v.fov || .5, aspect = W / H, want = v.aspect || 1.35, fit = v.fit ? v.fit(aspect, cam, this.h) : null;
            const at = fit ? fit.at : cam.at || v.at || [0, 0, 0];
            const dist = fit ? fit.dist : (cam.dist || v.dist || 10) * (aspect < want ? want / aspect : 1);
            cam.reach = dist / (v.dist || 10);
            const eye = [at[0] + Math.sin(yaw) * Math.cos(pitch) * dist, at[1] + Math.sin(pitch) * dist, at[2] + Math.cos(yaw) * Math.cos(pitch) * dist];
            const near = Math.max(.1, dist * .08), far = v.far || dist * 6;
            this.vp = M.mul(M.persp(fov, aspect, near, far), M.look(eye, at, [0, 1, 0]));
            cam.eye = eye; cam.fwd = V.norm(V.sub(eye, at)); cam.right = V.norm(V.cross([0, 1, 0], cam.fwd)); cam.up = V.cross(cam.fwd, cam.right); cam.f = Math.tan(fov / 2);
            this.greek(pen);
            render(this, W, H, dpr, pal, eye, at);
            const x = this.ctx; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
            x.drawImage(glc, 0, glc.height - H, W, H, 0, 0, W, H);
            this.write(x, dpr, pal);
            if (this.opts.onnote && plate.note) { const n = plate.note(this); if (n !== this.said) { this.said = n; this.opts.onnote(n || ''); } }
            if (this.opts.onframe) this.opts.onframe();
        }
        // Lettering too small to read becomes a thin rule, as on a printer's thumbnail.
        greek(pen) {
            pen.words = pen.words.filter((t) => {
                if (t.flat) return true;
                const o = t.o, m = t.m, e = o.size || .3, c = this.project([m[12], m[13], m[14]]); if (!c) return false;
                const far = (k) => { const q = this.project([m[12] + m[k] * e, m[13] + m[k + 1] * e, m[14] + m[k + 2] * e]); return q ? Math.hypot(q[0] - c[0], q[1] - c[1]) : 0; };
                const px = Math.max(far(0), far(4)); if (px >= 8) return true;
                const n = t.str.trim().length, al = o.alpha === undefined ? 1 : o.alpha;
                if (px > 2.5 && n > 2 && al > 0) { const w = n * e * .46, x = o.align === 'left' ? 0 : o.align === 'right' ? -w : -w / 2; pen.m = m; pen.line([[x, 0, 0], [x + w, 0, 0]], { width: Math.max(1, px * .26), color: o.color, alpha: al * .7 }); }
                return false;
            });
        }
        write(x, dpr, pal) {
            for (const t of this.pen.words) {
                if (!t.flat) continue;
                const o = t.o, m = t.m, p0 = this.project([m[12], m[13], m[14]]); if (!p0) continue;
                const col = this.pen.color(o.color || 'ink');
                x.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
                if (x.globalAlpha <= 0) continue;
                x.fillStyle = 'rgb(' + col.map((c) => Math.round(c * 255)).join(',') + ')';
                x.textAlign = o.align || 'center'; x.textBaseline = o.base || 'middle';
                const face = (o.weight || 600) + ' ' , fam = o.mono ? 'ui-monospace, "Cascadia Mono", Consolas, monospace' : '"Anek Latin", system-ui, sans-serif';
                {
                    const s = o.size || 14; x.setTransform(dpr, 0, 0, dpr, p0[0] * dpr, p0[1] * dpr); x.font = face + s + 'px ' + fam;
                    if (o.halo !== false) { x.lineJoin = 'round'; x.lineWidth = o.halo || 4; const h = this.pen.color(o.back || 'paper'); x.strokeStyle = 'rgb(' + h.map((c) => Math.round(c * 255)).join(',') + ')'; x.strokeText(t.str, 0, 0); }
                    x.fillText(t.str, 0, 0); continue;
                }
            }
            x.globalAlpha = 1;
        }
    }

    function render(stage, W, H, dpr, pal, eye, at) {
        if (glc.width < W || glc.height < H) { glc.width = Math.max(glc.width, W); glc.height = Math.max(glc.height, H); }
        const plate = stage.plate, view = plate.view || {}, pen = stage.pen, i = stage.input;
        const list = []; pen.batches.forEach((b, g) => { if (b.n) list.push([g, b]); });
        list.forEach(([g, b]) => { g.ready(); gl.bindBuffer(gl.ARRAY_BUFFER, g.inst); gl.bufferData(gl.ARRAY_BUFFER, b.a.subarray(0, b.n * FLOATS), gl.DYNAMIC_DRAW); });
        const sun = V.norm(stage.sun || V.add(view.sun || [-.55, .85, .6], [i.sx * .55, 0, 0])), R = view.radius || (view.dist || 10) * .5;
        const mid = view.centre || at, L = M.mul(M.ortho(R, .1, R * 6), M.look(V.add(mid, V.scale(sun, R * 3)), mid, Math.abs(sun[1]) > .98 ? [0, 0, 1] : [0, 1, 0]));

        // Shadows
        const sm = depthTarget(view.shadow || 1024);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sm.fb); gl.viewport(0, 0, sm.size, sm.size);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
        gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.2, 4);
        gl.useProgram(prog.depth.p); gl.uniformMatrix4fv(prog.depth.u.u_light, false, L);
        list.forEach(([g, b]) => { gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, 0, b.n); });
        gl.disable(gl.POLYGON_OFFSET_FILL);

        const proof = stage.opts.proof;
        let lamp = stage.lamp || (pal.dark ? view.night || [.2, .62, .92, 1.2] : view.lamp || [.42, .74, .92, 1]), far = view.fog || [0, 1, 0], fog = [far[0] * stage.cam.reach, far[1] * stage.cam.reach, far[2]];
        if (proof) lamp = [lamp[0], lamp[1], lamp[2] * proof.shadow, lamp[3]];
        const solid = (mirror, flat) => {
            const { p, u } = prog.solid; gl.useProgram(p);
            gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sm.tex); gl.uniform1i(u.u_shadow, 0);
            gl.uniformMatrix4fv(u.u_vp, false, stage.vp); gl.uniformMatrix4fv(u.u_light, false, L);
            gl.uniform1f(u.u_mirror, mirror); gl.uniform1f(u.u_flat, flat); gl.uniform1f(u.u_cut, proof ? proof.cut : 1); gl.uniform3fv(u.u_sun, sun); gl.uniform3fv(u.u_eye, eye);
            gl.uniform4fv(u.u_lamp, lamp); gl.uniform4f(u.u_fog, fog[0], fog[1], 0, fog[2]); gl.uniform1f(u.u_dark, pal.dark ? 1 : 0);
            gl.uniform3fv(u.u_ink, rgb(pal.ink)); gl.uniform3fv(u.u_paper, rgb(pal.paper)); gl.uniform3fv(u.u_deep, rgb(pal.deep || pal.ink));
            gl.uniform1f(u.u_space, (stage.opts.spacing || 4.4) * dpr);
            gl.uniform4f(u.u_edgefade, at[0], 0, at[2], view.floor || R * 1.5); gl.uniform2f(u.u_view, W, H);
            list.forEach(([g, b]) => { gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, 0, b.n); });
        };

        // What the water sees
        if (plate.water) {
            const rw = Math.max(2, W >> 1), rh = Math.max(2, H >> 1), rt = reflTarget(rw, rh);
            gl.bindFramebuffer(gl.FRAMEBUFFER, rt.fb); gl.viewport(0, 0, rw, rh); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            solid(-1, 1);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
        gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        solid(1, 0);

        const common = (u) => {
            gl.uniformMatrix4fv(u.u_vp, false, stage.vp); gl.uniform3fv(u.u_eye, eye); gl.uniform2f(u.u_res, W / 2, H / 2); gl.uniform1f(u.u_px, dpr * (view.line || 1));
            gl.uniform3fv(u.u_ink, rgb(pal.ink)); gl.uniform3fv(u.u_paper, rgb(pal.paper)); gl.uniform4f(u.u_fog, fog[0], fog[1], 0, fog[2]); gl.uniform1f(u.u_mirror, 1);
        };
        gl.useProgram(prog.hull.p); common(prog.hull.u); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
        list.forEach(([g, b]) => { if (g.outline === 'hull') { gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.count, gl.UNSIGNED_INT, 0, b.n); } });
        gl.disable(gl.CULL_FACE); gl.depthMask(false);
        gl.useProgram(prog.edge.p); common(prog.edge.u);
        list.forEach(([g, b]) => { if (g.outline === 'edges') { gl.bindVertexArray(g.evao); gl.drawElementsInstanced(gl.TRIANGLES, g.ecount, gl.UNSIGNED_INT, 0, b.n); } });
        gl.depthMask(true);

        if (plate.water) {
            const { p, u } = prog.water, w = plate.water;
            if (!waterVao) { waterVao = gl.createVertexArray(); gl.bindVertexArray(waterVao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
            gl.useProgram(p); gl.bindVertexArray(waterVao); gl.bindTexture(gl.TEXTURE_2D, refl.tex); gl.uniform1i(u.u_refl, 0);
            gl.uniformMatrix4fv(u.u_vp, false, stage.vp); gl.uniform4fv(u.u_rect, w.rect); gl.uniform2f(u.u_view, W, H); gl.uniform1f(u.u_time, stage.t);
            gl.uniform1f(u.u_space, (stage.opts.spacing || 4.4) * dpr); gl.uniform1f(u.u_dark, pal.dark ? 1 : 0); gl.uniform3fv(u.u_eye, eye);
            gl.uniform3fv(u.u_ink, rgb(pal.ink)); gl.uniform3fv(u.u_paper, rgb(pal.water || pal.paper)); gl.uniform4fv(u.u_glint, stage.glint || [0, 0, 1, 0]);
            const r = new Float32Array(32).fill(-99); stage.ripples.forEach((q, k) => r.set(q, k * 4)); gl.uniform4fv(u.u_rip, r);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        letter(stage, pen);

        if (pen.nl) {
            if (!lineVao) {
                lineVao = gl.createVertexArray(); gl.bindVertexArray(lineVao);
                gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
                lineBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
                [[1, 3, 0], [2, 3, 12], [3, 4, 24], [4, 2, 40]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 48, o); gl.vertexAttribDivisor(l, 1); });
            }
            gl.useProgram(prog.line.p); common(prog.line.u); gl.bindVertexArray(lineVao); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
            gl.bufferData(gl.ARRAY_BUFFER, pen.lines.subarray(0, pen.nl * 12), gl.DYNAMIC_DRAW); gl.depthMask(false);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pen.nl); gl.depthMask(true);
        }
        gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST);
    }

    function letter(stage, pen) {
        const list = pen.words.filter((w) => !w.flat && !(w.o.alpha <= 0) && w.str.trim()); if (!list.length) return;
        const { p, u } = prog.text;
        if (!quadVao) { quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
        gl.activeTexture(gl.TEXTURE0); gl.useProgram(p); gl.bindVertexArray(quadVao); gl.depthMask(false); gl.cullFace(gl.BACK);
        gl.uniformMatrix4fv(u.u_vp, false, stage.vp); gl.uniform1i(u.u_tex, 0);
        list.forEach(({ str, m, o }) => {
            const w = word(str, o.weight || 600, o.mono), s = o.size || .3, wide = w.wide * s, high = w.high * s, pad = w.pad * s;
            const x = o.align === 'left' ? -pad : o.align === 'right' ? pad - wide : -wide / 2;
            if (o.both) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
            gl.bindTexture(gl.TEXTURE_2D, w.tex); gl.uniformMatrix4fv(u.u_m, false, m); gl.uniform4f(u.u_box, x, -high / 2, x + wide, high / 2);
            gl.uniform3fv(u.u_ink, pen.color(o.color || 'ink')); gl.uniform3fv(u.u_halo, pen.color(o.back || (o.color === 'deep' ? 'spot' : o.color === 'paper' ? 'ink' : 'paper')));
            gl.uniform2f(u.u_amount, o.alpha === undefined ? 1 : o.alpha, o.halo === false ? 0 : 1);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
        gl.disable(gl.CULL_FACE); gl.depthMask(true);
    }

    function wake() { if (!raf && !document.hidden) raf = requestAnimationFrame(loop); }
    function loop(now) {
        raf = 0;
        const gap = now - last; if (gap < 12.5) return wake();
        const dt = Math.min(.05, gap / 1000 || .016), ran = load.on; last = now; load.on = false;
        let drawn = 0; stages.forEach((s) => { if (s.visible && !(s.opts.covered && s.opts.covered()) && s.frame(dt)) drawn++; });
        Engrave.drawn = drawn;
        if (!drawn) return;
        // Only frames that follow one another say anything about speed.
        if (ran) judge(gap, now);
        load.on = true; wake();
    }
    // If the machine cannot keep up: fewer pixels on dense screens, then half rate, then stand still.
    function judge(gap, now) {
        load.from = load.from || now; if (now - load.from < 2500) return;
        const stop = () => { paused = true; stages.forEach((s) => { s.kicked = false; }); document.dispatchEvent(new CustomEvent('drawingspaused')); };
        if (gap > 200) { if (++load.long > 2 && !insist) stop(); return; }
        load.long = 0; load.sum += gap; if (++load.n < 60 && load.sum < 2500) return;
        const mean = load.sum / load.n; load.n = load.sum = 0;
        if (mean < 25) return;
        if (quality * (window.devicePixelRatio || 1) > 1) { quality *= .75; stages.forEach((s) => { s.fit = s.dirty = true; }); }
        else if (level < 2) level = 2;
        else if (mean > 45 && !insist) stop();
    }
    document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });
    motionQuery.addEventListener('change', () => { stages.forEach((s) => s.poke()); });

    const plates = {};
    const Engrave = window.Engrave = {
        TAU, clamp, mix, smooth, V, M, geo, Geo, rgb, plates, stages,
        ease: (t) => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
        // Repeatable pseudo-random numbers, so a scene looks the same on every visit.
        random(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
        plate(name, def) { plates[name] = def; document.dispatchEvent(new CustomEvent('plate', { detail: name })); },
        stage(canvas, plate, opts) { return init() ? new Stage(canvas, plate, opts) : null; },
        supported() { return init(); },
        wake, drawn: 0,
        refresh() { stages.forEach((s) => { s.dirty = true; }); wake(); },
        get paused() { return paused; },
        set paused(v) { paused = !!v; insist = !paused; if (paused) stages.forEach((s) => { s.kicked = false; }); Engrave.refresh(); }
    };
})();
