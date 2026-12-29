// The five legs of the journey. Each level resolves with true, or "lost" if the beard wins.
import * as T from "./three.js";
import * as E from "./engine.js";
import * as P from "./props.js";
const { $, clamp, lerp, rand, pick, ease, tween, wait, tex, mesh, vinyl, glow, beard, fx, input, line, hint, shout, tone, hiss, growBeard } = E;
const std = P.std;
export const tally = { shawarmas: 0, worst: 0, razor: 0, hits: 0, fat: 0 };
export const debug = {};
const camera = (fov, x, y, z, tx, ty, tz) => { const c = new T.PerspectiveCamera(fov, E.view.w / E.view.h, .05, 400); c.position.set(x, y, z); c.lookAt(tx, ty, tz); return c; };
const lost = () => beard.level >= 1;
const track = () => { beard.risk = beard.level < 1; tally.worst = Math.max(tally.worst, beard.stage); };

const NIGHT = { base: "#05070f", boxes: [[0, 6, -4, 6, .4, 2, "#ffc27a", 5], [-6, 2, 0, .3, 3, 8, "#ff3b5c", 2.2], [6, 2, 0, .3, 3, 8, "#36d1ff", 2.2], [0, 3, 7, 5, 2, .3, "#8f7bff", 1.6]] };
const DUSK = { base: "#29446f", boxes: [[0, 9, 0, 16, .3, 16, "#6f9fe0", 1.5], [0, 1, -9, 18, 1.4, .3, "#ffb884", 2.2], [-7, 3, 3, .3, 4, 5, "#ffd9a6", 1.6]] };

// Work that can be done while the title is showing: the finishing effects, then the reflections for the first scene
export const prime = async () => { await wait(.4); E.prime(); await wait(.4); P.env("night", NIGHT); };

// ---------- 1. "the park" ----------
// Everything that would give it away (house, hedges, gate, bins) stays hidden until the light comes on.
export async function lawn(ready) {
    const s = new T.Scene(), cam = camera(46, 0, 1.15, 3.5, 0, 1.25, -4), home = new T.Group(), park = new T.Group(); home.visible = false; s.add(home, park);
    const dark = new T.Color("#060a18"), dusk = new T.Color("#5a6f97"); s.background = dark.clone(); s.fog = new T.Fog("#0a1228", 6, 20); s.environment = P.env("night", NIGHT); s.environmentIntensity = .35;
    const house = new T.Mesh(new T.PlaneGeometry(24, 13.7), new T.MeshBasicMaterial({ map: tex("house.webp"), color: "#000", fog: false })); house.position.set(1.63, 5.62, -9.6); home.add(house);
    const soil = mesh(new T.PlaneGeometry(60, 60), std({ color: "#16240f", roughness: 1 }), 0, -.01, -20, false); soil.rotation.x = -Math.PI / 2; s.add(soil);
    const slab = E.paint(256, 1024, (g, w, h) => { g.fillStyle = "#4a4743"; g.fillRect(0, 0, w, h); for (let y = 0; y < 12; y++) { const v = rand(128, 156) | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(6, y * 85.3 + 5, w - 12, 76); } E.speckle(g, w, h, 6000, ["rgba(0,0,0,.18)", "rgba(255,255,255,.12)", "rgba(70,90,50,.3)"], 3); });
    const path = mesh(new T.PlaneGeometry(1.25, 11), std({ map: slab, roughness: .8 }), 0, .02, -4.2, false); path.rotation.x = -Math.PI / 2; home.add(path);
    const gravel = P.tarmac(); gravel.wrapS = gravel.wrapT = T.RepeatWrapping; gravel.repeat.set(1, 14); const trail = mesh(new T.PlaneGeometry(1.4, 34), std({ map: gravel, color: "#cfd3e6", roughness: .7 }), 0, .018, -13, false); trail.rotation.x = -Math.PI / 2; park.add(trail);
    const street = P.paving(); street.wrapS = street.wrapT = T.RepeatWrapping; street.repeat.set(8, 4); const pave = mesh(new T.PlaneGeometry(30, 12), std({ map: street, roughness: .7 }), 0, .03, 7.1, false); pave.rotation.x = -Math.PI / 2; home.add(pave);

    // 24,000 blades of the most dangerous grass in Wembley
    const blade = new T.BufferGeometry(); blade.setAttribute("position", new T.Float32BufferAttribute([-.017, 0, 0, .017, 0, 0, -.011, .1, .012, .011, .1, .012, 0, .21, .045], 3)); blade.setAttribute("normal", new T.Float32BufferAttribute([0, .8, .6, 0, .8, .6, 0, .8, .6, 0, .8, .6, 0, .8, .6], 3)); blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
    const gm = std({ color: "#ffffff", roughness: .75, side: T.DoubleSide }), wind = { value: 0 };
    gm.onBeforeCompile = (sh) => { sh.uniforms.wind = wind; sh.vertexShader = "uniform float wind;\n" + sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position; float wv = sin(wind*1.7 + instanceMatrix[3].x*1.6 + instanceMatrix[3].z*1.1); transformed.x += wv*position.y*position.y*1.7;"); };
    const N = E.plain() ? 13000 : 24000, thick = E.plain() ? 1.3 : 1, grass = new T.InstancedMesh(blade, gm, N), m = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), c = new T.Color();
    for (let i = 0; i < N; i++) { const side = Math.random() < .5 ? -1 : 1, x = side * (.62 + Math.random() ** 1.25 * 4.6), z = rand(-9, 1.5); eu.set(rand(-.25, .25), rand(0, 6.28), rand(-.25, .25)); const k = rand(.75, 1.5); m.compose(new T.Vector3(x, 0, z), q.setFromEuler(eu), new T.Vector3(k * thick, k * rand(.8, 1.25), k)); grass.setMatrixAt(i, m); grass.setColorAt(i, c.setHSL(rand(.24, .31), rand(.45, .68), rand(.2, .36))); }
    grass.receiveShadow = true; grass.frustumCulled = false; s.add(grass);

    const leafGeo = new T.PlaneGeometry(.1, .13), leaves = new T.InstancedMesh(leafGeo, std({ color: "#fff", roughness: .6, side: T.DoubleSide }), 7000);
    for (let i = 0; i < 7000; i++) { const sd = i % 2 ? 1 : -1; eu.set(rand(0, 6), rand(0, 6), rand(0, 6)); m.compose(new T.Vector3(sd * (3.35 + rand(-.1, .45)), Math.random() ** .8 * 1.75, rand(-9, 2)), q.setFromEuler(eu), new T.Vector3(1, 1, 1)); leaves.setMatrixAt(i, m); leaves.setColorAt(i, c.setHSL(rand(.25, .36), .5, rand(.1, .26))); } leaves.frustumCulled = false; home.add(leaves);
    for (const d of [-1, 1]) home.add(mesh(new T.BoxGeometry(.7, 1.6, 11), std({ color: "#0b140a", roughness: 1 }), d * 3.75, .8, -3.5, false));
    const brick = P.bricks(); brick.wrapS = brick.wrapT = T.RepeatWrapping; brick.repeat.set(3, .7);
    for (const d of [-1, 1]) { home.add(mesh(new T.BoxGeometry(3, .55, .24), std({ map: brick, roughness: .9 }), d * 2.5, .27, .9)); home.add(mesh(new T.BoxGeometry(.34, .9, .34), std({ map: brick, roughness: .9 }), d * 1.0, .45, .9)); }


    // The park in his head: a moon, and trees that go on for ever.
    const disc = new T.Mesh(new T.CircleGeometry(1.5, 48), new T.MeshBasicMaterial({ color: new T.Color("#dfe8ff").multiplyScalar(1.1), fog: false })); disc.position.set(3.1, 13.6, -34); park.add(disc); const halo = glow("#8fa8ff", 15, .34); halo.material.fog = false; halo.position.set(3.1, 13.6, -33.8); park.add(halo);
    const barks = [P.treeTex(), P.treeTex(), P.treeTex()], trees = [];
    for (let i = 0; i < 26; i++) { const sd = i % 2 ? 1 : -1, row = Math.floor(i / 2), z = 0 - row * 1.55, h = rand(6.5, 9.5), k = clamp(row / 13), tr = new T.Mesh(new T.PlaneGeometry(h * .67, h), new T.MeshBasicMaterial({ map: barks[i % 3], color: "#fff", transparent: true, fog: false, depthWrite: false })); tr.material.color.set("#000"); tr.material.map = barks[i % 3]; const tint = new T.Color("#04060f").lerp(new T.Color("#182447"), k); tr.material.onBeforeCompile = (sh) => { sh.uniforms.tint = { value: tint }; sh.fragmentShader = "uniform vec3 tint;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = tint;\n#include <opaque_fragment>"); }; tr.material.customProgramCacheKey = () => "tree"; tr.position.set(sd * (2.25 + row * .2 + rand(0, .5)), h / 2 - .1, z); tr.renderOrder = -20 + 0; tr.userData = { h, x: tr.position.x }; trees.push(tr); park.add(tr); }
    trees.sort((a, b) => a.position.z - b.position.z).forEach((o, i) => { o.renderOrder = -40 + i; }); disc.renderOrder = -50; halo.renderOrder = -49;
    const peepers = Array.from({ length: 5 }, (_, i) => { const g = new T.Group(); for (const d of [-1, 1]) { const e = glow("#ffd34a", .09, 1.6); e.position.x = d * .07; g.add(e); } g.position.set((i % 2 ? 1 : -1) * rand(1.1, 1.9), rand(1.5, 3.4), -4 - i * 1.6); g.userData.p = rand(0, 6); park.add(g); return g; });

    const moon = new T.DirectionalLight("#9dbbff", 1.35); moon.position.set(3, 7, -6); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -5, right: 5, top: 5, bottom: -6 }); moon.shadow.bias = -.002; s.add(moon);
    const sky = new T.HemisphereLight("#88a8ff", "#16240f", .55); s.add(sky); const porch = new T.PointLight("#ffd6a0", 0, 14, 1.6); porch.position.set(0, 2.7, -8.2); s.add(porch); const flood = new T.DirectionalLight("#fff0d8", 0); flood.position.set(2, 6, 6); s.add(flood); const bulb = glow("#ffdca8", 1.1, 0); bulb.position.set(0, 2.75, -8.9); s.add(bulb);
    const glare = new T.PointLight("#ff2a12", 0, 9, 1.5); glare.position.set(.7, 1.2, -1.4); s.add(glare);

    // the dangerous person, and his two mates
    const gnome = new T.Mesh(new T.PlaneGeometry(.86, 1.25), new T.MeshBasicMaterial({ map: tex("gnome.webp"), transparent: true, alphaTest: .35, color: "#04060c" })); gnome.position.set(.66, .5, -2.1); gnome.renderOrder = 2; s.add(gnome); const gs = E.blob(1); gs.position.set(.66, .03, -2.06); s.add(gs);
    const eyes = [[.108, .179], [.222, .203]].map(([x, y]) => { const e = glow("#ff2a14", .1, 2.6); e.position.set(.66 + x * .86, .5 + y * 1.25, -2.02); e.renderOrder = 6; s.add(e); return e; });
    const bins = ["#1d5e34", "#2456a8"].map((c, i) => { const b = P.wheelieBin(c); b.position.set(-1.22 - i * .62, 0, -3.3 - i * .15); b.rotation.y = .25; const mats = []; b.traverse((o) => { if (o.isMesh) { mats.push([o, o.material]); o.material = new T.MeshBasicMaterial({ color: "#04060c" }); } }); b.userData.real = () => mats.forEach(([o, m]) => { o.material = m; }); s.add(b); return b; });
    const mum = E.makeMum(); mum.group.scale.setScalar(1.35); mum.group.position.set(-1.4, 0, -8); mum.parts.armR.rotation.z = .9; mum.parts.foreR.rotation.x = -1.6; home.add(mum.group);
    const mist = Array.from({ length: 14 }, () => { const w = new T.Sprite(new T.SpriteMaterial({ map: E.smokeTex, color: "#7f97cf", transparent: true, opacity: .2, depthWrite: false, fog: false })); const mh = rand(1, 2); w.scale.set(rand(3, 6), mh, 1); w.position.set(rand(-4, 4), mh * .42, rand(-13, -2)); s.add(w); return w; });

    const START = -7.6, END = -2.75, sam = E.makeSammer(s, .8); sam.root.position.set(0, 0, START); sam.head.light("#8f9bc6", "#5d6fa8", [-.6, .5, .4], "#86a8ff", [.8, .5]); const torch = new T.PointLight("#cfd8ff", 5, 5, 1.7); s.add(torch);
    const crickets = E.drone((a, g) => [4100, 4380].map((f, i) => { const o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), v = a.createGain(); o.frequency.value = f; l.type = "square"; l.frequency.value = 13 + i * 4; lg.gain.value = .5; v.gain.value = .5; l.connect(lg).connect(v.gain); o.connect(v).connect(g); o.start(); l.start(); return o; })); crickets.set(.018);

    // First go is a rehearsal: nothing stirs until he has taken a few steps, and the first slip is free.
    let state = "intro", phase = "closed", timer = 99, open = 0, beat = 0, stepT = 0, looks = 0, done; const fin = new Promise((r) => { done = r; }), look = new T.Vector3(0, 1.25, -4);
    E.show(s, cam, (dt, t) => {
        wind.value = t; const z = sam.root.position.z; let moving = false;
        if (state === "play") {
            timer -= dt; growBeard(dt * .004); track(); if (timer > 50 && z > START + 1) timer = 0;
            if (timer <= 0) {
                if (phase === "closed") { phase = "warn"; timer = looks ? .7 : 1.1; hiss(.3, { f: 2600, v: .22, q: 3 }); E.buzzPhone(25); }
                else if (phase === "warn") { phase = "open"; timer = looks ? rand(1.1, 1.7) : 1.9; tone(92, 1.1, { type: "sawtooth", v: .16, to: 70 }); E.buzzPhone([60, 40, 60]); }
                else { phase = "closed"; timer = rand(1.5, 2.6); looks++; }
            }
            moving = input.down; E.pad(phase === "open" ? "stop" : phase === "warn" ? "warn" : "go", moving);
            if (moving) {
                sam.root.position.z += dt * (phase === "open" ? .5 : 1.02); sam.fig.run(dt, 8.5); stepT -= dt; if (stepT < 0) { stepT = .36; hiss(.06, { f: 900, v: .12 }); sam.head.kick(rand(-.9, .9), .25); }
                const grace = looks ? .38 : 1.2; if (phase === "open" && open > .9 && (caught += dt) > grace) {
                    state = "scare"; E.pad(null); tally.hits++; if (looks) growBeard(.11); shout("AAAH!", "#fff", false, "Caught moving!"); E.say("Aaah!", { pitch: 1.9, rate: 1.2 }); tone(700, .5, { type: "sawtooth", to: 1150, v: .2 }); fx.shake = .12; E.buzzPhone(120); sam.head.kick(7, 1.6);
                    const from = z; tween(1.25, (k) => { sam.root.position.z = Math.max(START, from - 2.7 * Math.min(1, k * 1.7)); }).then(() => { state = lost() ? "lost" : "play"; phase = "closed"; timer = 1.5; looks++; if (state === "lost") done("lost"); });
                }
            }
            if (phase !== "open" || !moving) caught = 0;
            if (z > END) { state = "reveal"; reveal(); }
            beat -= dt; if (beat < 0) { const near = clamp((z + 8) / 5.5); beat = lerp(1.05, .42, near); tone(58, .14, { v: .28 + near * .2, to: 42 }); tone(52, .12, { v: .2, at: .16, to: 38 }); }
        }
        if (state === "scare") sam.fig.run(dt, 26); else if (!moving) sam.fig.stand();
        const want = state === "reveal" ? 0 : phase === "open" ? 1 : phase === "warn" ? .4 * (Math.sin(t * 40) > 0 ? 1 : 0) : 0; open += (want - open) * Math.min(1, dt * 14);
        eyes.forEach((e, i) => { e.material.opacity = open; e.scale.setScalar(.03 + open * .1 + Math.sin(t * 9 + i) * .006); }); glare.intensity = open * 9; fx.danger = state === "play" ? open * .55 : 0;
        peepers.forEach((g) => { const b = Math.sin(t * .9 + g.userData.p); g.scale.y = b > .95 ? .1 : 1; g.visible = state !== "reveal" && b > -.5; });
        mist.forEach((w, i) => { w.position.x += dt * .14 * (i % 2 ? 1 : -1); if (Math.abs(w.position.x) > 5) w.position.x *= -1; });
        torch.position.set(sam.root.position.x + .3, 1.1, sam.root.position.z + 1);
        if (state !== "reveal") { cam.position.z = lerp(3.5, 2.4, clamp((z + 7.6) / 5)); cam.lookAt(look); }
        else mum.parts.armR.rotation.z = 2.4 + Math.sin(t * 7) * .3;
        sam.head.tilt = Math.sin(t * 22) * (state === "play" ? .012 + open * .03 : 0); sam.update(dt, cam);
    }, { bloom: .6, exposure: 1.05, vignette: .85 });
    let caught = 0;

    async function reveal() {
        E.pad(null); await wait(.3); line("Sammer", "The dangerous man is right there. Tell Mum I love her.", 0); await wait(2.7); E.hushLine();
        tone(1500, .05, { type: "square", v: .3 }); await wait(.12); fx.flash = 1; crickets.stop(); home.visible = true; trail.visible = disc.visible = halo.visible = false; bins.forEach((b) => b.userData.real());
        house.material.color.set("#fff").multiplyScalar(1.02); s.background.copy(dusk); s.fog.color.copy(dusk); s.fog.near = 24; s.fog.far = 70; porch.intensity = 9; flood.intensity = 2.6; sky.intensity = 1.7; s.environmentIntensity = .8; bulb.material.color.set("#ffdca8").multiplyScalar(.8);
        gnome.material.color.set("#fffaf2"); moon.intensity = .5; sam.head.u.amb.value.set("#e6dcd2"); sam.head.u.key.value.set("#a89070"); sam.head.u.rim.value.set("#8a6a48"); trees.forEach((o) => { o.visible = Math.abs(o.position.z + 4) < 5 && Math.random() < .5; });
        // the forest shrinks to twigs while the camera cranes back to show how small it all is
        const p0 = cam.position.clone(), l1 = new T.Vector3(.2, 1.9, -6), at = new T.Vector3(); mist.forEach((w) => { w.visible = false; });
        tween(1.1, (k) => { trees.forEach((o) => { const q = lerp(1, .1, k); o.scale.setScalar(q); o.position.y = o.userData.h * q / 2; o.position.x = lerp(o.userData.x, Math.sign(o.userData.x) * 2.7, k); }); });
        tween(2.3, (k) => { cam.position.set(lerp(p0.x, .5, k), lerp(p0.y, 3.3, k), lerp(p0.z, 8.6, k)); cam.lookAt(at.lerpVectors(look, l1, k)); });
        await wait(1.1); line("Mum", "Sammer! Why are you tiptoeing across the front lawn?", 0); E.renameStop(0, "Front lawn", true); await wait(3.2);
        const p1 = cam.position.clone(), l2 = new T.Vector3(.34, .84, -2.2); tween(1.5, (k) => { cam.position.set(lerp(p1.x, .3, k), lerp(p1.y, 1.0, k), lerp(p1.z, 1.7, k)); cam.lookAt(at.lerpVectors(l1, l2, k)); });
        await wait(1.4); line("Sammer", "Oh! I thought this was a very big park with a dangerous man but it's actually just my well-lit front lawn with a garden gnome!", 0); await E.button("Walk to the station"); E.hushLine(); done(true);
    }
    debug.skip = () => { state = "reveal"; done(true); }; debug.sam = sam; debug.near = () => { sam.root.position.z = END + .05; }; debug.phase = () => phase; debug.state = () => state;
    await ready(); line("Sammer", "Okay. Just get through the park.", 2.4); await wait(1.2); state = "play"; E.pad("go");
    const r = await fin; E.pad(null); fx.danger = 0; return [r, s];
}

