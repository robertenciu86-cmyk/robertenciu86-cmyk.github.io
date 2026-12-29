// The title: lettering that arrives with a beard and gets shaped up. Then, like Sammer's, it grows back.
export async function hairyTitle(canvas, alive) {
    const g = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try { await Promise.race([document.fonts.load('100px "Anton"'), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* falls back to a system face */ }
    let W, H, dpr, size, x0, base, face, hairs, still = false, bits = [], t0 = performance.now(), last = t0;
    const FONT = (s) => `${s}px Anton, Impact, "Arial Narrow Bold", sans-serif`;
    function layout() {
        const w = canvas.clientWidth; if (!w) return; dpr = Math.min(devicePixelRatio || 1, 2); g.font = FONT(100); size = Math.min(170, w * .9 / g.measureText("SHAPE UP").width * 100); W = w; H = size * 1.42; canvas.style.height = H + "px"; canvas.width = W * dpr; canvas.height = H * dpr;
        g.font = FONT(size); x0 = (W - g.measureText("SHAPE UP").width) / 2; base = H - size * .2;
        // lettering with a barber-pole side
        face = document.createElement("canvas"); face.width = canvas.width; face.height = canvas.height; const c = face.getContext("2d", { willReadFrequently: true }); c.scale(dpr, dpr); c.font = FONT(size); const d = Math.round(size * .085);
        const pole = document.createElement("canvas"); pole.width = pole.height = 30; const p = pole.getContext("2d"); p.fillStyle = "#fff"; p.fillRect(0, 0, 30, 30); for (const [k, col] of [[0, "#dc241f"], [15, "#1d3fc4"]]) for (const o of [-30, 0, 30]) { p.fillStyle = col; p.beginPath(); p.moveTo(k + o, 0); p.lineTo(k + o + 8, 0); p.lineTo(k + o + 38, 30); p.lineTo(k + o + 30, 30); p.fill(); }
        c.lineJoin = "round"; c.strokeStyle = "#070a20"; c.lineWidth = size * .07; for (let i = 0; i <= d; i++) c.strokeText("SHAPE UP", x0 + i * .55, base + i);
        c.fillStyle = c.createPattern(pole, "repeat"); for (let i = d; i > 0; i--) c.fillText("SHAPE UP", x0 + i * .55, base + i);
        const l = c.createLinearGradient(0, base - size * .88, 0, base); l.addColorStop(0, "#fffdf4"); l.addColorStop(.5, "#ffe9b0"); l.addColorStop(.52, "#ffc53d"); l.addColorStop(1, "#ffdf8a"); c.fillStyle = l; c.fillText("SHAPE UP", x0, base);
        // hair is rooted along the edges of the letters, thickest at the jaw
        const m = document.createElement("canvas"); m.width = Math.ceil(W); m.height = Math.ceil(H); const q = m.getContext("2d", { willReadFrequently: true }); q.font = FONT(size); q.fillText("SHAPE UP", x0, base); const px = q.getImageData(0, 0, m.width, m.height).data, A = (x, y) => px[((y | 0) * m.width + (x | 0)) * 4 + 3] || 0; hairs = [];
        for (let y = 2; y < m.height - 2; y += 1) for (let x = 2; x < m.width - 2; x += 1) { if (A(x, y) < 128) continue; const nx = A(x - 2, y) - A(x + 2, y), ny = A(x, y - 2) - A(x, y + 2); if (!nx && !ny) continue; const jaw = Math.max(0, Math.min(1, (y - (base - size * .88)) / (size * .88))); if (Math.random() > .3 + jaw * .7) continue; const a = Math.atan2(ny, nx) + (Math.random() - .5) * 1.5; hairs.push({ x, y, a, l: size * (.045 + jaw * jaw * .15) * (.5 + Math.random()), c: (Math.random() - .5) * 2.4, k: Math.random() < .22 ? "#4a2d1c" : Math.random() < .5 ? "#1d110b" : "#2c1a11", w: .9 + Math.floor(Math.random() * 3) * .3 }); }
        // sorted by colour and width, so each group can be drawn in one go
        hairs.sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.w - b.w)); still = false;
    }
    function clipper(x, y, t) {
        g.save(); g.translate(x, y + Math.sin(t * 60) * .8); g.rotate(.34); const s = size / 120; g.scale(s, s); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 12; g.shadowOffsetY = 6;
        const b = g.createLinearGradient(-20, 0, 20, 0); b.addColorStop(0, "#15161c"); b.addColorStop(.35, "#4a4d5a"); b.addColorStop(1, "#0c0d11"); g.fillStyle = b; g.beginPath(); g.roundRect(-19, 6, 38, 120, 13); g.fill(); g.shadowColor = "transparent";
        const c = g.createLinearGradient(-22, 0, 22, 0); c.addColorStop(0, "#8b909c"); c.addColorStop(.4, "#fff"); c.addColorStop(1, "#7d828d"); g.fillStyle = c; g.beginPath(); g.moveTo(-17, 16); g.lineTo(-23, -8); g.lineTo(23, -8); g.lineTo(17, 16); g.fill(); for (let i = -22; i < 22; i += 5) g.fillRect(i, -15, 3, 8); g.fillStyle = "#ffc53d"; g.fillRect(-19, 34, 38, 4); g.restore();
    }
    function draw(now) {
        if (!alive()) return; requestAnimationFrame(draw); if (canvas.clientWidth !== W) layout(); if (!face) return; const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
        const cyc = calm ? 5 : t % 9.5, cut = cyc < 1.1 ? -.1 : cyc < 3 ? -.1 + (cyc - 1.1) / 1.9 * 1.25 : 1.2, grow = cyc > 7 ? Math.min(1, (cyc - 7) / 2.3) : 0, edge = cut * W;
        // clean shaven and nothing moving: leave the picture alone
        const idle = cyc > 3.8 && cyc < 7 && !bits.length && !calm || calm && still; if (idle && still) return; still = idle || calm;
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(face, 0, 0, W, H); g.lineCap = "round";
        let pen = ""; g.beginPath(); for (const h of hairs) { const k = h.x > edge ? 1 : grow; if (!k) continue; const l = h.l * k, a = h.a + Math.sin(t * 2 + h.x * .05) * .1; if (k === 1 && h.x < edge + W * .02 && Math.random() < .1 && bits.length < 90) bits.push({ x: h.x, y: h.y, vx: (Math.random() - .3) * 70, vy: -Math.random() * 60, a, l, c: h.c, k: h.k }); if (pen !== h.k + h.w) { g.stroke(); g.beginPath(); pen = h.k + h.w; g.strokeStyle = h.k; g.lineWidth = h.w; } g.moveTo(h.x, h.y); g.quadraticCurveTo(h.x + Math.cos(a) * l * .6, h.y + Math.sin(a) * l * .6, h.x + Math.cos(a + h.c * .5) * l, h.y + Math.sin(a + h.c * .5) * l + l * .2); } g.stroke();
        bits = bits.filter((b) => b.y < H + 10); for (const b of bits) { b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += dt * 5; g.strokeStyle = b.k; g.lineWidth = 1.2; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x + Math.cos(b.a) * b.l * .7, b.y + Math.sin(b.a) * b.l * .7); g.stroke(); }
        if (cyc > 3 && cyc < 3.8) { const u = (cyc - 3) / .8, x = u * W * 1.3 - W * .15, l = g.createLinearGradient(x - 40, 0, x + 40, 20); l.addColorStop(0, "rgba(255,255,255,0)"); l.addColorStop(.5, "rgba(255,255,255,.95)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.save(); g.fillStyle = l; g.font = FONT(size); g.fillText("SHAPE UP", x0, base); g.restore(); }
        if (cyc > 1 && cyc < 3.1) clipper(edge, base - size * .5 + Math.sin(t * 9) * size * .3, t);
    }
    layout(); requestAnimationFrame(draw);
}
