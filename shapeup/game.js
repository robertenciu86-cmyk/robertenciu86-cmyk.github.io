// Sammer's Shape Up: title, order of play, results.
import * as E from "./engine.js";
import * as L from "./levels.js";
import * as P from "./props.js";
import * as D from "./detour.js";
import { hairyTitle } from "./title.js";
const { $, beard, setBeard } = E;

const loaded = E.loadAll(["house.jpg", "gnome.webp", "dream.jpg", "towers.webp", "baker.jpg", "albalad.jpg", "ernight.jpg", "spits.jpg", "aldar.jpg", "barber.jpg", "moq.jpg", "party.jpg", "jub.jpg", "edgware.jpg", "priority.jpg"]);
let old = null, playing = false;
// A tree on a purple night, for the first roundel
const tree = (() => { const t = P.treeTex().image, c = document.createElement("canvas"); c.width = c.height = 420; const g = c.getContext("2d"), l = g.createLinearGradient(0, 0, 0, 420); l.addColorStop(0, "#333"); l.addColorStop(1, "#bbb"); g.fillStyle = l; g.fillRect(0, 0, 420, 420); g.fillStyle = "#fff"; g.beginPath(); g.arc(285, 120, 42, 0, 7); g.fill(); g.drawImage(t, -40, 0, 300, 440); g.drawImage(t, 190, 110, 230, 330); return c.toDataURL("image/jpeg", .8); })();
// Runs one level behind the roundel and tidies up the previous scene.
let at = 0;
async function play(card, make) {
    const lift = await (card.back ? E.barred(card) : E.interlude({ from: at, to: at, ...card })); at = card.to ?? at; $("board").hidden = $("route").hidden = true; E.hideButton(); await E.loading(loaded); faces();
    if (old) { E.dispose(old); old = null; } const [result, scene] = await make(lift); old = scene; return result;
}
// The moment it gets away from him: a slow second and a half in which the beard visibly takes over his head, before the card explains
async function feral() {
    beard.risk = false; E.hint(""); E.hideButton(); E.hushLine(); E.pad(null); E.sides(null); $("pops").textContent = ""; E.shout("FERAL!", "#ff8f86", false, "Beard meter full"); E.buzzPhone([60, 40, 60, 40, 260]); E.tone(330, 1.2, { type: "sawtooth", to: 60, v: .22 }); for (let i = 0; i < 9; i++) E.hiss(.07, { f: 1800 + i * 330, q: 4, v: .2, at: i * .1 });
    $("hud").classList.add("lost"); const was = E.stats.speed; E.stats.speed = was * .3; await E.tween(.5 * was, (k) => { beard.wild = k; beard.pulse = Math.max(beard.pulse, .8 * k); }); E.stats.speed = was;
}
// Keep trying a level until the beard stays under control. what: the part he has to do again, in words.
async function leg(card, make, what) {
    const after = { back: `Beard meter full. Back to ${what}.`, shut: () => { $("hud").classList.remove("lost"); setBeard(.35); } };
    for (let c = card; ; c = after) { const r = await play(c, make); if (r !== "lost") return r; await feral(); }
}
// Straight cut, no roundel: the dive into the lens carries it.
async function cut(make) { E.cutSound(.5); faces(); const was = old; const [r, scene] = await make(async () => {}); if (was) E.dispose(was); old = scene; return r; }
let faced = false;
const faces = () => { if (faced) return; faced = true; E.portrait("Mum", E.makeMum()); E.portrait("Barber", E.makeBarber()); E.portrait("Khalid", E.makeSharp(1)); };
async function catchTrain(where, card) {
    const names = { metropolitan: "Metropolitan", jubilee: "Jubilee", circle: "Circle", hammersmith: "H&C", bakerloo: "Bakerloo" }, stop = where === "baker" ? 2 : 1, home = where === "baker" ? "Baker Street" : "Wembley Park"; E.loading(D.preload());
    for (let c = card; ;) {
        const t = await leg(c, (rd) => L.platform(where, rd), `the platform at ${home}`);
        if (t.ok) { await leg({ img: t.line === "jubilee" ? "jub.jpg" : "priority.jpg", title: names[t.line], text: t.ok.length > 2 ? `${t.ok.length - 1} stops to ${t.ok[t.ok.length - 1]}` : `One stop to ${t.ok[1]}`, to: stop + 1 }, (rd) => L.ride(t, rd), "the start of the train ride"); return; }
        L.tally.hits++; E.growBeard(.12); E.shout("Wrong train", "#ff8f86", true); await E.wait(1); if (beard.level >= 1) setBeard(.6); // long enough to see what it cost
        // Wrong train: a real set of connections takes him to Rob or Ridwan, who feed him. Then back to the same platform.
        const who = D.next(), fed = await play({ img: "towers.webp", title: t.to, text: t.bad[1], to: stop }, (rd) => D.detour(t.to, who, home, rd));
        L.tally.fat = fed.fat * .8; L.tally.dodged = fed.fat ? null : D.host(who); c = { img: `${who}-face.webp`, title: home, text: `${fed.fat ? "Rolled back" : "Got away"}. Which one goes to ${where === "baker" ? "Edgware Road" : "Baker Street"}?`, to: stop };
    }
}

