import gsap from 'gsap';
import { posters } from './data.ts';
import { reduceMotion, finePointer, $ } from './util.ts';

/**
 * O ident do centro: nome e cartazes impressos em retícula de meio-tom,
 * vistos através de uma lente que acompanha o cursor. WebGL puro, um único triângulo.
 */
const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FRAGMENT = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 size;
uniform vec2 lens;
uniform float amount;
uniform float mixing;
uniform float cells;
uniform float time;
uniform sampler2D current;
uniform sampler2D upcoming;

float ink(sampler2D image, vec2 p) {
    vec2 uv = p * .5 + .5;
    if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
    return texture2D(image, uv).r;
}

void main() {
    vec2 p = (gl_FragCoord.xy / size) * 2. - 1.;
    float r = dot(p * vec2(1., 1.12), p * vec2(1., 1.12));
    // lente: o centro avança, as bordas se curvam
    vec2 q = p * (.82 + .42 * r) - lens * .16 * (1. - r);
    vec2 aspect = vec2(1., size.y / size.x);
    vec2 grid = q * aspect * cells;
    vec2 cell = floor(grid) + .5;
    vec2 at = cell / cells / aspect;
    // a troca de imagem varre a tela em ondas, célula a célula
    float noise = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    float sweep = smoothstep(0., .25, mixing * 1.25 - (at.x * .5 + .5) * .7 - noise * .3);
    float value = mix(ink(current, at), ink(upcoming, at), sweep);
    float edge = 1. - smoothstep(.86, 1.02, r);
    float base = .13 + .05 * sin(time * 1.4 + at.x * 5. + at.y * 3.);
    float radius = max(sqrt(value) * .74, base) * amount * edge;
    float d = length(fract(grid) - .5);
    float aa = fwidth(grid.x) * .75;
    float dot_ = (1. - smoothstep(radius - aa, radius + aa, d)) * step(.01, radius);
    vec3 color = mix(vec3(.957, .902, 0.) * .42, vec3(.957, .902, 0.), smoothstep(.05, .35, value));
    gl_FragColor = vec4(color * dot_, dot_);
}`;

const TEXTURE = { w: 1024, h: 640 };

const drawName = () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: TEXTURE.w, height: TEXTURE.h });
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#000'; c.fillRect(0, 0, TEXTURE.w, TEXTURE.h);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '900 extra-condensed 300px Archivo, Impact, sans-serif';
    // As duas linhas ocupam a mesma largura, como num cartaz
    [['ANTÔNIO', 0.49], ['HENRIQUE', 0.87]].forEach(([line, y]) => {
        const text = String(line);
        const stretch = (TEXTURE.w * 0.9) / c.measureText(text).width;
        c.save();
        c.translate(TEXTURE.w / 2, TEXTURE.h * Number(y));
        c.scale(stretch, 1);
        c.fillText(text, 0, 0);
        c.restore();
    });
    return canvas;
};

const drawPoster = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: TEXTURE.w, height: TEXTURE.h });
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#000'; c.fillRect(0, 0, TEXTURE.w, TEXTURE.h);
    c.filter = 'grayscale(1) contrast(1.35)';
    const scale = (TEXTURE.w * 0.96) / img.width;
    const h = img.height * scale;
    c.drawImage(img, TEXTURE.w * 0.02, (TEXTURE.h - h) * 0.3, img.width * scale, h);
    return canvas;
};

export const initIdent = async () => {
    const canvas = $<HTMLCanvasElement>('.ident__canvas');
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl || !gl.getExtension('OES_standard_derivatives')) return; // o h1 em texto continua visível

    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const uniforms = { size: u('size'), lens: u('lens'), amount: u('amount'), mixing: u('mixing'), cells: u('cells'), time: u('time') };

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const texture = (source: HTMLCanvasElement) => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        return t;
    };

    await document.fonts.load('900 extra-condensed 300px Archivo', 'ANTÔNIO').catch(() => {});
    const name = texture(drawName());
    const slides: (WebGLTexture | null)[] = [name];
    const state = { amount: 0, mixing: 0, from: 0, to: 0 };
    const lens = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(canvas.clientWidth * ratio);
        canvas.height = Math.round(canvas.clientHeight * ratio);
        gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    new ResizeObserver(() => { resize(); draw(gsap.ticker.time); }).observe(canvas);

    const draw = (time: number) => {
        gl.uniform2f(uniforms.size, canvas.width, canvas.height);
        gl.uniform2f(uniforms.lens, lens.x, lens.y);
        gl.uniform1f(uniforms.amount, state.amount);
        gl.uniform1f(uniforms.mixing, state.mixing);
        gl.uniform1f(uniforms.cells, canvas.clientWidth < 420 ? 44 : 78);
        gl.uniform1f(uniforms.time, time);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, slides[state.from]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, slides[state.to]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    gl.uniform1i(u('current'), 0);
    gl.uniform1i(u('upcoming'), 1);
    document.documentElement.classList.add('has-ident');
    canvas.dataset.ready = '';

    if (reduceMotion()) { state.amount = 1; draw(0); return; }

    window.addEventListener('pointermove', e => {
        lens.tx = (e.clientX / window.innerWidth) * 2 - 1;
        lens.ty = 1 - (e.clientY / window.innerHeight) * 2;
    }, { passive: true });

    const hidden = () => document.hidden || document.body.matches('.has-mural, .has-marcas, .is-reel-full');
    gsap.ticker.add(time => {
        if (hidden()) return;
        if (!finePointer()) { lens.tx = Math.sin(time * 0.6) * 0.7; lens.ty = Math.cos(time * 0.45) * 0.5; }
        lens.x += (lens.tx - lens.x) * 0.06;
        lens.y += (lens.ty - lens.y) * 0.06;
        draw(time);
    });
    gsap.to(state, { amount: 1, duration: 1.4, ease: 'expo.out' });

    // Nome, cartaz, nome, outro cartaz...
    const names = ['Elden Ring — Samurai I', 'Ramen', 'Dark Souls — Artorias', 'Ozzy', 'Skate'];
    const sources = names.flatMap(n => posters.filter(p => p.title === n)).map(p => p.thumb);
    for (const src of sources) {
        const slide = await drawPoster(src).catch(() => null);
        if (slide) { gl.activeTexture(gl.TEXTURE2); slides.push(texture(slide)); }
    }
    if (slides.length < 2) return;
    let turn = 1;
    const change = () => {
        state.to = state.from === 0 ? turn : 0;
        if (state.from === 0) turn = (turn % (slides.length - 1)) + 1;
        gsap.fromTo(state, { mixing: 0 }, {
            mixing: 1, duration: 1.1, ease: 'power2.inOut',
            onComplete: () => { state.from = state.to; state.mixing = 0; gsap.delayedCall(state.from === 0 ? 3.6 : 1.5, change); }
        });
    };
    gsap.delayedCall(2.6, change);
};
