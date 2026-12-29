// The wrong train. Real connections take Sammer to Dagenham Heathway (Rob) or South Tottenham (Ridwan). They feed him.
import * as T from "./three.js";
import * as E from "./engine.js";
import * as P from "./props.js";
const { $, clamp, lerp, rand, pick, tween, wait, tex, mesh, vinyl, fx, line, hint, shout, tone, hiss } = E;
// Twelve things get thrown. Tap nine of them out of the air and he leaves as he came; fewer, and he is fed.
const SERVED = 12, ENOUGH = 9; let taught = false;
const ringTex = E.shared(128, 128, (g) => { g.lineWidth = 15; g.strokeStyle = "rgba(20,24,58,.55)"; g.beginPath(); g.arc(64, 64, 53, 0, 7); g.stroke(); g.lineWidth = 8; g.strokeStyle = "#ffe14d"; g.beginPath(); g.arc(64, 64, 53, 0, 7); g.stroke(); });
const std = P.std, linear = (k) => k, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- connections ----------
// From TfL's journey planner, weekday evening, January 2027: line, stops, where you get off.
const COLOURS = { Metropolitan: "#9b0056", Jubilee: "#8d949a", Victoria: "#0098d4", District: "#007d32", Central: "#e1251b", Circle: "#e8bd00", Hammersmith: "#f3a9bb", Suffragette: "#5bbd72", Mildmay: "#0077ad", Walk: "#14183a" };
const KX = "King's Cross", SEVEN = [["Victoria", 3, "Seven Sisters"], ["Walk", 0, "South Tottenham"]], GOSPEL = [["Suffragette", 4, "South Tottenham"]], END = "Dagenham Heathway";
const ROUTES = {
    Uxbridge: { tot: [74, [["Metropolitan", 16, KX], ...SEVEN]], dag: [87, [["Metropolitan", 12, "Finchley Road"], ["Jubilee", 15, "West Ham"], ["District", 7, END]]], why: "I got a train back but fell asleep and missed Baker Street." },
    Stanmore: { tot: [51, [["Jubilee", 9, "West Hampstead"], ["Mildmay", 3, "Gospel Oak"], ...GOSPEL]], dag: [75, [["Jubilee", 25, "West Ham"], ["District", 7, END]]], why: "I got the train back but changed at the wrong station." },
    Amersham: { tot: [80, [["Metropolitan", 17, KX], ...SEVEN]], dag: [93, [["Metropolitan", 21, "Liverpool Street"], ["Central", 2, "Mile End"], ["District", 10, END]]], why: "I got a train back but fell asleep and missed Baker Street." },
    Barking: { tot: [19, [["Suffragette", 7, "South Tottenham"]]], dag: [6, [["District", 3, END]]], why: "I tried to get back from Barking but got on another wrong train." },
    Aldgate: { tot: [36, [["Circle", 5, KX], ...SEVEN]], dag: [35, [["Walk", 0, "Aldgate East"], ["District", 13, END]]], why: "I tried to get back from Aldgate but changed onto the wrong line." },
    Watford: { tot: [74, [["Metropolitan", 15, KX], ...SEVEN]], dag: [88, [["Metropolitan", 19, "Liverpool Street"], ["Central", 2, "Mile End"], ["District", 10, END]]], why: "I got a train back but fell asleep and missed Baker Street." }
};
// Going round on purpose after the party, from Edgware Road
const VISITS = { tot: [35, [["Hammersmith", 4, KX], ...SEVEN]], dag: [51, [["Hammersmith", 9, "Aldgate East"], ["District", 13, END]]] };
// Photo positions below are pixels in the original picture; every layer has 110 extra pixels of sky on top.
const HOSTS = {
    dag: { name: "Rob", place: END, w: 1402, h: 1122, focus: 735, roof: 590, mouth: [705, 440], ground: "#77787c", brick: ["#6b4a3c", "#7d5644", "#55392e"], foods: [["food-chicken.webp", .62, "+1,900 kcal"], ["food-jar.webp", .6, "+4,520 kcal"], ["food-chicken.webp", .7, "+2,100 kcal"]], hands: [[985, 440], [455, 330]], pour: [455, 320], goo: ["#3a1a0a", "#4d240e", "#2c1206"], glossy: true,
        omen: "Why is the roof dripping?", hello: "SAMMER! You're skin and bones.", pitch: "Nutella chicken. My own recipe.", push: "One more. For the journey.", last: "Finish the jar. FINISH THE JAR.", no: ["I've eaten!", "That's chicken!", "Rob, no"], verdict: "Nutella chicken", food: "Nutella chicken", tease: "Yeah, you're watching your weight…", gutted: "You don't like my cooking?", bye: "He'll be back. They always come back." },
    tot: { name: "Ridwan", place: "South Tottenham", w: 1448, h: 1086, focus: 800, roof: 500, mouth: [815, 300], ground: "#5d5e63", brick: ["#8a6a4c", "#1f2f6b", "#e8762b"], foods: [["food-masala.webp", .66, "+1,150 kcal"], ["food-masala.webp", .58, "+1,150 kcal"], ["food-masala.webp", .72, "+1,150 kcal"]], hands: [[1180, 380], [600, 210]], pour: [600, 215], goo: ["#c8561a", "#e0701f", "#a83e10"], glossy: false,
        omen: "Is it raining paprika?", hello: "SAMMER! You look hungry, bro.", pitch: "Just a pinch of tandoori masala.", push: "That was a pinch. This is a handful.", last: "Whole bag. WHOLE BAG.", no: ["I've eaten!", "My eyes!", "Ridwan, no"], verdict: "Tandoori masala", food: "tandoori masala", tease: "Yeah bro, you're watching your weight…", gutted: "Bro. I marinated that for two days.", bye: "Text me when you're home, bro!" }
};
// A wrong train leads to one of them, in a random order, never the same one twice running.
let left = [], last = "", met = new Set();
export const shuffle = () => { left = Math.random() < .5 ? ["dag", "tot"] : ["tot", "dag"]; met = new Set(); };
export const next = () => (last = left.shift() || (last === "dag" ? "tot" : "dag"));
// Whoever he has not met yet, for the end of the night
export const unmet = () => ["tot", "dag"].filter((w) => !met.has(w)).map((w) => ({ id: w, text: `Visit ${HOSTS[w].name}`, img: `${w}-face.webp` }));
export const host = (w) => HOSTS[w];
// The pictures it takes to visit one of them
export const pictures = (w) => ["face", "sky", "giant", "front"].map((k) => `${w}-${k}.webp`).concat(HOSTS[w].foods.map((f) => f[0]));
// Who is up next, so his pictures can be fetched before a wrong train is taken
export const coming = () => left[0] || (last === "dag" ? "tot" : "dag");

