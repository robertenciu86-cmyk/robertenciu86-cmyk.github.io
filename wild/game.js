// Wild Brendans: Robert roams a foggy heath signing runaway Brendans for his show.
// Original art, map and rules. Kontra.js (MIT) supplies the tile map, sprite, keys and loop.
(function () {
    'use strict';
    var T = 16, SAVE = 'wild-brendans-v1';
    var $ = function (id) { return document.getElementById(id); };

    // ---------- Data ----------
    var BITS = {
        observe: { name: 'Observation', hint: 'What\'s the deal with buses?', line: 'Robert asks why London buses travel in packs.' },
        crowd: { name: 'Crowd work', hint: 'And what do you do?', line: 'Robert leans in: "And what do you do, mate?"' },
        story: { name: 'Long story', hint: 'So, back in Romania…', line: 'Robert tells the one about his uncle, the goat and the wedding.' },
        silly: { name: 'Silly voice', hint: 'No dignity required', line: 'Robert does a pigeon applying for a mortgage.' }
    };
    var BRENDANS = [
        { id: 'patch', name: 'Patchwork Brendan', zone: 'a', love: 'crowd', hate: 'observe', look: { top: 'patch', legs: '#5b86b8', shorts: true },
          intro: 'Arms up, denim shorts, zero context. He keeps waving at you.', heckle: '"Ask me something! Go on, ask me!"' },
        { id: 'think', name: 'Thinking Brendan', zone: 'a', love: 'story', hate: 'silly', look: { top: '#4c5a50', legs: '#2c3346', pose: 'think' },
          intro: 'Sat on a stool, working on a bit. He has been here since Tuesday.', heckle: '"Hmm. But what happens next?"' },
        { id: 'sea', name: 'Seaside Brendan', zone: 'b', love: 'observe', hate: 'crowd', look: { top: '#56614a', legs: '#8a7a5c', scarf: true },
          intro: 'Day 7 by the water. He has noticed a lot of things about gulls.', heckle: '"Have you ever really looked at a gull, though?"' },
        { id: 'floor', name: 'Floor Brendan', zone: 'b', love: 'silly', hate: 'story', look: { top: '#b0494a', legs: '#33405e', pose: 'floor' },
          intro: 'Lying down with the mic. It\'s a bit. Probably.', heckle: '"Keep it short, I\'m very nearly asleep. Got any noises?"' },
        { id: 'bard', name: 'Thespian Brendan', zone: 'c', love: 'story', hate: 'crowd', look: { top: '#5a2f6b', legs: '#2a1d38', ruff: true },
          intro: 'An actor by trade, and he\'d like you to know it.', heckle: '"Where is the ARC, Robert? Where is the third act?"' },
        { id: 'host', name: 'Compère Brendan', zone: 'c', love: 'crowd', hate: 'silly', look: { top: '#20222e', legs: '#20222e', tie: true },
          intro: 'He\'s already introducing you. He got your name nearly right.', heckle: '"Give it up for Rupert! Anyone in from out of town?"' },
        { id: 'elite', name: 'The Elite Brendan', zone: 'stage', love: null, hate: null, look: { top: '#d9a520', legs: '#8d6510', shades: true },
          intro: 'The headliner. His taste changes after every laugh, so listen to what he says.', heckle: '' }
    ];
    var ELITE_HINTS = {
        observe: '"I\'ve been noticing things lately. Have you?"',
        crowd: '"Nobody ever asks about ME."',
        story: '"I\'ve got all night. Take me on a journey."',
        silly: '"Too serious in here. Make a daft noise."'
    };
    var byId = function (id) { return BRENDANS.filter(function (b) { return b.id === id; })[0]; };

    // T tree, . grass, : path, w water, = jetty, R roof, H wall, G stage, D tea stall, p lamp,
    // s sign, a/b/c stage curtains left out in the wild, one letter per neighbourhood
    var MAP = [
        'TTTTTTTTTTTTTTTTTTTTTTTT',
        'TRRRRRT...GGGG...TRRRRRT',
        'THHHHHT...GGGG...THHHHHT',
        'T..:...p..::::..p...:..T',
        'T.ccc:.....::....:.ccc.T',
        'T.cccc:....::...:.cccc.T',
        'T.cccc.::::::::::.cccc.T',
        'T..cc.s....::....s.cc..T',
        'TTT..TTT...::...TTT..TTT',
        'T......p...::...p......T',
        'T.aaaa.....::......bbb.T',
        'T.aaaaa..D:::::...bbbb.T',
        'T.aaaaa...::::::::bbbb.T',
        'T..aaa.s..::...s..bbb..T',
        'T.........::...........T',
        'TTT..TT...::...wwwwwwwww',
        'T..aaa....::..wwwwwwwwww',
        'T.aaaa....:::::::====bbT',
        'T..aa.....::..wwwwwwbbbT',
        'T.........::..wwwwwwwbbT',
        'TTTTTTTTTTTTTTTTTTTTTTTT'
    ];
    var COLS = MAP[0].length, ROWS = MAP.length, SOLID = 'TRHwGDps';
    var SIGNS = {
        '6,7': 'THEATRELAND. Beware of monologues.', '17,7': 'THEATRELAND, EAST WING. Please do not feed the compère.',
        '7,13': 'THE HEATH. If the curtains rustle, that\'s a Brendan.', '15,13': 'TO THE CANAL. Mind the gulls. Mind the Brendan.'
    };

    // ---------- Save ----------
    var state = { signed: [], opener: null };
    try {
        var saved = JSON.parse(localStorage.getItem(SAVE));
        if (saved && Array.isArray(saved.signed)) {
            state.signed = saved.signed.filter(function (id, i, all) { return byId(id) && all.indexOf(id) === i; });
            state.opener = state.signed.indexOf(saved.opener) >= 0 ? saved.opener : state.signed[0] || null;
        }
    } catch (e) { /* storage blocked or corrupt: play without a save */ }
    function save() { try { localStorage.setItem(SAVE, JSON.stringify(state)); } catch (e) { /* ignore */ } }
    var isSigned = function (b) { return state.signed.indexOf(b.id) >= 0; };

    // ---------- Art ----------
    function px(ctx, color, rects) {
        ctx.fillStyle = color;
        for (var i = 0; i < rects.length; i += 4) ctx.fillRect(rects[i], rects[i + 1], rects[i + 2], rects[i + 3]);
    }
    var TILES = '.:wTRHGDps=abc';
    function drawTiles() {
        var sheet = document.createElement('canvas');
        sheet.width = T * TILES.length; sheet.height = T;
        var c = sheet.getContext('2d');
        var grass = function () { px(c, '#2c5a4a', [0, 0, 16, 16]); px(c, '#376b56', [2, 3, 1, 2, 9, 1, 1, 2, 13, 10, 1, 2, 5, 12, 1, 2]); };
        var art = {
            '.': grass,
            ':': function () { px(c, '#8b7f8e', [0, 0, 16, 16]); px(c, '#a094a2', [1, 1, 6, 4, 9, 1, 6, 4, 0, 6, 3, 4, 5, 6, 6, 4, 13, 6, 3, 4, 1, 11, 6, 4, 9, 11, 6, 4]); },
            w: function () { px(c, '#1d4468', [0, 0, 16, 16]); px(c, '#34699a', [2, 3, 5, 1, 10, 7, 4, 1, 4, 12, 6, 1]); },
            T: function () { grass(); px(c, '#4d3628', [6, 11, 4, 5]); px(c, '#143a35', [1, 3, 14, 8, 3, 1, 10, 11]); px(c, '#1f5147', [3, 3, 6, 3, 9, 6, 4, 2]); },
            R: function () { px(c, '#7b3b45', [0, 0, 16, 16]); px(c, '#5f2b38', [0, 4, 16, 1, 0, 10, 16, 1, 4, 0, 1, 4, 12, 5, 1, 5, 6, 11, 1, 5]); },
            H: function () { px(c, '#a8765a', [0, 0, 16, 16]); px(c, '#8b5d48', [0, 5, 16, 1, 0, 11, 16, 1]); px(c, '#ffdf85', [4, 3, 8, 9]); px(c, '#4d3628', [7, 3, 1, 9, 4, 7, 8, 1]); },
            G: function () { px(c, '#7a4c2c', [0, 0, 16, 16]); px(c, '#935f38', [0, 1, 16, 3, 0, 9, 16, 3]); px(c, '#ffd34d', [2, 14, 2, 2, 8, 14, 2, 2, 13, 14, 2, 2]); },
            D: function () { grass(); px(c, '#4d3628', [1, 5, 14, 10]); px(c, '#f5ead2', [0, 1, 16, 5]); px(c, '#3b8f8a', [0, 1, 3, 5, 6, 1, 3, 5, 12, 1, 3, 5]); px(c, '#ffd34d', [6, 9, 4, 4]); },
            p: function () { grass(); px(c, '#1b1b2a', [7, 4, 2, 12, 5, 14, 6, 2]); px(c, '#ffe9a6', [5, 0, 6, 5]); },
            s: function () { grass(); px(c, '#4d3628', [7, 8, 2, 7]); px(c, '#c9a36b', [2, 2, 12, 7]); px(c, '#4d3628', [4, 4, 8, 1, 4, 6, 6, 1]); },
            '=': function () { px(c, '#83613f', [0, 0, 16, 16]); px(c, '#5f4530', [0, 0, 1, 16, 5, 0, 1, 16, 10, 0, 1, 16, 15, 0, 1, 16]); }
        };
        var curtain = function (dark, mid, light) {
            return function () {
                grass(); px(c, dark, [0, 2, 16, 13]); px(c, mid, [1, 2, 3, 12, 6, 2, 3, 13, 11, 2, 3, 12]);
                px(c, light, [2, 3, 1, 10, 7, 3, 1, 11, 12, 3, 1, 10]); px(c, '#e0b84c', [0, 1, 16, 1]);
            };
        };
        art.a = curtain('#571a38', '#8a2a53', '#b8436f');
        art.b = curtain('#1a3d6b', '#2b609b', '#5090c9');
        art.c = curtain('#432368', '#653895', '#8d5cc0');
        TILES.split('').forEach(function (key, i) { c.save(); c.translate(i * T, 0); art[key](); c.restore(); });
        return sheet;
    }

    // Robert on the map, 16x20: topknot, teal tee, patterned shorts
    function drawWalker(c, dir, step) {
        px(c, 'rgba(0,0,0,.3)', [3, 18, 10, 2]);
        var a = step === 1 ? 1 : 0, b = step === 2 ? 1 : 0;
        px(c, '#d9a27e', [5, 15, 2, 3 - a, 9, 15, 2, 3 - b]);
        px(c, '#e9e4ea', [4, 18 - a, 3, 1, 9, 18 - b, 3, 1]);
        px(c, '#2b2540', [4, 13, 8, 3]); px(c, '#8f86b5', [5, 14, 1, 1, 8, 14, 1, 1, 11, 14, 1, 1]);
        px(c, '#3f97a0', [4, 8, 8, 5, 3, 8, 10, 3]); px(c, '#d9a27e', [3, 11, 1, 2, 12, 11, 1, 2]);
        px(c, '#33211c', [4, 2, 8, 6, 6, 0, 4, 3]);
        if (dir === 'down') { px(c, '#d9a27e', [5, 4, 6, 4]); px(c, '#1d1418', [6, 5, 1, 1, 9, 5, 1, 1]); }
        if (dir === 'left') { px(c, '#d9a27e', [4, 4, 5, 4]); px(c, '#1d1418', [5, 5, 1, 1]); }
        if (dir === 'right') { px(c, '#d9a27e', [7, 4, 5, 4]); px(c, '#1d1418', [10, 5, 1, 1]); }
    }

    // Robert on stage, 40x60, facing right with a mic
    function drawRobert(c) {
        var skin = '#d9a27e', hair = '#33211c';
        px(c, skin, [13, 44, 4, 11, 22, 44, 4, 11]); px(c, '#e9e4ea', [12, 54, 8, 4, 21, 54, 8, 4]);
        px(c, '#2b2540', [12, 36, 15, 10]); px(c, '#8f86b5', [13, 38, 2, 1, 17, 38, 2, 1, 21, 38, 2, 1, 25, 38, 1, 1, 15, 42, 2, 1, 19, 42, 2, 1, 23, 42, 2, 1]);
        px(c, '#3f97a0', [11, 20, 17, 17, 8, 21, 5, 9]); px(c, '#347f88', [11, 34, 17, 2]); px(c, skin, [8, 30, 4, 7]);
        px(c, skin, [17, 17, 6, 4, 14, 8, 12, 11]);
        px(c, hair, [12, 5, 14, 4, 12, 6, 4, 9, 16, 0, 7, 6]); px(c, '#c98d69', [25, 12, 2, 2]);
        px(c, '#1d1418', [19, 11, 2, 2, 24, 11, 1, 2]); px(c, '#8c4b42', [21, 16, 4, 1]);
        px(c, '#3f97a0', [24, 22, 8, 5]); px(c, skin, [30, 18, 4, 7]); px(c, '#14141c', [32, 17, 2, 8]); px(c, '#9aa0b0', [30, 13, 5, 5]);
    }

    // Any Brendan, 40x60, facing left. Looks vary by outfit and pose.
    function drawBrendan(c, look) {
        var skin = '#efc3a2', gold = '#d9a650', light = '#f0cb7c', thinking = look.pose === 'think';
        c.save();
        if (look.pose === 'floor') { c.translate(-8, 58); c.rotate(-Math.PI / 2); }
        if (thinking) {
            px(c, '#6b4a2f', [12, 42, 18, 3, 14, 45, 2, 13, 26, 45, 2, 13]);
            px(c, look.legs, [9, 36, 18, 6, 9, 40, 5, 13, 16, 41, 5, 12]); px(c, '#e9e4ea', [6, 53, 8, 4, 14, 53, 7, 4]);
        } else {
            px(c, look.shorts ? skin : look.legs, [13, 44, 5, 11, 22, 44, 5, 11]);
            px(c, look.legs, [12, 37, 16, 9]); px(c, '#e9e4ea', [10, 54, 8, 4, 20, 54, 8, 4]);
        }
        if (look.top === 'patch') {
            px(c, '#c9574d', [12, 20, 16, 18]);
            px(c, '#e8b84a', [12, 20, 5, 6, 22, 26, 6, 6]); px(c, '#3f7fa6', [17, 26, 5, 6, 23, 20, 5, 6]); px(c, '#6fa06a', [12, 32, 5, 6, 22, 32, 6, 6]);
            px(c, '#e8b84a', [7, 11, 5, 11]); px(c, '#3f7fa6', [28, 11, 5, 11]); px(c, skin, [7, 5, 4, 6, 29, 5, 4, 6]);
        } else {
            px(c, look.top, [12, 20, 16, 18, 27, 21, 4, 10]); px(c, skin, [27, 31, 4, 5]);
            px(c, look.top, [thinking ? 9 : 8, 22, 5, 8]);
            px(c, skin, thinking ? [8, 17, 4, 6] : [7, 29, 4, 6]);
            if (!thinking) { px(c, '#14141c', [5, 24, 2, 9]); px(c, '#9aa0b0', [4, 20, 4, 4]); }
        }
        px(c, skin, [17, 17, 6, 4]);
        if (look.tie) { px(c, '#f5f1f7', [16, 20, 8, 11]); px(c, '#c9304e', [16, 21, 3, 3, 21, 21, 3, 3, 19, 22, 2, 1]); }
        // Curls behind, face, then fringe
        px(c, gold, [9, 4, 22, 16, 7, 8, 26, 9, 12, 1, 16, 5]);
        px(c, skin, [13, 7, 13, 12]); px(c, '#d9a684', [13, 16, 13, 3]);
        px(c, light, [11, 2, 5, 3, 20, 1, 5, 3, 27, 6, 4, 3, 8, 10, 3, 3, 28, 13, 3, 3, 10, 17, 3, 2]);
        px(c, gold, [13, 5, 7, 4, 22, 5, 5, 5]);
        px(c, '#28405a', [15, 11, 2, 2, 20, 11, 2, 2]); px(c, '#b5645c', [15, 16, 5, 1]); px(c, '#d9a684', [17, 13, 2, 2]);
        if (look.shades) px(c, '#12121a', [13, 10, 5, 4, 19, 10, 5, 4, 13, 10, 13, 1]);
        if (look.scarf) { px(c, '#20303a', [13, 19, 14, 4, 15, 23, 7, 4]); px(c, '#f1ede4', [15, 20, 1, 1, 18, 21, 1, 1, 22, 20, 1, 1, 17, 24, 1, 1, 20, 24, 1, 1]); }
        if (look.ruff) { px(c, '#f5f1f7', [10, 19, 20, 4]); px(c, '#bdb4c8', [12, 20, 1, 3, 16, 20, 1, 3, 20, 20, 1, 3, 24, 20, 1, 3, 28, 20, 1, 3]); }
        c.restore();
    }

    // ---------- Engine ----------
    var setup = kontra.init($('screen')), canvas = setup.canvas, ctx = setup.context;
    ctx.imageSmoothingEnabled = false;
    kontra.initKeys();
    var world = kontra.TileEngine({
        tilewidth: T, tileheight: T, width: COLS, height: ROWS,
        tilesets: [{ firstgid: 1, image: drawTiles(), columns: TILES.length }],
        layers: [{ name: 'ground', data: MAP.join('').split('').map(function (t) { return TILES.indexOf(t) + 1; }) }]
    });
    var tileAt = function (col, row) { return (MAP[row] || '')[col] || 'T'; };

    var START = { col: 10, row: 13 };
    var hero = kontra.Sprite({
        x: START.col * T, y: START.row * T, col: START.col, row: START.row, dir: 'down', progress: 1, steps: 0,
        render: function () {
            var c = this.context, t = tileAt(this.col, this.row);
            c.save(); c.translate(0, -5);
            drawWalker(c, this.dir, this.progress < 1 ? 1 + this.steps % 2 : 0);
            c.restore();
            // Curtains cover his legs
            if ('abc'.indexOf(t) >= 0) c.drawImage(world.tilesets[0].image, TILES.indexOf(t) * T, 9, T, 6, 0, 9, T, 6);
        }
    });
    world.add(hero);
    function place(col, row) { hero.col = col; hero.row = row; hero.x = col * T; hero.y = row * T; hero.progress = 1; }

    // ---------- Walking ----------
    var MOVES = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    var KEYS = { up: ['arrowup', 'w'], down: ['arrowdown', 's'], left: ['arrowleft', 'a'], right: ['arrowright', 'd'] };
    var held = null, gig = null, rustle = 0, bumped = '', nerve = 100, frame = 0, modal = false;

    function say(html) { $('say').innerHTML = html; }

    function wantedDir() {
        if (held) return held;
        for (var d in KEYS) if (kontra.keyPressed(KEYS[d])) return d;
        return null;
    }

    function step(dir) {
        hero.dir = dir;
        var col = hero.col + MOVES[dir][0], row = hero.row + MOVES[dir][1], t = tileAt(col, row);
        if (SOLID.indexOf(t) >= 0) { bump(t, col, row); return; }
        bumped = '';
        hero.fromCol = hero.col; hero.fromRow = hero.row;
        hero.col = col; hero.row = row; hero.progress = 0; hero.steps++;
    }

    // Walking into something is how you use it, so there's no separate action button
    function bump(t, col, row) {
        var key = col + ',' + row;
        if (bumped === key) return;
        bumped = key;
        if (t === 's') say('<strong>Sign:</strong> ' + SIGNS[key]);
        if (t === 'D') { nerve = 100; say('<strong>Ridwan\'s tea stall:</strong> "Comedy is about community. Also, drink this." Robert\'s nerve is back to full.'); }
        if (t === 'w') say('The canal. Cold, and no Brendans in it. Hopefully.');
        if (t === 'G') {
            var elite = byId('elite'), left = 6 - state.signed.filter(function (id) { return id !== 'elite'; }).length;
            if (isSigned(elite)) $('ending').showModal();
            else if (left > 0) say('<strong>The stage:</strong> the headliner won\'t come out without a support bill. Sign ' + left + ' more Brendan' + (left === 1 ? '' : 's') + '.');
            else startGig(elite);
        }
    }

    function arrive() {
        var zone = tileAt(hero.col, hero.row);
        if ('abc'.indexOf(zone) < 0) return;
        var wild = BRENDANS.filter(function (b) { return b.zone === zone && !isSigned(b); });
        if (!wild.length) { say('The curtains are still. Every Brendan round here is signed.'); return; }
        rustle++;
        // Roughly one step in six, and never more than nine steps without a Brendan
        if (Math.random() < 0.17 || rustle >= 9) startGig(wild[Math.floor(Math.random() * wild.length)]);
        else if (rustle === 3) say('The curtains rustle. Somebody in there is clearing his throat.');
    }

    // ---------- Gigs ----------
    function pick(not) {
        var all = Object.keys(BITS).filter(function (b) { return b !== not; });
        return all[Math.floor(Math.random() * all.length)];
    }

    function startGig(b) {
        rustle = 0; held = null;
        gig = { b: b, laughs: 0, last: null, opened: false, love: b.love || pick(), shaking: false, needle: 0, bounce: 0 };
        canvas.setAttribute('aria-label', 'Robert and ' + b.name + ' on a small stage under a spotlight');
        say('<strong>' + b.name + '</strong> steps out! ' + b.intro + ' ' + (b.love ? '' : ELITE_HINTS[gig.love]));
        show();
    }

    function endGig(html) {
        gig = null;
        canvas.setAttribute('aria-label', 'A foggy London heath at night, seen from above');
        say(html); show();
    }

    function tellBit(id) {
        var g = gig, bit = BITS[id], stale = g.last === id, text, gain, hit;
        if (id === g.love) { gain = 36; text = 'He loves it. Proper belly laugh.'; hit = 7; }
        else if (id === g.b.hate) { gain = 5; text = 'Silence. A chair creaks.'; hit = 20; }
        else { gain = 18; text = 'A decent chuckle.'; hit = 12; }
        if (stale) { gain = Math.round(gain / 2); hit += 6; text += ' But he\'s just heard that one.'; }
        g.last = id; g.bounce = gain > 20 ? 40 : 0;
        g.laughs = Math.min(100, g.laughs + gain);
        if (!g.b.love) g.love = pick(id);
        react('<strong>' + bit.line + '</strong> ' + text, hit);
    }

    function openerSet() {
        var o = byId(state.opener), taste = o.love || gig.love, good = taste === gig.love;
        gig.opened = true; gig.bounce = 40;
        gig.laughs = Math.min(100, gig.laughs + (good ? 35 : 20));
        say('<strong>' + o.name + '</strong> does a tight five. ' + (good ? 'It\'s exactly his sort of thing!' : 'The room warms up nicely.') + (gig.b.love ? '' : ' ' + ELITE_HINTS[gig.love]));
        show();
    }

    // Brendan answers back, which costs nerve
    function react(text, hit) {
        nerve = Math.max(0, nerve - hit);
        if (!nerve) {
            nerve = 100; place(START.col, START.row); hero.dir = 'down';
            endGig('Robert\'s nerve goes. He comes round at the tea stall with a hot mug in his hand. <strong>The Brendan got away</strong>, but he\'ll be back.');
            return;
        }
        say(text + ' ' + (gig.b.heckle || ELITE_HINTS[gig.love]));
        show();
    }

    function zoneWidth() { return 6 + gig.laughs * 0.34; }

    function offer() {
        gig.shaking = true; gig.needle = 0;
        gig.zoneAt = 12 + Math.random() * (76 - zoneWidth());
        say('Robert holds out a contract. <strong>Stop the marker in the gold</strong> to seal the handshake.');
        show(); $('stop').focus({ preventScroll: true });
    }

    function shakeOnIt() {
        if (!gig || !gig.shaking) return;
        var g = gig, at = needleAt(g.needle);
        g.shaking = false;
        if (at < g.zoneAt || at > g.zoneAt + zoneWidth()) {
            g.laughs = Math.max(0, g.laughs - 12);
            react('Robert goes for a handshake, he goes for a hug. <strong>Missed.</strong>', 8);
            return;
        }
        state.signed.push(g.b.id);
        if (!state.opener) state.opener = g.b.id;
        save();
        var left = 6 - state.signed.length;
        endGig('<strong>Signed: ' + g.b.name + '!</strong> ' + (g.b.id === 'elite' ? 'The bill is complete.' : left > 0 ? left + ' more before the headliner will talk to you.' : 'That\'s a full support bill. Head north to the stage.'));
        if (g.b.id === 'elite') $('ending').showModal();
    }

    function needleAt(t) { var p = t % 200; return p > 100 ? 200 - p : p; }

    function button(label, small, fn, cls) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = label; if (cls) b.className = cls;
        if (small) { var s = document.createElement('small'); s.textContent = small; b.appendChild(s); }
        b.addEventListener('click', fn);
        $('moves').appendChild(b);
        return b;
    }

    // Bring every control into line with the current state
    function show() {
        $('count').textContent = state.signed.length + '/7';
        $('pad').hidden = !!gig; $('meters').hidden = !gig;
        $('moves').hidden = !gig || gig.shaking; $('shake').hidden = !gig || !gig.shaking;
        $('open-lineup').disabled = !!gig;
        $('moves').textContent = '';
        if (!gig) return;
        $('laughs').style.width = gig.laughs + '%'; $('nerve').style.width = nerve + '%';
        if (gig.shaking) { $('zone').style.left = gig.zoneAt + '%'; $('zone').style.width = zoneWidth() + '%'; return; }
        Object.keys(BITS).forEach(function (id) { button(BITS[id].name, BITS[id].hint, function () { tellBit(id); }); });
        button('Offer a contract', gig.laughs < 40 ? 'Risky: he\'s barely laughed' : gig.laughs < 75 ? 'He might go for it' : 'He\'s loving this', offer, 'deal');
        var o = state.opener && byId(state.opener);
        button(o ? 'Send on your opener' : 'Slip away', o ? gig.opened ? 'Already been on' : o.name : 'Come back later', o ? openerSet : leave).disabled = !!(o && gig.opened);
        if (o) button('Slip away', 'Come back later', leave);
    }
    function leave() { endGig('Robert backs out through the curtain. Nobody claps, but nobody boos.'); }

    // ---------- Line-up ----------
    function renderLineup() {
        var list = $('lineup-list'); list.textContent = '';
        BRENDANS.forEach(function (b) {
            var li = document.createElement('li'), row = document.createElement('button'), pic = document.createElement('canvas'), text = document.createElement('span');
            var got = isSigned(b), c;
            row.type = 'button'; row.disabled = !got; pic.width = 52; pic.height = 60; c = pic.getContext('2d');
            c.translate(6, 0); drawBrendan(c, b.look);
            if (!got) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#3a3350'; c.fillRect(0, 0, 52, 60); }
            text.textContent = got ? b.name : 'Not signed yet';
            var small = document.createElement('small');
            small.textContent = got ? (b.love ? 'Best for fans of: ' + BITS[b.love].name : 'Goes down well with everyone') : { a: 'Rumoured to be on the heath', b: 'Rumoured to be by the canal', c: 'Rumoured to be in Theatreland', stage: 'Headliners don\'t do rumours' }[b.zone];
            text.appendChild(small); row.appendChild(pic); row.appendChild(text);
            if (got) {
                row.setAttribute('aria-pressed', String(state.opener === b.id));
                row.addEventListener('click', function () {
                    state.opener = b.id; save();
                    Array.prototype.forEach.call(list.querySelectorAll('[aria-pressed]'), function (r) { r.setAttribute('aria-pressed', String(r === row)); });
                });
            }
            li.appendChild(row); list.appendChild(li);
        });
    }

    // ---------- Drawing ----------
    function drawStage() {
        px(ctx, '#170f24', [0, 0, 240, 208]);
        for (var i = 0; i < 12; i++) { px(ctx, '#4b1735', [i * 20, 0, 18, 150]); px(ctx, '#65214a', [i * 20 + 5, 0, 5, 150]); }
        px(ctx, '#69422a', [0, 150, 240, 58]); px(ctx, '#7f5335', [0, 152, 240, 3, 0, 168, 240, 2, 0, 188, 240, 2]);
        ctx.fillStyle = gig.b.id === 'elite' ? 'rgba(255,211,77,.24)' : 'rgba(255,244,214,.17)';
        ctx.beginPath(); ctx.moveTo(165, 0); ctx.lineTo(185, 0); ctx.lineTo(226, 180); ctx.lineTo(124, 180); ctx.fill();
        ctx.beginPath(); ctx.moveTo(54, 0); ctx.lineTo(70, 0); ctx.lineTo(108, 180); ctx.lineTo(14, 180); ctx.fill();
        px(ctx, 'rgba(0,0,0,.35)', [28, 172, 64, 6, 136, 172, 78, 6]);
        ctx.save(); ctx.translate(22, 60); ctx.scale(2, 2); drawRobert(ctx); ctx.restore();
        var hop = gig.bounce > 0 ? Math.abs(Math.sin(gig.bounce / 5)) * 8 : 0;
        ctx.save(); ctx.translate(134, 60 - Math.round(hop)); ctx.scale(2, 2); drawBrendan(ctx, gig.b.look); ctx.restore();
    }

    function drawFog() {
        ctx.fillStyle = 'rgba(190,205,230,.05)';
        for (var i = 0; i < 5; i++) ctx.fillRect((i * 97 + frame * 0.15 * (i % 2 ? 1 : 1.6)) % 400 - 130, i * 44 + 8, 130, 20);
    }

    var loop = kontra.GameLoop({
        update: function () {
            frame++;
            modal = $('lineup').open || $('ending').open;
            if (gig) {
                if (gig.bounce > 0) gig.bounce--;
                if (gig.shaking) { gig.needle += gig.b.id === 'elite' ? 2 : 1.5; $('needle').style.left = needleAt(gig.needle) + '%'; }
                return;
            }
            if (modal) return;
            if (hero.progress < 1) {
                hero.progress = Math.min(1, hero.progress + 0.12);
                hero.x = Math.round((hero.fromCol + (hero.col - hero.fromCol) * hero.progress) * T);
                hero.y = Math.round((hero.fromRow + (hero.row - hero.fromRow) * hero.progress) * T);
                if (hero.progress === 1) arrive();
            }
            if (!gig && hero.progress === 1) {
                var dir = wantedDir();
                if (dir) step(dir); else bumped = '';
            }
        },
        render: function () {
            if (gig) { drawStage(); return; }
            world.sx = hero.x - canvas.width / 2 + T / 2;
            world.sy = hero.y - canvas.height / 2 + T / 2;
            world.render();
            drawFog();
        }
    });

    // ---------- Controls ----------
    Array.prototype.forEach.call(document.querySelectorAll('[data-dir]'), function (b) {
        b.addEventListener('pointerdown', function (e) {
            e.preventDefault(); held = b.getAttribute('data-dir');
            // A tap shorter than a frame should still move one step
            if (!gig && !modal && hero.progress === 1) step(held);
        });
        // Keyboard and switch users: each activation walks one step
        b.addEventListener('click', function (e) { if (e.detail === 0 && !gig && hero.progress === 1) step(b.getAttribute('data-dir')); });
        b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
    ['pointerup', 'pointercancel', 'blur'].forEach(function (type) { window.addEventListener(type, function () { held = null; }); });
    window.addEventListener('keydown', function (e) { if (!gig && !modal && /^Arrow/.test(e.key)) e.preventDefault(); });
    $('stop').addEventListener('click', shakeOnIt);
    $('open-lineup').addEventListener('click', function () { renderLineup(); $('lineup').showModal(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });
    $('reset').addEventListener('click', function () {
        if (!window.confirm('Let every Brendan go and start again?')) return;
        state.signed = []; state.opener = null; nerve = 100; save(); place(START.col, START.row);
        $('lineup').close(); say('A fresh start. Seven Brendans are loose again.'); show();
    });

    say(state.signed.length ? 'Welcome back. <strong>' + state.signed.length + ' of 7</strong> Brendans signed.' :
        '<strong>Robert has a show tonight and no acts.</strong> Seven Brendans are loose on the heath. Walk through the stage curtains to find one, make him laugh, then sign him.');
    show();
    loop.start();
})();
