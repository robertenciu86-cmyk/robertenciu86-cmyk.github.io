// Shared kit for Sammer's Shape Up: renderer, Sammer himself, toy figures, textures, sound, HUD.
import * as T from "./three.js";

export const $ = (id) => document.getElementById(id);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const ease = (t) => t * t * (3 - 2 * t);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- renderer ----------
const canvas = $("stage");
export const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.debug.checkShaderErrors = false; // asking for errors makes the page wait for every shader
renderer.toneMapping = T.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

const composer = new T.EffectComposer(renderer, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }));
// The scene is drawn into the second target. The first only ever holds the finished, tone-mapped picture, so it needs neither smoothing nor extra depth (1009 is UnsignedByteType).
composer.renderTarget1.samples = 0; composer.renderTarget1.texture.type = 1009;
const renderPass = new T.RenderPass(new T.Scene(), new T.PerspectiveCamera());
const bloom = new T.UnrealBloomPass(new T.Vector2(4, 4), 0.5, 0.65, 1.0);
const grade = new T.ShaderPass({
    uniforms: { tDiffuse: { value: null }, time: { value: 0 }, woozy: { value: 0 }, flash: { value: 0 }, vig: { value: 0.55 }, aspect: { value: .5 }, lens: { value: 9 }, warm: { value: 0 }, zoom: { value: 0 }, grey: { value: 0 }, danger: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `
        varying vec2 vUv; uniform sampler2D tDiffuse; uniform float time, woozy, flash, vig, aspect, lens, warm, zoom, grey, danger;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time) * 43758.5453); }
        float star(vec2 p, float r){ vec2 a = abs(p), q = abs(mat2(.7071,-.7071,.7071,.7071) * p); return min(max(a.x,a.y), max(q.x,q.y)) - r; }
        void main(){
            vec2 uv = vUv, c = uv - .5, p = c * vec2(aspect, 1.); float d = -1.;
            if (lens < 4.) { float a = time * .12; vec2 r = mat2(cos(a),-sin(a),sin(a),cos(a)) * p; d = star(r, lens); uv -= c * smoothstep(-.09, 0., d) * .16; p = r; }
            uv += woozy * .022 * vec2(sin(uv.y * 9. + time * 3.1), cos(uv.x * 8. + time * 2.6));
            float ca = .0012 + woozy * .009 + zoom * .01; vec2 o = c * dot(c, c) * ca * 6.;
            vec3 col = vec3(texture2D(tDiffuse, uv + o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - o).b);
            if (zoom > .004) { for (int i = 1; i < 12; i++) col += texture2D(tDiffuse, .5 + (uv - .5) * (1. - zoom * float(i) / 12.)).rgb; col /= 12.; }
            float l = dot(col, vec3(.3,.59,.11)); col = mix(col, vec3(l) * vec3(.86,.93,1.) * .82, grey);
            col = mix(col, pow(col, vec3(.92,1.,1.12)) * vec3(1.13,1.02,.86), warm);
            col *= 1. - vig * smoothstep(.25, .85, length(c * vec2(.8, 1.)));
            col = mix(col, vec3(.75,.02,.01) * (.35 + l), danger * smoothstep(.22, .62, length(c)));
            // Outside the glass the street is cold and grey. The frame is engraved gold.
            if (d > 0.) {
                col = vec3(l) * vec3(.62,.7,.84) * .72; vec2 g = fract(p * 15.) - .5; float line = 1. - smoothstep(.03, .07, min(abs(star(g, .24)), abs(star(g, .42))));
                float t = .62 + .5 * sin(p.x * 9. + p.y * 7. + time * 1.8); vec3 gold = vec3(1.,.72,.27) * t; float band = 1. - smoothstep(.058, .062, d);
                vec3 frame = mix(vec3(.2,.1,.02) + gold * .25, gold * 1.2, line); frame = mix(frame, vec3(1.,.86,.5) * (t + .45), clamp(1. - smoothstep(.006, .009, d) + smoothstep(.05, .053, d), 0., 1.));
                col = mix(col * (.55 + .45 * smoothstep(.06, .16, d)), frame, band);
            } else if (lens < 4.) col += vec3(1.,.8,.45) * (.16 * smoothstep(-.07, 0., d) + .07 * smoothstep(.05, 0., abs(p.x + p.y * .6 + .12)));
            col += (h(vUv * 900.) - .5) * .035;
            gl_FragColor = vec4(mix(col, vec3(1.), clamp(flash, 0., 1.)), 1.);
        }`
});
composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new T.OutputPass()); composer.addPass(grade);

// What to give up, in order, on a phone that cannot keep up. The cheap steps share one smoothing setting, because changing it makes some phones build every shader again. shadow: redraw shadows every so many frames.
const STEPS = [
    { ratio: 2, smooth: 4, bloom: 1, shadow: 1 }, { ratio: 1.6, smooth: 4, bloom: 1, shadow: 1 }, { ratio: 1.3, smooth: 4, bloom: .75, shadow: 1 },
    { ratio: 1, smooth: 2, bloom: .5, shadow: 2 }, { ratio: .8, smooth: 2, bloom: .5, shadow: 3 }, { ratio: .6, smooth: 2, bloom: 0, shadow: 4 }
];
// A first guess from the name of the graphics chip, so cheap phones do not have to stutter before they get help. iPhones all answer "Apple GPU" and start at the top.
let step = (() => {
    const g = renderer.getContext(), e = g.getExtension("WEBGL_debug_renderer_info"), gpu = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)), few = (navigator.deviceMemory || 8) <= 3;
    if (/SwiftShader|llvmpipe/i.test(gpu)) return 5;
    if (/Adreno[^0-9]*([345]\d\d|60\d|61[0-2])\b|Mali-(4\d\d|T\d+|G31|G51|G52)\b|PowerVR (Rogue|SGX)|VideoCore|V3D/i.test(gpu)) return 3;
    return few || /Adreno[^0-9]*61\d\b|Mali-(G57|G68|G7[126])\b|PowerVR B-/i.test(gpu) ? 2 : 0;
})();
// On the cheaper steps scenes are also built from simpler stuff
export const plain = () => step >= 3;
let ratio = 1, sized = "";
export const view = { w: innerWidth, h: innerHeight, camera: null };
function resize() {
    view.w = innerWidth; view.h = innerHeight; const q = STEPS[step];
    ratio = Math.min(devicePixelRatio || 1, q.ratio, Math.sqrt(3.2e6 / (view.w * view.h))); // tablets and laptops have far more pixels than a phone
    const key = [view.w, view.h, ratio, step].join(); if (key !== sized) {
        sized = key; const scene = composer.renderTarget2; if (scene.samples !== q.smooth) { scene.samples = q.smooth; scene.dispose(); }
        composer.setPixelRatio(ratio); composer.setSize(view.w, view.h); bloom.enabled = q.bloom > 0; if (q.bloom) bloom.setSize(view.w * ratio * q.bloom, view.h * ratio * q.bloom);
        renderer.setPixelRatio(ratio); renderer.setSize(view.w, view.h, false); stats.ratio = ratio; stats.step = step;
    }
    if (view.camera) { view.camera.aspect = view.w / view.h; fitCamera(view.camera); }
}
// Levels are framed for a tall phone. On wide screens keep the same height of view.
function fitCamera(cam) { cam.updateProjectionMatrix(); }
addEventListener("resize", resize);

let current = null, warming = Promise.resolve();
export const stats = { fps: 60, ratio, step, speed: 1 };
// Watches how long frames take and moves along the steps. ok: the longest a frame may take on average.
const pace = { times: [], sum: 0, skip: 0, ok: .0235, before: 0, from: 0, fell: false, ever: false, tries: 0 };
function judge(raw) {
    if (raw > 1) return; if (pace.skip > 0) { pace.skip--; return; }
    pace.times.push(raw); pace.sum += raw; if (pace.times.length < 36 && (pace.sum < .8 || pace.times.length < 4)) return;
    // one or two hitches are not the graphics being slow
    const t = pace.times.sort((a, b) => a - b).slice(0, Math.ceil(pace.times.length * .9)), avg = t.reduce((a, b) => a + b, 0) / t.length; pace.times = []; pace.sum = 0; stats.fps = Math.round(1 / avg);
    // A drop that made no difference means something else sets the pace: an iPhone in low power mode, say, runs everything at 30. Put the picture back and accept it.
    if (pace.before && avg > pace.ok && avg < .037 && avg > pace.before * .9) { step = pace.from; pace.ok = avg * 1.15; pace.before = 0; pace.skip = 3; resize(); return; }
    pace.before = 0; if (avg <= pace.ok || step === STEPS.length - 1) return;
    pace.before = avg; pace.from = step; pace.fell = pace.ever = true; step = Math.min(STEPS.length - 1, step + (avg > .08 ? 3 : avg > .042 ? 2 : 1)); pace.skip = 3; resize();
}
export const fx = { woozy: 0, flash: 0, shake: 0, lens: 9, warm: 0, zoom: 0, grey: 0, danger: 0 };
export function show(scene, camera, tick, opts = {}) {
    current = { scene, camera, tick, held: true }; view.camera = camera;
    renderPass.scene = scene; renderPass.camera = camera;
    bloom.strength = opts.bloom ?? 0.45; bloom.threshold = opts.threshold ?? 1.0;
    renderer.toneMappingExposure = opts.exposure ?? 1;
    grade.uniforms.vig.value = opts.vignette ?? 0.55;
    // If the last scene ran well after an earlier drop, try a little sharper again, but not for ever.
    if (pace.ever && !pace.fell && step > 0 && pace.tries < 2) { step--; pace.tries++; } pace.fell = false; drawn = -1; pace.times = []; pace.sum = 0; pace.before = 0; resize(); warming = warm(current);
}
// Gets a scene ready before anybody sees it: shaders compiled side by side, pictures sent to the graphics chip a few at a time, then one frame drawn. The card stays down until this is done.
export const settled = () => warming;
const frame = () => new Promise((r) => requestAnimationFrame(r));
async function warm(c) {
    try {
        let t0 = performance.now(); const breathe = async () => { if (performance.now() - t0 > 9) { await frame(); t0 = performance.now(); } };
        sharpen(); renderer.setRenderTarget(composer.renderTarget2); const shaders = renderer.compileAsync(c.scene, c.camera); renderer.setRenderTarget(null); await breathe();
        for (const t of pictures(c.scene)) if (t.image && t.image.width && t.image.complete !== false) { renderer.initTexture(t); await breathe(); }
        await Promise.race([shaders, new Promise((r) => setTimeout(r, 15000))]);
    } catch (e) { /* it will be drawn the slow way */ }
    c.held = false; pace.skip = 12; await frame(); await frame();
}
// Bloom, colour and the drawing surfaces are the same in every scene, so they are set up while the title is showing.
export function prime() { if (current) return; resize(); composer.render(0); }
// Stops drawing the old scene while the next one is loaded and built behind the card
export const rest = () => { if (current) current.held = true; };
// Every picture a scene uses
function pictures(scene) {
    const all = new Set(), add = (t) => { if (t && t.isTexture && !t.isRenderTargetTexture) all.add(t); }; add(scene.background);
    scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) { Object.values(m).forEach(add); if (m.uniforms) Object.values(m.uniforms).forEach((u) => add(u.value)); } }); return all;
}
const keepTex = (t) => { t.userData.keep = true; return t; };
// Painted once and used by several things, so throwing one of them away must not throw the painting away
export const common = (t) => { t.userData.common = true; return t; };
// Hands back graphics memory: shapes and pictures. all: the whole scene is going, so common pictures go too. They are simply sent again when next used.
export function strip(scene, all = true) {
    pictures(scene).forEach((t) => { if (!t.userData.keep && (all || !t.userData.common)) t.dispose(); }); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
}
export function dispose(scene) {
    strip(scene, false); scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { if (!m.userData.keep) m.dispose(); }); });
}