// Draws the journey on the carriage doors, one connection at a time. Tap to hurry him up.
async function ride(from, who, roll, visit) {
    const [mins, legs] = visit ? VISITS[who] : ROUTES[from][who], H = HOSTS[who], ol = $("plan").querySelector("ol"); let speed = 1; const off = E.onTap(() => { speed = 3.2; });
    const items = [], head = document.createElement("img"); ol.innerHTML = ""; head.alt = ""; head.src = `img/${E.HEADS[Math.round(E.beard.stage)]}`; $("planfrom").textContent = visit ? `${from} to ${H.place}` : `${from} to… somewhere`; $("plantime").textContent = "";
    [[null, 0, from], ...legs].forEach(([, , stop], i) => {
        const li = document.createElement("li"), leg = legs[i]; li.append(stop);
        if (leg) { const b = document.createElement("i"), s = document.createElement("small"); s.textContent = leg[0] === "Walk" ? "Walk" : `${leg[0] === "Hammersmith" ? "Hammersmith & City" : leg[0]} line, ${leg[1]} stops`; li.style.setProperty("--c", COLOURS[leg[0]]); li.className = leg[0] === "Walk" ? "walk" : /Suff|Mild/.test(leg[0]) ? "over" : ""; li.append(b, s); }
        ol.append(li); items.push(li);
    });
    ol.append(head); items[0].classList.add("at");
    return async () => {
        roll.set(.4, 1); line("Sammer", visit ? `${H.name} has to see this line. Five minutes, then the show.` : `${ROUTES[from].why} Now I'm heading to ${H.place}.`, 0); const hurry = async (secs, f) => { let k = 0; while (k < 1) { await tween(.03, () => {}, linear); k = Math.min(1, k + .033 * speed / secs); f(k); } };
        await hurry(1.1, () => {});
        for (let i = 0; i < legs.length; i++) {
            const y0 = items[i].offsetTop, y1 = items[i + 1].offsetTop; roll.set(.55, 1.5);
            await hurry(.95, (k) => { const e = E.ease(k); items[i].style.setProperty("--k", e); head.style.transform = `translateY(${lerp(y0, y1, e)}px) rotate(${Math.sin(k * 22) * 5}deg)`; });
            items[i + 1].classList.add("at"); tone(i === legs.length - 1 ? 520 : 780, .16, { v: .16 }); roll.set(.3, .8); await hurry(.22, () => {});
        }
        $("planfrom").textContent = `${from} to ${H.place}`; $("plantime").textContent = visit ? `${mins} minutes. He'll be so pleased.` : `${mins} minutes. The wrong way.`; await hurry(1.1, () => {}); off();
    };
}

