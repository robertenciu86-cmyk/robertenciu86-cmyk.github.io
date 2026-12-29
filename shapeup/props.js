// Scenery and props: towers, shopfronts, trains, shisha pipes, the racing-car chair.
import * as T from "./three.js";
import { paint, tex, speckle, mesh, box, vinyl, glow, smokeTex, rand, pick, env } from "./engine.js";

const std = (o) => new T.MeshStandardMaterial(o);
export const chrome = () => std({ color: "#e8ebf0", metalness: 1, roughness: .14 });

export const paving = () => paint(512, 512, (g, w, h) => {
    g.fillStyle = "#8d8a88"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const v = rand(116, 158) | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 7})`; g.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60); }
    speckle(g, w, h, 9000, ["rgba(255,255,255,.12)", "rgba(0,0,0,.14)", "rgba(60,50,50,.16)"], 2.4);
});
export const tarmac = () => paint(512, 512, (g, w, h) => {
    g.fillStyle = "#17181c"; g.fillRect(0, 0, w, h); speckle(g, w, h, 16000, ["rgba(255,255,255,.07)", "rgba(0,0,0,.3)", "rgba(140,150,180,.08)"], 2.6);
});
export const bricks = (a = "#7d4334", b = "#97533f", mortar = "#5b4a44") => paint(256, 256, (g, w, h) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { g.fillStyle = pick([a, b, a, "#6b382c"]); g.globalAlpha = rand(.75, 1); g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); }
    g.globalAlpha = 1; speckle(g, w, h, 3000, ["rgba(0,0,0,.18)", "rgba(255,255,255,.08)"], 2);
});

// ---------- apartment towers ----------
function facade(brick, frame) {
    const cols = 6, rows = 12, W = 768, H = 1536, cw = W / cols, rh = H / rows, lit = [];
    const map = paint(W, H, (g) => {
        g.fillStyle = brick; g.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += 6) { g.fillStyle = `rgba(0,0,0,${rand(.03, .15)})`; g.fillRect(0, y, W, 1.4); }
        speckle(g, W, H, 26000, ["rgba(0,0,0,.12)", "rgba(255,255,255,.07)"], 4);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            const x = c * cw, y = r * rh, balcony = c % 3 === 1;
            g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x + 12, y + 16, cw - 24, rh - 32);
            g.fillStyle = frame; g.fillRect(x + 16, y + 20, cw - 32, rh - 40);
            const on = Math.random() < .42, warm = pick(["#ffd79a", "#ffe6bd", "#ffc77a", "#dfeaff"]);
            const glass = g.createLinearGradient(x, y, x + cw, y + rh); glass.addColorStop(0, "#5d7fae"); glass.addColorStop(.5, "#23344f"); glass.addColorStop(1, "#3c587e");
            for (const [gx, gw] of [[20, cw / 2 - 24], [cw / 2 + 2, cw / 2 - 22]]) {
                g.fillStyle = on ? warm : glass; g.fillRect(x + gx, y + 24, gw, rh - 48);
                if (on) { lit.push([x + gx, y + 24, gw, rh - 48, warm]); g.fillStyle = "rgba(90,60,30,.35)"; g.fillRect(x + gx, y + 24, gw * rand(.1, .35), rh - 48); }
            }
            if (balcony) {
                g.fillStyle = "#1c2029"; g.fillRect(x + 4, y + rh - 26, cw - 8, 8); g.fillStyle = "rgba(20,24,32,.82)";
                for (let b = 6; b < cw - 6; b += 6) g.fillRect(x + b, y + rh - 62, 2, 38); g.fillRect(x + 4, y + rh - 64, cw - 8, 4);
            }
        }
    });
    const glowMap = paint(W / 2, H / 2, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); lit.forEach(([x, y, w, h, c]) => { g.fillStyle = c; g.globalAlpha = rand(.35, 1); g.fillRect(x / 2, y / 2, w / 2, h / 2); }); });
    return std({ map, emissiveMap: glowMap, emissive: "#ffffff", emissiveIntensity: .95, roughness: .75 });
}
let facades;
export function tower(h) {
    facades = facades || [facade("#8f6f5d", "#2b3040"), facade("#b9a78f", "#33373f"), facade("#5d4a46", "#d9d4cc")];
    facades.forEach((m) => { m.userData.keep = true; });
    const w = rand(8, 11), g = new T.Group(), m = pick(facades), roof = std({ color: "#3a3c42" });
    const b = new T.Mesh(new T.BoxGeometry(w, h, w), [m, m, roof, roof, m, m]); b.position.y = h / 2; g.add(b);
    const base = mesh(new T.BoxGeometry(w + .3, 3.4, w + .3), new T.MeshBasicMaterial({ color: new T.Color("#ffdca8").multiplyScalar(.9) }), 0, 1.7, 0, false); g.add(base);
    for (let i = -2; i <= 2; i++) g.add(mesh(new T.BoxGeometry(.35, 3.4, w + .5), roof, 0, 1.7, i * w / 4.2, false));
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) g.add(mesh(new T.BoxGeometry(.3, 3.4, .35), roof, s * (w / 2 + .2), 1.7, i * w / 4.2, false));
    return g;
}

// Olympic Way's red banners
const ADS = ["DO YOU LOVE WHERE YOU LIVE?", "YOU COULD IF YOU LIVED HERE.", "RENT A BRAND NEW HOME.", "GYM. ROOF. ZERO GNOMES.", "STILL AT YOUR MUM'S?", "YOUR OWN FRONT DOOR."];
const adCache = {};
export function ad(i, w = 320, h = 1000) {
    const key = [i % ADS.length, w, h].join(); if (adCache[key]) return adCache[key];
    return adCache[key] = paint(w, h, (g) => {
        const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#e2352f"); l.addColorStop(.55, "#cc2229"); l.addColorStop(1, "#a81626"); g.fillStyle = l; g.fillRect(0, 0, w, h);
        g.fillStyle = "#fff"; g.textBaseline = "top"; const words = ADS[i % ADS.length].split(" "), lines = []; let size = w * .195; const set = (s) => { g.font = `900 ${s}px Montserrat, "Arial Black", sans-serif`; }; set(size);
        for (const x of words) { const n = lines.length ? lines[lines.length - 1] + " " + x : x; if (lines.length && g.measureText(n).width <= w * .84) lines[lines.length - 1] = n; else lines.push(x); }
        const widest = Math.max(...lines.map((x) => g.measureText(x).width)); size *= Math.min(1.15, w * .84 / widest); set(size); lines.forEach((x, k) => g.fillText(x, w * .08, h * .07 + k * size * 1.0));
        set(w * .12); g.fillText("QUINTAIN", w * .08, h - w * .36); g.fillText("LIVING", w * .08, h - w * .24); g.beginPath(); g.moveTo(w * .76, h - w * .36); g.lineTo(w * .92, h - w * .36); g.lineTo(w * .84, h - w * .25); g.fill();
    });
}
const keep = (m) => { m.userData.keep = true; return m; };
const lit = keep(new T.MeshBasicMaterial({ color: new T.Color("#fff4ec").multiplyScalar(1.12) }));
export function banner(i, side, w = 1.5, h = 4.7) {
    const g = new T.Group(), m = new T.MeshBasicMaterial({ map: ad(i), color: new T.Color(.86, .8, .8), fog: false }); g.add(mesh(new T.PlaneGeometry(w, h), m, 0, h / 2 + .75, .05, false)); g.add(mesh(new T.BoxGeometry(w + .14, h + .14, .07), lit, 0, h / 2 + .75, 0, false));
    const steel = std({ color: "#2b2d33", metalness: .7, roughness: .4 }); for (const d of [-1, 1]) g.add(mesh(new T.CylinderGeometry(.045, .045, h + 1.6, 8), steel, d * (w / 2 + .14), h / 2 + .8, -.02, false));
    const s = glow("#ff3a28", 3.4, .1); s.position.set(0, .5, .3); g.add(s); g.rotation.y = -side * .2; return g;
}
export function aBoard(i) {
    const g = new T.Group(), frame = std({ color: "#f3f1ee", roughness: .35 }); const f = mesh(box(.86, 1.34, .05, .02), frame, 0, .7, 0); f.rotation.x = -.13; g.add(f);
    const q = mesh(new T.PlaneGeometry(.79, 1.26), new T.MeshBasicMaterial({ map: ad(i, 512, 816) }), 0, .702, .031, false); q.rotation.x = -.13; g.add(q); const back = mesh(box(.86, 1.3, .04, .02), frame, 0, .66, -.24); back.rotation.x = .16; g.add(back); return g;
}
export function toLet() {
    const g = new T.Group(), wood = std({ color: "#f4f1ea", roughness: .6 }); g.add(mesh(new T.BoxGeometry(.09, 2.1, .09), wood, -.32, 1.05, 0)); const map = paint(512, 384, (c) => { c.fillStyle = "#d9352f"; c.fillRect(0, 0, 512, 384); c.fillStyle = "#fff"; c.font = '900 150px Montserrat, "Arial Black", sans-serif'; c.textAlign = "center"; c.fillText("TO LET", 256, 190, 460); c.font = '900 50px Montserrat, "Arial Black", sans-serif'; c.fillText("QUINTAIN LIVING", 256, 300, 460); });
    const b = mesh(box(.98, .74, .05, .01), [wood, wood, wood, wood, new T.MeshBasicMaterial({ map }), wood], .18, 1.62, .06); b.geometry = new T.BoxGeometry(.98, .74, .05); g.add(b); g.add(mesh(new T.CylinderGeometry(.2, .26, .14, 16), std({ color: "#55504c" }), -.32, .07, 0)); g.position.x = .1; const o = new T.Group(); o.add(g); return o;
}
// Bare trees, painted once and stood up as silhouettes
export const treeTex = () => paint(512, 768, (g, w, h) => {
    g.strokeStyle = "#000"; g.lineCap = "round"; const grow = (x, y, a, len, th) => { if (th < .8) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.lineWidth = th; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .25) * len * .5, y + Math.sin(a + .25) * len * .5, x2, y2); g.stroke(); const n = th > 9 ? 3 : 2; for (let i = 0; i < n; i++) grow(x2, y2, a + rand(-.75, .75), len * rand(.66, .86), th * rand(.55, .7)); };
    grow(w / 2, h, -Math.PI / 2, 170, 34);
    // fade towards the sides so no branch ends in a straight cut
    g.globalCompositeOperation = "destination-in"; const f = g.createLinearGradient(0, 0, w, 0); f.addColorStop(0, "transparent"); f.addColorStop(.2, "#000"); f.addColorStop(.8, "#000"); f.addColorStop(1, "transparent"); g.fillStyle = f; g.fillRect(0, 0, w, h);
    const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "transparent"); v.addColorStop(.16, "#000"); g.fillStyle = v; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over";
});
export function fairyTree() {
    const g = new T.Group(), bark = std({ color: "#3b2f29", roughness: .95 });
    g.add(mesh(new T.CylinderGeometry(.07, .13, 2.4, 9), bark, 0, 1.2, 0));
    for (let i = 0; i < 9; i++) { const b = mesh(new T.CylinderGeometry(.012, .045, 2, 5), bark, 0, 2.2, 0, false); b.geometry.translate(0, 1, 0); b.rotation.set(rand(-.8, .8), 0, rand(-.85, .85)); g.add(b); }
    const n = 130, inst = new T.InstancedMesh(new T.SphereGeometry(.022, 6, 5), new T.MeshBasicMaterial({ color: new T.Color("#ffd58a").multiplyScalar(3.2) }), n), m = new T.Matrix4();
    for (let i = 0; i < n; i++) { const a = rand(0, 6.28), u = Math.sqrt(Math.random()) * 1.35, y = rand(-1, 1); m.makeTranslation(Math.cos(a) * u * Math.sqrt(1 - y * y * .8), 3.25 + y * 1.1, Math.sin(a) * u * Math.sqrt(1 - y * y * .8)); inst.setMatrixAt(i, m); }
    g.add(inst); return g;
}
export function oilBottle() {
    const g = new T.Group(), P = (a) => a.map(([x, y]) => new T.Vector2(x, y));
    g.add(mesh(new T.LatheGeometry(P([[0, 0], [.12, 0], [.13, .02], [.13, .25], [.05, .32], [.05, .37], [0, .37]]), 28), new T.MeshPhysicalMaterial({ color: "#b4560e", roughness: .06, clearcoat: 1, emissive: "#ff8a1f", emissiveIntensity: .55 })));
    g.add(mesh(new T.CylinderGeometry(.055, .055, .1, 20), vinyl("#101010"), 0, .42, 0)); g.add(mesh(new T.SphereGeometry(.05, 16, 12), vinyl("#1b1b1b"), 0, .5, 0));
    g.add(mesh(new T.CylinderGeometry(.132, .132, .13, 28, 1, true), std({ color: "#f4e9d4", roughness: .7 }), 0, .13, 0)); const h = glow("#ffb347", 1.25, .55); h.position.y = .25; g.add(h); return g;
}
export function shawarma() {
    const g = new T.Group(), inner = new T.Group();
    inner.add(mesh(new T.CylinderGeometry(.115, .085, .42, 24), std({ color: "#f3f0e8", roughness: .8 }), 0, .1, 0)); inner.add(mesh(new T.CylinderGeometry(.118, .112, .17, 24), std({ color: "#e4bd83", roughness: .75 }), 0, .34, 0));
    inner.add(mesh(new T.CylinderGeometry(.117, .11, .06, 24), vinyl("#c81e2b"), 0, .12, 0));
    for (let i = 0; i < 17; i++) { const a = rand(0, 6.28), r = rand(0, .085); const b = mesh(box(rand(.04, .08), rand(.02, .05), .035, .01), vinyl(pick(["#8a4a1f", "#a55b28", "#6e3513", "#4da337", "#d8342a", "#f0e2c0"])), Math.cos(a) * r, .43 + rand(0, .035), Math.sin(a) * r, false); b.rotation.set(rand(-1, 1), a, rand(-1, 1)); inner.add(b); }
    inner.rotation.z = -.35; g.add(inner); const h = glow("#ffcf70", 1.3, .5); h.position.y = .3; g.add(h); return g;
}
export function shisha(colour = "#2563ff") {
    const g = new T.Group(), P = (a) => a.map(([x, y]) => new T.Vector2(x, y));
    g.add(mesh(new T.LatheGeometry(P([[0, 0], [.15, 0], [.19, .05], [.18, .14], [.09, .27], [.055, .36], [.07, .39], [0, .39]]), 36), new T.MeshPhysicalMaterial({ color: colour, roughness: .05, clearcoat: 1, emissive: colour, emissiveIntensity: .35 })));
    const gold = std({ color: "#f2c35b", metalness: 1, roughness: .2 });
    g.add(mesh(new T.LatheGeometry(P([[0, .38], [.05, .38], [.035, .46], [.055, .52], [.025, .58], [.025, .72], [.05, .77], [.025, .82], [.025, .94], [0, .94]]), 28), gold)); g.add(mesh(new T.CylinderGeometry(.14, .14, .012, 32), gold, 0, .95, 0));
    g.add(mesh(new T.CylinderGeometry(.065, .035, .1, 22), vinyl("#7b2d18"), 0, 1.01, 0));
    for (let i = 0; i < 3; i++) g.add(mesh(box(.045, .035, .045, .008), new T.MeshBasicMaterial({ color: new T.Color("#ff5a1a").multiplyScalar(3) }), Math.cos(i * 2.1) * .03, 1.08, Math.sin(i * 2.1) * .03, false));
    const c = new T.CatmullRomCurve3([[.04, .5, 0], [.28, .62, .05], [.42, .3, .1], [.3, .05, .2], [.02, .1, .3], [-.15, .35, .3]].map((p) => new T.Vector3(...p))); g.add(mesh(new T.TubeGeometry(c, 40, .017, 8), vinyl("#8a1033")));
    g.puffs = []; for (let i = 0; i < 7; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, color: "#cfd3ea", transparent: true, depthWrite: false, opacity: .5 })); s.userData.p = i / 7; g.puffs.push(s); g.add(s); }
    g.tick = (dt) => g.puffs.forEach((s) => { const u = s.userData; u.p = (u.p + dt * .32) % 1; s.position.set(Math.sin(u.p * 5 + g.id) * .22 * u.p, 1.1 + u.p * 1.25, 0); s.scale.setScalar(.35 + u.p * 1.35); s.material.opacity = Math.sin(u.p * Math.PI) * .75; }); return g;
}
export function supercar(colour) {
    const g = new T.Group(), s = new T.Shape(); s.moveTo(-1.05, .16); s.lineTo(1.08, .16); s.quadraticCurveTo(1.14, .3, 1.0, .34); s.lineTo(.5, .44); s.lineTo(.08, .66); s.quadraticCurveTo(-.2, .7, -.45, .62); s.lineTo(-.98, .5); s.quadraticCurveTo(-1.1, .4, -1.05, .16);
    const body = new T.ExtrudeGeometry(s, { depth: .74, bevelEnabled: true, bevelSize: .055, bevelThickness: .07, bevelSegments: 4, curveSegments: 14 }); body.translate(0, 0, -.37);
    const paintwork = new T.MeshPhysicalMaterial({ color: colour, roughness: .26, metalness: .2, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .55 }), black = std({ color: "#08090c", roughness: .45 }), glass = new T.MeshPhysicalMaterial({ color: "#05070b", roughness: .12, clearcoat: 1, envMapIntensity: .3 }); g.add(mesh(body, paintwork));
    // what you see coming at you: windscreen, grille, splitter, plate, mirrors and a wing
    const screen = mesh(box(.4, .02, .66, .01), glass, .325, .612, 0, false); screen.rotation.z = -.482; g.add(screen); g.add(mesh(box(.07, .085, .5, .02), black, 1.13, .205, 0, false)); g.add(mesh(box(.16, .025, .92, .01), black, 1.12, .12, 0, false));
    const plate = mesh(new T.PlaneGeometry(.3, .07), new T.MeshBasicMaterial({ map: paint(256, 60, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 60); c.fillStyle = "#111"; c.font = '900 46px Montserrat, "Arial Black", sans-serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(pick(["HAB 1B1", "SH15 HA", "D0 HA1", "K1 NG"]), 128, 32, 240); }) }), 1.17, .2, 0, false); plate.rotation.y = Math.PI / 2; g.add(plate);
    for (const z of [-.5, .5]) g.add(mesh(box(.08, .06, .1, .02), paintwork, .3, .56, z, false)); for (const z of [-.3, .3]) g.add(mesh(box(.05, .2, .03, .01), black, -.94, .62, z, false)); g.add(mesh(box(.2, .03, .92, .012), black, -.96, .73, 0, false));
    const w = new T.Shape(); w.moveTo(.46, .455); w.lineTo(.08, .645); w.quadraticCurveTo(-.2, .685, -.4, .6); w.lineTo(-.36, .47); const win = new T.ExtrudeGeometry(w, { depth: .9, bevelEnabled: false }); win.translate(0, .006, -.45); g.add(mesh(win, new T.MeshPhysicalMaterial({ color: "#07080b", roughness: .05, clearcoat: 1 })));
    for (const x of [-.66, .68]) for (const z of [-.4, .4]) { g.add(mesh(new T.CylinderGeometry(.19, .19, .13, 28).rotateX(Math.PI / 2), vinyl("#0c0c0d", { roughness: .8, clearcoat: 0 }), x, .19, z)); g.add(mesh(new T.CylinderGeometry(.12, .12, .14, 10).rotateX(Math.PI / 2), chrome(), x, .19, z)); }
    for (const z of [-.3, .3]) { g.add(mesh(box(.05, .05, .17, .02), new T.MeshBasicMaterial({ color: new T.Color("#dcebff").multiplyScalar(5) }), 1.1, .315, z * 1.06, false)); const f = glow("#cfe2ff", .8, .75); f.position.set(1.24, .32, z * 1.06); g.add(f); }
    g.rotation.y = -Math.PI / 2; const o = new T.Group(); o.add(g); return o;
}

// ---------- neon ----------
export function neon(text, sub, colour, w = 512, h = 256, k = 1.5) {
    const map = paint(w, h, (g) => {
        g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        const put = (t, y, size) => { g.font = `700 ${size}px "Hammersmith One", "Noto Naskh Arabic", "Noto Sans Arabic", sans-serif`; g.shadowColor = colour; g.shadowBlur = 26; g.strokeStyle = colour; g.lineWidth = size * .11; for (let i = 0; i < 3; i++) g.strokeText(t, w / 2, y, w * .86); g.shadowBlur = 0; g.lineWidth = size * .05; g.fillStyle = "#fff6ee"; g.fillText(t, w / 2, y, w * .86); };
        put(text, h * (sub ? .34 : .5), h * .38); if (sub) put(sub, h * .75, h * .25);
    });
    const m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide }); m.color.setScalar(k);
    return new T.Mesh(new T.PlaneGeometry(1, h / w), m);
}
export function barberPole(h = 1.6) {
    const g = new T.Group(), map = paint(64, 128, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 64, 128); [["#d3121f", 0], ["#1440b8", 64]].forEach(([k, o]) => { c.fillStyle = k; for (const y of [-128, 0, 128]) { c.beginPath(); c.moveTo(0, y + o + 64); c.lineTo(64, y + o); c.lineTo(64, y + o + 28); c.lineTo(0, y + o + 92); c.fill(); } }); }, { repeat: [2, 2] });
    const m = new T.MeshBasicMaterial({ map }); m.color.setScalar(1.15); g.add(mesh(new T.CylinderGeometry(.13, .13, h, 28), m, 0, h / 2, 0, false));
    for (const y of [0, h]) { g.add(mesh(new T.CylinderGeometry(.17, .17, .12, 28), chrome(), 0, y, 0)); } g.add(mesh(new T.SphereGeometry(.15, 24, 16), new T.MeshBasicMaterial({ color: new T.Color("#fff3d6").multiplyScalar(1.8) }), 0, h + .16, 0, false));
    g.tick = (dt) => { map.offset.y -= dt * .35; }; return g;
}

// ---------- trains ----------
export const LINES = {
    metropolitan: { name: "Metropolitan line", colour: "#9b0056", big: true }, jubilee: { name: "Jubilee line", colour: "#a0a5a9" },
    circle: { name: "Circle line", colour: "#ffd300", big: true }, hammersmith: { name: "Hammersmith & City line", colour: "#f3a9bb", big: true }, bakerloo: { name: "Bakerloo line", colour: "#b36305" }
};
export function train(lineId, dest) {
    const L = LINES[lineId], g = new T.Group(), W = 2.72, H = L.big ? 2.95 : 2.6, len = 15.6;
    const s = new T.Shape(), r = L.big ? .5 : .95, x = W / 2; s.moveTo(-x + .1, 0); s.lineTo(x - .1, 0); s.quadraticCurveTo(x, .02, x, .3); s.lineTo(x, H - r); s.quadraticCurveTo(x, H, x - r, H); s.lineTo(-x + r, H); s.quadraticCurveTo(-x, H, -x, H - r); s.lineTo(-x, .3); s.quadraticCurveTo(-x, .02, -x + .1, 0);
    const shell = new T.MeshPhysicalMaterial({ color: "#e9ebee", roughness: .3, clearcoat: .6, metalness: .1 });
    const side = paint(1536, 288, (c, w, h) => {
        c.fillStyle = "#eceef0"; c.fillRect(0, 0, w, h); c.fillStyle = "#15257d"; c.fillRect(0, h * .8, w, h * .2); c.fillStyle = "#c8ccd2"; c.fillRect(0, h * .1, w, 3);
        for (let i = 0; i < 4; i++) { const dx = 110 + i * 370; for (const o of [0, 74]) { c.fillStyle = "#d4151b"; c.fillRect(dx + o, h * .12, 71, h * .8); c.fillStyle = "#ffe9bf"; c.fillRect(dx + o + 14, h * .2, 43, h * .36); } }
        for (let i = 0; i < 4; i++) { const wx = 275 + i * 370; c.fillStyle = "#101418"; c.fillRect(wx, h * .18, 190, h * .4); c.fillStyle = "#ffedc9"; c.fillRect(wx + 7, h * .2, 176, h * .355); c.fillStyle = "rgba(70,60,70,.75)"; for (let p = 0; p < 4; p++) { const px = wx + 22 + p * 42 + rand(-8, 8); c.beginPath(); c.arc(px, h * .4, 11, 0, 7); c.fill(); c.fillRect(px - 15, h * .45, 30, 40); } }
    });
    const lit = new T.MeshStandardMaterial({ map: side, roughness: .35, emissive: "#fff", emissiveMap: side, emissiveIntensity: .2 });
    for (let k = 0; k < 4; k++) {
        const geo = new T.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 10 }); geo.translate(0, 0, -len); g.add(mesh(geo, shell, 0, 0, -k * (len + .45), false));
        for (const d of [-1, 1]) { const p = mesh(new T.PlaneGeometry(len, H - (L.big ? .55 : .85)), lit, d * (W / 2 + .012), (H - .4) / 2 + .02, -k * (len + .45) - len / 2, false); p.rotation.y = d * Math.PI / 2; g.add(p); }
    }
    const face = paint(640, 700, (c, w, h) => {
        const R = L.big ? 110 : 215; c.beginPath(); c.roundRect(0, 0, w, h, [R, R, 26, 26]); c.clip();
        c.fillStyle = "#eef0f2"; c.fillRect(0, 0, w, h); c.fillStyle = "#d5141b"; c.fillRect(0, h * .56, w, h * .36); c.fillStyle = "#15257d"; c.fillRect(0, h * .9, w, h * .1);
        const gl = c.createLinearGradient(0, h * .1, w, h * .6); gl.addColorStop(0, "#26323f"); gl.addColorStop(.45, "#090c10"); gl.addColorStop(1, "#1d2732"); c.fillStyle = gl; c.beginPath(); c.roundRect(w * .07, h * .1, w * .86, h * .43, 46); c.fill();
        c.fillStyle = "#e6e8ea"; c.fillRect(w * .37, h * .2, 7, h * .36); c.fillRect(w * .62, h * .2, 7, h * .36);
        c.fillStyle = "rgba(255,255,255,.09)"; c.beginPath(); c.moveTo(w * .12, h * .5); c.lineTo(w * .28, h * .13); c.lineTo(w * .36, h * .13); c.lineTo(w * .2, h * .5); c.fill();
        c.fillStyle = "#000"; c.fillRect(w * .1, h * .112, w * .8, h * .125); c.fillStyle = "#ffb000"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 ${h * .108}px ui-monospace, monospace`; c.fillText(dest, w / 2, h * .178, w * .76);
        c.fillStyle = "#1a1c20"; for (const q of [.08, .74]) { c.beginPath(); c.roundRect(w * q, h * .64, w * .18, h * .1, 20); c.fill(); }
    });
    const f = mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map: face, transparent: true, color: "#dcdcdc", fog: false }), 0, H / 2, .02, false); g.add(f);
    for (const d of [-1, 1]) for (const o of [0, .17]) { g.add(mesh(new T.CircleGeometry(.07, 20), new T.MeshBasicMaterial({ color: new T.Color("#fff6dc").multiplyScalar(2) }), d * (.88 + o * .8), H * .31, .04, false)); const l = glow("#fff1cc", .55, .55); l.position.set(d * (.88 + o * .8), H * .31, .12); g.add(l); }
    const beam = new T.PointLight("#fff0cc", 9, 14, 1.8); beam.position.set(0, .8, 3.4); g.add(beam); g.W = W; return g;
}
export function roundel(name, w = 2) {
    const m = new T.Mesh(new T.PlaneGeometry(w, w * .82), new T.MeshBasicMaterial({ transparent: true, map: paint(640, 525, (g) => { g.lineWidth = 78; g.strokeStyle = "#dc241f"; g.beginPath(); g.arc(320, 262, 190, 0, 7); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(320, 262, 151, 0, 7); g.fill(); g.fillStyle = "#0019a8"; g.fillRect(8, 208, 624, 108); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = '76px "Hammersmith One", sans-serif'; g.fillText(name, 320, 265, 590); }) }));
    return m;
}