// ---------- 2 and 4. running through London ----------
export async function run(kind, ready) {
    const park = kind === "park", s = new T.Scene(), cam = camera(52, 0, 2.75, 5.3, 0, 1.95, -6), LANE = .98; cam.near = .3; cam.updateProjectionMatrix(); // more depth precision far away, where flat signs sit close together
    const road = new T.Group(), decor = [], tickers = []; s.add(road);
    if (park) {
        s.background = E.paint(8, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#3f7ccd"); l.addColorStop(.5, "#7aaeea"); l.addColorStop(.62, "#e3b9a4"); l.addColorStop(1, "#a08a94"); g.fillStyle = l; g.fillRect(0, 0, w, h); });
        s.fog = new T.Fog("#8fa9d2", 45, 150); s.environment = P.env("dusk", DUSK); s.environmentIntensity = .85;
        s.add(new T.HemisphereLight("#a9c8ff", "#5d4c4a", 1.5));
    } else {
        s.background = new T.Color("#070914"); s.fog = new T.Fog("#15152b", 26, 120); s.environment = P.env("night", NIGHT); s.environmentIntensity = .8;
        s.add(new T.HemisphereLight("#a9b2ff", "#5a3024", 1.2));
        for (const [x, c] of [[-3, "#ff4d55"], [3, "#3fc6ff"]]) { const l = new T.PointLight(c, 22, 9, 1.6); l.position.set(x, 2.4, -1); s.add(l); }
    }
    const sun = new T.DirectionalLight(park ? "#ffd9b8" : "#ffe2b0", park ? 1.8 : 1.3); sun.position.set(park ? -4 : 2, 7, 4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -8 }); sun.shadow.bias = -.002; s.add(sun);

    const gt = park ? P.paving() : P.tarmac(); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(park ? 6 : 3, park ? 40 : 34);
    const ground = mesh(new T.PlaneGeometry(park ? 26 : 9, 170), std({ map: gt, roughness: park ? .42 : .2, metalness: park ? 0 : .15, transparent: !park, opacity: park ? 1 : .6 }), 0, 0, -70, false); ground.rotation.x = -Math.PI / 2; ground.renderOrder = -1; s.add(ground);
    const recycle = (o, z, span) => { o.position.z = z; road.add(o); decor.push({ o, span }); return o; };
    let back;
    if (park) {
        const fade = E.paint(256, 256, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "multiply"; for (const [x0, y0, x1, y1] of [[0, 0, 34, 0], [w, 0, w - 34, 0], [0, 0, 0, 22]]) { const l = g.createLinearGradient(x0, y0, x1, y1); l.addColorStop(0, "#000"); l.addColorStop(1, "#fff"); g.fillStyle = l; g.fillRect(0, 0, w, h); } }, { srgb: false });
        back = new T.Mesh(new T.PlaneGeometry(48, 64), new T.MeshBasicMaterial({ map: tex("dream.webp"), alphaMap: fade, transparent: true, fog: false, depthWrite: false })); back.renderOrder = -3; s.add(back);
        const sky = new T.Mesh(new T.PlaneGeometry(150, 66), new T.MeshBasicMaterial({ map: tex("towers.webp"), transparent: true, color: "#9db4dd", fog: false, depthWrite: false })); sky.position.set(-6, 26, -195); sky.renderOrder = -4; s.add(sky);
        for (let i = 0; i < 12; i++) { const sd = i % 2 ? 1 : -1; const t = P.tower(rand(20, 40)); t.position.x = sd * rand(15, 18); recycle(t, -Math.floor(i / 2) * 19 - 4, 114); }
        for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1, k = i >> 1, l = P.banner(k % 6 + (sd > 0 ? 3 : 0), sd); l.position.x = sd * 2.75; recycle(l, -k * 12.6, 88.2); }
        for (let i = 0; i < 12; i++) { const sd = i % 2 ? 1 : -1, l = P.fairyTree(); l.position.x = sd * 5.6; recycle(l, -Math.floor(i / 2) * 15 - 7.5, 90); }
    } else {
        // Real Edgware Road shopfronts, mirrored under a wet, see-through road.
        const shops = [["albalad.webp", 6.8, 5.0], ["ernight.webp", 6.2, 4.75], ["spits.webp", 3.6, 4.65], ["aldar.webp", 7.2, 4.7]], wall = std({ map: P.bricks("#6b4436", "#7d5242", "#3b2c28"), roughness: .95 }), signs = [["شاورما", "SHAWARMA", "#ff3b30"], ["شيشة", "SHISHA", "#24b8ff"], ["عصير", "FRESH JUICE", "#38e07b"], ["مفتوح", "OPEN LATE", "#ff5fc4"], ["كباب", "KEBAB", "#ff9a1f"], ["بقلاوة", "BAKLAVA", "#ffd23b"], ["أهلاً وسهلاً", "WELCOME", "#2de2c0"]];
        wall.map.wrapS = wall.map.wrapT = T.RepeatWrapping; wall.map.repeat.set(4, 4); wall.userData.keep = false;
        const winLit = new T.MeshBasicMaterial({ color: new T.Color("#ffca85").multiplyScalar(.95) }), winOff = std({ color: "#0c1220", roughness: .1 });
        for (const sd of [-1, 1]) {
            let z = 6; const span = 74;
            while (z > 6 - span + 1) {
                const [img, w0, h] = shops[(decor.length + (sd > 0 ? 2 : 0)) % 4], w = Math.min(w0, z - 6 + span), unit = new T.Group();
                for (const flip of [1, -1]) {
                    const mat = new T.MeshBasicMaterial({ map: tex(img), side: T.DoubleSide }); const lum = flip > 0 ? 1.6 : 1.2; if (img === "aldar.webp") mat.color.setRGB(lum * 1.6, lum * 1.2, lum * .8); else mat.color.setScalar(lum);
                    const p = new T.Mesh(new T.PlaneGeometry(w, h), mat); p.rotation.y = -sd * (Math.PI / 2 - .42); p.scale.y = flip; p.position.set(0, flip * h / 2, 0); unit.add(p);
                }
                const up = new T.Mesh(new T.BoxGeometry(1, 9, w), wall); up.position.set(sd * .75, h + 4.5, 0); unit.add(up);
                for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const wd = new T.Mesh(new T.PlaneGeometry(1, 1.5), Math.random() < .4 ? winLit : winOff); wd.rotation.y = -sd * Math.PI / 2; wd.position.set(sd * .24, h + 1.7 + r * 2.7, (k - 1) * w / 3.2); unit.add(wd); }
                const sg = signs[decor.length % signs.length];
                for (const flip of [1, -1]) { const n = P.neon(sg[0], sg[1], sg[2], 512, 300, flip > 0 ? 1.1 : .7); n.scale.set(1.75, 1.75 * flip, 1); n.position.set(-sd * .95, flip * (h - .1), w / 2 - .5); unit.add(n); }
                P.fuse(unit); unit.position.x = sd * 3.75; recycle(unit, z - w / 2, span); z -= w;
            }
        }
        for (let i = 0; i < 8; i++) { const sd = i % 2 ? 1 : -1, h = P.shisha(pick(["#2563ff", "#17b978", "#c026d3", "#ff7a00"])); h.position.x = sd * 2.45; tickers.push(h); recycle(h, -i * 9 - 3, 72); }
        for (let i = 0; i < 5; i++) { const l = P.garland(7.4); l.position.y = 5.1; recycle(l, -i * 14.8 - 9, 74); }
        for (const sd of [-1, 1]) { const k = mesh(new T.BoxGeometry(1.5, .1, 170), std({ color: "#4a4a50", roughness: .35 }), sd * 3.15, .05, -70, false); s.add(k); }
    }

    const sam = E.makeSammer(s, .82, 1.56); $("line").classList.add("high"); if (park) sam.head.light("#b9b6bd", "#8c7a6c", [-.5, .6, .7], "#ffc79a", [-.8, .4]); else sam.head.light("#c4b0ae", "#a58a74", [.3, .6, .8], "#ff5a6e", [-.85, .25]);

    const things = []; let state = "intro", lane = 0, x = 0, dist = 0, speed = 0, next = 24, row = 0, boost = 0, safe = 0, done; const goal = park ? 270 : 300, fin = new Promise((r) => { done = r; });
    const spawn = (o, l, hit, extra = {}) => { o.position.set(l * LANE, extra.y || 0, -72); o.rotation.set(0, 0, 0); o.visible = true; s.add(o); things.push({ o, lane: l, hit, fig: o.fig, ...extra }); };
    // Everything he has to dodge is made before he sets off and used again and again. Making things on the run would show as a stutter.
    const shelf = {}, make = {
        ad: () => P.aBoard(made++), let: P.toLet, agent: () => { const a = E.makeAgent(); a.group.scale.setScalar(1.25); a.group.fig = a; return a.group; }, treat: () => { const o = park ? P.oilBottle() : P.shawarma(); o.scale.setScalar(park ? 1.15 : 1.25); return o; },
        shisha: () => { const h = P.shisha(["#2563ff", "#17b978", "#c026d3"][made++ % 3]); h.scale.setScalar(1.2); return h; }, car: () => P.supercar(["#b6f500", "#ff6a00", "#ffd400", "#e4002b"][made++ % 4])
    }; let made = 0; const stock = (what) => { const o = make[what](); o.shelf = what; o.visible = false; s.add(o); (shelf[what] = shelf[what] || []).push(o); }, take = (what) => { if (!shelf[what] || !shelf[what].length) stock(what); return shelf[what].splice(Math.floor(Math.random() * shelf[what].length), 1)[0]; };
    (park ? ["ad", "ad", "ad", "let", "let", "agent", "agent", "agent", "agent", "treat", "treat", "treat"] : ["shisha", "shisha", "shisha", "car", "car", "car", "car", "treat", "treat", "treat"]).forEach(stock);
    function wave() {
        row++; const free = pick([-1, 0, 1]), blocks = [-1, 0, 1].filter((l) => l !== free), n = row < 3 ? 1 : Math.random() < .62 ? 2 : 1;
        E.pick(blocks); blocks.sort(() => Math.random() - .5).slice(0, n).forEach((l) => {
            const r = Math.random();
            if (park) { if (r < .3) spawn(take("ad"), l, "ad"); else if (r < .48) spawn(take("let"), l, "ad"); else spawn(take("agent"), l, "agent"); }
            else if (r < .4) spawn(take("shisha"), l, "shisha"); else spawn(take("car"), l, "car", { rush: 5 });
        });
        for (let k = 0; k < (Math.random() < .5 ? 2 : 1); k++) { spawn(take("treat"), free, null, { y: .35, spin: true, z: -k * 2.2 }); things[things.length - 1].o.position.z -= k * 2.2; }
    }
    const offs = [E.onSwipe((d) => { if (state !== "play") return; const to = clamp(lane + (d === "left" ? -1 : d === "right" ? 1 : 0), -1, 1); if (to !== lane) { sam.head.kick((lane - to) * 2.6); lane = to; hiss(.1, { f: 1800, to: 700, v: .12 }); } })];
    let streak = 0; const PITCH = ["Renting?", "Quick question!", "Seen our gym?", "Two-bed?", "Got a minute?", "Bills included!"], OUCH = { ad: "Ow!", agent: "No thanks!", car: "Bro!" }, FLAVOUR = ["Double apple", "Mint!", "Grape!", "Lemon!"], TUT = ["Ya Allah…", "That beard, habibi…", "Tut tut tut", "Who did that to you?", "Wallah, look at him", "Astaghfirullah"]; let chat = 0, tut = 0, tuts = 0, flavour = 0, treats = 0, walking = false;
    // The regulars: every one of them immaculate, and looking down at him as he goes by.
    const folk = park ? [] : Array.from({ length: 10 }, (_, i) => { const f = E.makeSharp(i, { stern: true }); f.group.scale.setScalar(1.62); f.group.position.x = (i % 2 ? 1 : -1) * 2.3; f.turn = 0; f.pose = i % 3; recycle(f.group, -i * 7.4 - 7, 74); return f; });
    // Shisha smoke: he runs through it, gets a lungful, and no harm done.
    const haze = park ? [] : Array.from({ length: 12 }, () => { const w = new T.Sprite(new T.SpriteMaterial({ map: E.smokeTex, color: "#dcd8f2", transparent: true, depthWrite: false, opacity: 0 })); w.renderOrder = 8; w.userData.t = 9; s.add(w); return w; });
    const puff = (o) => {
        haze.forEach((w, i) => { w.position.set(x + rand(-.5, .5), rand(.7, 2.1), rand(-.7, 1)); w.userData = { t: -i * .03, x: rand(-.5, .5), y: rand(.15, .7), s: rand(.7, 1.3) }; }); fx.woozy = .8; sam.head.kick(rand(-2, 2), .7); E.pop(FLAVOUR[flavour++ % FLAVOUR.length], sam.head.mesh, "smoke");
        for (let i = 0; i < 7; i++) tone(rand(170, 300), .07, { to: rand(320, 460), v: .16, at: i * .055 }); hiss(1.1, { f: 420, to: 1500, v: .22, at: .1 }); const d = o.position.x >= x ? 1 : -1, x0 = o.position.x; tween(.35, (q) => { o.position.x = x0 + d * q * .8; o.rotation.z = -d * Math.sin(q * 3.1) * .3; });
    };
    // The barbers stands at the end of the road from the start, so running up to it is only running.
    const STOP = 4.6, last = park ? goal : goal + 15.4; let shop = null, boss = null;
    if (!park) {
        shop = new T.Group(); for (const f of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(5.6, 3.55), new T.MeshBasicMaterial({ map: tex("barber.webp"), color: f > 0 ? "#d8d0c6" : "#8a847c", side: T.DoubleSide })); m.position.set(0, f * 2.1, -.4); m.scale.y = f; shop.add(m); }
        shop.add(mesh(new T.BoxGeometry(8.6, 18, .3), std({ color: "#101218", roughness: .4 }), 0, 0, -.7, false)); shop.add(mesh(E.box(6.2, 1.15, .3, .05), std({ color: "#15161c", roughness: .3 }), 0, 4.45, -.15, false));
        const n = P.neon("حلاق", "TOP QUALITY BARBERS", "#ffb000", 768, 260, 1.12); n.scale.set(4.5, 4.5, 1); n.position.set(0, 4.48, .05); shop.add(n);
        for (const d of [-1, 1]) { const pole = P.barberPole(1.9); pole.position.set(d * 2.15, 1.0, 0); tickers.push(pole); shop.add(pole); }
        boss = E.makeBarber(); boss.group.scale.setScalar(1.55); boss.group.position.set(.95, 0, .5); shop.add(boss.group); const l = new T.PointLight("#ffd9a0", 22, 9, 1.6); l.position.set(0, 3, 2.4); shop.add(l); shop.position.z = -last - STOP; s.add(shop);
    }
    const tune = park ? E.stroll() : E.music();
    E.show(s, cam, (dt, t) => {
        const cruise = state !== "stop" && state !== "end" ? (park ? 10.2 : 11.2) + dist * .008 : 0, left = Math.max(0, last - dist); speed += (cruise * (safe > .9 ? .45 : 1) - speed) * Math.min(1, dt * 3); safe = Math.max(0, safe - dt);
        // pull up outside the shop: the road, the shops and the barbers all slow down together
        if (shop && state === "arrive") { speed = Math.min(speed, left * 2.2 + .2); if (left < .02) { state = "stop"; speed = 0; } }
        const step = shop && state === "arrive" ? Math.min(left, speed * dt) : speed * dt; dist += step; if (state === "play") { growBeard(dt * .007); track(); E.trip(dist / goal); }
        gt.offset.y = (gt.offset.y + step / 170 * gt.repeat.y) % 1;
        decor.forEach(({ o, span }) => { o.position.z += step; if (o.position.z > 11 && state !== "stop") o.position.z -= span; if (o.userData.fade) o.userData.fade(clamp((o.position.z + span - 11) / 16)); if (shop) o.visible = o.position.z > shop.position.z + .6; }); tickers.forEach((k) => k.tick(dt));
        if (shop) { shop.position.z = dist - last - STOP; boss.parts.armR.rotation.z = 2.4 + Math.sin(t * 9) * .35; }
        haze.forEach((w) => { const u = w.userData; if (u.t >= 1) { w.material.opacity = 0; return; } u.t += dt / 1.15; const k = clamp(u.t); w.position.x += u.x * dt; w.position.y += u.y * dt; w.scale.setScalar(u.s * (.7 + k * 1.3)); w.material.opacity = Math.sin(k * Math.PI) * .5; });
        if (back) { const p = clamp(dist / goal); back.position.set(1.2, 32 - 7 * p, lerp(-172, -46, ease(p))); }
        if (state === "play" && dist > next && dist < goal - 76) { wave(); next = dist + Math.max(9.5, 14.5 - row * .25); }
        for (let i = things.length - 1; i >= 0; i--) {
            const k = things[i]; k.o.position.z += step + (k.rush || 0) * dt; if (k.spin) { k.o.rotation.y += dt * 2.6; k.o.position.y = k.y + Math.sin(t * 4 + i) * .06; } if (k.o.tick) k.o.tick(dt); if (k.fig) { k.o.position.y = Math.abs(Math.sin(t * 6)) * .06; k.fig.parts.armR.rotation.z = 1.9 + Math.sin(t * 9) * .4; if (!k.said && k.o.position.z > -17 && k.o.position.z < -9 && t > chat) { k.said = true; chat = t + 1.9; E.pop(pick(PITCH), k.o.position.clone().setY(2.2), "agent"); } }
            const z = k.o.position.z;
            if (!k.gone && z > -.65 && z < .6 && Math.abs(k.o.position.x - x) < .62) {
                if (!k.hit) { k.gone = true; k.o.visible = false; growBeard(park ? -.045 : -.03); if (!park) tally.shawarmas++; if (!treats++) E.pop(park ? "Beard oil" : "Shawarma", k.o.position, "good"); E.sparkle(s, k.o.position); const up = 2 ** (Math.min(streak++, 7) / 12); tone(660 * up, .12, { v: .2 }); tone(990 * up, .2, { v: .2, at: .07 }); sam.head.kick(0, 1.2); }
                else if (k.hit === "shisha") { k.gone = true; puff(k.o); }
                else if (safe <= 0) {
                    k.gone = true; safe = 1.5; streak = 0; tally.hits++; growBeard(.13); fx.shake = .14; E.buzzPhone(80); sam.head.kick(pick([-8, 8]), 1.4); tone(150, .25, { type: "square", to: 60, v: .3 }); hiss(.2, { f: 500, v: .4 }); E.pop(OUCH[k.hit], sam.head.mesh, "bad");
                    const o = k.o; tween(.6, (q) => { o.position.y = Math.sin(q * 3.1) * .8; o.rotation.z = q * 1.4 * (o.position.x > x ? -1 : 1); o.position.x += (o.position.x >= x ? 1 : -1) * .05; });
                }
            }
            if (z > 6) { k.o.visible = false; shelf[k.o.shelf].push(k.o); things.splice(i, 1); }
        }
        folk.forEach((f) => {
            const g = f.group, sd = Math.sign(g.position.x), z = g.position.z, near = state !== "intro" && z > -12 && z < 3.5 ? 1 : 0, p = f.parts; f.turn += (near - f.turn) * Math.min(1, dt * 5); g.rotation.y = lerp(sd > 0 ? -.5 : .5, -sd * Math.atan2(2.3, Math.max(.6, -z)), f.turn); g.position.x = sd * (2.3 + f.turn * .15); f.head.rotation.x = f.turn * .34; f.head.rotation.z = f.pose === 1 ? Math.sin(t * 2.4) * .1 * f.turn : 0;
            if (f.pose === 0) { p.armL.rotation.x = p.armR.rotation.x = -.75; p.foreL.rotation.x = p.foreR.rotation.x = -1.1; p.armL.rotation.z = .3; p.armR.rotation.z = -.3; } else if (f.pose === 2) { p.armR.rotation.x = -1.5 - .1 * Math.sin(t * 3); p.armR.rotation.z = -.42; p.foreR.rotation.x = -1.25; } // arms folded, or stroking the better beard
            if (near && state === "play" && !f.said && z > -10 && z < -4 && t > tut) { f.said = true; tut = t + 2.6; E.pop(TUT[tuts++ % TUT.length], g.position.clone().setY(2.9)); } if (z < -30) f.said = false;
        });
        x += (lane * LANE - x) * Math.min(1, dt * 11); sam.root.position.x = x; sam.lean.rotation.z = (x - lane * LANE) * .35; sam.root.visible = true; sam.head.mesh.visible = !(safe > 0 && Math.sin(t * 34) > .72);
        if (speed > .6 || walking) { const q = sam.fig.run(dt, 6 + Math.max(speed, 2.5) * 1.05); sam.head.tilt = q * .05; sam.head.spring.y += Math.abs(q) * .0016; } else sam.fig.stand();
        cam.position.x = x * .58; cam.rotation.z = -(x - lane * LANE) * .015; sam.update(dt, cam);
        if (state === "play" && lost()) { state = "lost"; done("lost"); }
        if (state === "play" && dist > goal) { state = "arrive"; arrive(); }
    }, { bloom: park ? .38 : .42, exposure: 1.02, vignette: park ? .5 : .6 });
    async function arrive() {
        hint(""); E.trip(null);
        if (park) { [392, 523, 659].forEach((f, i) => tone(f, .3, { type: "triangle", v: .16, at: i * .09 })); await wait(1.1); done(true); return; }
        lane = 0; while (state === "arrive") await wait(.03);
        // he walks up to the door, which also leaves the sign clear of the speech bubble
        walking = true; await tween(.9, (k) => { sam.root.position.z = -3 * k; lane = -.24 * k; }); walking = false; $("line").classList.remove("high");
        line("Barber", "Sammer! Habibi! What happened to your face?", 0); await E.button("Go in"); done(true);
    }
    debug.skip = () => { state = "end"; done(true); }; debug.near = () => { things.forEach((k) => { k.gone = true; k.o.visible = false; }); dist = goal - 12; }; debug.lose = () => E.setBeard(1); debug.sam = sam; debug.things = things; debug.dist = () => [dist, speed, state]; debug.lane = () => lane;
    await ready(); line("Sammer", park ? "Estate agents. Don't make eye contact." : "Nobody will even look at me. Straight to the barbers.", 2.4); hint("Swipe", "swipe"); state = "play"; setTimeout(() => state === "play" && hint(""), 4200);
    const r = await fin; $("line").classList.remove("high"); offs.forEach((f) => f()); if (tune) tune.stop(); return [r, s];
}