let last = performance.now(), clock = 0, drawn = 0; renderer.shadowMap.autoUpdate = false;
export const paused = () => document.hidden;
function loop(now) {
    requestAnimationFrame(loop);
    const raw = (now - last) / 1000; last = now;
    if (document.hidden) return;
    const dt = Math.min(raw, 0.05) * stats.speed; clock += dt;
    runTweens(Math.min(raw, .1) * stats.speed); if (!current || current.held) bobIcon(dt); // cards and waits keep real time even when frames are slow
    if (current && !current.held) {
        judge(raw); const { scene, camera, tick } = current; renderer.shadowMap.needsUpdate = ++drawn % STEPS[step].shadow === 0;
        if (tick) tick(dt, clock);
        bobIcon(dt);
        const s = calm ? 0 : fx.shake; fx.shake *= Math.exp(-6 * dt);
        const px = camera.position.x, py = camera.position.y;
        camera.position.x += (Math.random() - .5) * s; camera.position.y += (Math.random() - .5) * s;
        fx.flash *= Math.exp(-3.2 * dt); fx.woozy *= Math.exp(-.55 * dt);
        grade.uniforms.time.value = clock % 100; grade.uniforms.woozy.value = calm ? fx.woozy * .3 : fx.woozy; grade.uniforms.flash.value = fx.flash; grade.uniforms.aspect.value = view.w / view.h; for (const k of ["lens", "warm", "zoom", "grey", "danger"]) grade.uniforms[k].value = fx[k];
        if (renewed.has(scene.environment)) scene.environment = renewed.get(scene.environment);
        composer.render(dt);
        camera.position.x = px; camera.position.y = py;
    }
}
requestAnimationFrame(loop);

const tweens = new Set();
function runTweens(dt) { tweens.forEach((t) => { t.t += dt / t.d; t.f(t.e(clamp(t.t))); if (t.t >= 1) { tweens.delete(t); t.done(); } }); }
export const tween = (d, f, e = ease) => new Promise((done) => tweens.add({ d, f, e, t: 0, done }));
export const wait = (d) => tween(d, () => {});