// ---------- the ambush ----------
// visit is for going round on purpose: how fat he already is, and who else he could see after. Otherwise it is back to the platform.
// Resolves with how fat he left, from 0 to 1, and after a visit where he is off to next.
export async function detour(from, who, home, ready, visit) {
    const start = visit ? visit.fat : 0; met.add(who);
    const H = HOSTS[who], s = new T.Scene(), cam = new T.PerspectiveCamera(50, E.view.w / E.view.h, .05, 60); cam.position.set(0, 1.5, 5.6); E.setFace(H.name, `img/${who}-face.webp`);
    s.background = new T.Color(who === "dag" ? "#5b93e4" : "#4f93e8"); s.environment = P.env("studio"); s.environmentIntensity = .55; const hemi = new T.HemisphereLight("#dcebff", "#77706a", 1.5), sun = new T.DirectionalLight("#fff0d8", 1.35); sun.position.set(3, 7, 5); s.add(hemi, sun);

    // The photo, in three layers: sky, giant, station. Its foot meets the 3D pavement.
    const Z = -7, dist = 5.6 - Z, seen = 2 * dist * Math.tan(25 * Math.PI / 180), wide = seen * E.view.w / E.view.h, full = H.h + 110, high = clamp(wide * 1.05 * full / H.w, 7.75, 10.5), W = high * H.w / full, foot = Math.min(0, 7.7 - high), room = Math.max(0, W / 2 - wide * .53);
    const midX = clamp((H.focus / H.w - .5) * W, -room, room), at = ([x, y], z = 0) => new T.Vector3((x / H.w - .5) * W - midX, foot + high * (1 - (y + 110) / full), Z + z);
    const layer = (name, order, clear) => { const m = new T.Mesh(new T.PlaneGeometry(W, high), new T.MeshBasicMaterial({ map: tex(name), transparent: clear, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = order; if (W < wide * 1.05 && order !== -8) for (const d of [-1, 1]) { const q = new T.Mesh(m.geometry, m.material); q.scale.x = -1; q.position.x = d * W; q.renderOrder = order; m.add(q); } return m; };
    const sky = layer(`${who}-sky.webp`, -9, false), front = layer(`${who}-front.webp`, -6, true), giant = layer(`${who}-giant.webp`, -8, true), hinge = new T.Group(), hy = at([0, H.roof]).y, cy = foot + high / 2;
    sky.position.set(-midX, cy, Z); front.position.set(-midX, cy, Z + .02); hinge.position.set(0, hy, Z + .01); giant.position.set(-midX, cy - hy, 0); hinge.add(giant); s.add(sky, hinge, front); hinge.visible = false;
    const gt = E.paint(512, 512, (g, w, h) => { g.fillStyle = H.ground; g.fillRect(0, 0, w, h); E.speckle(g, w, h, 15000, ["rgba(255,255,255,.1)", "rgba(0,0,0,.14)", "rgba(40,40,48,.14)"], 3); }, { repeat: [9, 7] });
    const floor = mesh(new T.PlaneGeometry(34, 14), new T.MeshBasicMaterial({ map: gt, toneMapped: false }), 0, 0, Z + 7, false); floor.rotation.x = -Math.PI / 2; s.add(floor);
    const blend = new T.Mesh(new T.PlaneGeometry(Math.max(W, wide * 1.2), .55), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: E.paint(4, 64, (g) => { const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, H.ground + "00"); l.addColorStop(1, H.ground); g.fillStyle = l; g.fillRect(0, 0, 4, 64); }) })); blend.renderOrder = -5; blend.position.set(0, .275, Z + .04); s.add(blend);
    const gloom = (k) => { const v = lerp(1, .5, k); sky.material.color.setRGB(v * .95, v * .9, v * 1.05); front.material.color.setScalar(lerp(1, .72, k)); floor.material.color.setScalar(lerp(1, .68, k)); blend.material.color.copy(floor.material.color); hemi.intensity = lerp(1.5, 1, k); };

    // The weighing machine
    const scale = new T.Group(), led = E.paint(512, 128, () => {}), lc = led.image.getContext("2d"); let kg = 58, shownKg = -1, broken = false; s.add(scale);
    scale.add(mesh(E.box(1.25, .13, .8, .05), vinyl("#d9352f"), 0, .075, 0)); scale.add(mesh(E.box(1.1, .03, .66, .01), vinyl("#22252c", { roughness: .8 }), 0, .15, 0)); const read = mesh(new T.PlaneGeometry(.62, .155), new T.MeshBasicMaterial({ map: led, toneMapped: false }), 0, .14, .47, false), hood = mesh(E.box(.7, .2, .1, .03), vinyl("#1b1d24"), 0, .13, .41); read.rotation.x = -.12; scale.add(hood, read);
    const weigh = (text, colour) => { lc.fillStyle = "#050505"; lc.fillRect(0, 0, 512, 128); lc.fillStyle = colour; lc.font = "700 92px ui-monospace, monospace"; lc.textAlign = "center"; lc.textBaseline = "middle"; lc.fillText(text, 256, 68, 480); led.needsUpdate = true; };

    const sam = E.makeSammer(s, .82, 1.45); sam.root.position.set(-2.6, 0, 0); sam.head.light("#c2c4cc", "#8a8278", [.4, .7, .6], "#fff1dc", [.7, .5]); const mouth = new T.Vector3(), lips = mouth;
    // Things that fly: food you can bat away, bricks off the roof, dust, and the flood at the end
    const food = [], bricks = Array.from({ length: 26 }, () => { const b = mesh(new T.BoxGeometry(.3, .14, .16), vinyl(pick(H.brick), { roughness: .9, clearcoat: 0 }), 0, -9, 0, false); b.userData = { v: new T.Vector3(), w: 0 }; s.add(b); return b; });
    const puffs = Array.from({ length: 22 }, () => { const p = new T.Sprite(new T.SpriteMaterial({ map: E.smokeTex, color: who === "dag" ? "#cbb6a4" : "#e39a5c", transparent: true, depthWrite: false, opacity: 0 })); p.renderOrder = -4; p.userData = { t: 9 }; s.add(p); return p; });
    const N = H.glossy ? 520 : 700, flood = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), vinyl("#ffffff", H.glossy ? { roughness: .3, clearcoat: .55, envMapIntensity: .55 } : { roughness: 1, clearcoat: 0 }), N), drops = Array.from({ length: N }, () => ({ t: 9, x: 0, y: 0, z: 0, r: 0 })), m4 = new T.Matrix4(), qt = new T.Quaternion(), sv = new T.Vector3(), v3 = new T.Vector3(), c3 = new T.Color(); flood.frustumCulled = false; flood.renderOrder = 7; for (let i = 0; i < N; i++) flood.setColorAt(i, c3.set(pick(H.goo))); s.add(flood);
    const buttons = Array.from({ length: 4 }, () => { const b = mesh(new T.CylinderGeometry(.045, .045, .018, 18), vinyl("#ffffff"), 0, -9, 0, false); b.rotation.x = 1.5; b.userData = { v: new T.Vector3() }; s.add(b); return b; });

    let rise = 0, talk = 0, lunge = 0, fat = start, want = start, walking = true, pouring = false, pour = 0, sprinkle = 0, cloud = 0, gone = -1, saved = 0, eaten = 0, live = true, aim = null, tired = 0;
    const roll = E.rumble(), hand = (i) => at(H.hands[i], .3).applyMatrix4(new T.Matrix4().makeTranslation(0, (rise - 1) * 4.2, 0));
    const curve = (a, k, lift, side) => { const u = 1 - k, mouth = aim || lips; v3.set(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(sv.set(a.x * .6 + side, a.y + lift, -1.5), 3 * u * u * k).addScaledVector(sv.set(side * .8, mouth.y + (side ? .75 : 1.5), side ? 1.9 : 2.3), 3 * u * k * k).addScaledVector(mouth, k * k * k); return v3; };
    const gulp = (f) => { eaten++; want = Math.max(want, Math.min(.8, want + f.gain)); score(); sam.jelly.v += 3.2; sam.head.kick(pick([-3, 3]), 1.1); fx.shake = Math.max(fx.shake, .05); tone(190, .16, { to: 70, v: .5 }); hiss(.12, { f: 700, v: .3 }); E.buzzPhone(25); E.pop(f.kcal, v3.copy(mouth).add(sv.set(eaten % 2 ? .95 : -.95, .5 + (eaten % 3) * .3, 0)), "bad"); };
    const drop = (f) => { s.remove(f.m, f.ring); f.m.material.dispose(); f.ring.material.dispose(); food.splice(food.indexOf(f), 1); };
    function throwFood(i) {
        const [img, size, kcal] = H.foods[i % 3], h = i % 2, m = new T.Sprite(new T.SpriteMaterial({ map: tex(img), transparent: true, depthWrite: false })), im = tex(img).image; const ring = new T.Sprite(new T.SpriteMaterial({ map: ringTex, transparent: true, depthWrite: false, depthTest: false })); m.renderOrder = 8; ring.renderOrder = 9; s.add(ring); m.scale.set(size * im.width / im.height, size, 1); s.add(m);
        food.push({ m, w: m.scale.x, h: size, a: hand(h).clone(), t: 0, d: lerp(1.75, 1.1, clamp(i / 9)), side: (i % 2 ? -1 : 1) * rand(.35, 1.05), spin: rand(-5, 5), kcal, gain: .8 / 9, bat: null, ring, hold: !taught && i === 0 ? 3.4 : 0 }); lunge = 1; talk = Math.max(talk, .3); hiss(.35, { f: 500, to: 1800, v: .22 });
    }
    // Twelve dots along the bottom: green for batted away, red for swallowed
    const dots = $("bat").querySelector("ol"), score = () => { const need = ENOUGH - saved, full = eaten > SERVED - ENOUGH; $("bat").hidden = false; $("bat").className = need <= 0 ? "won" : full ? "lost" : ""; $("bat").firstElementChild.textContent = need <= 0 ? "That's enough!" : full ? "Too late, he's full" : `Tap the food! ${need} to go`; [...dots.children].forEach((d, i) => { d.className = i < saved ? "hit" : i < saved + eaten ? "ate" : ""; }); };
    dots.innerHTML = "<li></li>".repeat(SERVED);
    // Tap the food itself. The target is a fingertip wider than it looks.
    const slap = E.onTap((x, y) => {
        if (gone >= 0 || !food.length) return; const now = performance.now(), busy = now < tired; let f = null, near = 1; for (const q of food) { if (q.bat || q.t < .12) continue; const p = E.screen(q.m.position), d = Math.hypot(p.x - x, p.y - y) / Math.max(58, p.size * Math.max(q.w, q.h) * .72); if (d < near) { near = d; f = q; } } 
        // A swing at thin air takes a moment to recover from, so drumming on one spot gets nowhere
        if (!f || busy) { tired = now + 200 / E.stats.speed; if (!busy) { sam.fig.parts.armR.rotation.x = -1.6; hiss(.08, { f: 900, v: .14 }); } return; }
        f.bat = new T.Vector3(rand(3, 5) * (f.m.position.x < mouth.x ? -1 : 1), rand(2.5, 4.5), 1.5); f.ring.visible = false; f.hold = 0; taught = true; E.hand(null); saved++; score(); tone(620 + saved * 45, .09, { type: "square", v: .12 }); hiss(.1, { f: 2600, v: .4 }); E.buzzPhone(18); sam.fig.parts.armR.rotation.x = -2.6; sam.fig.parts.armL.rotation.x = -2.2; sam.head.kick(3, .4); E.sparkle(s, f.m.position, "#fff3c4", 10); E.pop(saved === ENOUGH ? "Enough!" : pick(["Smack!", "Nope", "No!", "I'm good"]), f.m.position, "good");
    });

    E.show(s, cam, (dt, t) => {
        // giant
        lunge *= Math.exp(-5 * dt); talk = Math.max(0, talk - dt); hinge.position.y = hy - (1 - rise) * 4.2; const g = 1 + Math.sin(t * 1.7) * .006 + lunge * .045 + (talk > 0 ? Math.abs(Math.sin(t * 17)) * .014 : 0); hinge.scale.set(g, g, 1); hinge.rotation.z = Math.sin(t * 1.1) * .008 + (talk > 0 ? Math.sin(t * 9) * .006 : 0) - lunge * .012;
        // Sammer
        fat += (want - fat) * Math.min(1, dt * 6); if (want > 0 || fat > 0) sam.fat(fat < .004 ? (fat = 0) : fat); if (walking) sam.fig.run(dt, 11); else { sam.fig.stand(); if (fat > .05) { sam.fig.parts.armL.rotation.x = Math.sin(t * 15) * .35; sam.fig.parts.armR.rotation.x = -Math.sin(t * 15) * .35; } }
        if (gone < 0) { sam.lean.rotation.z = Math.sin(t * 2.3) * .03 * (1 + fat * 2); sam.head.tilt = Math.sin(t * 1.7) * .04; } sam.update(dt, cam); mouth.copy(sam.head.mesh.position); mouth.y += .1; mouth.z += .12;
        kg = 58 + fat * 214; if (!broken && Math.round(kg) !== shownKg) { shownKg = Math.round(kg); weigh(`${shownKg} kg`, kg < 90 ? "#7df0a9" : kg < 150 ? "#ffb000" : "#ff4a3d"); } scale.scale.y = 1 - fat * .3; scale.position.x = broken ? Math.sin(t * 60) * .006 : 0;
        // food
        [...food].forEach((f) => { if (f.bat) { f.bat.y -= 9 * dt; f.m.position.addScaledVector(f.bat, dt); f.t += dt; f.m.material.rotation += 14 * dt; if (f.m.position.y < -.5) drop(f); return; } if (f.hold > 0 && f.t > .5) { f.hold -= dt; f.t += dt / f.d * .05; E.hand(f.m.position); if (f.hold <= 0) E.hand(null); } else f.t += dt / f.d; f.m.position.copy(curve(f.a, clamp(f.t), .3, f.side)); f.m.material.rotation = f.spin * f.t; const z = f.t > .86 ? lerp(1, .25, (f.t - .86) / .14) : 1; f.m.scale.set(f.w * z, f.h * z, 1); f.ring.position.copy(f.m.position); f.ring.scale.setScalar(Math.max(f.w, f.h) * 1.35 * z * (1 + Math.sin(t * 14) * .05)); f.ring.material.opacity = clamp((f.t - .12) * 8); if (f.t >= 1) { gulp(f); drop(f); } });
        if (pouring && !H.glossy && (cloud += dt) > .07) { cloud = 0; const p = puffs.reduce((a, b) => (b.userData.t > a.userData.t ? b : a)); curve(at(H.pour, .3), rand(.05, .95), 1.1, 0); p.position.copy(v3); p.renderOrder = 6; p.userData = { t: 0, x: rand(-.5, .5), y: rand(-.7, .1) }; }
        // dust, bricks, buttons
        puffs.forEach((p) => { const u = p.userData; if (u.t >= 1) { p.material.opacity = 0; return; } u.t += dt / 1.5; p.position.x += u.x * dt; p.position.y += u.y * dt; p.scale.setScalar(1 + u.t * 3); p.material.opacity = Math.sin(Math.min(1, u.t) * Math.PI) * .85; });
        bricks.concat(buttons).forEach((b) => { if (b.position.y < -3) return; b.userData.v.y -= 9.5 * dt; b.position.addScaledVector(b.userData.v, dt); b.rotation.x += 7 * dt; b.rotation.z += 5 * dt; });
        // the flood, and before it a light sprinkle from whatever is on the roof
        const src = v3.copy(at(H.pour, .3)); src.y -= (1 - rise) * 4.2; const sx = src.x, sy = src.y; pour += dt * (pouring ? N * (H.glossy ? .9 : .7) : sprinkle); let made = Math.floor(pour); pour -= made;
        drops.forEach((d, i) => {
            if (d.t >= 1 && made > 0) { made--; d.t = 0; d.fall = !pouring; d.x = d.fall ? rand(-2.4, 2.4) : rand(-1, 1); d.z = rand(-1, 1); d.r = H.glossy ? rand(.05, .1) : rand(.006, .02); d.y = d.fall ? at([0, H.roof]).y : 0; }
            if (d.t < 1) { d.t += dt / (d.fall ? .9 : 1.05); if (d.fall) sv.set(d.x, d.y * (1 - d.t * d.t), Z + .3); else { const e = Math.sin(d.t * Math.PI) * (H.glossy ? .12 : .42); curve(new T.Vector3(sx, sy, Z + .3), Math.min(1, d.t), 1.1, 0); v3.x += d.x * e; v3.y += d.z * e; if (d.t >= 1 && !aim) { sam.jelly.v += .12; } sv.copy(v3); } const r = d.t < 1 ? d.r * (d.fall ? .8 : 1) : .0001; m4.compose(v3.copy(sv), qt, sv.set(r, r * (H.glossy ? 1.5 : 1), r)); } else m4.makeScale(.0001, .0001, .0001);
            flood.setMatrixAt(i, m4);
        }); flood.instanceMatrix.needsUpdate = true;
    }, { bloom: .22, vignette: .5, threshold: 1.1 });

    // Everything that happens at once when a giant arrives
    const slam = () => {
        fx.shake = .34; fx.flash = .55; E.buzzPhone([120, 40, 200]); tone(62, 1.3, { type: "sawtooth", to: 26, v: .6 }); tone(44, 1.6, { to: 24, v: .8 }); hiss(1.1, { f: 260, v: .8, q: .6 }); [0, .28, .56].forEach((d, i) => { const f = i === 2 ? 98 : 116.5; [1, 1.19, 1.5, 2].forEach((c) => tone(f * c, i === 2 ? 1.5 : .22, { type: "sawtooth", v: .09, at: d })); });
        bricks.forEach((b) => { b.position.set(rand(-2.6, 2.6), hy + rand(-.1, .4), Z + .4); b.userData.v.set(rand(-1.6, 1.6), rand(2.5, 6.5), rand(2.5, 8.5)); }); puffs.forEach((p) => { p.position.set(rand(-3, 3), hy + rand(-.3, .3), Z + .3); p.userData = { t: rand(-.15, .1), x: rand(-1.4, 1.4), y: rand(.3, 1.5) }; }); sam.jelly.v += 2; sam.head.kick(6, 2.4);
    };
    const speak = (text, secs = 0) => { talk = 1.15; line(H.name, text, secs); };
    const zoom = (d, z, y, ty) => { const a = cam.position.clone(), l = cam.userData.ty ?? 1.5; return tween(d, (k) => { cam.position.set(0, lerp(a.y, y, k), lerp(a.z, z, k)); cam.userData.ty = lerp(l, ty, k); cam.lookAt(0, cam.userData.ty, Z); }); };
    // Where next? Only asked on a visit.
    const ask = (words) => { line("Sammer", words, 0); return E.choose([{ id: "show", text: "Off to the show" }, ...unmet()]); };
    // Nine batted away: he hops off the scales, the whole lot goes past him, and somebody is hurt
    async function dodge() {
        want = start; speak(H.last); await wait(.9); aim = new T.Vector3(0, .15, .1); pouring = true; lunge = 1.4; hiss(1.5, { f: 320, v: .4 }); sam.head.kick(-5, 1.6); tone(300, .25, { to: 760, type: "triangle", v: .25 });
        await tween(.38, (k) => { sam.root.position.x = .86 * k; sam.root.position.y = lerp(.165, 0, k) + Math.sin(k * Math.PI) * .5; }); broken = true; weigh("0 kg", "#7df0a9"); shout("DODGED!", "#7df0a9"); [523, 659, 784, 1046].forEach((f, i) => tone(f, .3, { type: "triangle", v: .2, at: i * .07 })); E.buzzPhone([40, 30, 90]); await wait(1.15); pouring = false; await wait(.5);
        talk = 0; line(H.name, H.gutted, 0); await wait(1.9); let to = home; if (visit) to = await ask("I've eaten. I promise I've eaten."); else { line("Sammer", "It's not you. It's my beard.", 0); await wait(1.5); }
        E.hushLine(); slap(); const x0 = sam.root.position.x; tween(.6, (k) => gloom(1 - k)); speak(H.bye, 0); walking = true; hiss(.5, { f: 600, to: 2400, v: .3 });
        await tween(1.1, (k) => { sam.root.rotation.y = .9; sam.root.position.x = x0 + k * k * 4.4; }, linear); await wait(.7); $("hud").classList.remove("clear"); live = false; roll.stop(); return { fat: start, to };
    }
    const quit = () => { live = false; slap(); };
    // for testing: what state are we in, and skip the talking
    E.stats.detour = () => ({ rise, fat, eaten, saved, food: food.length, gone, live, at: food.filter((f) => !f.bat && f.t > .3).map((f) => E.screen(f.m.position)) });

    // 1. the journey
    $("route").classList.remove("open"); $("route").hidden = false; $("line").classList.remove("high"); cam.position.set(0, 1.25, 4.3); cam.userData.ty = 1.25; cam.lookAt(0, 1.25, Z);
    const go = await ride(from, who, roll, visit); await ready(); await go(); E.hushLine(); roll.set(0);
    for (let b = 0; b < 3; b++) tone(1050, .09, { type: "square", v: .07, at: b * .16 }); hiss(.7, { f: 2600, v: .25 }); await wait(.35); $("route").classList.add("open"); setTimeout(() => { $("route").hidden = true; }, 850);

    // 2. a nice quiet station
    sprinkle = who === "dag" ? 5 : 26; await tween(1.5, (k) => { sam.root.position.x = lerp(-2.6, 0, k); sam.root.position.y = clamp((k - .72) / .14) * .165; }, (k) => k); walking = false; sam.jelly.v += 1; tone(660, .1, { v: .15 }); line("Sammer", `${H.place}${visit ? "." : "?"} ${H.omen}`, 0); await wait(2.1);
    for (let i = 0; i < 3; i++) { tone(52, .5, { to: 30, v: .5 + i * .15 }); hiss(.3, { f: 140, v: .35 + i * .15 }); fx.shake = .04 + i * .035; sam.head.kick(pick([-2, 2]), .8); E.buzzPhone(40 + i * 25); tween(.5, (k) => gloom((i + k) / 3)); if (i === 1) line("Sammer", "That's not a train.", 0); await wait(.62); }
    E.hushLine(); roll.set(.6, .5); hinge.visible = true; zoom(.75, 5.6, 1.5, 1.5); await tween(.5, (k) => { rise = k; $("hud").classList.add("clear"); fx.shake = Math.max(fx.shake, .1 * k); }, (k) => 1 - (1 - k) ** 3); slam(); roll.set(0); sprinkle *= .4;
    shout(H.name.toUpperCase() + "!", who === "dag" ? "#ffb36b" : "#ffcf3d"); E.say(H.name === "Rob" ? "Sammer!" : "Sammer! Bro!", { pitch: .2, rate: .75 }); await wait(1.25); speak(H.hello); await wait(1.9);
    // Sammer says no, politely. It is taken as a description.
    await E.button("“I'm watching my weight”"); line("Sammer", "No thanks. I'm watching my weight.", 0); sam.head.kick(2, .5); await wait(1.9);
    speak(H.tease); lunge = .5; tween(1.5, (k) => { fx.danger = k * .4; }); roll.set(.35, .4); tone(46, 1.9, { type: "sawtooth", to: 74, v: .3 }); await zoom(1.9, 4.75, 1.62, 1.95); await wait(.3); E.hushLine(); roll.set(0);
    shout("WATCHING IT", who === "dag" ? "#ffb36b" : "#ffcf3d", "punch", "GO UP!"); E.say("Watching it go up!", { pitch: .2, rate: .85 }); talk = 1.6; lunge = 2.6; zoom(.22, 5.6, 1.5, 1.5); fx.shake = .4; fx.flash = .5; E.buzzPhone([90, 40, 260]); sam.jelly.v += 3; sam.head.kick(-7, 2.4);
    tone(60, 1.1, { type: "sawtooth", to: 28, v: .6 }); hiss(.8, { f: 260, v: .7, q: .6 }); [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, .16, { type: "square", v: .1, at: .3 + i * .07 }));
    // and the needle goes up as he says it
    tween(.7, (k) => { fx.danger = .4 * (1 - k); fx.zoom = .3 * (1 - k); }); await tween(1.25, (k) => weigh(`${Math.round(58 + k * 214)} kg`, "#ff4a3d"), linear); shownKg = -1; await wait(.35);
    speak(H.pitch, 2); score();

    // 3. dinner is served, faster and faster
    for (let i = 0; i < SERVED && saved < ENOUGH && eaten <= SERVED - ENOUGH; i++) { throwFood(i); if (food[0] && food[0].hold) while (food.some((f) => f.hold > 0 && !f.bat)) await wait(.05); await wait(lerp(1.15, .62, i / 11)); if (i === 3) { E.pop(H.no[0], sam.head.mesh); } if (i === 5) { speak(H.push, 1.8); E.pop(H.no[2], sam.head.mesh); } if (i === 8) { E.pop(H.no[1], sam.head.mesh); } }
    while (food.length) await wait(.1);
    const slim = saved >= ENOUGH; await wait(.5); $("bat").hidden = true; if (slim) return [await dodge(), s];
    const load = Math.max(start, 1 - saved / SERVED * .6), heavy = Math.round(58 + load * 214);

    // 4. nobody has ever batted this away
    speak(H.last); E.say("Finish it!", { pitch: .2, rate: .7 }); await wait(1.1); pouring = true; lunge = 1.4; roll.set(.7, .7); tween(3, (k) => { fx.danger = k * .5; }); const w0 = want, noise = setInterval(() => { if (live && pouring && !document.hidden) { tone(rand(150, 230), .14, { to: 70, v: .3 }); sam.head.kick(pick([-2, 2]), .5); lunge = Math.max(lunge, .7); } }, 170);
    zoom(3.1, 4.6, 1.35, 1.55); await tween(3.1, (k) => { want = lerp(w0, load, k); fx.shake = Math.max(fx.shake, .05 * k); }, linear); pouring = false; clearInterval(noise); roll.set(0); await wait(.75); E.hushLine();
    sam.jelly.v += 9; buttons.forEach((b, i) => { b.position.set(0, .75 + i * .12, .6); b.userData.v.set(rand(-2, 2), rand(1, 3.5), rand(4, 7)); tone(900 + i * 160, .07, { type: "square", v: .14, at: i * .07 }); }); broken = true; weigh("ERROR", "#ff4a3d"); fx.shake = .3; fx.flash = .7; tone(55, 1.6, { type: "sawtooth", to: 24, v: .6 }); hiss(.8, { f: 200, v: .7 }); E.buzzPhone([200, 60, 200]);

    // 5. overfed
    fx.warm = 0; tween(.6, (k) => { fx.grey = k * .7; fx.danger = lerp(.5, .75, k); }); const box = $("stuffed"), batted = saved ? `You batted away ${saved}. He needed ${ENOUGH}.` : visit ? "He'll need two seats at the show." : "He won't fit in the barber's race car seat."; box.firstElementChild.textContent = "OVERFED"; box.lastElementChild.textContent = `${heavy} kg. ${H.verdict}, courtesy of ${H.name}. ${batted}`; box.hidden = false; [196, 185, 174.6, 130.8].forEach((f, i) => tone(f, i === 3 ? 1.4 : .32, { type: "sawtooth", v: .14, at: .25 + i * .34 }));
    zoom(5, 4.1, 1.3, 1.4); await wait(1.2); let to = home; if (visit) to = await ask("Worth it. Roll me somewhere."); else { line("Sammer", "Roll me home.", 0); await E.button(`Roll him to ${home}`); } box.hidden = true; E.hushLine(); quit();

    // 6. and he does roll
    gone = 0; fx.danger = .2; fx.grey = .15; tone(300, .9, { type: "triangle", to: 90, v: .3 }); sam.shadow.visible = false; const belly = .64, x0 = sam.root.position.x;
    await tween(1.5, (k) => { const e = k * k, a = -e * 8; sam.root.position.x = x0 + e * 4.6; sam.root.position.y = lerp(.165, 0, clamp(k * 4)) + Math.abs(Math.sin(e * 9)) * .16; sam.lean.position.set(Math.sin(a) * belly, belly - Math.cos(a) * belly, 0); sam.lean.rotation.z = a; sam.head.tilt = a; if (Math.random() < .2) fx.shake = .06; }, linear);
    roll.stop(); $("hud").classList.remove("clear"); await wait(.15); await tween(.3, (k) => { fx.grey = lerp(.15, 0, k); fx.danger = lerp(.2, 0, k); }); return [{ fat: load, to }, s];
}