// ---------- 3. the tube ----------
const BOARDS = {
    wembley: [
        { line: "metropolitan", to: "Uxbridge", bad: ["Uxbridge.", "Wrong train. This one goes west to Uxbridge, away from Baker Street."] }, { line: "jubilee", to: "Stanmore", bad: ["Stanmore.", "Wrong train. This one goes north to Stanmore, away from Baker Street."] }, { line: "metropolitan", to: "Amersham", bad: ["Amersham.", "Wrong train. This one goes north-west to Amersham, away from Baker Street."] },
        { line: "metropolitan", to: "Aldgate", ok: ["Wembley Park", "Finchley Road", "Baker Street"], secs: 10.5 },
        { line: "jubilee", to: "Stratford", ok: ["Wembley Park", "Neasden", "Dollis Hill", "Willesden Green", "Kilburn", "West Hampstead", "Finchley Road", "Swiss Cottage", "St John's Wood", "Baker Street"], secs: 16 }
    ],
    baker: [
        { line: "hammersmith", to: "Barking", bad: ["Barking.", "Wrong train. This one goes east to Barking, away from Edgware Road."] }, { line: "circle", to: "Aldgate", bad: ["Aldgate.", "Wrong train. This one goes east to Aldgate, away from Edgware Road."] }, { line: "metropolitan", to: "Watford", bad: ["Watford.", "Wrong train. This one goes north-west to Watford, away from Edgware Road."] },
        { line: "hammersmith", to: "Hammersmith", ok: ["Baker Street", "Edgware Road"], secs: 6 }, { line: "circle", to: "Hammersmith", ok: ["Baker Street", "Edgware Road"], secs: 6 },
        { line: "bakerloo", to: "Queen's Park", ok: ["Baker Street", "Marylebone", "Edgware Road"], secs: 8 }
    ]
};
export async function platform(where, ready) {
    const baker = where === "baker", s = new T.Scene(), cam = camera(50, 0, 1.75, 4, -.62, 1.62, 0); s.environment = baker ? P.env("night", NIGHT) : P.env("dusk", DUSK); s.environmentIntensity = baker ? .55 : .8;
    const EDGE = -1.25;
    if (baker) {
        s.background = new T.Color("#0a0a0a"); const d = 190, H = 2 * d * Math.tan(25 * Math.PI / 180) * 1.45, W = H * 4 / 3; const p = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map: tex("baker.webp"), fog: false, depthWrite: false, color: "#d8d2c8" })); p.renderOrder = -5;
        p.position.set(-(.635 - .5) * W, 1.75 + (.6 - .5) * H, -d); s.add(p); s.add(new T.HemisphereLight("#ffe7c0", "#4a4034", 1.3));
        const catcher = mesh(new T.PlaneGeometry(3.4, 9), std({ color: "#8b8272", roughness: .5, transparent: true, opacity: .0 }), .45, .001, 0, false); catcher.rotation.x = -Math.PI / 2; s.add(catcher);
    } else {
        s.background = E.paint(8, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#1f3f86"); l.addColorStop(.42, "#5e8fd2"); l.addColorStop(.56, "#eab59a"); l.addColorStop(1, "#6d5a66"); g.fillStyle = l; g.fillRect(0, 0, w, h); });
        s.add(new T.HemisphereLight("#a9c4ff", "#6a5548", 1.5)); s.fog = new T.Fog("#8b93b4", 40, 170);
        const sky = new T.Mesh(new T.PlaneGeometry(140, 62), new T.MeshBasicMaterial({ map: tex("towers.webp"), transparent: true, color: "#8ea4cf", fog: false })); sky.position.set(-34, 21, -150); s.add(sky);
        const pv = P.paving(); pv.repeat.set(1.5, 22); pv.wrapS = pv.wrapT = T.RepeatWrapping; const pl = mesh(new T.BoxGeometry(6, 1, 110), std({ map: pv, roughness: .38 }), EDGE + 3, -.5, -46, false); s.add(pl);
        s.add(mesh(new T.BoxGeometry(.13, .012, 110), new T.MeshBasicMaterial({ color: "#ffd21f" }), EDGE + .55, .008, -46, false)); s.add(mesh(new T.BoxGeometry(.16, .014, 110), std({ color: "#f4f4f0" }), EDGE + .1, .008, -46, false));
        const bal = std({ color: "#3c332d", roughness: 1, map: P.tarmac() }); bal.map.wrapS = bal.map.wrapT = T.RepeatWrapping; bal.map.repeat.set(4, 50); bal.color.set("#b7a18f"); const bed = mesh(new T.PlaneGeometry(22, 130), bal, EDGE - 11, -.98, -50, false); bed.rotation.x = -Math.PI / 2; s.add(bed);
        for (const x of [-.65, -2.1, -5.6, -7.05]) s.add(mesh(new T.BoxGeometry(.08, .13, 130), P.chrome(), EDGE + x, -.88, -50, false));
        const steel = std({ color: "#1b2a6b", roughness: .4, metalness: .3 });
        for (let i = 0; i < 9; i++) { s.add(mesh(new T.BoxGeometry(.24, 4, .24), steel, EDGE + 3.1, 2, -i * 9 - 3, false)); s.add(mesh(new T.BoxGeometry(4.6, .2, .3), steel, EDGE + 2.6, 3.95, -i * 9 - 3, false)); s.add(mesh(new T.BoxGeometry(1.5, .07, .16), new T.MeshBasicMaterial({ color: new T.Color("#fff3d8").multiplyScalar(3.4) }), EDGE + 1.9, 3.78, -i * 9 - 5, false)); if (i % 2 === 0) { const r = P.roundel("Wembley Park", 1.5); r.position.set(EDGE + 2.7, 2.35, -i * 9 - 2.8); s.add(r); } }
        s.add(mesh(new T.BoxGeometry(4.9, .16, 90), std({ color: "#c9cdd6", roughness: .7 }), EDGE + 2.7, 4.15, -44, false));
    }
    const sun = new T.DirectionalLight("#ffe3bd", 1.4); sun.position.set(3, 6, 4); s.add(sun);
    const sam = E.makeSammer(s, .82, 1.45); sam.root.position.set(-.34, 0, -.95); sam.head.light(baker ? "#bcab97" : "#b7b7c4", baker ? "#8f775a" : "#8a7a6c", [.4, .7, .6], baker ? "#ffd9a0" : "#ffbf96", [.8, .4]);
    const all = BOARDS[where], bad = all.filter((t) => t.bad).sort(() => Math.random() - .5), good = all.filter((t) => t.ok).sort(() => Math.random() - .5), order = bad.flatMap((b, k) => good[k] ? [b, good[k]] : [b]);
    if (Math.random() < .35) [order[0], order[1]] = [order[1], order[0]];
    if (tally.fat > 0) sam.fat(tally.fat); const board = $("board"), roll = rumble(); let tr = null, i = 0, waiting = true, boarding = false;
    const draw = () => { board.innerHTML = ""; for (let k = 0; k < 3; k++) { const o = order[(i + k) % order.length], d = document.createElement("div"); d.innerHTML = `<span>${k + 1}<i style="--c:${P.LINES[o.line].colour}"></i></span><span>${k ? k * 3 + " min" : "Due"}</span>`; d.firstChild.append(o.to); board.append(d); } };
    // The headlamp belongs to the platform, not to each train: adding a light to a scene makes every material in it start again. The first train is made ready with the rest of the scene.
    const beam = new T.PointLight("#fff0cc", 0, 14, 1.8); s.add(beam); const bring = () => { const o = order[i % order.length], g = P.train(o.line, o.to); g.position.set(EDGE - .12 - g.W / 2, 0, -120); s.add(g); return g; }; let early = bring();
    E.show(s, cam, (dt, t) => { beam.intensity = tr ? 9 : 0; if (tr) beam.position.set(tr.position.x, .8, tr.position.z + 3.4); if (waiting) growBeard(dt * .004); track(); if (tally.fat > 0) { tally.fat = Math.max(0, tally.fat - dt * .045); sam.fat(tally.fat); } if (boarding) sam.fig.run(dt, 15); else sam.fig.stand(); sam.head.tilt = Math.sin(t * 1.4) * .035; sam.update(dt, cam); }, { bloom: .4, vignette: .6 });
    function rumble() { return E.rumble(); }
    await ready(); draw(); board.hidden = false; await wait(.4);
    const goalStop = baker ? "Edgware Road" : "Baker Street"; let read = 0;
    if (tally.dodged) { const { name, food } = tally.dodged; tally.dodged = null; line("Sammer", `${name} tried to make me fat, but I batted his ${food} away. Now I need the train to ${goalStop}.`, 6.5); read = 1.6; }
    else if (tally.fat > 0) line("Sammer", pick(["I'll walk it off on the platform.", "Nobody saw that. Which one is it?", "Right. Reading the board this time."]), 3.4);
    else if (baker) { line("Khalid", "Edgware Road? Me too, habibi! Shawarma, shisha, every Arab in London is there tonight. Yalla!", 6); read = 1.4; }
    else { line("Sammer", "The barbers are on Edgware Road, so I change at Baker Street.", 5); read = 1.4; }
    await wait(read);
    let result = null;
    while (!result) {
        const o = order[i % order.length]; tr = early || bring(); early = null; draw(); hint("");
        roll.set(.5, 1.5); await tween(2.7, (k) => { tr.position.z = lerp(-120, -6.6, 1 - (1 - k) ** 2.6); roll.set(.18 + k * .55, 1.7 - k * 1.25); fx.shake = Math.max(fx.shake, .012 * k); sam.head.spring.v += (Math.random() - .5) * k * .5; }, (k) => k); roll.set(0);
        hiss(.5, { f: 3000, v: .25 }); for (let b = 0; b < 3; b++) tone(1050, .09, { type: "square", v: .07, at: .2 + b * .16 }); hint(`${P.LINES[o.line].name} to ${o.to}`, P.LINES[o.line].colour); debug.train = o;
        const go = await Promise.race([E.button("Get on", 4.4), wait(4.4).then(() => false)]); E.hideButton(); hint("");
        if (go) result = o; else { hiss(.4, { f: 2200, v: .2 }); roll.set(.5, .6); const cur = tr; await tween(1.5, (k) => { cur.position.z = lerp(-6.6, 75, k * k); roll.set(.5 * (1 - k), .6 + k); }, (k) => k); s.remove(cur); tr = null; i++; early = bring(); E.dispose(cur); if (o.ok) E.pop("That was mine!", sam.head.mesh); if (lost()) { result = "lost"; } }
    }
    waiting = false;
    if (result !== "lost") { E.hushLine(); boarding = true; const x0 = sam.root.position.x, z0 = sam.root.position.z; for (let b = 0; b < 4; b++) tone(1050, .07, { type: "square", v: .06, at: b * .11 }); await tween(.75, (k) => { sam.root.position.x = lerp(x0, EDGE + .1, k); sam.root.position.z = lerp(z0, -5.2, k); sam.root.rotation.y = Math.PI * Math.min(1, k * 3) * .9; }, (k) => k * k); hiss(.35, { f: 2600, to: 500, v: .3 }); }
    if (result.ok) tally.fat = 0; board.hidden = true; roll.stop(); return [result, s];
}