// ---------- textures ----------
// Every photo is fetched once and shared by the scenes, the gauge and the speech bubbles. A failed or stuck download is tried again for as long as it takes.
const photos = {};
function photo(name, urgent = true) {
    if (photos[name]) return photos[name];
    const i = new Image(), p = photos[name] = { image: i, done: false }; if (!urgent) i.fetchPriority = "low"; i.decoding = "async"; let n = 0, timer = 0;
    p.ready = new Promise((ok) => {
        const go = () => { clearTimeout(timer); timer = setTimeout(again, 60000); i.src = `img/${name}${n ? "?" + n : ""}`; }, again = () => { clearTimeout(timer); n++; timer = setTimeout(go, Math.min(8000, 400 * 2 ** n)); };
        i.onload = () => { clearTimeout(timer); p.done = true; ok(i); }; i.onerror = again; addEventListener("online", () => { if (!p.done && n) go(); }); go();
    });
    return p;
}
const need = (names) => Promise.all(names.map((n) => photo(n).ready));
// Fetches what later scenes will want, two at a time and in order, without getting in the way of the present one.
const queue = []; let busy = 0;
export function later(names) { if (navigator.connection && navigator.connection.saveData) return; queue.push(...names); fetchNext(); }
function fetchNext() { while (busy < 2 && queue.length) { const n = queue.shift(); if (photos[n]) continue; busy++; photo(n, false).ready.then(() => { busy--; fetchNext(); }); } }
const cache = {};
export function tex(name, repeat) {
    const key = name + (repeat || "");
    if (!cache[key]) {
        const p = photo(name), t = cache[key] = common(new T.Texture(p.image)); p.ready.then(() => { t.needsUpdate = true; });
        t.colorSpace = T.SRGBColorSpace; t.anisotropy = maxAniso;
        if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    }
    return cache[key];
}
let lettering = null;
const fonts = () => lettering || (lettering = document.fonts ? Promise.race([Promise.all(["20px 'Hammersmith One'", "900 20px Montserrat"].map((f) => document.fonts.load(f))).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]) : Promise.resolve());
// Waits for the pictures a scene cannot start without. A bar appears on the card, but only if there is still something to wait for.
export async function loading(names = []) { const all = [...new Set(names)].map((n) => photo(n)); await bar(Promise.all([need(names), fonts()]), () => .85 * all.filter((p) => p.done).length / Math.max(1, all.length)); }
// Waits for the scene behind the card to be ready to draw
export const readied = () => bar(warming, () => 1);
async function bar(job, how) {
    const el = $("load"), word = $("loadword"), t0 = performance.now(), id = setInterval(() => {
        const s = (performance.now() - t0) / 1000; if (s < .3) return; el.hidden = $("card").hidden; el.firstElementChild.style.transform = `scaleX(${Math.max(.04, how())})`;
        word.textContent = navigator.onLine === false ? "No signal. This will carry on when you're back." : s > 7 && how() < .8 ? "Slow signal. Nearly there." : "";
    }, 120);
    await job; clearInterval(id); el.hidden = true; word.textContent = "";
}
// Phones wipe graphics memory while the browser is in the background, and with it anything painted there. This keeps a painting in ordinary memory, so it can be put back.
export const pen = (c) => c.getContext("2d", { willReadFrequently: true });
export function paint(w, h, draw, { srgb = true, repeat } = {}) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(pen(c), w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = maxAniso;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
}
// Small ones used everywhere, which stay on the graphics chip between scenes
export const shared = (...a) => keepTex(paint(...a));
export function speckle(g, w, h, n, colours, size = 2) {
    for (let i = 0; i < n; i++) { g.fillStyle = pick(colours); const s = rand(.5, size); g.fillRect(Math.random() * w, Math.random() * h, s, s); }
}
export const smokeTex = shared(128, 128, (g) => {
    for (let i = 0; i < 26; i++) {
        const x = 64 + rand(-26, 26), y = 64 + rand(-26, 26), r = rand(14, 34), s = g.createRadialGradient(x, y, 0, x, y, r);
        s.addColorStop(0, "rgba(255,255,255,.13)"); s.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = s; g.fillRect(0, 0, 128, 128);
    }
});
export const glowTex = shared(64, 64, (g) => {
    const s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    s.addColorStop(0, "rgba(255,255,255,1)"); s.addColorStop(.25, "rgba(255,255,255,.45)"); s.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = s; g.fillRect(0, 0, 64, 64);
});
const starTex = shared(128, 128, (g) => {
    g.translate(64, 64); for (const [len, wide] of [[62, 5], [26, 4]]) { for (let i = 0; i < 4; i++) { const l = g.createLinearGradient(0, 0, len, 0); l.addColorStop(0, "rgba(255,255,255,1)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.beginPath(); g.moveTo(0, -wide); g.lineTo(len, 0); g.lineTo(0, wide); g.fill(); g.rotate(Math.PI / 2); } g.rotate(Math.PI / 4); }
});
export function star() { return new T.Sprite(new T.SpriteMaterial({ map: starTex, color: "#fffaf0", blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); }
export function glow(colour, size, strength = 1) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: new T.Color(colour).multiplyScalar(strength), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.setScalar(size); return s;
}
const shadowTex = shared(64, 64, (g) => {
    const s = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    s.addColorStop(0, "rgba(0,0,0,.75)"); s.addColorStop(.5, "rgba(0,0,0,.35)"); s.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = s; g.fillRect(0, 0, 64, 64);
});
export function blob(size = 1.4) {
    const m = new T.Mesh(new T.PlaneGeometry(size, size * .7), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = .015; return m;
}

// Soft studio reflections: gives plastic, chrome and wet tarmac something to reflect.
let pmrem = new T.PMREMGenerator(renderer);
const envs = {}, recipes = {}, renewed = new Map();
// The reflections only exist in graphics memory, so after a wipe they are made again and scenes using the old ones are moved over.
canvas.addEventListener("webglcontextrestored", () => {
    pmrem = new T.PMREMGenerator(renderer); const old = { ...envs };
    for (const n in old) { delete envs[n]; const t = env(n, recipes[n]); renewed.forEach((v, k) => { if (v === old[n]) renewed.set(k, t); }); renewed.set(old[n], t); }
});
export function env(name, lights) {
    if (!envs[name]) {
        recipes[name] = lights;
        const s = new T.Scene();
        if (!lights) { envs[name] = pmrem.fromScene(new T.RoomEnvironment(), .03).texture; return envs[name]; }
        s.background = new T.Color(lights.base);
        lights.boxes.forEach(([x, y, z, w, h, d, c, k]) => {
            const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) }));
            m.position.set(x, y, z); s.add(m);
        });
        envs[name] = pmrem.fromScene(s, .02).texture;
    }
    return envs[name];
}

// ---------- the beard ----------
// Eleven aligned photos: 0 is razor sharp, 10 has its own postcode. Small ones (s) to start with, swapped for big ones (h) behind a card once those have arrived.
export const HEADS = Array.from({ length: 11 }, (_, i) => `s${i}.webp`);
export const headTex = HEADS.map((n) => { const t = keepTex(new T.Texture()); t.colorSpace = T.SRGBColorSpace; t.anisotropy = maxAniso; return t; });
export const headImg = HEADS.map(() => null);
const arrived = new Map();
function setHead(i, image) { headImg[i] = image; const t = headTex[i]; t.dispose(); t.image = image; t.needsUpdate = true; icon.drawn = -1; }
function sharpen() { arrived.forEach((image, i) => setHead(i, image)); arrived.clear(); }
// The heads for a scene, small, by number. They fill themselves in as they arrive.
export const heads = (from, to) => HEADS.slice(from, to + 1).map((n) => { const i = HEADS.indexOf(n); if (!headImg[i]) photo(n).ready.then((image) => { if (!headImg[i]) setHead(i, image); }); return n; });
// The big ones are only worth fetching for a sharp screen and a decent connection.
export function bigHeads() {
    const net = navigator.connection || {}; if (net.saveData || /2g|3g/.test(net.effectiveType || "") || plain() || innerHeight * Math.min(2, devicePixelRatio || 1) * .66 < 560) return;
    HEADS.forEach((_, i) => { const n = `h${i}.webp`; later([n]); }); const watch = setInterval(() => { let left = 0; HEADS.forEach((_, i) => { const p = photos[`h${i}.webp`]; if (!p || !p.done) left++; else if (!p.used) { p.used = true; arrived.set(i, p.image); } }); if (!left) clearInterval(watch); }, 500);
}
// low: how much of the gauge belongs to stages 0 to 7. On the road the beard only moves between 7 and 10, so that part gets most of the bar.
// wild: 0 to 1 while it takes over at the end of a lost round. risk: he can lose right now. pulse: a flash of red (above 0) or green (below 0) on the big head.
export const beard = { level: .3, stage: 7.8, shown: 7.8, mm: 0, low: .15, risk: false, pulse: 0, wild: 0 };
const along = (s) => s < 7 ? s / 7 * beard.low : beard.low + (s - 7) / 3 * (1 - beard.low);
const NAMES = ["razor sharp", "sharp", "crisp", "tidy", "nearly tidy", "fuzzy", "fuzzy", "patchy", "scruffy", "out of hand", "gone feral"];
export function setBeard(level) { beard.level = clamp(level); beard.stage = 7 + beard.level * 3; beard.low = .15; beard.wild = 0; }
// What just happened to the beard: a streak along the gauge from where it was, and a word under the dot.
const note = { t: 0, dir: 0, from: 0, key: "" }, WORDS = { up: "Hairier →", down: "← Tamer", edge: "The beard's winning" };
export function growBeard(by) {
    const was = along(beard.stage); setBeard(beard.level + by); if (Math.abs(by) < .02) return;
    const dir = Math.sign(by); beard.pulse = dir * (dir > 0 ? 1 : .7);
    if (Math.abs(along(beard.stage) - was) > .002) { if (note.t <= 0 || note.dir !== dir) note.from = was; note.dir = dir; note.t = 1.3; } // quick pickups add up to one streak
    if (dir > 0) [.1, .17, .24].forEach((at, i) => hiss(.05, { f: 2600 + i * 500, q: 4, v: .16, at })); // bristles
    kickIcon(by > 0 ? 9 : 4); const m = $("meter"), c = by > 0 ? "hit" : "calm"; m.classList.remove("hit", "calm"); void m.offsetWidth; m.classList.add(c);
}

const icon = { c: $("bob"), a: 0, v: 0, y: 0, vy: 0, drawn: -1, name: -1 };
export function kickIcon(k = 6) { icon.v += k * (Math.random() < .5 ? -1 : 1); icon.vy -= k * 6; }
function bobIcon(dt) {
    beard.shown += (beard.stage - beard.shown) * Math.min(1, dt * 5); beard.pulse *= Math.exp(-3.4 * dt); showNote(dt);
    icon.v += (-90 * icon.a - 3.2 * icon.v + Math.sin(clock * 5.2) * 5) * dt; icon.a += icon.v * dt;
    icon.vy += (-140 * icon.y - 5 * icon.vy) * dt; icon.y += icon.vy * dt;
    icon.c.style.transform = `translateY(${icon.y.toFixed(2)}px) rotate(${(icon.a * (calm ? .25 : 1)).toFixed(3)}rad)`;
    if (Math.abs(beard.shown - icon.drawn) > .015) {
        icon.drawn = beard.shown;
        const g = pen(icon.c), i = Math.floor(beard.shown), f = beard.shown - i, W = icon.c.width, H = icon.c.height;
        if (!headImg[i] || !headImg[Math.min(10, i + 1)]) { icon.drawn = -1; return; }
        g.clearRect(0, 0, W, H); g.globalAlpha = 1; g.drawImage(headImg[i], 0, 0, W, H);
        if (f > .01) { g.globalAlpha = f; g.drawImage(headImg[Math.min(10, i + 1)], 0, 0, W, H); }
        const n = Math.round(beard.shown), name = $("fuzzname"), k = clamp(along(beard.shown), .02, .98);
        if (n !== icon.name) { if (icon.name >= 0 && NAMES[n] !== NAMES[icon.name]) { name.className = ""; void name.offsetWidth; name.className = n > icon.name ? "worse" : "better"; } icon.name = n; name.textContent = NAMES[n]; }
        $("dot").style.left = `${k * 100}%`; $("note").style.left = `${clamp(k, .2, .8) * 100}%`;
        $("meter").classList.toggle("bad", beard.shown > 9.2); $("meter").classList.toggle("good", beard.shown < 1.5);
    }
}

function showNote(dt) {
    const f = $("fill"), edge = beard.risk && beard.level > .87; // from here one more crash ends it
    if (note.t > 0) { note.t -= dt; const a = clamp(note.from), b = clamp(along(beard.shown)); f.style.left = Math.min(a, b) * 100 + "%"; f.style.width = Math.abs(b - a) * 100 + "%"; f.style.opacity = clamp(note.t / .5); f.className = note.dir > 0 ? "up" : "down"; }
    const key = note.t > 0 ? (note.dir > 0 ? "up" : "down") : edge ? "edge" : "", el = $("note"); if (key === note.key) return;
    if (key === "edge") { tone(233, .16, { type: "triangle", v: .22 }); tone(220, .3, { type: "triangle", v: .22, at: .17 }); buzzPhone([30, 60, 30]); }
    note.key = key; el.className = key; if (key) el.textContent = WORDS[key]; $("meter").classList.toggle("edge", edge);
}

// Head as a lit photo: a fake sphere normal lets scene lights fall across the face.
const headVert = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }";
const headFrag = `
    varying vec2 vUv; uniform sampler2D tA, tB, tM; uniform float mixer, useMask, rimW; uniform vec3 amb, key, dir, rim, tint; uniform vec2 rimDir;
    void main(){
        vec4 a = texture2D(tA, vUv), b = texture2D(tB, vUv);
        float m = mix(mixer, texture2D(tM, vUv).r, useMask);
        float al = mix(a.a, b.a, m); if (al < .015) discard;
        vec3 c = mix(a.rgb * a.a, b.rgb * b.a, m) / al;
        vec2 p = (vUv - vec2(.47,.55)) / vec2(.5,.5); vec3 n = normalize(vec3(p, sqrt(max(.08, 1. - dot(p,p)))));
        float d = max(dot(n, normalize(dir)), 0.);
        vec2 q = vUv + rimDir * rimW; float edge = 1. - min(texture2D(tA, q).a, step(0., q.x) * step(q.x, 1.));
        vec2 q2 = vUv + rimDir * rimW * .45; edge = edge * .6 + (1. - texture2D(tA, q2).a) * .4;
        vec3 col = c * (amb + key * d) + rim * edge * (.12 + c);
        gl_FragColor = vec4(col + tint * (.1 + edge * .5 + c * .35), al);
    }`;
const HW = 720 / 892;
export function makeHead(height = 1.25) {
    const geo = new T.PlaneGeometry(HW, 1); geo.translate(.02, .45, 0); geo.scale(height, height, 1);
    const mat = new T.ShaderMaterial({
        vertexShader: headVert, fragmentShader: headFrag, transparent: true, depthWrite: false,
        uniforms: {
            tA: { value: headTex[8] }, tB: { value: headTex[9] }, tM: { value: smokeTex }, mixer: { value: 0 }, useMask: { value: 0 }, rimW: { value: .035 },
            amb: { value: new T.Color(.62, .62, .66) }, key: { value: new T.Color(.55, .52, .5) }, dir: { value: new T.Vector3(.4, .6, .8) },
            rim: { value: new T.Color(0, 0, 0) }, tint: { value: new T.Color(0, 0, 0) }, rimDir: { value: new T.Vector2(-.8, .5) }
        }
    });
    const mesh = new T.Mesh(geo, mat); mesh.renderOrder = 5; mesh.userData.tall = height * 1.02;
    const s = { a: 0, v: 0, x: 0, vx: 0, y: 0, vy: 0 };
    const h = {
        mesh, u: mat.uniforms, spring: s, auto: true, tilt: 0,
        kick(v, up = 0) { s.v += v; s.vy += up; },
        light(amb, key, dir, rim, rimDir) {
            h.u.amb.value.set(amb); h.u.key.value.set(key); if (dir) h.u.dir.value.set(...dir);
            if (rim) h.u.rim.value.set(rim).multiplyScalar(2.2); if (rimDir) h.u.rimDir.value.set(...rimDir); return h;
        },
        update(dt, camera, anchor) {
            s.v += (-70 * s.a - 3 * s.v) * dt; s.a += s.v * dt;
            s.vy += (-160 * s.y - 6 * s.vy) * dt; s.y += s.vy * dt;
            if (h.auto) { const i = Math.min(9, Math.floor(beard.shown)); h.u.tA.value = headTex[i]; h.u.tB.value = headTex[i + 1]; h.u.mixer.value = beard.shown - i; const p = beard.pulse; h.u.tint.value.setRGB(p > 0 ? p * .75 : -p * .1, p > 0 ? p * .08 : -p * .6, p > 0 ? p * .06 : -p * .28); }
            if (anchor) mesh.position.copy(anchor);
            mesh.position.y += s.y;
            mesh.quaternion.copy(camera.quaternion);
            mesh.rotateZ(clamp(s.a, -.6, .6) + h.tilt);
            const puff = h.auto ? 1 + Math.max(0, beard.pulse) * .07 + Math.min(0, beard.pulse) * .03 + beard.wild * .5 : 1; mesh.scale.set((1 - s.y * .5) * puff, (1 + s.y * .8) * puff, 1);
        }
    };
    return h;
}