export function wheelieBin(colour) {
    const g = new T.Group(), m = vinyl(colour, { roughness: .6, clearcoat: .15 }), dark = vinyl("#111"); const b = mesh(new T.CylinderGeometry(.34, .26, .95, 4, 1).rotateY(Math.PI / 4), m, 0, .55, 0); g.add(b); const lid = mesh(box(.54, .07, .56, .03), m, 0, 1.06, .01); lid.rotation.x = .07; g.add(lid);
    for (const d of [-1, 1]) g.add(mesh(new T.CylinderGeometry(.09, .09, .05, 18).rotateZ(Math.PI / 2), dark, d * .22, .09, -.17)); g.add(mesh(new T.PlaneGeometry(.2, .2), vinyl("#fff"), 0, .72, .236, false)); return g;
}
// ---------- the racing-car barber chair ----------
export function raceChair() {
    const g = new T.Group(), red = new T.MeshPhysicalMaterial({ color: "#e0101c", roughness: .2, clearcoat: 1, clearcoatRoughness: .03 }), white = vinyl("#fafafa", { roughness: .25 }), black = vinyl("#101113", { roughness: .5 });
    g.add(mesh(new T.CylinderGeometry(.42, .5, .07, 40), chrome(), 0, .035, 0)); g.add(mesh(new T.CylinderGeometry(.1, .13, .42, 24), chrome(), 0, .27, 0));
    const car = new T.Group(); car.position.y = .5; g.add(car); g.car = car;
    const s = new T.Shape(); s.moveTo(-.62, 0); s.lineTo(.98, 0); s.quadraticCurveTo(1.12, .1, 1.02, .22); s.quadraticCurveTo(.8, .36, .44, .4); s.lineTo(.34, .28); s.lineTo(-.3, .28); s.lineTo(-.42, .58); s.quadraticCurveTo(-.66, .56, -.68, .34); s.quadraticCurveTo(-.72, .1, -.62, 0);
    const b = new T.ExtrudeGeometry(s, { depth: .6, bevelEnabled: true, bevelSize: .06, bevelThickness: .09, bevelSegments: 6, curveSegments: 18 }); b.translate(0, 0, -.3); const hull = new T.Group(); hull.rotation.y = -Math.PI / 2; car.add(hull); hull.add(mesh(b, red));
    for (const z of [-.13, .13]) { const st = mesh(new T.PlaneGeometry(.5, .11), white, .74, .392, z * 1.6, false); st.rotation.set(-Math.PI / 2, .3, 0); hull.add(st); }
    for (const x of [-.44, .7]) for (const z of [-.43, .43]) { hull.add(mesh(new T.TorusGeometry(.15, .075, 16, 34), black, x, .03, z)); hull.add(mesh(new T.CylinderGeometry(.11, .11, .1, 24).rotateX(Math.PI / 2), chrome(), x, .03, z)); }
    const no = paint(128, 128, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = "#111"; c.font = '78px "Hammersmith One", sans-serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("1", 64, 68); });
    const n = mesh(new T.CircleGeometry(.14, 32), new T.MeshStandardMaterial({ map: no, transparent: true, roughness: .3 }), 0, .425, .72, false); n.rotation.x = -Math.PI / 2 + .3; car.add(n);
    for (const d of [-1, 1]) { car.add(mesh(new T.SphereGeometry(.075, 20, 14), new T.MeshBasicMaterial({ color: new T.Color("#fff4d0").multiplyScalar(2.6) }), d * .25, .2, 1.04, false)); const l = glow("#ffeebb", .8, .6); l.position.set(d * .25, .2, 1.15); car.add(l); }
    const wheel = mesh(new T.TorusGeometry(.13, .022, 12, 32), black, 0, .5, .42); wheel.rotation.x = -.45; car.add(wheel); g.wheel = wheel; const hub = mesh(new T.CylinderGeometry(.045, .045, .03, 20).rotateX(Math.PI / 2 - .45), new T.MeshStandardMaterial({ color: "#ffd24a", metalness: 1, roughness: .2 }), 0, .5, .425); car.add(hub);
    const wing = mesh(box(.86, .04, .2, .015), red, 0, .74, -.62); car.add(wing); for (const d of [-1, 1]) car.add(mesh(box(.03, .18, .12, .01), black, d * .3, .65, -.62)); return g;
}
export function clippers() {
    const g = new T.Group(), black = vinyl("#15161a", { roughness: .3 }), gold = new T.MeshStandardMaterial({ color: "#f5c04a", metalness: 1, roughness: .18 });
    g.add(mesh(box(.2, .62, .15, .07, 6), black, 0, -.42, 0)); g.add(mesh(box(.215, .09, .16, .03), gold, 0, -.16, 0)); g.add(mesh(box(.17, .1, .1, .02), chrome(), 0, -.07, .0));
    const blade = new T.Group(); blade.add(mesh(box(.23, .035, .05, .008), chrome(), 0, 0, .02)); for (let i = 0; i < 12; i++) blade.add(mesh(new T.BoxGeometry(.009, .04, .03), chrome(), -.1 + i * .0182, .03, .02, false)); g.add(blade); g.blade = blade;
    g.add(mesh(new T.CylinderGeometry(.022, .022, .02, 16).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color("#40ff9a").multiplyScalar(2) }), 0, -.4, .08, false)); g.rotation.set(-.35, 0, -.5); return g;
}
export function razor() {
    const g = new T.Group(), h = mesh(box(.075, .62, .05, .03, 5), new T.MeshPhysicalMaterial({ color: "#2a120a", roughness: .12, clearcoat: 1 }), .1, -.29, 0); h.rotation.z = .3; g.add(h);
    const s = new T.Shape(); s.moveTo(-.02, -.02); s.lineTo(.36, -.02); s.quadraticCurveTo(.4, .05, .36, .1); s.lineTo(-.02, .085); const b = mesh(new T.ExtrudeGeometry(s, { depth: .008, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 2 }), chrome(), 0, 0, 0); g.add(b); g.rotation.set(-.15, -.35, -.35); return g;
}
export { std, env, tex };