export async function ride(o, ready) {
    const L = P.LINES[o.line], s = new T.Scene(), cam = camera(56, 0, 1.62, 3.5, 0, 1.28, -3); s.background = new T.Color("#0c0e14"); s.fog = new T.Fog("#c9cfda", 14, 50); s.environment = P.env("studio"); s.environmentIntensity = .55;
    s.add(new T.HemisphereLight("#ffffff", "#8a8f9c", 1.5)); const car = new T.Group(); s.add(car);
    const wall = vinyl("#e9ebee", { roughness: .4 }), pole = L.big ? vinyl("#ffc400", { roughness: .22 }) : vinyl("#8b93a6", { roughness: .22 }), moq = tex("moq.webp", [2.2, 1]);
    const fl = E.paint(256, 256, (g, w, h) => { g.fillStyle = "#3b4350"; g.fillRect(0, 0, w, h); E.speckle(g, w, h, 5000, ["#7f8ca3", "#20252e", "#a9b4c8", "#57627a"], 3); }, { repeat: [3, 22] });
    const floor = mesh(new T.PlaneGeometry(2.9, 32), std({ map: fl, roughness: .3 }), 0, 0, -11, false); floor.rotation.x = -Math.PI / 2; car.add(floor); const roof = mesh(new T.PlaneGeometry(2.9, 32), wall, 0, 2.42, -11, false); roof.rotation.x = Math.PI / 2; car.add(roof);
    const out = E.paint(1024, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#3565b5"); l.addColorStop(.7, "#f0b592"); l.addColorStop(1, "#58434c"); g.fillStyle = l; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const bw = rand(18, 60), bh = rand(20, 130), x = rand(0, w); g.fillStyle = pick(["#23293d", "#2d3047", "#1c2233"]); g.fillRect(x, h - bh, bw, bh); g.fillStyle = "#ffd28a"; for (let k = 0; k < bh / 9; k++) if (Math.random() < .6) g.fillRect(x + rand(2, bw - 6), h - bh + 6 + k * 8, 4, 4); } }, { repeat: [3, 1] });
    const tun = E.paint(1024, 256, (g, w, h) => { g.fillStyle = "#06070a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const l = g.createLinearGradient(i * 114, 0, i * 114 + 90, 0); l.addColorStop(0, "rgba(255,214,150,0)"); l.addColorStop(.5, "rgba(255,224,170,.95)"); l.addColorStop(1, "rgba(255,214,150,0)"); g.fillStyle = l; g.fillRect(i * 114, 70, 90, 12); } g.strokeStyle = "rgba(140,130,120,.35)"; for (let i = 0; i < 6; i++) { g.lineWidth = rand(2, 5); g.beginPath(); g.moveTo(0, 120 + i * 22); g.lineTo(w, 118 + i * 22); g.stroke(); } }, { repeat: [3, 1] });
    const under = o.ok[0] !== "Wembley Park", win = new T.MeshBasicMaterial({ map: under ? tun : out, fog: false });
    const ads = tex("jub.webp").clone(); ads.repeat.set(.62, .24); ads.offset.set(.3, .02); ads.needsUpdate = true; const adm = new T.MeshBasicMaterial({ map: ads }), lamp = new T.MeshBasicMaterial({ color: new T.Color("#fffaf0").multiplyScalar(2.1) });
    for (const d of [-1, 1]) {
        const w = mesh(new T.PlaneGeometry(30, 1.0), win, d * 1.52, 1.45, -11, false); w.rotation.y = -d * Math.PI / 2; car.add(w); const low = mesh(new T.PlaneGeometry(30, 1), wall, d * 1.43, .5, -11, false); low.rotation.y = -d * Math.PI / 2; car.add(low);
        const top = mesh(new T.PlaneGeometry(30, .56), wall, d * 1.33, 2.18, -11, false); top.rotation.set(0, -d * Math.PI / 2, 0); top.rotateX(.32); car.add(top); car.add(mesh(new T.BoxGeometry(.16, .035, 30), lamp, d * .72, 2.4, -11, false));
        car.add(mesh(new T.CylinderGeometry(.021, .021, 30, 12).rotateX(Math.PI / 2), pole, d * .72, 2.02, -11, false));
        for (let i = 0; i < 9; i++) {
            const z = 2.6 - i * 3.3; car.add(mesh(E.box(.1, 1.25, .34, .03), wall, d * 1.45, 1.45, z, false)); const a = mesh(new T.PlaneGeometry(1.7, .34), adm, d * 1.3, 2.13, z - 1.65, false); a.rotation.y = -d * Math.PI / 2; a.rotateX(.32); car.add(a);
            const seat = mesh(E.box(.5, .16, 2.2, .06), std({ map: moq, roughness: .95 }), d * 1.17, .47, z - 1.65, false), bk = mesh(E.box(.13, .52, 2.2, .06), std({ map: moq, roughness: .95 }), d * 1.38, .8, z - 1.65, false); car.add(seat, bk); car.add(mesh(new T.BoxGeometry(.4, .38, 2.1), vinyl("#2b303c"), d * 1.2, .2, z - 1.65, false));
            for (const q of [-2.85, -.45]) car.add(mesh(new T.CylinderGeometry(.019, .019, 2.4, 12), pole, d * .9, 1.2, z + q, false));
            for (let k = 0; k < 3; k++) { const st = new T.Group(); st.add(mesh(new T.CylinderGeometry(.007, .007, .15, 6), vinyl("#222"), 0, -.07, 0, false)); st.add(mesh(new T.TorusGeometry(.055, .012, 8, 20), pole, 0, -.2, 0, false)); st.position.set(d * .72, 2.0, z - .7 - k * .8); st.userData.strap = true; car.add(st); }
        }
    }
    const straps = []; car.traverse((k) => k.userData.strap && straps.push(k));
    for (const [x, z, t, l] of [[-1.14, -2.9, "#d8502f", "#2c3a55"], [1.14, -4.3, "#2f7a5c", "#1f1f26"], [-1.14, -6.6, "#e0b13c", "#3a2c4a"], [1.14, -8.2, "#4a62c9", "#20242c"]]) { const a = E.makeAgent(); a.group.children.pop(); a.sit(); a.group.scale.setScalar(1.12); a.group.position.set(x, .13, z); a.group.rotation.y = x < 0 ? 1.35 : -1.35; a.group.traverse((k) => { if (k.material && k.material.bumpMap) { k.material = k.material.clone(); k.material.color.set(k.material.color.b > .055 ? t : l); } }); car.add(a.group); }
    const led = E.paint(640, 96, () => {}), lc = led.image.getContext("2d"), sign = mesh(new T.PlaneGeometry(1.35, .2), new T.MeshBasicMaterial({ map: led }), 0, 2.27, -2.4, false); sign.material.color.setScalar(1.5); car.add(sign); let ledText = "";
    const ledSet = (t) => { if (t === ledText) return; ledText = t; lc.fillStyle = "#050505"; lc.fillRect(0, 0, 640, 96); lc.fillStyle = "#ffab00"; lc.font = "700 44px ui-monospace, monospace"; lc.textAlign = "center"; lc.textBaseline = "middle"; lc.fillText(t, 320, 50, 610); led.needsUpdate = true; };
    ledSet(`Next: ${o.ok[1]}`);
    const sam = E.makeSammer(s, .82, 1.45); sam.root.position.set(0, 0, -.7); sam.head.light("#c4c4c8", "#7c7c80", [0, .9, .5], "#fff", [0, .8]);
    const roll = E.rumble(), board = $("board"), stops = o.ok; let T0 = 0, ang = 0, vel = 0, shove = 0, nextShove = 1.6, at = -1, state = "intro", down = 0, done; const fin = new Promise((r) => { done = r; });
    E.show(s, cam, (dt, t) => {
        if (state === "intro") win.map.offset.x += dt * .5; // nothing counts until the card has lifted
        if (state === "ride") {
            T0 += dt / o.secs; track(); E.trip(T0, stops.length - 1); const f = T0 * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(f)), part = f - k;
            if (k !== at) { at = k; ledSet(`Next: ${stops[k + 1]}`); board.innerHTML = `<div><span></span></div>`; board.querySelector("span").textContent = `Next: ${stops[k + 1]}`; tone(880, .16, { v: .12 }); tone(698, .26, { v: .12, at: .15 }); if (stops[k + 1] === "Baker Street" || stops[k] === "Finchley Road") { win.map = tun; win.needsUpdate = true; } }
            const v = Math.min(1, Math.sin(Math.min(1, part) * Math.PI) * 1.6 + .25); win.map.offset.x += dt * v * (win.map === tun ? 2.6 : .5); roll.set(.18 + v * .3, .6 + v * .8);
            nextShove -= dt; if (nextShove < 0 && T0 < .93) { nextShove = rand(1.0, 1.9); shove = pick([-1, 1]) * rand(2.3, 3.4); hiss(.22, { f: 420, v: .3 }); fx.shake = .035; }
            shove *= Math.exp(-3.6 * dt); const ctl = (input.right ? 1 : 0) - (input.left ? 1 : 0); E.sides(down <= 0 && Math.abs(ang) > .26 ? -Math.sign(ang) : 0, ctl);
            if (down > 0) { down -= dt; vel = 0; ang += (0 - ang) * Math.min(1, dt * (down < .5 ? 9 : 0)); } else { vel += (Math.sin(ang) * 3.4 + shove + ctl * 6.4) * dt; vel *= Math.exp(-1.15 * dt); ang += vel * dt; }
            if (Math.abs(ang) > .98 && down <= 0) { down = 1.15; ang = Math.sign(ang) * 1.35; tally.hits++; growBeard(.09); fx.shake = .13; E.buzzPhone(90); hiss(.25, { f: 300, v: .5 }); sam.head.kick(-Math.sign(ang) * 8, 1.5); E.pop(pick(["Can't reach!", "I'm fine", "Ow"]), sam.head.mesh, "bad"); }
            if (T0 >= 1 || lost()) { state = "end"; done(lost() ? "lost" : true); }
        }
        sam.root.rotation.z = -ang; sam.head.tilt = -ang * .8; const p = sam.fig.parts, w = Math.sin(t * 13) * .12; p.armL.rotation.z = -2.75 + w - ang * .5; p.armR.rotation.z = 2.75 + w - ang * .5; p.foreL.rotation.x = p.foreR.rotation.x = 0; p.legL.rotation.z = -.16; p.legR.rotation.z = .16;
        straps.forEach((k, i) => { k.rotation.z = -vel * .13 - shove * .1 + Math.sin(t * 3 + i) * .05; }); cam.rotation.z = Math.sin(t * 1.9) * .008 + shove * .008; sam.update(dt, cam);
    }, { bloom: .3, vignette: .5 });
    debug.skip = () => { state = "end"; done(true); }; debug.sam = sam;
    await ready(); state = "ride"; board.hidden = false; hint("Hold a side to balance"); setTimeout(() => state === "ride" && hint(""), 5000); if (!debug.rode) line("Sammer", "Can't reach the handrail. I'll surf it.", 2.4); debug.rode = true;
    const r = await fin; hint(""); E.sides(null); E.trip(null);
    board.hidden = true; roll.stop(); return [r, s];
}

// ---------- 5. the barbers ----------
export async function chair(ready) {
    const s = new T.Scene(), cam = camera(46, 0, 1.75, 4.9, 0, 1.4, 0); s.background = new T.Color("#120d0a"); s.environment = P.env("studio"); s.environmentIntensity = .42;
    const bg = new T.Mesh(new T.PlaneGeometry(13.6, 8.6), new T.MeshBasicMaterial({ map: tex("barber.webp"), color: "#8d7f70" })); bg.position.set(-.6, 3.4, -9.2); bg.scale.setScalar(1.55); s.add(bg);
    const tile = E.paint(512, 512, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#ece6da" : "#16161a"; g.fillRect(x * 128, y * 128, 128, 128); } E.speckle(g, 512, 512, 3000, ["rgba(120,110,100,.16)"], 3); }, { repeat: [8, 8] });
    const fl = mesh(new T.PlaneGeometry(20.8, 18), std({ map: tile, roughness: .3, color: "#b9b2a8" }), 0, 0, -1.5, false); fl.rotation.x = -Math.PI / 2; s.add(fl);
    s.add(new T.HemisphereLight("#ffe9cb", "#3b2b22", .85)); const k1 = new T.SpotLight("#fff0d6", 34, 14, .6, .6, 1.7); k1.position.set(1.6, 5.4, 4); k1.target.position.set(0, .8, 0); k1.castShadow = true; k1.shadow.mapSize.set(1024, 1024); k1.shadow.bias = -.001; s.add(k1, k1.target);
    const n = P.neon("حلاق", "SHARP OR NOTHING", "#ff2d55", 768, 300, 1.4); n.scale.set(2.5, 2.5, 1); n.position.set(0, 3.5, -3.6); s.add(n);
    const pole = P.barberPole(1.3); pole.position.set(1.55, 1.7, -2.6); s.add(pole);
    const seat = P.raceChair(); seat.position.set(.38, 0, -.15); seat.rotation.y = -.3; s.add(seat);
    const bar = E.makeBarber(); bar.group.scale.setScalar(1.75); bar.group.position.set(-.55, 0, -1.05); bar.group.rotation.y = .25; s.add(bar.group);
    const sam = E.makeSammer(s, .72, 1.6); sam.root.position.set(-.72, 0, .55); sam.head.light("#c9b4a0", "#92785c", [.5, .8, .6], "#a8434f", [-.7, .5]); $("line").classList.add("high");
    const wet = new T.MeshPhysicalMaterial({ color: "#d8f1ff", roughness: .05, clearcoat: 1 }), bead = mesh(new T.SphereGeometry(.017, 14, 12), wet, 0, 0, 0, false); bead.scale.y = 1.5; bead.visible = false; bar.head.add(bead); let shifty = -1, glance = 0, reach = 0; // for the one awkward question
    // Everyone else is a grown man in a grown man's chair, in a section that says so. The other sign is not supposed to be up today.
    const grown = P.adultSection(); grown.position.set(-.45, .3, -7.6); s.add(grown); const lamp = new T.PointLight("#ffe6c4", 16, 5.2, 1.4); lamp.position.set(-.4, 3.7, -5.4); s.add(lamp);
    const kids = P.section(true); kids.scale.setScalar(1.05); kids.position.set(.42, 2.2, -.5); s.add(kids);
    let lift = 0, shown = 0, seated = false, taps = 0, wake; const start = sam.root.position.clone(), top = new T.Vector3(-.35, 1.0, .05), end = new T.Vector3();
    E.show(s, cam, (dt, t) => {
        shown += (lift - shown) * Math.min(1, dt * 9); pole.tick(dt); grown.tick(t);
        if (!seated) { sam.root.position.lerpVectors(start, top, shown); const w = Math.sin(t * 17) * .5 * shown; sam.fig.parts.legL.rotation.x = w; sam.fig.parts.legR.rotation.x = -w; sam.fig.parts.armL.rotation.z = -.16 - shown * .8; sam.fig.parts.armR.rotation.z = .16 + shown * .8; sam.shadow.position.y = .015 - sam.root.position.y / .72; bar.parts.armL.rotation.x = bar.parts.armR.rotation.x = -.9 - shown * .95; bar.parts.armR.rotation.x -= reach * 1.8; bar.parts.armL.rotation.z = .1; bar.parts.armR.rotation.z = -.1; }
        else { seat.car.position.y = .5 + Math.sin(t * 38) * .004; seat.wheel.rotation.z = Math.sin(t * 4) * .5; }
        bar.head.rotation.z = Math.sin(t * 2) * .06;
        if (shifty >= 0) { // a long look sideways at Sammer, a quick one the other way, and back. Anywhere but straight ahead.
            shifty += dt; const u = shifty % 3.4, to = u < 1.5 ? 1 : u < 2.3 ? -1 : 1; glance += (to - glance) * Math.min(1, dt * 14); const blink = shifty % 2.9 > 2.78; bar.sly(glance, blink ? -.3 : .6);
            bar.head.rotation.set(-.14, -.2 + glance * .05, .05); const w = clamp((shifty - 1.2) / 3.6), bx = -.12 - w * .06, by = .17 - w * .17; bead.visible = shifty > 1.2 && w < 1; bead.position.set(bx, by, .2375 * Math.sqrt(1 - (bx / .2325) ** 2 - (by / .275) ** 2) + .004);
        }
        sam.update(dt, cam);
    }, { bloom: .26, vignette: .7 });
    debug.sam = sam; await ready(); await wait(1.3);
    // He clocks who has walked in, and the children's sign comes down before anybody mentions it.
    const hung = kids.position.clone(), hid = new T.Vector3(-.5, 1.05, -1.62); tween(.22, (k) => { reach = k; }); await wait(.2); kids.cords.visible = false; tone(1300, .09, { type: "square", v: .06 }); hiss(.4, { f: 2600, to: 700, v: .26 });
    await tween(.55, (k) => { kids.position.lerpVectors(hung, hid, k); kids.position.y += Math.sin(k * Math.PI) * .22; kids.rotation.z = -k * 1.5; kids.scale.setScalar(1.05 - k * .35); }); kids.visible = false; tone(120, .12, { type: "triangle", v: .3 }); tween(.35, (k) => { reach = 1 - k; }); await wait(.75); line("Barber", "You can't reach the chair? Come, I lift you.", 0); hint("Tap, tap, tap", "tap");
    const off = E.onTap(() => { if (taps >= 4) return; taps++; lift = taps / 4; sam.head.kick(pick([-3, 3]), .9); tone(200 + taps * 70, .16, { type: "triangle", to: 330 + taps * 90, v: .25 }); if (taps === 4) wake(); });
    await new Promise((r) => { wake = r; }); off(); hint(""); E.hushLine(); await wait(.35);
    shout("OPA!", "#ffd75e"); E.say("Opa!", { pitch: .7, rate: .85 }); [523, 659, 784, 1046].forEach((f, i) => tone(f, .3, { type: "triangle", v: .2, at: i * .07 })); E.buzzPhone([40, 40, 90]);
    seated = true; seat.updateMatrixWorld(true); end.set(0, .5, -.18); seat.localToWorld(end); const a = sam.root.position.clone(); sam.fig.sit(); sam.shadow.visible = false;
    await tween(.95, (k) => { sam.root.position.lerpVectors(a, end, k); sam.root.position.y += Math.sin(k * Math.PI) * .75; sam.root.rotation.set(0, -.3 * k, Math.sin(k * Math.PI) * -.5); sam.head.tilt = Math.sin(k * Math.PI) * -.4; });
    sam.head.kick(4, -1.6); fx.shake = .08; tone(70, .9, { type: "sawtooth", to: 210, v: .3 }); tone(110, .7, { type: "sawtooth", to: 330, v: .18, at: .12 }); tween(.6, (k) => { bar.parts.armL.rotation.x = bar.parts.armR.rotation.x = lerp(-1.85, -.5, k); });
    line("Barber", "Race car seat for the big man.", 2.2); await wait(2.45); $("line").classList.remove("high"); line("Sammer", "You do this to all us guys, right?", 0); await wait(1.9);
    // Drift over to the barber, who has never been asked that before. The question hangs there with him.
    const face = bar.head.getWorldPosition(new T.Vector3()), look = new T.Vector3(0, 1.4, 0), aim = new T.Vector3();
    const move = async (secs, to, at, fov, blur = 0) => { const p = cam.position.clone(), l = look.clone(), f = cam.fov; await tween(secs, (k) => { cam.position.lerpVectors(p, to, k); cam.lookAt(aim.lerpVectors(l, at, k)); cam.fov = lerp(f, fov, k); cam.updateProjectionMatrix(); fx.zoom = Math.sin(k * Math.PI) * blur; }); look.copy(at); };
    // from a little above, so the grown-ups are in plain view over his head
    const back = 4.4, cx = face.x - .1, low = cam.aspect > .56 && cam.aspect < 1 ? .22 : 0; kids.visible = true; kids.cords.visible = false; kids.scale.setScalar(.66); kids.rotation.set(0, .12, .16); kids.position.set(-1.12, 1.0, -1.35);
    tone(98, 4.2, { type: "triangle", v: .2, to: 88 }); wait(.75).then(() => { shifty = 0; hiss(.12, { f: 2200, v: .16 }); }); tween(1.6, (k) => { kids.position.y = lerp(1.0, 1.5, k); });
    tween(1.1, (k) => { n.material.opacity = 1 - k; }); await move(1.8, new T.Vector3(cx, 3.3, face.z + back), new T.Vector3(cx, 2.22 - low, face.z), 40);
    let close = true; tween(7, (k) => { if (!close) return; cam.position.z = face.z + back * lerp(1, .93, k); }, (k) => k); await wait(.55); E.holdLine(); line("Barber", "Yeah…", 0);
    // and while he says it, the sign goes quietly down behind him
    wait(.5).then(() => { hiss(.5, { f: 1400, to: 500, v: .1 }); return tween(1.1, (k) => { kids.position.y = lerp(1.5, .2, k); kids.rotation.z = .16 + k * .5; }); }).then(() => { kids.visible = false; }); wait(low ? 1.9 : 3.4).then(() => E.dropHeld());
    await wait(2.1); await E.button("Start the shape up"); E.hushLine();
    // Out from the barber to the whole shop, all smiles again, then in on Sammer until he fills the frame just as the clippers find him
    close = false; shifty = -1; bead.visible = kids.visible = false; bar.sly(null); tween(.8, (k) => { n.material.opacity = k; }); bar.head.rotation.set(0, 0, 0);
    hiss(.7, { f: 1800, to: 400, v: .2 }); await move(.85, new T.Vector3(.05, 1.72, 4.7), new T.Vector3(.05, 1.4, 0), 46, .12); sam.head.kick(3, .5); await wait(.4);
    const tall = sam.head.mesh.userData.tall / 1.02, him = sam.head.mesh.position, x = him.x + .02 * tall, y = him.y + .343 * tall, was = beard.stage; const clip = E.buzz(); clip.set(.05); hiss(1, { f: 400, to: 2600, v: .2 }); tween(1, (k) => { beard.stage = Math.max(was, lerp(was, 10, k)); });
    await move(1.15, new T.Vector3(x, y, him.z + 2.066 * tall), new T.Vector3(x, y, him.z), 40, .1); clip.stop(); fx.zoom = 0; fx.flash = .35; return [true, s];
}

export async function shave(ready) {
    const s = new T.Scene(), cam = camera(40, 0, 0, 5, 0, 0, 0); s.environment = P.env("studio"); s.environmentIntensity = .5;
    const soft = E.paint(44, 28, (g, w, h) => { g.imageSmoothingQuality = "high"; g.drawImage(tex("barber.webp").image, 0, 0, w, h); }); /* tiny and stretched is a blur, and Safari has no canvas filter */ const bg = new T.Mesh(new T.PlaneGeometry(14, 8.8), new T.MeshBasicMaterial({ map: soft, color: "#b8a693" })); bg.position.set(0, .3, -4); s.add(bg);
    for (let i = 0; i < 16; i++) { const b = glow(i % 4 ? "#ffcf8a" : "#ff5570", rand(.5, 1.1), .55); b.position.set(rand(-3.4, 3.4), rand(-.4, 3.2), -3.5); s.add(b); }
    s.add(new T.HemisphereLight("#fff1dc", "#5b4636", .8)); const key = new T.DirectionalLight("#fff", 1.1); key.position.set(2, 4, 5); s.add(key);
    const HH = 2.42, HWW = HH * 720 / 892, HY = .26, head = E.makeHead(HH); head.auto = false; head.mesh.geometry.dispose(); head.mesh.geometry = new T.PlaneGeometry(HWW, HH); head.mesh.position.set(0, HY, 0); s.add(head.mesh); head.light("#dcd2c8", "#5c5248", [.4, .5, .8], "#5a3a34", [-.7, .4]); head.u.useMask.value = 1;
    // cape
    const cape = mesh(new T.SphereGeometry(1.5, 48, 24, 0, Math.PI * 2, 0, 1.4), new T.MeshPhysicalMaterial({ color: "#17181f", roughness: .7, clearcoat: 0, envMapIntensity: .35 }), -.02, -2.42, -.55, false); cape.scale.set(.86, 1, .5); s.add(cape); const cuff = mesh(new T.TorusGeometry(.46, .055, 14, 48), vinyl("#a5a39e", { roughness: .8, clearcoat: 0, envMapIntensity: .5 }), -.03, -.985, -.35, false); cuff.rotation.x = 1.42; s.add(cuff);
    const MW = 288, MH = 357, mc = document.createElement("canvas"); mc.width = MW; mc.height = MH; const mg = E.pen(mc), mt = new T.CanvasTexture(mc); mt.generateMipmaps = false; mt.minFilter = 1006; head.u.tM.value = mt;
    const GW = 48, GH = 60; let grid = new Uint8Array(GW * GH), need = 0, got = 0;
    const px = (i) => { const c = document.createElement("canvas"); c.width = GW; c.height = GH; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(E.headImg[i], 0, 0, GW, GH); return g.getImageData(0, 0, GW, GH).data; };
    function setPass(a, b) {
        head.u.tA.value = E.headTex[a]; head.u.tB.value = E.headTex[b]; mg.fillStyle = "#000"; mg.fillRect(0, 0, MW, MH); mt.needsUpdate = true; const A = px(a), B = px(b); grid = new Uint8Array(GW * GH); need = got = 0;
        for (let y = Math.floor(GH * .48); y < GH; y++) for (let x = 0; x < GW; x++) { const i = (y * GW + x) * 4, d = Math.abs(A[i] * A[i + 3] - B[i] * B[i + 3]) / 255 + Math.abs(A[i + 1] * A[i + 3] - B[i + 1] * B[i + 3]) / 255 + Math.abs(A[i + 3] - B[i + 3]) * .5; if (d > 34) { grid[y * GW + x] = 1; need++; } }
    }
    const toUV = (cx, cy) => { const h = Math.tan(20 * Math.PI / 180) * 5, x = (cx / E.view.w * 2 - 1) * h * cam.aspect, y = (1 - cy / E.view.h * 2) * h; return { x, y, u: x / HWW + .5, v: .5 - (y - HY) / HH }; };
    function brush(u, v, r) {
        const g = mg.createRadialGradient(u * MW, v * MH, r * MW * .45, u * MW, v * MH, r * MW); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); mg.fillStyle = g; mg.fillRect((u - r) * MW, v * MH - r * MW, r * 2 * MW, r * 2 * MW); mt.needsUpdate = true;
        let hit = 0; const R = r * GW * .8; for (let y = Math.max(0, Math.floor(v * GH - R)); y <= Math.min(GH - 1, v * GH + R); y++) for (let x = Math.max(0, Math.floor(u * GW - R)); x <= Math.min(GW - 1, u * GW + R); x++) if (grid[y * GW + x] === 1 && Math.hypot(x + .5 - u * GW, y + .5 - v * GH) <= R) { grid[y * GW + x] = 2; got++; hit++; } return hit;
    }
    const NH = 260, hairs = new T.InstancedMesh(new T.CapsuleGeometry(.0045, .05, 2, 5), vinyl("#17100c", { roughness: .5 }), NH), hs = Array.from({ length: NH }, () => ({ y: -99, x: 0, z: 0, vx: 0, vy: 0, r: 0, w: 0 })), hm = new T.Matrix4(), hq = new T.Quaternion(), he = new T.Euler(), one = new T.Vector3(1, 1, 1), hv = new T.Vector3(); hairs.frustumCulled = false; hairs.renderOrder = 8; let hi = 0; s.add(hairs);
    const shed = (x, y, k) => { for (let i = 0; i < k; i++) { const h = hs[hi++ % NH]; Object.assign(h, { x: x + rand(-.1, .1), y: y + rand(-.08, .1), z: rand(.15, .45), vx: rand(-.6, .6), vy: rand(-.1, .9), r: rand(0, 6), w: rand(-9, 9) }); } };
    const tools = { clip: P.clippers(), razor: P.razor() }; for (const k in tools) { tools[k].visible = false; tools[k].traverse((o) => { o.renderOrder = 9; }); s.add(tools[k]); } let tool = null, buzzing = E.drone(() => []);
    // the line itself, measured off the finished photo
    const pts = new T.CatmullRomCurve3([[.303, .5], [.318, .56], [.345, .615], [.4, .665], [.462, .7], [.52, .722], [.531, .67], [.553, .632], [.61, .61], [.665, .598], [.71, .604], [.76, .612], [.79, .645]].map(([u, v]) => new T.Vector3((u - .5) * HWW, (.5 - v) * HH + HY, .06))).getSpacedPoints(120);
    const lc = document.createElement("canvas"); lc.width = 720; lc.height = 892; const lg = E.pen(lc), lt = new T.CanvasTexture(lc); lt.colorSpace = T.SRGBColorSpace; const guide = new T.Mesh(new T.PlaneGeometry(HWW, HH), new T.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false })); guide.position.set(0, HY, .02); guide.renderOrder = 7; guide.visible = false; s.add(guide);
    const bead = glow("#ffb000", .34, 2); bead.renderOrder = 8; bead.visible = false; s.add(bead); let prog = 0;
    const PX = (p) => [(p.x / HWW + .5) * 720, (.5 - (p.y - HY) / HH) * 892];
    const drawLine = () => { lg.clearRect(0, 0, 720, 892); lg.lineCap = "round"; const seg = (a, b, c, w, dash) => { lg.strokeStyle = c; lg.lineWidth = w; lg.setLineDash(dash || []); lg.beginPath(); for (let i = a; i <= b; i++) { const [x, y] = PX(pts[i]); if (i === a) lg.moveTo(x, y); else lg.lineTo(x, y); } lg.stroke(); }; if (prog < 120) { seg(prog, 120, "rgba(0,0,0,.4)", 9); seg(prog, 120, "#ffc400", 5, [4, 13]); } if (prog > 0) seg(0, prog, "rgba(255,255,255,.95)", 4); lt.needsUpdate = true; };
    const sparks = Array.from({ length: 5 }, () => { const g = E.star(); g.renderOrder = 9; g.visible = false; s.add(g); return g; }); let glint = -1;
    let mode = "idle", from = 10, to = 6, err = 0, errN = 0, off = 0, idle = 0, wake;
    E.show(s, cam, (dt, t) => {
        const p = toUV(input.x, input.y); let cutting = false;
        if (tool) { const live = input.down && mode !== "idle", tx = live ? p.x : 1.15, ty = live ? p.y + (tool === tools.razor ? .02 : .1) : -1.15; tool.position.x += (tx - tool.position.x) * Math.min(1, dt * 26); tool.position.y += (ty - tool.position.y) * Math.min(1, dt * 26); tool.position.z = .5; if (tool.blade) tool.blade.position.x = Math.sin(t * 160) * .008; }
        if (mode === "clip" && input.down) {
            const hit = brush(p.u, p.v, .1); if (hit) { cutting = true; shed(p.x, p.y, Math.min(9, 2 + hit)); head.mesh.position.x = Math.sin(t * 90) * .004; }
            const k = got / Math.max(1, need); beard.stage = lerp(from, to, k);
        }
        if (mode === "clip") {
            if (got > 8) $("hint").dataset.g = ""; idle = cutting ? 0 : idle + dt; if (cutting) bead.visible = false;
            // Nearly there but hunting for the last few hairs: light up the biggest patch he missed
            if (idle > 1.8 && !bead.visible && got / Math.max(1, need) > .5) {
                let top = 0, bx = 0, by = 0; for (let y = 2; y < GH - 2; y++) for (let x = 2; x < GW - 2; x++) { if (grid[y * GW + x] !== 1) continue; let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (grid[(y + j) * GW + x + i] === 1) n++; if (n > top) { top = n; bx = x; by = y; } }
                if (top) { bead.position.set(((bx + .5) / GW - .5) * HWW, (.5 - (by + .5) / GH) * HH + HY, .1); bead.visible = true; E.pop("Missed a bit", bead.position.clone().setY(bead.position.y + .22)); }
            }
            bead.scale.setScalar(.34 + Math.sin(t * 7) * .08); if (got / Math.max(1, need) > .9) { mode = "idle"; bead.visible = false; wake(); }
        }
        if (mode === "line" && input.down) {
            let best = prog, bd = 9; for (let i = prog; i <= Math.min(120, prog + 9); i++) { const d = Math.hypot(pts[i].x - p.x, pts[i].y - p.y); if (d < bd) { bd = d; best = i; } }
            if (bd < .2) { if (best > prog) { for (let i = prog; i <= best; i++) brush(pts[i].x / HWW + .5, .5 - (pts[i].y - HY) / HH, .085); err += bd * (best - prog); errN += best - prog; prog = best; drawLine(); cutting = true; if (prog % 3 === 0) { shed(pts[prog].x, pts[prog].y, 2); hiss(.05, { f: 5200, v: .1, q: 4 }); } } off = 0; } else { off += dt; if (off > .7) { off = -1.5; err += 1.2; errN += 6; line("Barber", "Easy, easy. Follow the gold.", 1.6); } }
            beard.stage = lerp(3, 0, prog / 120); if (prog >= 118) { mode = "idle"; wake(); }
        }
        if (mode === "line") { bead.position.set(pts[prog].x, pts[prog].y, .1); bead.scale.setScalar(.3 + Math.sin(t * 7) * .06); }
        buzzing.set(tool === tools.clip && tool.visible ? (cutting ? .15 : input.down ? .075 : .028) : 0, cutting ? .86 : 1);
        hs.forEach((h, i) => { h.vy -= 4.6 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.r += h.w * dt; hm.compose(hv.set(h.x, h.y, h.z), hq.setFromEuler(he.set(h.r, h.r * .6, h.r * 1.3)), one); hairs.setMatrixAt(i, hm); }); hairs.instanceMatrix.needsUpdate = true;
        if (glint >= 0) { glint += dt; sparks.forEach((g, i) => { const q = pts[[6, 26, 47, 78, 112][i]], c = (glint * 1.5 - i * .3 + 9) % 4, k = glint * 1.5 > i * .3 && c >= 1 && c < 2 || glint < .1 ? Math.sin((c - 1) * Math.PI) : 0; g.visible = true; g.position.set(q.x, q.y, .14); g.scale.setScalar(.001 + Math.max(0, k) * .42); g.material.rotation = glint * .5; }); head.mesh.rotation.z = Math.sin(t * 1.5) * .02; }
    }, { bloom: .28, vignette: .55 });
    debug.shave = { pts, toUV, state: () => ({ mode, need, got, prog }), fill: () => { if (mode === "clip") { for (let y = .5; y < 1; y += .05) for (let x = .05; x < 1; x += .06) brush(x, y, .1); } } };
    const wipe = async () => { tone(780, .1, { v: .2 }); tone(1170, .22, { v: .2, at: .08 }); await tween(.45, (k) => { mg.fillStyle = `rgba(255,255,255,${k * .5})`; mg.fillRect(0, 0, MW, MH); mt.needsUpdate = true; }); mg.fillStyle = "#fff"; mg.fillRect(0, 0, MW, MH); mt.needsUpdate = true; };
    const pass = async (a, b, who, words, tip) => { from = a; to = b; setPass(a, b); line("Barber", words, 3); hint(tip, "rub"); idle = 0; tool = tools.clip; tool.visible = true; tool.position.set(1.4, -1.6, .5); mode = "clip"; await new Promise((r) => { wake = r; }); await wipe(); beard.stage = b; };
    const first = 10; beard.low = .7; if (beard.stage < 9.5) beard.stage = 10; /* the whole gauge counts here */ setPass(first, 6); await ready(); buzzing.stop(); buzzing = E.buzz(); await wait(.3);
    await pass(first, 6, "", "Something is living in here. We start with the big clippers.", "Rub the beard to clear it"); shout("Better!", "#fff"); await wait(.5);
    await pass(6, 3, "", "Now the shape. Tidy, tidy.", "Clean up the edges"); shout("Nice!", "#fff"); await wait(.4);
    tools.clip.visible = false; buzzing.set(0); tool = tools.razor; tool.visible = true; tool.position.set(1.4, -1.6, .5); setPass(3, 0); drawLine(); guide.visible = bead.visible = true; line("Barber", "Now, the line. Nobody breathe.", 2.8); hint("Trace the gold line, slowly"); mode = "line"; await new Promise((r) => { wake = r; });
    hint(""); tool.visible = false; bead.visible = false; await wipe(); beard.stage = 0; tween(.5, (k) => { guide.material.opacity = 1 - k; });
    tally.razor = Math.round(clamp(100 - (err / Math.max(1, errN)) * 330, 41, 100)); buzzing.stop();
    fx.flash = 1; glint = 0; hiss(.4, { f: 5000, v: .3 }); [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .5, { type: "triangle", v: .2, at: i * .09 })); shout("SHARP!", "#ffd75e"); E.say("Sharp!", { pitch: .8, rate: .9 }); E.kickIcon(8); E.hushLine(); await wait(1.3);
    // hold on the finished shape up: a slow push in and a proud little turn, nothing over his face
    const zs = cam.position.z; await tween(2.6, (k) => { cam.position.z = lerp(zs, zs * .84, k); cam.position.y = -.1 * k; head.mesh.rotation.y = Math.sin(k * Math.PI * 2) * .16; }); await wait(.35);
    // dive into the line itself
    const q = pts[44], z0 = cam.position.z; hiss(1.1, { f: 200, to: 5000, v: .35 }); tone(80, 1.1, { to: 640, type: "sawtooth", v: .16 });
    await tween(1.1, (k) => { const u = k * k * k; cam.position.set(q.x * Math.min(1, k * 1.5), q.y * Math.min(1, k * 1.5), lerp(z0, .3, u)); fx.zoom = Math.sin(k * 1.57) * .55; fx.flash = u; }, (k) => k); fx.flash = 1; await wait(.03); return [true, s];
}