// ---------- vinyl toy people ----------
// Toys are put together from dozens of little parts, and every part is a separate job for the phone. This joins up all the parts that never move against each other, with their colours painted on.
// Groups marked as a joint (arms, legs, heads) stay free to move, and a part marked loose is left alone.
export const joint = (g) => { g.userData.joint = true; return g; };
const kind = (o, m) => [m.type, m.roughness, m.metalness, m.clearcoat, m.clearcoatRoughness, m.envMapIntensity, m.map && m.map.id, m.bumpMap && m.bumpMap.id, m.bumpScale, m.emissiveMap && m.emissiveMap.id, m.emissive && m.emissive.getHex(), m.emissiveIntensity, m.side, m.transparent, m.opacity, m.alphaTest, m.depthWrite, m.blending, m.fog, m.toneMapped, m.vertexColors, o.renderOrder, o.castShadow, o.receiveShadow].join();
export function fuse(root) {
    const sets = new Map(), add = (o, own, at) => {
        const m = o.material, g = o.geometry;
        if (o.isMesh && !o.isInstancedMesh && !o.userData.loose && !o.children.length && !Array.isArray(m) && !m.isShaderMaterial && !m.userData.keep && !m.vertexColors && g.attributes.uv && g.attributes.normal && at.determinant() > 0) { const k = own.id + ":" + kind(o, m); if (!sets.has(k)) sets.set(k, []); sets.get(k).push([o, own, at]); }
        o.children.forEach((c) => { c.updateMatrix(); if (c.userData.joint) add(c, c, new T.Matrix4()); else add(c, own, at.clone().multiply(c.matrix)); });
    };
    add(root, root, new T.Matrix4());
    sets.forEach((list) => {
        if (list.length < 2) return; const first = list[0][0], same = list.every(([o]) => o.material.color.equals(first.material.color)), parts = list.map(([o, , at]) => [o.geometry.clone().applyMatrix4(at), o.material.color]);
        const n = parts.reduce((k, [g]) => k + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = same ? null : new Float32Array(n * 3), index = []; let v = 0;
        for (const [g, c] of parts) {
            const a = g.attributes, count = a.position.count; pos.set(a.position.array, v * 3); nor.set(a.normal.array, v * 3); uv.set(a.uv.array, v * 2); if (col) for (let i = v; i < v + count; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
            if (g.index) for (let i = 0; i < g.index.count; i++) index.push(g.index.array[i] + v); else for (let i = 0; i < count; i++) index.push(i + v); v += count;
        }
        const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.BufferAttribute(nor, 3)); geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); if (col) geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
        const mat = same ? first.material : first.material.clone(); if (!same) { mat.color.set("#fff"); mat.vertexColors = true; }
        const one = new T.Mesh(geo, mat); one.castShadow = first.castShadow; one.receiveShadow = first.receiveShadow; one.renderOrder = first.renderOrder; list.forEach(([o]) => o.parent.remove(o)); list[0][1].add(one);
    });
    return root;
}
export const vinyl = (color, o = {}) => {
    if (!plain()) return new T.MeshPhysicalMaterial({ color, roughness: .48, clearcoat: .5, clearcoatRoughness: .28, ...o });
    const { clearcoat, clearcoatRoughness, ...rest } = o; return new T.MeshStandardMaterial({ color, roughness: .42, ...rest }); // no lacquer: half the work per pixel
};
export const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
export const box = (w, h, d, r = .03, s = 3) => new T.RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

const fabric = shared(128, 128, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = 118 + ((x + y) % 4 ? 0 : 18) + rand(-14, 14); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); } }, { srgb: false, repeat: [7, 7] });

export function makeFigure({ top = "#c9b0dc", legs = "#1d2027", skin = "#c98f6c", shoes = "#f3f3f0", sole = "#ffffff", apron, collar = true } = {}) {
    const g = new T.Group(), parts = {};
    const cloth = vinyl(top, { clearcoat: .12, roughness: .72, bumpMap: fabric, bumpScale: .8 }), denim = vinyl(legs, { clearcoat: .1, roughness: .8, bumpMap: fabric, bumpScale: .8 }), flesh = vinyl(skin);
    const profile = [[0, 0], [.17, .005], [.215, .05], [.225, .16], [.235, .28], [.225, .37], [.17, .43], [.105, .455], [.09, .47], [0, .47]].map(([x, y]) => new T.Vector2(x, y));
    const torso = mesh(new T.LatheGeometry(profile, 40), cloth, 0, .36, 0); torso.scale.z = .78; g.add(torso); parts.cloth = cloth; parts.flesh = flesh;
    if (collar) { const c = mesh(new T.TorusGeometry(.105, .016, 10, 32), cloth, 0, .455 + .355, .005); c.rotation.x = Math.PI / 2 + .12; g.add(c); }
    g.add(mesh(new T.CylinderGeometry(.075, .085, .12, 20), flesh, 0, .85, 0));
    if (apron) {
        const a = mesh(new T.CylinderGeometry(.247, .275, .5, 32, 1, true, -1.15, 2.3), new T.MeshPhysicalMaterial({ color: apron, roughness: .55, clearcoat: .3, side: T.DoubleSide }), 0, .5, 0); a.scale.z = .84; g.add(a);
    }
    for (const side of [-1, 1]) {
        const arm = joint(new T.Group()); arm.position.set(side * .205, .755, 0);
        const sleeve = mesh(new T.CapsuleGeometry(.068, .12, 6, 16), cloth, 0, -.075, 0); arm.add(sleeve);
        const fore = joint(new T.Group()); fore.position.y = -.17; arm.add(fore);
        fore.add(mesh(new T.CapsuleGeometry(.044, .12, 6, 14), flesh, 0, -.05, 0));
        const hand = mesh(new T.SphereGeometry(.058, 18, 14), flesh, 0, -.15, 0); hand.scale.set(.8, 1.1, .95); fore.add(hand);
        fore.add(mesh(new T.CapsuleGeometry(.018, .035, 4, 8), flesh, -side * .035, -.135, .035));
        arm.rotation.z = side * .11; g.add(arm); parts[side < 0 ? "armL" : "armR"] = arm; parts[side < 0 ? "foreL" : "foreR"] = fore;
        const leg = joint(new T.Group()); leg.position.set(side * .105, .38, 0);
        leg.add(mesh(new T.CapsuleGeometry(.088, .2, 6, 18), denim, 0, -.14, 0));
        const shoe = new T.Group(); shoe.position.set(0, -.335, .035);
        shoe.add(mesh(box(.135, .032, .25, .016), vinyl(sole), 0, -.026, 0));
        const upper = mesh(new T.SphereGeometry(.07, 20, 14), vinyl(shoes), 0, .01, .005); upper.scale.set(.92, .72, 1.68); shoe.add(upper);
        leg.add(shoe); g.add(leg); parts[side < 0 ? "legL" : "legR"] = leg;
    }
    let phase = 0;
    return {
        group: g, parts,
        run(dt, speed) {
            phase += dt * speed; const s = Math.sin(phase), k = clamp(speed / 14, 0, 1);
            parts.legL.rotation.x = s * (.35 + .55 * k); parts.legR.rotation.x = -s * (.35 + .55 * k);
            parts.armL.rotation.x = -s * (.4 + .7 * k); parts.armR.rotation.x = s * (.4 + .7 * k);
            parts.foreL.rotation.x = parts.foreR.rotation.x = -.5 - .8 * k;
            g.position.y = Math.abs(Math.cos(phase)) * .05 * (.4 + k); return s;
        },
        stand() { for (const p of ["legL", "legR", "armL", "armR", "foreL", "foreR"]) parts[p].rotation.x *= .8; g.position.y *= .8; },
        sit() { parts.legL.rotation.x = parts.legR.rotation.x = -1.45; parts.armL.rotation.x = parts.armR.rotation.x = -.95; parts.foreL.rotation.x = parts.foreR.rotation.x = -.5; }
    };
}