async function journey(from = 0, kept = {}) {
    if (playing) return; playing = true; awake(true); Object.assign(L.tally, { shawarmas: 0, worst: 0, razor: 0, hits: 0, fat: 0, dodged: null }, kept); L.debug.rode = false; D.shuffle(); setBeard(.3); beard.shown = beard.stage; at = Math.min(4, [0, 0, 1, 2, 3, 4, 4, 4, 4][from]); Object.assign(E.fx, { grey: 0, warm: 0, lens: 9, zoom: 0, danger: 0 });
    E.renameStop(0, from ? "Front lawn" : "The park"); // it is only a park until the lights come on
    const done = $("end").hidden; setTimeout(() => { $("title").classList.add("off"); $("end").hidden = true; $("hud").style.opacity = 1; }, done ? 640 : 640);
    if (from < 1) await leg({ img: tree, title: "The park", text: "No lights. Dangerous people. The only way out.", to: 0 }, L.lawn, "the start of the park");
    if (from < 2) await leg({ img: "towers.webp", title: "Wembley Park", text: "Reach the station. Dodge the estate agents.", to: 1 }, (rd) => L.run("park", rd), "the start of the walk to the station");
    if (from < 3) await catchTrain("wembley", { img: "dream.jpg", title: "Wembley Park", text: "Find the train to Baker Street.", to: 1 });
    if (from < 4) await catchTrain("baker", { img: "baker.jpg", title: "Baker Street", text: "Change here for Edgware Road.", to: 2 });
    if (from < 5) await leg({ img: "edgware.jpg", title: "Edgware Road", text: "Grab a shawarma. Find the barbers.", to: 3 }, (rd) => L.run("edgware", rd), "the start of Edgware Road");
    if (from < 6) { await leg({ img: "barber.jpg", title: "The barbers", text: "أعلى جودة. الأفضل في العالم.", to: 4 }, L.chair); await cut(L.shave); }
    else if (from < 7) await leg({ img: "barber.jpg", title: "Shape up", text: "Steady hands.", to: 4 }, L.shave);
    L.tally.fat = 0; let to = "show"; if (from < 8) { E.loading(D.preload()); to = await cut((rd) => L.party(rd, D.unmet())); }
    // Anyone he has not met by now gets a visit, if you like. How that goes decides how he turns up to the show.
    while (to !== "show") { const who = to, H = D.host(who), v = await play({ img: `${who}-face.webp`, title: H.place, text: `Popping in on ${H.name}. Just for a minute.`, to: 4, map: false }, (rd) => D.detour("Edgware Road", who, "", rd, { fat: L.tally.fat })); L.tally.fat = v.fat; to = v.to; }
    await play({ img: "h0.webp", title: "Comedy night", text: L.tally.fat ? "Sharp line. Very full. Straight on stage." : "Looking like that, he deserves a night out.", to: 4, map: false }, L.gig);
    finish();
}