// ---------- 6. through the lens ----------
// more: people he could still go and see. Resolves with "show" or whoever was picked.
export async function party(ready, more = []) {
    const s = new T.Scene(), cam = camera(50, 0, 1.75, 7, 0, 1.35, 0); s.background = new T.Color("#0a0a1c"); s.fog = new T.Fog("#1a1430", 16, 50); s.environment = P.env("night", NIGHT); s.environmentIntensity = .95; s.add(new T.HemisphereLight("#ffe9d2", "#5a3024", 1.5));
    const key = new T.SpotLight("#fff0d2", 90, 16, .7, .6, 1.6); key.position.set(1.5, 7, 5.5); key.target.position.set(0, .8, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.001; s.add(key, key.target);
    const tm = P.tarmac(); tm.wrapS = tm.wrapT = T.RepeatWrapping; tm.repeat.set(5, 5); const fl = mesh(new T.PlaneGeometry(26, 26), std({ map: tm, roughness: .2, transparent: true, opacity: .66 }), 0, 0, 0, false); fl.rotation.x = -Math.PI / 2; s.add(fl);
    const real = new T.Group(), magic = new T.Group(); s.add(real, magic); // the street as it is, and as it looks through the lens
    for (const [img, x, z, ry, w, h] of [["party.webp", .1, -5.2, 0, 7.6, 5.5], ["ernight.webp", -5.2, -1.8, 1.15, 7, 5.4], ["spits.webp", 4.6, -2.6, -1.0, 4, 5.2]]) for (const f of [1, -1]) { const m = new T.MeshBasicMaterial({ map: tex(img), side: T.DoubleSide, fog: false }); m.color.setScalar(f > 0 ? 1.15 : .7); const q = new T.Mesh(new T.PlaneGeometry(w, h), m); q.position.set(x, f * h / 2, z); q.rotation.y = ry; q.scale.y = f; real.add(q); }
    const wall = P.bricks("#5b2c28", "#6d352d", "#241716"); wall.wrapS = wall.wrapT = T.RepeatWrapping; wall.repeat.set(5, 3); real.add(mesh(new T.PlaneGeometry(16, 9), std({ map: wall, roughness: .9 }), 0, 9.3, -5.3, false));
    for (const [a, b, c, x, y] of [["حلاق", "BARBER", "#ff2d8a", -1.5, 6.5], ["شيشة", "SHISHA", "#2de2ff", 1.5, 6.5]]) { const n = P.neon(a, b, c); n.scale.multiplyScalar(1.25); n.position.set(x, y, -5.1); real.add(n); }
    // Domes, palms, lanterns, a rug and a camel
    const night = new T.MeshBasicMaterial({ map: P.skyline(), fog: false, side: T.DoubleSide }); for (const d of [-1, 0, 1]) { const sky = new T.Mesh(new T.PlaneGeometry(13.4, 13.4), night); sky.position.set(-1.15 + d * 13.39, 4.5, -7.5); if (d) sky.scale.x = -1; magic.add(sky); } const carpet = P.rug(4.6, 6.4); carpet.position.z = .7; magic.add(carpet);
    const palms = [[-2.35, -3.4, 5], [2.3, -3.9, 5.6], [-3.9, -1.8, 4.6], [3.9, -1.6, 4.4]].map(([x, z, h]) => { const p = P.palm(h); p.position.set(x, 0, z); magic.add(p); return p; }), wires = [-7.4, 0, 7.4].map((x) => { const g = P.garland(7.4); g.position.set(x, 4.55, -2.2); magic.add(g); return g; });
    const hello = P.neon("أهلاً وسهلاً", "", "#ffb62e", 768, 260, 1.25); hello.scale.set(3.3, 3.3, 1); hello.position.set(0, 3.55, -3.6); magic.add(hello); const camel = P.camel(); camel.scale.setScalar(1.32); camel.position.set(1.15, 0, -3.1); camel.rotation.y = -.35; magic.add(camel);
    // festoon lights
    const cols = ["#ffcf6b", "#ff5a6e", "#4fd8ff", "#7df0a9"], bulbs = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { const b = glow(cols[(i + r) % 4], .3, 1.6); const u = i / 12 * 2 - 1; b.position.set(u * 3.6, 4.1 + u * u * .8 + r * .12, -3 + r * 1.3); b.userData.i = i + r; bulbs.push(b); s.add(b); }
    const cars = [["#b6f500", -2.7], ["#ff6a00", 2.7]].map(([c, x]) => { const k = P.supercar(c); k.scale.setScalar(1.15); k.position.set(x, 0, -2.6); k.rotation.y = x < 0 ? .5 : -.5; s.add(k); return k; }), pipes = [-1, 1].map((d) => { const h = P.shisha(d < 0 ? "#17b978" : "#c026d3"); h.position.set(d * 1.75, 0, 1.15); s.add(h); return h; });
    const pod = mesh(new T.CylinderGeometry(.62, .7, .3, 48), P.chrome(), 0, .15, .5); s.add(pod); const rim = mesh(new T.TorusGeometry(.64, .025, 10, 60), new T.MeshBasicMaterial({ color: new T.Color("#ffc04a").multiplyScalar(2.6) }), 0, .3, .5, false); rim.rotation.x = Math.PI / 2; s.add(rim);
    beard.stage = beard.shown = 0; const sam = E.makeSammer(s, .82, 1.5); sam.root.position.set(0, .3, .5); sam.head.light("#cfc0b2", "#8c7458", [.4, .6, .7], "#a8743a", [-.8, .4]);
    // the crowd: neighbours, the barber, an estate agent, and one familiar face
    const spots = [[-1.55, .2], [1.5, .15], [-1.0, -.75], [1.0, -.8], [-.2, -1.25], [-1.85, -1.1], [1.85, -1.15], [.62, -1.7]], gather = (home, who) => spots.map(([x, z], i) => { const f = who(i); f.group.scale.setScalar(i === 1 ? 1.45 : 1.4); f.group.position.set(x, 0, z); f.home = [x, z]; f.away = Math.PI + (i % 3 - 1) * .4; f.turn = 0; f.want = 0; f.p = i * .7; home.add(f.group); return f; }), locals = gather(real, (i) => i === 1 ? E.makeBarber() : i === 5 ? E.makeAgent() : E.makeLocal(i)), guests = gather(magic, E.makeGuest); let crew = locals;
    const gnome = new T.Mesh(new T.PlaneGeometry(.66, .96), new T.MeshBasicMaterial({ map: tex("gnome.webp"), transparent: true, alphaTest: .35 })); gnome.position.set(-.98, .4, 1.25); s.add(gnome);
    const NC = 420, paper = new T.InstancedMesh(new T.PlaneGeometry(.05, .085), new T.MeshBasicMaterial({ side: T.DoubleSide }), NC), cs = Array.from({ length: NC }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, r: rand(0, 6) })), cm = new T.Matrix4(), cq = new T.Quaternion(), ce = new T.Euler(), cv = new T.Vector3(), one = new T.Vector3(1, 1, 1); for (let i = 0; i < NC; i++) paper.setColorAt(i, new T.Color(pick(["#ffd24a", "#ff4d5e", "#38e07b", "#4fd8ff", "#ffffff", "#c9b0dc"])).multiplyScalar(1.15)); paper.frustumCulled = false; s.add(paper); let ci = 0;
    const burst = (n, x = 0, y = 1.6) => { for (let i = 0; i < n; i++) Object.assign(cs[ci++ % NC], { x: x + rand(-.3, .3), y, z: rand(.2, .9), vx: rand(-2.3, 2.3), vy: rand(2.4, 5.6), vz: rand(-1.2, 1.6) }); };
    const glint = E.star(); glint.renderOrder = 9; s.add(glint); const JOY = ["Mashallah!", "Who did your line?", "ما شاء الله", "Look at that fade!", "Habibi!", "Too sharp!", "Yalla!", "What a trim!"];
    // His own private raincloud, for as long as nobody is looking
    const cloud = new T.Group(), wisps = Array.from({ length: 7 }, (_, i) => { const w = mesh(new T.SphereGeometry([.2, .27, .31, .25, .18, .2, .22][i], 24, 18), vinyl("#a9b3c6", { roughness: .8, clearcoat: 0 }), [-.47, -.25, .03, .3, .5, -.1, .17][i], [-.03, .07, .13, .06, -.02, -.05, -.05][i], [0, 0, -.03, 0, 0, .1, .1][i], false); cloud.add(w); return w; }); s.add(cloud); let gloom = 0;
    const rain = Array.from({ length: 34 }, () => { const d = new T.Mesh(new T.PlaneGeometry(.014, .13), new T.MeshBasicMaterial({ color: "#cfe6ff", transparent: true, opacity: 0, depthWrite: false })); d.renderOrder = 7; d.userData = { x: rand(-.5, .5), k: Math.random(), z: Math.random() < .5 ? .3 : -.2 }; s.add(d); return d; });
    let mode = "cold", beat = 0, joyT = 0, joyI = 0, hop = 0, toss = 0, cx = 0, close = 0, tune = null; fx.grey = 1; fx.zoom = 0; fx.warm = 0; fx.lens = 9;
    E.show(s, cam, (dt, t) => {
        const hot = mode === "hot"; beat += dt / .54; const b = beat * Math.PI, pump = Math.abs(Math.sin(b));
        crew.forEach((f, i) => {
            f.turn += (f.want - f.turn) * Math.min(1, dt * 7); f.group.rotation.y = lerp(f.away, Math.atan2(-f.home[0], .5 - f.home[1]) * .45, f.turn); const g = f.parts;
            if (hot) { f.group.position.y = Math.abs(Math.sin(b + (i % 2) * .4)) * .13 + toss * .02; const up = toss > 0 ? 2.75 : 1.5 + Math.sin(b + f.p) * .9; g.armL.rotation.z = -up; g.armR.rotation.z = up; g.legL.rotation.x = Math.max(0, Math.sin(b)) * -.7; g.legR.rotation.x = Math.max(0, -Math.sin(b)) * -.7; f.group.rotation.z = Math.sin(b) * .07; f.head.rotation.z = Math.sin(b + f.p) * .13; } else f.head.rotation.x = (1 - f.turn) * .12;
        });
        const p = sam.fig.parts; hop = Math.max(0, hop - dt * 2.2); toss = Math.max(0, toss - dt);
        if (hot) {
            const fly = toss > 0 ? Math.abs(Math.sin(toss * 2.6)) * .95 : 0; sam.root.position.y = .3 + pump * .09 + fly + Math.sin(hop * Math.PI) * .45; sam.root.rotation.y = Math.sin(b * .5) * .5 + (hop > 0 ? hop * 6.28 : 0); sam.lean.rotation.z = Math.sin(b) * .12; p.armL.rotation.z = -1.7 - Math.sin(b) * 1.0; p.armR.rotation.z = 1.7 - Math.sin(b) * 1.0; p.foreL.rotation.x = p.foreR.rotation.x = -.6 - pump * .5; p.legL.rotation.x = -Math.max(0, Math.sin(b)) * .9; p.legR.rotation.x = -Math.max(0, -Math.sin(b)) * .9; sam.head.tilt = Math.sin(b) * .14; sam.head.spring.y += pump * .002;
            bulbs.forEach((g) => g.scale.setScalar(.22 + .2 * Math.max(0, Math.sin(b * 2 + g.userData.i)))); gnome.position.y = .4 + pump * .16; gnome.rotation.z = Math.sin(b) * .16; cars.forEach((c, i) => { c.position.y = Math.max(0, Math.sin(b * 2 + i * 3)) * .09; });
            joyT -= dt; if (joyT < 0) { joyT = 1.15; const f = crew[(joyI * 3 + 1) % crew.length]; E.pop(JOY[joyI++ % JOY.length], f.group.position.clone().setY(2.35)); } if (Math.random() < dt * 14) burst(2, rand(-1.8, 1.8), 4.4);
            cx += (Math.sin(t * .42) * 1.5 - cx) * dt * 2; close += ((Math.sin(t * .55) > .55 ? 1 : 0) - close) * dt * 2.4; cam.position.set(cx * (1 - close * .5), lerp(1.95, 1.75, close), lerp(6.1, 3.5, close) - pump * .1); cam.lookAt(0, lerp(1.4, 1.5, close), 0);
        } else {
            // head down, shoulders gone, and it is raining on nobody else
            const down = mode === "cold" ? gloom : 0; sam.fig.stand(); sam.head.tilt = .04 + down * .2 + Math.sin(t * 1.1) * .02; sam.lean.rotation.x = down * .16; p.armL.rotation.z = -.11 + down * .09; p.armR.rotation.z = .11 - down * .09; p.armL.rotation.x = p.armR.rotation.x = -.2 * down;
        }
        cloud.visible = gloom > .01; rain.forEach((d) => { d.visible = gloom > .3; if (!d.visible) return; const u = d.userData; u.k = (u.k + dt * 1.5) % 1; d.position.set(u.x, lerp(cloud.position.y - .12, .32, u.k), .5 + u.z); d.material.opacity = Math.min(1, (gloom - .3) * 1.6) * .85; });
        if (cloud.visible) { cloud.position.set(Math.sin(t * .9) * .05, 2.78 + (1 - gloom) * .4, .5); cloud.scale.setScalar(.001 + gloom); wisps.forEach((w, i) => { w.scale.setScalar(1 + Math.sin(t * 1.6 + i * 1.7) * .04); }); }
        if (hot) { camel.position.y = Math.max(0, Math.sin(b * .5)) * .06; camel.neck.rotation.x = Math.sin(b) * .13; camel.head.rotation.z = Math.sin(b * .5) * .16; palms.forEach((q, i) => { q.rotation.z = Math.sin(b * .5 + i) * .035; }); wires.forEach((q, i) => { q.rotation.x = Math.sin(b * .5 + i) * .07; }); }
        if (glint.k > 0) { glint.k = Math.max(0, glint.k - dt * 1.1); } const gk = hot ? Math.max(0, Math.sin(t * 2.1)) ** 6 : glint.k || 0; glint.position.copy(sam.head.mesh.position); glint.position.x += -.14; glint.position.y += .19; glint.position.z += .1; glint.scale.setScalar(.001 + Math.sin(gk * Math.PI * (hot ? .5 : 1)) * .75); glint.material.rotation = t * .4;
        cs.forEach((c, i) => { if (c.y > -1) { c.vy -= 5 * dt; c.vx *= 1 - dt; c.vy = Math.max(c.vy, -1.1); c.x += (c.vx + Math.sin(t * 3 + i) * .3) * dt; c.y += c.vy * dt; c.z += c.vz * dt * .6; c.r += dt * 6; } cm.compose(cv.set(c.x, c.y, c.z), cq.setFromEuler(ce.set(c.r, c.r * .7, i)), one); paper.setMatrixAt(i, cm); }); paper.instanceMatrix.needsUpdate = true;
        pipes.forEach((h) => h.tick(dt)); sam.update(dt, cam);
    }, { bloom: .45, vignette: .5 });
    debug.sam = sam; await ready(); await wait(.08); magic.visible = false; // drawn once behind the white flash, so there is no hitch when it is needed
    await wait(1); tween(1.6, (k) => { gloom = k; }); [392, 370, 349.2, 329.6].forEach((f, i) => tone(f, i === 3 ? 1.3 : .42, { type: "triangle", v: .17, at: .1 + i * .44, to: i === 3 ? 311 : undefined })); hiss(4.2, { f: 2600, v: .05, at: .8 }); const far = cam.position.z; tween(4.6, (k) => { cam.position.z = lerp(far, 5.5, k); cam.lookAt(0, 1.42, 0); });
    await wait(.5); line("Sammer", "All that, and nobody's even looking.", 0); await wait(4.2); E.holdLine();
    line("Barber", "You're looking with the wrong eyes. Here, use mine.", 0); await E.button("Look through the Arab lens"); E.hushLine();
    // the lens comes up to your eye, and through it the street is somewhere else entirely
    real.visible = false; magic.visible = true; crew = guests; gloom = 0; s.fog.color.set("#4a1f5e"); cars.forEach((c) => c.traverse((o) => { if (o.material && o.material.isMeshPhysicalMaterial && o.material.metalness > .1) { o.material.color.set("#f0b429"); o.material.metalness = .75; } })); cars[1].visible = false; fx.flash = .5;
    fx.grey = 0; fx.warm = 1; fx.lens = .01; tone(330, 1.6, { type: "triangle", v: .2, to: 660 }); [0, 1, 4, 5, 7].forEach((n, i) => tone(293.7 * 2 ** (n / 12), .5, { type: "triangle", v: .15, at: .15 + i * .11 }));
    const p0 = cam.position.z; await tween(1.2, (k) => { fx.lens = lerp(.01, .2, k); cam.position.z = lerp(p0, 4.6, k); cam.lookAt(0, 1.5, 0); }); glint.k = 1; tone(1760, .5, { v: .16 }); tone(2637, .7, { v: .12, at: .08 }); await wait(.55);
    crew[2].want = 1; E.pop("Wait…", crew[2].group.position.clone().setY(2.2)); await wait(.75); crew[3].want = 1; E.pop("Is that a fresh line?", crew[3].group.position.clone().setY(2.35)); await wait(.95);
    crew.forEach((f) => { f.want = 1; }); hiss(.7, { f: 300, to: 6000, v: .3 }); await tween(.55, (k) => { fx.lens = .2 + k * k * 1.3; fx.zoom = Math.sin(k * Math.PI) * .3; }); fx.lens = 9; fx.zoom = 0; fx.flash = .8; mode = "hot"; sam.lean.rotation.x = 0; shout("RESPECT", "#ffd75e", false, "احترام"); E.trill(1.5, .35); E.say("Respect!", { pitch: .7, rate: .85 }); tune = E.music(true); burst(170); E.kickIcon(9); E.buzzPhone([60, 50, 60, 50, 140]);
    const off = E.onTap(() => { if (toss <= 0) hop = hop > .3 ? hop : 1; burst(34); sam.head.kick(pick([-3, 3]), 1); hiss(.18, { f: 1800, v: .25 }); }); hint("Tap to dance", "tap"); await wait(6.4); hint(""); toss = 3.62; shout("OPA!", "#ffd75e"); E.trill(1.3, .3); E.say("Opa!", { pitch: .7, rate: .85 }); burst(160); await wait(4.6);
    line("Sammer", more.length ? "Best day of my life. Someone has to see this line." : "Best day of my life. Right, I've got a comedy night to get to.", 0); const to = await E.choose([{ id: "show", text: "Off to the show" }, ...more]); E.hushLine(); off(); tune.stop(); await tween(.4, (k) => { fx.warm = 1 - k; }); fx.warm = 0; return [to, s];
}