// Sammer: toy body, real head.
export function makeSammer(scene, scale = .82, big = 1.28) {
    const fig = makeFigure(), root = new T.Group(); fuse(fig.group); root.scale.setScalar(scale);
    const lean = new T.Group(); root.add(lean); lean.add(fig.group);
    const shadow = blob(1.15); root.add(shadow);
    const head = makeHead(big * scale); scene.add(root, head.mesh);
    const anchor = new T.Vector3(), jelly = { x: 0, v: 0 }; let fat = 0, belly = null;
    return {
        root, lean, fig, head, shadow, jelly, get size() { return fat; },
        // 0 is Sammer. 1 is what happens when you change at the wrong station.
        fat(k) {
            if (!belly) {
                if (k <= 0) return; belly = new T.Group(); fig.group.add(belly);
                belly.add(mesh(new T.SphereGeometry(.5, 48, 32), fig.parts.flesh)); belly.add(mesh(new T.SphereGeometry(.512, 48, 28, 0, Math.PI * 2, 0, 1.92), fig.parts.cloth)); const hem = mesh(new T.TorusGeometry(.481, .016, 10, 60), fig.parts.cloth, 0, -.175, 0); hem.rotation.x = Math.PI / 2; belly.add(hem);
                belly.add(mesh(new T.SphereGeometry(.026, 14, 10), vinyl("#5b3323"), 0, -.25, .43, false));
            }
            fat = k; const { armL, armR, legL, legR } = fig.parts, b = Math.min(1, k * 4); belly.visible = k > .02; belly.position.set(0, lerp(.58, .68, k), .04 * k);
            for (const [d, arm, leg] of [[-1, armL, legL], [1, armR, legR]]) { arm.position.set(d * lerp(.205, .53, k), lerp(.755, .9, k), 0); arm.rotation.z = d * lerp(.11, 1.05, k); arm.scale.setScalar(1 + .6 * k); leg.position.x = d * lerp(.105, .23, k); leg.scale.set(1 + .7 * k, 1, 1 + .45 * k); }
            shadow.scale.setScalar(1 + k * .9); belly.userData.s = lerp(.4, 1.2, k) * b;
        },
        update(dt, camera) {
            jelly.v += (-150 * jelly.x - 5.5 * jelly.v) * dt; jelly.x += jelly.v * dt;
            if (belly && belly.visible) { const q = belly.userData.s || .01, j = clamp(jelly.x, -.3, .3); belly.scale.set(q * (1 + j * .6), q * (1 - j), q * (1 + j * .6)); }
            root.updateMatrixWorld(true);
            anchor.set(.005, lerp(.845, 1.13, fat), lerp(.17, .5, fat)); fig.group.localToWorld(anchor);
            head.update(dt, camera, anchor);
        }
    };
}

export function makeBarber() {
    const f = makeFigure({ top: "#17181c", legs: "#23252c", skin: "#b9805c", shoes: "#111", sole: "#333", apron: "#7c1420" }); f.pupils = []; f.brows = [];
    const skin = vinyl("#c08a64"), ink = vinyl("#100d0d", { roughness: .35 }), h = new T.Group(); h.position.set(0, 1.12, .01);
    const skull = mesh(new T.SphereGeometry(.25, 40, 32), skin); skull.scale.set(.93, 1.1, .95); h.add(skull);
    const hair = mesh(new T.SphereGeometry(.262, 40, 24, 0, Math.PI * 2, 0, 1.25), ink, 0, .035, -.028); hair.scale.set(.95, 1.12, .95); hair.rotation.x = -.32; h.add(hair);
    const quiff = mesh(new T.CapsuleGeometry(.075, .2, 8, 20), ink, .02, .285, .09); quiff.rotation.z = 1.45; quiff.scale.set(1, 1, 1.35); h.add(quiff);
    const jaw = mesh(new T.SphereGeometry(.256, 40, 24, 0, Math.PI * 2, 1.98, 1.2), ink, 0, .012, .012); jaw.scale.set(.93, 1.12, .97); h.add(jaw);
    for (const s of [-1, 1]) {
        h.add(mesh(new T.SphereGeometry(.052, 16, 12), skin, s * .236, 0, 0));
        const tache = mesh(new T.CapsuleGeometry(.024, .085, 6, 12), ink, s * .052, -.082, .238); tache.rotation.z = s * 1.2; h.add(tache);
        h.add(mesh(new T.SphereGeometry(.036, 18, 14), vinyl("#fff", { roughness: .15 }), s * .087, .045, .208));
        const pupil = mesh(new T.SphereGeometry(.019, 14, 10), vinyl("#1b0f08", { roughness: .08 }), s * .085, .045, .238); h.add(pupil); f.pupils.push(pupil);
        const brow = mesh(new T.CapsuleGeometry(.015, .068, 4, 10), ink, s * .09, .105, .226); brow.rotation.z = Math.PI / 2 - s * .18; h.add(brow); f.brows.push(brow);
    }
    const nose = mesh(new T.SphereGeometry(.04, 18, 14), skin, 0, -.018, .258); nose.scale.set(.85, 1.25, 1.15); h.add(nose);
    const smile = mesh(new T.TorusGeometry(.05, .013, 8, 20, Math.PI), vinyl("#fff", { roughness: .2 }), 0, -.112, .226); smile.rotation.z = Math.PI; h.add(smile); f.smile = smile;
    // For when he has something to hide. look: where his eyes slide, -1 to 1. open: how wide they are. null puts his normal face back.
    const lids = f.pupils.map((q, i) => { const l = mesh(new T.SphereGeometry(.0392, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), skin, (i ? 1 : -1) * .087, .045, .208, false); l.visible = false; h.add(l); return l; }), lips = mesh(new T.CapsuleGeometry(.0095, .07, 6, 12), vinyl("#d98f78", { roughness: .5 }), .02, -.127, .241, false); lips.visible = false; h.add(lips);
    const usual = [...f.pupils, ...f.brows].map((m) => [m, m.position.clone(), m.rotation.clone(), m.scale.clone()]);
    f.sly = (look, open = .5) => {
        const on = look !== null; smile.visible = !on; lips.visible = on; lids.forEach((l) => { l.visible = on; }); if (!on) { usual.forEach(([m, p, r, k]) => { m.position.copy(p); m.rotation.copy(r); m.scale.copy(k); }); return; }
        f.pupils.forEach((q, i) => { const x = look * .0165, y = -.005; q.position.set((i ? 1 : -1) * .087 + x, .045 + y, .208 + Math.sqrt(.036 ** 2 - x * x - y * y) - .001); q.scale.set(1.02, 1.02, .22); q.rotation.y = x * 24; });
        lids.forEach((l, i) => { l.rotation.x = lerp(.95, .1, clamp(open + (i ? .22 : 0))); l.rotation.z = (i ? .06 : -.12); });
        f.brows[0].position.y = .088; f.brows[0].rotation.z = Math.PI / 2 - .2; f.brows[1].position.y = .128; f.brows[1].rotation.z = Math.PI / 2 - .32; lips.position.x = .02 + look * .006; lips.rotation.z = Math.PI / 2 + .2;
    };
    const chain = mesh(new T.TorusGeometry(.105, .011, 8, 40), new T.MeshStandardMaterial({ color: "#ffc94a", metalness: 1, roughness: .18 }), 0, .8, .02); chain.rotation.x = 1.25; f.group.add(chain);
    f.group.add(h); f.head = joint(h); [...f.pupils, ...f.brows, ...lids, smile, lips].forEach((m) => { m.userData.loose = true; }); fuse(f.group); return f;
}