// The homepage already lists the next shows, so read them from there.
async function upcoming() {
    const box = $("shows"); box.innerHTML = "";
    try {
        const doc = new DOMParser().parseFromString(await (await fetch("/")).text(), "text/html");
        [...doc.querySelectorAll("article.event-card")].slice(0, 3).forEach((c) => {
            const q = (x) => c.querySelector(x), a = document.createElement("a"), i = document.createElement("img"), d = document.createElement("div"), b = document.createElement("b"), go = document.createElement("i"), meta = c.querySelectorAll(".card-meta");
            a.className = "show"; a.href = q("h3 a").getAttribute("href"); i.src = q("img").getAttribute("src"); i.alt = ""; b.textContent = q("h3").textContent.trim(); go.textContent = "Details"; d.append(b);
            for (const x of [`${q(".pill").textContent.trim()}, ${q(".card-meta strong").textContent.trim()}`, meta[1] ? meta[1].innerHTML.split(/<br\s*\/?>/)[0].replace(/&amp;/g, "&").trim() : ""]) if (x) { const m = document.createElement("small"); m.textContent = x; d.append(m); }
            a.append(i, d, go); box.append(a);
        });
    } catch (e) { /* the link to all shows is still there */ }
}

// Remembered on this phone only: best score and whether the sound is off
const recall = (k) => { try { return localStorage.getItem("shapeup." + k); } catch (e) { return null; } }, keep = (k, v) => { try { localStorage.setItem("shapeup." + k, v); } catch (e) { /* private browsing */ } };
// Some scenes go a while without a touch, so stop the screen dimming until the end.
let lock = null, wanted = false;
async function awake(on) { wanted = on; try { if (on && navigator.wakeLock && !document.hidden) { const l = await navigator.wakeLock.request("screen"); if (wanted) lock = l; else l.release(); } else if (!on && lock) { lock.release(); lock = null; } } catch (e) { /* battery saver says no */ } }
document.addEventListener("visibilitychange", () => { if (wanted && !document.hidden) awake(true); });

function finish() {
    playing = false; awake(false); const score = Math.max(1, Math.round(L.tally.razor * .8 + Math.max(0, 20 - L.tally.hits * 2))), was = +recall("best") || 0, n = L.tally.shawarmas, list = $("score"); if (score > was) keep("best", score);
    list.innerHTML = ""; [["0% sharp"], ...(L.tally.fat ? [[`${Math.round(58 + L.tally.fat * 214)} kg`]] : []), ...(n ? [[`${n} shawarma${n > 1 ? "s" : ""}`]] : []), ...(was ? [score > was ? ["New best", "best"] : [`Your best: ${was}%`]] : [])].forEach(([text, c]) => { const li = document.createElement("li"); li.textContent = text; if (c) li.className = c; list.append(li); });
    E.tween(1.1, (k) => { list.firstChild.textContent = `${Math.round(score * k)}% sharp`; });
    E.hushLine(); upcoming(); $("end").querySelector("h2").textContent = L.tally.fat ? "Fresh trim, two seats" : "Fresh trim, front row"; $("end").hidden = false; $("end").scrollTop = 0;
    $("share").onclick = async () => { const text = `I got Sammer a ${score}% sharp shape up on Edgware Road.`, url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: "Sammer's Shape Up", text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); $("share").textContent = "Copied"; } } catch (e) { /* share sheet closed */ } };
}

$("hud").style.opacity = 0; setBeard(.3);
$("go").onclick = () => { E.audioStart(); if (window.speechSynthesis) speechSynthesis.getVoices(); journey(); };
if ($("go").dataset.early) $("go").click(); // tapped while the game was still loading
$("again").onclick = () => { E.audioStart(); journey(); };
const mute = (m) => { $("mute").setAttribute("aria-pressed", String(m)); E.setMuted(m); keep("muted", m ? 1 : 0); };
$("mute").onclick = () => mute($("mute").getAttribute("aria-pressed") !== "true"); if (recall("muted") === "1") mute(true);
// #leg=3 starts part-way through, for testing.
const jump = /leg=(\d)/.exec(location.hash); window.shapeup = { E, L, D, journey };
// #detour=Uxbridge-dag goes straight to a wrong train.
const lost = /detour=(\w+)-(dag|tot)/.exec(location.hash); if (lost) { $("title").classList.add("off"); $("hud").style.opacity = 1; E.audioStart(); playing = true; play({ img: "towers.webp", title: lost[1], text: "Wrong train." }, (rd) => D.detour(lost[1], lost[2], "Wembley Park", rd)).then((v) => { playing = false; journey(2, { fat: v.fat * .8, dodged: v.fat ? null : D.host(lost[2]) }); }); }
if (jump) { E.audioStart(); journey(+jump[1]); }
hairyTitle($("logo"), () => !$("title").classList.contains("off"));