// ---------- 7. the comedy night ----------
export async function gig(ready) {
    document.getElementById("hud").style.opacity = 0; const s = new T.Scene(), cam = camera(44, 0, 1.55, 6.9, 0, .28, 0); s.background = new T.Color("#090811"); s.environment = P.env("night", NIGHT); s.environmentIntensity = .5; s.add(new T.HemisphereLight("#cdbcff", "#3a2018", .55));
    const wall = P.bricks("#6e2f27", "#84392e", "#2d1a18"); wall.wrapS = wall.wrapT = T.RepeatWrapping; wall.repeat.set(5, 4); s.add(mesh(new T.PlaneGeometry(12, 9), std({ map: wall, roughness: .85, bumpMap: wall, bumpScale: 1.5 }), 0, 3, -1.7, false));
    const wood = E.paint(512, 512, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = pick(["#5b3a24", "#6a4429", "#4e301d"]); g.fillRect(i * 64, 0, 62, 512); } E.speckle(g, 512, 512, 4000, ["rgba(0,0,0,.2)", "rgba(255,220,170,.08)"], 5); }, { repeat: [3, 3.5] }), fl = mesh(new T.PlaneGeometry(12, 14), std({ map: wood, roughness: .35 }), 0, 0, 4, false); fl.rotation.x = -Math.PI / 2; s.add(fl);
    const spot = new T.SpotLight("#fff2dc", 130, 14, .36, .45, 1.6); spot.position.set(.6, 6.5, 4.2); spot.target.position.set(0, .7, 0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.001; s.add(spot, spot.target);
    const beam = glow("#ffe9c4", 6, .16); beam.position.set(0, 2.4, -.9); s.add(beam);
    const n = P.neon("COMEDY", "TONIGHT", "#ff2d8a", 768, 340, 1.35); n.scale.set(2.5, 2.5, 1); n.position.set(0, 2.72, -1.6); s.add(n); const steel = P.chrome(); s.add(mesh(new T.CylinderGeometry(.2, .24, .03, 32), steel, .52, .015, .3)); s.add(mesh(new T.CylinderGeometry(.013, .013, 1.12, 12), steel, .52, .57, .3)); const mic = mesh(new T.CapsuleGeometry(.032, .12, 6, 16), vinyl("#17181c"), .47, 1.17, .34); mic.rotation.z = .9; s.add(mic); s.add(mesh(new T.SphereGeometry(.055, 20, 16), std({ color: "#c9ccd2", metalness: .9, roughness: .45 }), .4, 1.22, .34));
    const st = vinyl("#7a4a28"); s.add(mesh(new T.CylinderGeometry(.2, .2, .05, 28), st, -.8, .74, -.4)); for (const a of [0, 2.1, 4.2]) { const l = mesh(new T.CylinderGeometry(.017, .02, .76, 8), st, -.8 + Math.cos(a) * .15, .37, -.4 + Math.sin(a) * .15); s.add(l); } s.add(mesh(new T.CylinderGeometry(.045, .04, .12, 20), new T.MeshPhysicalMaterial({ color: "#cfe8ff", roughness: .05, clearcoat: 1, transparent: true, opacity: .55 }), -.8, .83, -.4));
    beard.stage = beard.shown = 0; const sam = E.makeSammer(s, .88, 1.42); sam.root.position.set(-.05, 0, .1); const fat = tally.fat; if (fat > 0) sam.fat(fat); const far = 6.4 + fat * 1.6, high = 1.35; cam.position.z = far; cam.lookAt(0, high, 0); sam.head.light("#c4b7ad", "#a48d72", [.4, .8, .6], "#a02a66", [-.8, .4]);
    E.show(s, cam, (dt, t) => { const p = sam.fig.parts; sam.fig.stand(); p.armR.rotation.z = .5 + fat * .7 + Math.sin(t * 2.2) * .25; if (fat > 0) sam.jelly.v += Math.sin(t * 2.2) * dt * 4; p.armR.rotation.x = -.8 + Math.sin(t * 1.7) * .2; p.foreR.rotation.x = -.9; p.armL.rotation.z = -.25 - fat * .7 - Math.max(0, Math.sin(t * 1.1)) * .5; sam.head.tilt = Math.sin(t * 1.9) * .05; sam.lean.rotation.z = Math.sin(t * 1.1) * .03; sam.update(dt, cam); }, { bloom: .5, vignette: .6 });
    await ready();
    // a small room clapping him on, and a good look at him before the listings come up
    for (let k = 0; k < 110; k++) { const u = Math.random(); hiss(rand(.02, .05), { f: rand(900, 2600), q: 1.4, v: .3 * (1 - u * .8), at: u * u * 3.2 }); }
    await wait(1.9); tween(1.1, (k) => { cam.position.z = lerp(far, 6.9 + fat * .9, k); cam.lookAt(0, lerp(high, .28 - fat * .3, k), 0); });
    return [true, s];
}