// A shaped beard, painted in degrees round the face so the cheek line and moustache come out crisp.
let sharpMat = null;
function sharpBeard() {
    if (!sharpMat) {
        const map = paint(1024, 512, (g, w, h) => {
            const at = (a, b) => [(.25 + a / 360) * w, b / 180 * h], both = (f) => { f(1); f(-1); }; g.fillStyle = "#120d0b";
            both((d) => { g.beginPath(); g.moveTo(...at(0, 97)); g.lineTo(...at(d * 6, 95.5)); g.lineTo(...at(d * 25, 103)); g.quadraticCurveTo(...at(d * 58, 107), ...at(d * 66, 72)); g.lineTo(...at(d * 82, 70)); g.lineTo(...at(d * 92, 120)); g.lineTo(...at(d * 92, 180)); g.lineTo(...at(0, 180)); g.fill(); });
            g.globalCompositeOperation = "destination-out"; g.beginPath(); g.ellipse(...at(0, 108), 16 / 360 * w, 4.6 / 180 * h, 0, 0, 7); g.fill(); both((d) => { g.beginPath(); g.ellipse(...at(d * 13, 115), 8 / 360 * w, 4.5 / 180 * h, 0, 0, 7); g.fill(); });
        });
        sharpMat = new T.MeshStandardMaterial({ map, alphaTest: .5, roughness: .55 }); sharpMat.userData.keep = true;
    }
    const geo = new T.SphereGeometry(.2475, 40, 30), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = clamp((-p.getY(i) - .1) / .14); if (k > 0) { p.setY(i, p.getY(i) * (1 + k * .16)); p.setZ(i, p.getZ(i) + k * .02); } }
    const m = mesh(geo, sharpMat, 0, .008, .008, false); m.scale.set(.94, 1.12, .975); return m;
}
const checks = {};
const cloth = (kind) => checks[kind] || (checks[kind] = paint(64, 64, (g) => { g.fillStyle = "#f7f4ee"; g.fillRect(0, 0, 64, 64); if (kind === "plain") return; g.fillStyle = "#c4202c"; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) { g.fillRect(x * 16 + 2, y * 16 + 2, 12, 12); g.fillRect(x * 16 + 6, y * 16 - 2, 4, 20); } }, { repeat: [9, 5] }));
// wrap: "check" or "plain" for a ghutra with a black agal. robe: a thobe down to the ankles.
export function makePerson({ skin = "#d7a383", hair = "#2a1a12", style = "short", beard: chin = false, sharp = false, wrap = "", robe = "", chain = false, stern = false, clip = false, lanyard, ...body } = {}) {
    if (robe) { body.top = robe; body.legs = robe; } const f = makeFigure({ skin, ...body }), flesh = vinyl(skin), hm = vinyl(hair, { roughness: .4 }), h = new T.Group(); h.position.set(0, 1.1, .01); f.head = joint(h);
    const skull = mesh(new T.SphereGeometry(.24, 28, 22), flesh); skull.scale.set(.92, 1.1, .95); h.add(skull);
    if (style === "scarf") { const s = mesh(new T.SphereGeometry(.275, 32, 24, .95, Math.PI * 2 - 1.9), hm, 0, 0, -.015); s.rotation.y = Math.PI / 2; s.scale.set(1, 1.12, 1); h.add(s); h.add(mesh(new T.SphereGeometry(.27, 28, 12, 0, Math.PI * 2, 0, .95), hm, 0, .02, 0)); h.add(mesh(new T.CylinderGeometry(.13, .24, .2, 24), hm, 0, -.27, .01)); }
    else {
        const top = mesh(new T.SphereGeometry(.253, 28, 18, 0, Math.PI * 2, 0, 1.3), hm, 0, .03, -.022); top.rotation.x = -.32; top.scale.set(.95, 1.1, .97); h.add(top);
        if (style === "long") { const b = mesh(new T.CapsuleGeometry(.19, .26, 8, 20), hm, 0, -.1, -.1); b.scale.z = .62; h.add(b); }
        if (style === "bun") h.add(mesh(new T.SphereGeometry(.105, 18, 14), hm, 0, .31, -.08));
        if (style === "cap") { h.add(mesh(new T.CylinderGeometry(.17, .18, .02, 28), hm, 0, .13, .17)); }
        if (style === "quiff") { const q = mesh(new T.CapsuleGeometry(.065, .17, 8, 16), hm, 0, .26, .1); q.rotation.z = Math.PI / 2; h.add(q); }
    }
    if (sharp) h.add(sharpBeard());
    if (wrap) {
        const wm = new T.MeshStandardMaterial({ map: cloth(wrap), roughness: .85, side: T.DoubleSide }), black = vinyl("#0d0c0d", { roughness: .6 }), hood = mesh(new T.SphereGeometry(.272, 32, 20, .95, Math.PI * 2 - 1.9, 0, 1.75), wm, 0, .012, -.02, false); hood.rotation.y = Math.PI / 2; hood.scale.set(1, 1.12, 1); h.add(hood);
        const crown = mesh(new T.SphereGeometry(.27, 30, 12, 0, Math.PI * 2, 0, .98), wm, 0, .024, -.006, false); crown.scale.y = 1.1; h.add(crown); const fall = mesh(new T.CylinderGeometry(.262, .33, .4, 30, 1, true, .78, Math.PI * 2 - 1.56), wm, 0, -.2, -.03, false); fall.scale.z = .86; h.add(fall);
        for (const y of [.15, .183]) { const a = mesh(new T.TorusGeometry(.25 - (y - .15) * .55, .017, 10, 36), black, 0, y, -.008, false); a.rotation.x = Math.PI / 2 - .06; h.add(a); }
    }
    if (robe) { const r = mesh(new T.LatheGeometry([[.2, .42], [.235, .34], [.26, .12], [.29, -.18], [.31, -.3]].map(([x, y]) => new T.Vector2(x, y)).reverse(), 32), f.parts.cloth, 0, .36, 0); r.scale.z = .82; f.group.add(r); f.parts.cloth.side = T.DoubleSide; }
    if (chain) { const c = mesh(new T.TorusGeometry(.115, .011, 8, 40), new T.MeshStandardMaterial({ color: "#ffc94a", metalness: 1, roughness: .18 }), 0, .8, .03); c.rotation.x = 1.2; f.group.add(c); }
    if (chin) { const b = mesh(new T.SphereGeometry(.246, 28, 18, 0, Math.PI * 2, 1.95, 1.2), hm, 0, .01, .012); b.scale.set(.93, 1.12, .97); h.add(b); }
    for (const s of [-1, 1]) { h.add(mesh(new T.SphereGeometry(.024, 12, 10), vinyl("#15100c", { roughness: .1 }), s * .082, .03, .216)); if (style !== "scarf") h.add(mesh(new T.SphereGeometry(.046, 14, 10), flesh, s * .222, 0, 0)); const b = mesh(new T.CapsuleGeometry(sharp ? .013 : .01, .05, 4, 8), hm, s * .083, stern ? .076 : .088, .214); b.rotation.z = Math.PI / 2 + s * (stern ? .3 : -.12); h.add(b); }
    h.add(mesh(new T.SphereGeometry(.03, 14, 10), flesh, 0, -.02, .236)); const grin = mesh(new T.SphereGeometry(.062, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), vinyl("#fff", { roughness: .15 }), 0, -.072, .19); grin.scale.z = .5; f.grin = grin; if (stern) { const m = mesh(new T.CapsuleGeometry(.009, .05, 4, 8), vinyl("#7d3f35"), 0, -.082, .234); m.rotation.z = Math.PI / 2; h.add(m); } else h.add(grin);
    f.group.add(h);
    if (lanyard) { const l = mesh(new T.TorusGeometry(.13, .012, 8, 30), vinyl(lanyard), 0, .72, .12); l.scale.y = 1.35; l.rotation.x = -.22; f.group.add(l); f.group.add(mesh(box(.1, .13, .012, .008), vinyl("#fff"), 0, .55, .235)); }
    if (clip) {
        const board = mesh(box(.3, .4, .02, .01), new T.MeshStandardMaterial({ map: paint(96, 128, (g) => { g.fillStyle = "#e23b33"; g.fillRect(0, 0, 96, 128); g.fillStyle = "#fff"; g.font = '900 19px Montserrat, sans-serif'; ["RENT", "A FLAT", "TODAY"].forEach((t, i) => g.fillText(t, 8, 30 + i * 21)); g.fillRect(8, 100, 50, 4); }) }), 0, .6, .36); board.rotation.x = -.2; f.group.add(board);
        f.parts.armL.rotation.x = f.parts.armR.rotation.x = -.9; f.parts.foreL.rotation.x = f.parts.foreR.rotation.x = -.5;
    }
    fuse(f.group); return f;
}
export const makeAgent = () => makePerson({ top: "#d9352f", legs: "#1c2030", shoes: "#3a2417", sole: "#21150d", hair: pick(["#6a4425", "#1d1512", "#b98a4a"]), skin: pick(["#e0ae8d", "#8d5a3b", "#c98f6c"]), style: pick(["quiff", "short", "bun"]), clip: true });
export const makeMum = () => makePerson({ top: "#f08aa0", legs: "#f08aa0", shoes: "#fff", sole: "#f6c9d3", hair: "#1c1312", skin: "#c08a64", style: "bun" });
const LOOKS = [
    { top: "#1f6f5c", hair: "#17110f", skin: "#b9805c", beard: true }, { top: "#f0b429", hair: "#5b2a86", skin: "#c98f6c", style: "scarf" }, { top: "#2d4fb3", hair: "#111", skin: "#6e4429", style: "cap" }, { top: "#e9e6df", legs: "#e9e6df", hair: "#1a1210", skin: "#a8714c", beard: true, style: "quiff" },
    { top: "#b3202c", hair: "#3b2113", skin: "#e0ae8d", style: "long" }, { top: "#15161a", hair: "#0f0d0d", skin: "#c08a64", style: "quiff", beard: true }, { top: "#7b3fa0", hair: "#0f0d0d", skin: "#8d5a3b", style: "bun" }, { top: "#5aa9e6", hair: "#c65b2a", skin: "#e7bd9f" }
];
export const makeLocal = (i) => { const f = makePerson(LOOKS[i % LOOKS.length]); f.group.traverse((o) => { o.castShadow = false; }); return f; };

// Edgware Road regulars. Every one of them has a better beard than Sammer.
const SHARP = [
    { robe: "#f3f0e8", wrap: "check", skin: "#b9805c" }, { top: "#15161a", hair: "#0f0d0d", skin: "#c08a64", style: "quiff", chain: true }, { robe: "#e8dcc3", wrap: "plain", skin: "#a8714c" },
    { top: "#1f6f5c", hair: "#120e0d", skin: "#c98f6c", style: "short", chain: true }, { robe: "#26324f", hair: "#0f0d0d", skin: "#b9805c", style: "quiff" }, { top: "#f3f0e8", legs: "#1d2027", hair: "#0f0d0d", skin: "#8d5a3b", style: "short", chain: true }
];
export const makeSharp = (i, o = {}) => { const f = makePerson({ sharp: true, shoes: "#2a1a10", sole: "#1a100a", ...SHARP[i % SHARP.length], ...o }); f.group.traverse((k) => { k.castShadow = false; }); return f; };
// Who the crowd turns out to be, seen through the lens
const GUESTS = [{ i: 0 }, null, { style: "scarf", hair: "#0c6b5a", robe: "#16171c", skin: "#c08a64" }, { i: 2 }, { i: 1 }, { agent: true }, { style: "scarf", hair: "#b3202c", robe: "#3a1650", skin: "#a8714c" }, { i: 4 }];
export function makeGuest(k) {
    const { i, agent, ...look } = GUESTS[k] || {}; if (!GUESTS[k]) return makeBarber(); if (i !== undefined) return makeSharp(i);
    const f = agent ? makePerson({ top: "#d9352f", legs: "#1c2030", wrap: "check", skin: "#e0ae8d", clip: true }) : makePerson(look); f.group.traverse((o) => { o.castShadow = false; }); return f;
}

// ---------- sound ----------
// Each scene plays into its own channel. Leaving the scene cuts that channel and stops every loop in it.
let bus = null; const loops = new Set();
export function cutSound(fade = .35) {
    if (window.speechSynthesis) speechSynthesis.cancel(); if (!ac) return;
    [...loops].forEach((l) => l.stop()); loops.clear(); const old = bus; bus = ac.createGain(); bus.connect(master);
    if (old) { old.gain.setTargetAtTime(0, ac.currentTime, fade / 4); setTimeout(() => old.disconnect(), fade * 1000 + 200); }
}
let ac = null, master = null, muted = false, noise = null;
export function audioStart() {
    if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination); bus = ac.createGain(); bus.connect(master);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== "running") ac.resume();
}
document.addEventListener("visibilitychange", () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
// Phones can leave sound paused after a call or a lock, and iPhones only let a touch bring it back.
addEventListener("pointerup", () => { if (ac && ac.state !== "running" && !document.hidden) ac.resume(); });
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .5; if (m && window.speechSynthesis) speechSynthesis.cancel(); }
export function tone(f, d = .2, { type = "sine", v = .25, to, at = 0, a = .005 } = {}) {
    if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g).connect(bus); o.start(t); o.stop(t + d + .05);
}
export function hiss(d = .3, { f = 1200, q = 1, v = .3, to, at = 0, type = "bandpass" } = {}) {
    if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + d + .05);
}
// A looped sound whose level and pitch can be steered: tube rumble, clippers, crickets.
export function drone(build) {
    if (!ac) return { set() {}, stop() {} };
    const g = ac.createGain(); g.gain.value = 0; g.connect(bus); const nodes = build(ac, g, noise) || [];
    const loop = {
        set(v, rate) { g.gain.setTargetAtTime(v, ac.currentTime, .06); if (rate) nodes.forEach((n) => { if (n.frequency && n.base) n.frequency.setTargetAtTime(n.base * rate, ac.currentTime, .08); }); },
        stop() { g.gain.setTargetAtTime(0, ac.currentTime, .12); setTimeout(() => { nodes.forEach((n) => { try { n.stop && n.stop(); } catch (e) { /* already stopped */ } }); g.disconnect(); }, 700); }
    };
    loops.add(loop); return loop;
}
export const rumble = () => drone((c, g, n) => {
    const s = c.createBufferSource(); s.buffer = n; s.loop = true; const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = f.base = 170; s.connect(f).connect(g); s.start();
    const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = o.base = 78; const og = c.createGain(); og.gain.value = .06; o.connect(og).connect(g); o.start(); return [s, o, f];
});
export const buzz = () => drone((c, g) => [118, 236.5, 355].map((f, i) => { const o = c.createOscillator(); o.type = i ? "square" : "sawtooth"; o.frequency.value = o.base = f; const og = c.createGain(); og.gain.value = [.5, .16, .07][i]; o.connect(og).connect(g); o.start(); return o; }));
// Oud-ish plucks over a darbuka, in Hijaz.
export function music(party = false) {
    if (!ac) return { stop() {} };
    const scale = [0, 1, 4, 5, 7, 8, 10, 12], base = 146.8, riff = [0, -1, 2, 1, 0, 2, 3, -1, 4, 3, 2, -1, 1, 2, 0, -1]; let i = 0, next = ac.currentTime + .1;
    const id = setInterval(() => {
        if (document.hidden) { next = ac.currentTime + .1; return; }
        while (next < ac.currentTime + .25) {
            const at = next - ac.currentTime, n = i % 16, r = riff[(n + (Math.floor(i / 32) % 2) * 5) % 16];
            if (r >= 0) { const f = base * 2 ** (scale[r] / 12); tone(f, .42, { type: "triangle", v: .16, at }); tone(f * 2.004, .22, { type: "sawtooth", v: .03, at }); }
            if ([0, 6, 8].includes(n)) tone(110, .2, { to: 62, v: .4, at }); if ([3, 4, 11, 12, 14].includes(n)) hiss(.07, { f: 3400, v: .16, at, q: 2 });
            if (party) { if (n % 8 === 4) { hiss(.12, { f: 1500, v: .5, at, q: 1.2 }); hiss(.1, { f: 1900, v: .35, at: at + .018, q: 1.2 }); } if (n % 4 === 0) tone(74, .24, { to: 38, v: .6, at }); if (r >= 0) tone(base * 4 * 2 ** (scale[r] / 12), .15, { type: "square", v: .045, at }); if (n % 2) hiss(.04, { f: 8000, v: .1, at, q: 1 }); }
            i++; next += .135;
        }
    }, 60);
    const loop = { stop() { clearInterval(id); } }; loops.add(loop); return loop;
}
// Zaghrouta: the trill that goes up when somebody has something to celebrate
export function trill(d = 1.3, at = 0) { for (let i = 0; i < d / .055; i++) tone(i % 2 ? 1180 : 1420, .06, { type: "triangle", v: .13 * Math.sin(Math.min(1, (i * .055 + .1) / d) * Math.PI) + .02, at: at + i * .055 }); }
// A light walking groove for Olympic Way: plucked bass, off-beat keys, brushes.
export function stroll() {
    if (!ac) return { stop() {} }; const roots = [98, 98, 130.8, 110], chord = [1, 1.26, 1.5]; let i = 0, next = ac.currentTime + .2;
    const id = setInterval(() => {
        if (document.hidden) { next = ac.currentTime + .1; return; }
        while (next < ac.currentTime + .25) {
            const at = next - ac.currentTime, n = i % 8, root = roots[Math.floor(i / 8) % 4];
            if (n === 0 || n === 3 || n === 4 || n === 6) tone(root * (n === 6 ? 1.5 : n === 3 ? 2 : 1), .2, { type: "triangle", v: .22, at });
            if (n === 2 || n === 6) chord.forEach((c) => tone(root * 4 * c, .11, { type: "triangle", v: .045, at }));
            hiss(.045, { f: 6500, v: n % 2 ? .05 : .09, at, q: 1 }); if (n === 4) hiss(.1, { f: 1700, v: .13, at, q: 1.2 }); if (n === 0) tone(95, .14, { to: 45, v: .3, at });
            i++; next += .16;
        }
    }, 60);
    const loop = { stop() { clearInterval(id); } }; loops.add(loop); return loop;
}
export function say(text, { pitch = 1, rate = 1 } = {}) {
    if (muted || !window.speechSynthesis) return;
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = "en-GB"; u.pitch = pitch; u.rate = rate; u.volume = .9; speechSynthesis.speak(u);
}
export const buzzPhone = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* not allowed yet */ } };

// ---------- words on screen ----------
// Every speaker has a face, a colour and a side: Sammer on the left, everyone else on the right.
const faces = { Mum: "img/face-mum.webp", Barber: "img/face-barber.webp", Khalid: "img/face-khalid.webp" }; let lineTimer = 0;
export function line(who, text, secs = 3.2) {
    const el = $("line"); clearTimeout(lineTimer); el.dataset.who = who; $("who").textContent = who; $("said").textContent = text;
    $("face").src = who === "Sammer" ? `img/${HEADS[Math.round(beard.stage)]}` : faces[who] || ""; $("face").hidden = who !== "Sammer" && !faces[who];
    el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
    if (secs) lineTimer = setTimeout(() => el.classList.remove("on"), secs * 1000);
}
// A small word that floats up from something in the scene. For feedback that should not stop play.
const spot = new T.Vector3(); let popped = { t: -9, y: 0 };
// Gold dust when he picks something up.
export function sparkle(scene, at, colour = "#ffd75e", n = 12) {
    const m = new T.SpriteMaterial({ map: glowTex, color: new T.Color(colour).multiplyScalar(1.8), blending: T.AdditiveBlending, depthWrite: false, transparent: true });
    const bits = Array.from({ length: calm ? 4 : n }, () => { const s = new T.Sprite(m), a = rand(0, 6.28), v = rand(.5, 1.3); s.position.copy(at); s.renderOrder = 9; s.userData = { x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + .5, r: rand(.07, .2) }; scene.add(s); return s; });
    tween(.55, (k) => bits.forEach((s) => { const u = s.userData, e = 1 - (1 - k) ** 2; s.position.x = u.x + u.vx * e; s.position.y = u.y + u.vy * e - k * k * .5; s.scale.setScalar(u.r * (1 - k * k) + .001); }), (k) => k).then(() => { bits.forEach((s) => scene.remove(s)); m.dispose(); });
}
export function pop(text, at, kind = "") {
    if (!view.camera) return; if (at.isObject3D) { at.getWorldPosition(spot); spot.y += at.userData.tall || .55; } else spot.copy(at); spot.project(view.camera); const b = document.createElement("span"); b.className = "pop " + kind; b.textContent = text;
    b.style.left = clamp((spot.x + 1) / 2, .16, .84) * 100 + "%"; let y = clamp((1 - spot.y) / 2, .2, .86); if (clock - popped.t < .7 && Math.abs(y - popped.y) < .05) y = popped.y + .05; popped = { t: clock, y }; b.style.top = y * 100 + "%"; $("pops").append(b); const half = b.offsetWidth / 2 + 10; b.style.left = clamp((spot.x + 1) / 2 * view.w, half, view.w - half) + "px"; setTimeout(() => b.remove(), 1500);
}
export const setFace = (name, url) => { faces[name] = url; };
export function hushLine() { clearTimeout(lineTimer); $("line").classList.remove("on"); dropHeld(); }
export function dropHeld() { const k = $("line").querySelector(".kept"); if (k) { k.classList.add("gone"); setTimeout(() => k.remove(), 250); } }
// Leaves what was just said on screen, moved up out of the way, while somebody else answers.
export function holdLine() {
    const el = $("line"), k = document.createElement("div"); k.className = "kept"; for (const id of ["face", "bubble"]) { const c = $(id).cloneNode(true); for (const n of [c, ...c.querySelectorAll("[id]")]) { n.classList.add(n.id); n.removeAttribute("id"); } k.append(c); } el.append(k);
}
const HAND = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.500a2 2 0 0 1 4 0V10l5 1.400a2.600 2.600 0 0 1 2 2.700L19.500 19a4 4 0 0 1-4 3.500h-3a5 5 0 0 1-4-2L4.400 15a1.700 1.700 0 0 1 2.600-2.200l2 1.700z" fill="#fff" stroke="#14183a" stroke-width="1.300" stroke-linejoin="round"/></svg>`;
// how: "tap", "swipe" or "rub" adds a hand making that move. A colour turns the words into a line badge.
export function hint(text, how = "") {
    const el = $("hint"), badge = how.startsWith("#"); el.textContent = ""; el.dataset.g = badge ? "" : how; el.classList.toggle("on", !!text); if (!text) return;
    if (how && !badge) { const g = document.createElement("span"); g.className = "g"; g.innerHTML = HAND; el.append(g); }
    const s = document.createElement("span"); s.textContent = text; if (badge) { s.className = "chip"; s.style.setProperty("--c", how); const n = parseInt(how.slice(1), 16), l = (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11; s.style.setProperty("--ink", l > 140 ? "#14183a" : "#fff"); } el.append(s);
}
// The line along the bottom: k runs from 0 to 1, stops adds a dot for each station on the way.
// Where something in the scene is on the screen, in pixels, and how many pixels one metre is there
const eye = new T.Vector3();
export function screen(at) { const c = view.camera; eye.copy(at).applyMatrix4(c.matrixWorldInverse); const size = view.h / 2 / Math.tan(c.fov * Math.PI / 360) / Math.max(.1, -eye.z); eye.copy(at).project(c); return { x: (eye.x + 1) / 2 * view.w, y: (1 - eye.y) / 2 * view.h, size }; }
// A tapping hand that points at something in the scene
export function hand(at) { const el = $("hand"); if (!at) { el.hidden = true; return; } if (!el.firstChild) { el.innerHTML = HAND; } const p = screen(at); el.hidden = false; el.style.left = p.x + "px"; el.style.top = p.y + "px"; }
let tripW = 0; addEventListener("resize", () => { tripW = 0; });
export function trip(k, stops = 1) {
    const el = $("trip"), off = k === null; if (off) { el.hidden = true; el.dataset.n = ""; return; }
    if (el.dataset.n !== String(stops)) { el.dataset.n = stops; el.hidden = false; el.querySelectorAll("s").forEach((d) => d.remove()); for (let i = 1; i < stops; i++) { const d = document.createElement("s"); d.style.left = i / stops * 100 + "%"; el.append(d); } }
    k = clamp(k); tripW = tripW || el.clientWidth; el.children[0].style.transform = `scaleX(${k.toFixed(4)})`; const head = el.querySelector("img"), src = `img/${HEADS[Math.round(beard.stage)]}`; if (head.getAttribute("src") !== src) head.src = src; head.style.transform = `translateX(${(k * tripW).toFixed(1)}px)`;
}
// Two pads for keeping his balance. want is the side that would save him: -1, 0 or 1.
export function sides(want, held = 0) { for (const [id, d] of [["sideL", -1], ["sideR", 1]]) { const el = $(id); el.hidden = want === null; const c = "side" + (held === d ? " on" : want === d ? " want" : ""); if (el.className !== c) el.className = c; } }
// style: true for small, or "punch" for a punchline in two halves. sub is a second line saying what it was about.
export function shout(text, colour = "#fff", style = false, sub = "") {
    const el = $("shout"); el.className = (style === "punch" ? "punch" : style ? "small" : "") + (sub ? " long" : ""); el.textContent = text; el.style.color = colour;
    if (sub) { const b = document.createElement("span"); b.dir = "auto"; b.textContent = sub; el.append(b); } void el.offsetWidth; el.classList.add("go");
}
// secs puts a draining bar on the button, for offers that do not last.
export function button(text, secs = 0) {
    const b = $("action"); b.textContent = text; b.classList.remove("timed"); void b.offsetWidth; b.hidden = false; if (secs) { b.style.setProperty("--t", secs + "s"); b.classList.add("timed"); }
    return new Promise((done) => { b.onclick = () => { b.hidden = true; b.onclick = null; done(true); }; });
}
// A stack of choices. The first is the main one; the others can carry a face. Resolves with the id.
export function choose(list) {
    if (list.length === 1) return button(list[0].text).then(() => list[0].id);
    const box = $("choice"); box.innerHTML = ""; box.style.setProperty("--n", list.length); document.body.style.setProperty("--n", list.length);
    return new Promise((done) => { list.forEach(({ id, text, img }, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "big" + (i ? " alt" : ""); if (img) { const f = document.createElement("img"); f.src = "img/" + img; f.alt = ""; b.append(f); } b.append(text); b.onclick = () => { box.hidden = true; done(id); }; box.append(b); }); box.hidden = false; });
}
export function hideButton() { $("action").hidden = $("choice").hidden = true; $("action").onclick = null; }
// Between scenes: the view closes into a roundel, Sammer slides along the map, and it opens on the next place.
const clearStage = () => { beard.risk = false; cutSound(); hint(""); hushLine(); pad(null); trip(null); sides(null); hand(null); $("bat").hidden = true; $("pops").textContent = ""; };
// After a lost round there is no roundel. A notice gets slapped up with his face on it, and it stays up until he agrees to a trim.
export async function barred({ back, shut }) {
    const b = $("bum"), face = $("mug"), go = $("retrim"); clearStage(); face.src = "img/s10.webp"; $("back").textContent = back; b.className = ""; go.disabled = false; b.hidden = false; void b.offsetWidth; b.className = "up"; hiss(.22, { f: 900, to: 300, v: .3 });
    await wait(.4); tone(70, .3, { type: "square", to: 40, v: .2 }); if (current) current.tick = () => {}; if (shut) shut();
    await wait(.5); tone(110, .22, { type: "square", to: 45, v: .28 }); hiss(.12, { f: 500, v: .4 }); buzzPhone(70);
    const pressed = new Promise((r) => { go.onclick = () => { go.onclick = null; go.disabled = true; r(); }; });
    return async () => {
        await pressed; const z = buzz(); z.set(.12); face.classList.add("buzz"); await wait(.7); z.stop(); face.classList.remove("buzz"); face.src = "img/s8.webp"; tone(880, .16, { type: "triangle", v: .16 }); await wait(.55);
        b.className = "up off"; hiss(.4, { f: 1500, to: 300, v: .12 }); await wait(.5); b.hidden = true;
    };
}
const mapStops = () => document.querySelectorAll("#map li");
export async function interlude({ img, title, text, from = 0, to = from, secs = 2.5, map = true, shut }) {
    const c = $("card"), R = Math.hypot(view.w, view.h) * .66, r0 = Math.min(view.w * .33, view.h * .19), ring = $("ring"), disc = $("disc"), head = $("token");
    const hole = (r) => { $("shade").style.setProperty("--r", r + "px"); ring.style.width = ring.style.height = 2 * r + "px"; ring.style.borderWidth = Math.min(r * .19, r0 * .3) + "px"; };
    const stops = mapStops(), x = (i) => stops[i].offsetLeft + stops[i].offsetWidth / 2;
    clearStage(); c.hidden = false; $("map").hidden = !map; hole(R); disc.style.opacity = 0; disc.style.width = disc.style.height = 2 * r0 + "px";
    $("cardimg").style.backgroundImage = `url(img/${img})`; photo(img); $("cardtitle").textContent = title; $("cardtext").textContent = text || "";
    head.src = `img/${HEADS[Math.round(beard.stage)]}`; head.style.transition = "none"; head.style.transform = `translateX(${x(from)}px)`; stops.forEach((li, i) => li.classList.toggle("done", i < from || i < to));
    hiss(.5, { f: 300, to: 1500, v: .12 }); await tween(.62, (k) => { hole(lerp(R, r0, k)); disc.style.opacity = clamp((k - .5) * 2); }); if (current) current.tick = () => {}; if (shut) shut();
    // A stop that turned out to be something else gets crossed out and renamed before he moves on.
    const change = map ? renamed : null; if (change) { renamed = null; secs = 4.2; (async () => {
        const li = stops[change.i], was = document.createElement("span"); was.textContent = li.textContent; li.textContent = ""; li.append(was); await wait(.6); was.className = "struck"; hiss(.22, { f: 2400, to: 900, v: .2 }); await wait(.75);
        was.className = "renamed"; was.textContent = change.name; [784, 1046].forEach((f, k) => tone(f, .18, { type: "triangle", v: .16, at: k * .08 }));
    })(); }
    c.classList.add("in"); void head.offsetWidth; head.style.transition = `transform 1.1s ${change ? 1.9 : .35}s cubic-bezier(.5,0,.2,1)`; head.style.transform = `translateX(${x(to)}px)`; await wait(.1); const t0 = clock; let hurry = false; c.onclick = () => { hurry = clock - t0 > .7; };
    return async () => {
        await wait(.15); while (!hurry && clock - t0 < secs) await wait(.05); c.onclick = null; c.classList.remove("in"); hiss(.5, { f: 1500, to: 300, v: .12 });
        await tween(.7, (k) => { hole(lerp(r0, R, k * k)); disc.style.opacity = 1 - clamp(k * 2.4); }); c.hidden = true;
    };
}
// later: hold the new name back and make a point of it on the next card.
let renamed = null;
export function renameStop(i, name, later = false) { renamed = later ? { i, name } : null; if (!later) mapStops()[i].textContent = name; }

// The thumb pad on the lawn: shows what your finger should be doing without any reading.
export function pad(state, held) {
    const p = $("pad"); p.hidden = !state; if (!state) { $("warn").className = ""; p.dataset.s = ""; return; } const key = state + (held ? "+" : ""); if (p.dataset.s === key) return; p.dataset.s = key;
    p.className = state + (held ? " held" : ""); $("padword").textContent = state === "go" && !held ? "Hold to walk" : ""; const w = $("warn"); w.className = state; w.lastElementChild.textContent = state === "stop" ? "Let go!" : "Something moved";
}

// ---------- input ----------
export const input = { down: false, x: 0, y: 0, left: false, right: false };
const taps = new Set(), swipes = new Set();
export const onTap = (f) => { taps.add(f); return () => taps.delete(f); };
export const onSwipe = (f) => { swipes.add(f); return () => swipes.delete(f); };
let start = null;
canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId); input.down = true; input.x = e.clientX; input.y = e.clientY; start = { x: e.clientX, y: e.clientY, used: false, way: 0 };
    input.left = e.clientX < view.w / 2; input.right = !input.left; taps.forEach((f) => f(e.clientX, e.clientY));
});
canvas.addEventListener("pointermove", (e) => {
    if (!input.down) return; input.x = e.clientX; input.y = e.clientY;
    if (start && start.way) {
        // Doubling back without lifting the finger is a second swipe
        const back = (e.clientX - start.far) * -start.way; if (back < 0) start.far = e.clientX; else if (back > 34) { start.way *= -1; start.far = e.clientX; swipes.forEach((f) => f(start.way > 0 ? "right" : "left")); }
    } else if (start && !start.used) {
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) { start.used = true; const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"); if (Math.abs(dx) > Math.abs(dy)) { start.way = Math.sign(dx); start.far = e.clientX; } swipes.forEach((f) => f(d)); }
    }
});
const up = () => {
    if (input.down && start && !start.used) swipes.forEach((f) => f(start.x < view.w / 2 ? "left" : "right"));
    input.down = input.left = input.right = false; start = null;
};
canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", () => { start = null; up(); });
canvas.addEventListener("contextmenu", (e) => e.preventDefault()); canvas.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false }); // no text loupe on a long hold
const KEY = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "up", w: "up" };
addEventListener("keydown", (e) => {
    if (e.target.tagName === "BUTTON" || e.target.tagName === "A") return;
    if (e.key === " " || KEY[e.key]) e.preventDefault(); if (e.repeat) return;
    if (e.key === " ") { input.down = true; if (!$("action").hidden) $("action").click(); }
    if (KEY[e.key]) { swipes.forEach((f) => f(KEY[e.key])); if (KEY[e.key] === "up") input.down = true; else input[KEY[e.key]] = true; }
});
addEventListener("keyup", (e) => { if (e.key === " " || KEY[e.key] === "up") input.down = false; if (KEY[e.key] in input) input[KEY[e.key]] = false; });
