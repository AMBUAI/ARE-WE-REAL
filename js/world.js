/* ARE WE REAL? — the world of Pixelwood */
window.AWR = window.AWR || {};
(function (A) {
  'use strict';

  var T = A.TILE;
  var tiles = new Uint8Array(A.W * A.H);
  var rng = A.makeRNG(0xC0FFEE);

  function idx(x, y) { return y * A.W + x; }
  function rect(x, y, w, h, t) {
    for (var yy = y; yy < y + h; yy++)
      for (var xx = x; xx < x + w; xx++)
        if (xx >= 0 && xx < A.W && yy >= 0 && yy < A.H) tiles[idx(xx, yy)] = t;
  }
  function outline(x, y, w, h, t, gateX, gateY) {
    for (var xx = x; xx < x + w; xx++) {
      if (!(xx === gateX && (y === gateY || y + h - 1 === gateY))) {
        tiles[idx(xx, y)] = t; tiles[idx(xx, y + h - 1)] = t;
      }
    }
    for (var yy = y; yy < y + h; yy++) {
      if (!((x === gateX || x + w - 1 === gateX) && yy === gateY)) {
        tiles[idx(x, yy)] = t; tiles[idx(x + w - 1, yy)] = t;
      }
    }
  }
  function put(x, y, t) { if (x >= 0 && x < A.W && y >= 0 && y < A.H) tiles[idx(x, y)] = t; }

  var reserved = [];
  function reserve(x, y, w, h) { reserved.push({ x: x, y: y, w: w, h: h }); }
  function inReserved(x, y) {
    for (var i = 0; i < reserved.length; i++) {
      var r = reserved[i];
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return true;
    }
    return false;
  }

  A.buildWorld = function () {
    tiles.fill(T.GRASS);
    reserved.length = 0;

    // ---- paths ----
    rect(2, 28, 44, 2, T.PATH);       // main street
    rect(23, 6, 2, 24, T.PATH);       // central avenue
    rect(14, 9, 2, 20, T.PATH);       // to the old house
    rect(37, 10, 2, 19, T.PATH);      // to the shop
    reserve(2, 28, 44, 2);
    reserve(23, 6, 2, 24);
    reserve(14, 9, 2, 20);
    reserve(37, 10, 2, 19);

    // ---- pond ----
    rect(2, 2, 7, 5, T.WATER);
    put(9, 4, T.WATER); put(9, 5, T.WATER); put(1, 5, T.WATER);
    reserve(1, 1, 10, 7);

    // ---- buildings ----
    // old house (deleted character)
    rect(11, 2, 8, 7, T.WALL); rect(12, 3, 6, 5, T.FLOOR); put(14, 8, T.DOOR);
    reserve(11, 2, 8, 7);
    // developer room (sealed)
    rect(20, 1, 8, 6, T.WALL); rect(21, 2, 6, 4, T.FLOOR); put(23, 6, T.DOOR);
    reserve(20, 1, 8, 6);
    // Mr. Penny's shop
    rect(33, 3, 10, 8, T.WALL); rect(34, 4, 8, 6, T.FLOOR); put(37, 10, T.DOOR);
    reserve(33, 3, 10, 8);
    // Oliver's house
    rect(4, 21, 9, 7, T.WALL); rect(5, 22, 7, 5, T.FLOOR); put(8, 27, T.DOOR);
    reserve(4, 21, 9, 7);
    // Mia's house
    rect(35, 21, 9, 7, T.WALL); rect(36, 22, 7, 5, T.FLOOR); put(39, 27, T.DOOR);
    reserve(35, 21, 9, 7);

    // ---- fountain ----
    rect(26, 21, 6, 5, T.ROCK); rect(27, 22, 4, 3, T.WATER);
    reserve(26, 21, 6, 5);

    // ---- fenced garden ----
    outline(28, 13, 7, 7, T.FENCE, 31, 19);
    reserve(28, 13, 7, 7);
    for (var gy = 14; gy < 19; gy++)
      for (var gx = 29; gx < 34; gx++)
        if (rng() < 0.4) tiles[idx(gx, gy)] = T.FLOWER;

    // ---- invisible meadow (looks ordinary, isn't) ----
    for (var my = 12; my <= 18; my++)
      for (var mx = 2; mx <= 10; mx++)
        if (tiles[idx(mx, my)] === T.GRASS && rng() < 0.32) tiles[idx(mx, my)] = T.FLOWER;

    // ---- trees ----
    var i, x, y;
    for (i = 0; i < 46; i++) {
      x = Math.floor(rng() * A.W); y = (rng() < 0.5 ? 0 : (rng() < 0.5 ? 1 : 33));
      if (!inReserved(x, y) && tiles[idx(x, y)] === T.GRASS) put(x, y, T.TREE);
    }
    for (i = 0; i < 30; i++) {
      x = (rng() < 0.5 ? 0 : (rng() < 0.5 ? 1 : 46 + Math.floor(rng() * 2)));
      y = Math.floor(rng() * A.H);
      if (!inReserved(x, y) && tiles[idx(x, y)] === T.GRASS) put(x, y, T.TREE);
    }
    var clusters = [[17, 12], [18, 13], [19, 14], [16, 15], [42, 15], [44, 16], [43, 18], [20, 19]];
    for (i = 0; i < clusters.length; i++) {
      x = clusters[i][0]; y = clusters[i][1];
      if (!inReserved(x, y) && tiles[idx(x, y)] === T.GRASS) put(x, y, T.TREE);
    }

    // a gap in the western trees, so the forest has an obvious entrance
    rect(0, 14, 2, 3, T.PATH);
    reserve(0, 14, 2, 3);

    // ---- stray flowers ----
    for (i = 0; i < 70; i++) {
      x = Math.floor(rng() * A.W); y = Math.floor(rng() * A.H);
      if (tiles[idx(x, y)] === T.GRASS && !inReserved(x, y) && rng() < 0.5) put(x, y, T.FLOWER);
    }

    // ---- hidden void strip (revealed in rebellion) ----
    rect(2, 31, 9, 2, T.VOID);
    reserve(2, 31, 9, 2);

    A._tiles = tiles;
  };

  A.getTile = function (x, y) {
    if (x < 0 || y < 0 || x >= A.W || y >= A.H) return T.WALL;
    return tiles[idx(x, y)];
  };
  A.setTile = function (x, y, t) {
    if (x >= 0 && y >= 0 && x < A.W && y < A.H) tiles[idx(x, y)] = t;
  };
  A.px = function (tx) { return tx * A.TS + A.TS / 2; };
  A.toTile = function (p) { return Math.floor(p / A.TS); };

  A.inMeadow = function (tx, ty) { return tx >= 2 && tx <= 10 && ty >= 12 && ty <= 18; };
  A.isVoidStrip = function (tx, ty) { return tx >= 2 && tx <= 10 && ty >= 31 && ty <= 32; };
  A.isSealedDoor = function (tx, ty) { return tx === 23 && ty === 6; };

  A.isSolid = function (tx, ty, stage) {
    if (tx < 0 || ty < 0 || tx >= A.W || ty >= A.H) return true;
    var t = tiles[idx(tx, ty)];
    if (t === T.WATER || t === T.TREE || t === T.WALL || t === T.FENCE || t === T.ROCK) return true;
    if (t === T.DOOR && A.isSealedDoor(tx, ty)) {
      var d = A.Save.data;
      return !(d && d.flags.terminalOpen);
    }
    if (t === T.VOID) return stage < 3;
    if (A.inMeadow(tx, ty)) return true;
    return false;
  };

  /* ---------- named places ----------
     `hidden` is a save flag that reveals the name once discovered.
     `stage` is the minimum awareness stage at which the name appears. */
  A.PLACES = [
    { id: 'pond',       name: 'THE POND',          x: 5,  y: 1,  color: '#7fd8ff', note: 'West of the village.' },
    { id: 'forest',     name: 'FOREST ENTRY',      x: 1,  y: 15, color: '#8fd08a', note: 'The gap in the western trees.' },
    { id: 'oldhouse',   name: 'ABANDONED HOUSE',   x: 15, y: 1,  color: '#c7a2ff' },
    { id: 'terminal',   name: 'THE TERMINAL',      x: 24, y: 0,  color: '#ff6b7d', note: 'North, up Central Avenue.' },
    { id: 'shop',       name: "PENNY'S SHOP",      x: 38, y: 2,  color: '#ffd65e' },
    { id: 'archive',    name: 'THE ARCHIVE',       x: 27, y: 8,  color: '#d7a2ff' },
    { id: 'clinic',     name: 'THE CLINIC',        x: 5,  y: 8,  color: '#ff9db0' },
    { id: 'garden',     name: 'WALLED GARDEN',     x: 31, y: 12, color: '#7dffa8' },
    { id: 'fountain',   name: 'THE FOUNTAIN',      x: 29, y: 20, color: '#7fd8ff' },
    { id: 'home',       name: 'YOUR HOUSE',        x: 8,  y: 20, color: '#ffd65e', note: 'North of Main Street.' },
    { id: 'mias',       name: "MIA'S HOUSE",       x: 39, y: 20, color: '#e86fa8' },
    { id: 'meadow',     name: 'THE MEADOW',        x: 6,  y: 11, color: '#7dffa8', hidden: 'sawMeadow' },
    { id: 'quarry',     name: 'THE QUARRY',        x: 12, y: 30, color: '#c8893f' },
    { id: 'gate',       name: 'NORTH GATE',        x: 45, y: 9,  color: '#ffd65e' },
    { id: 'mainstreet', name: 'MAIN STREET',       x: 23, y: 29, color: '#e9e7d6' },
    { id: 'central',    name: 'CENTRAL AVENUE',    x: 24, y: 8,  color: '#e9e7d6', note: 'Follow it north to the terminal.' },
    { id: 'void',       name: 'THE WHITE',         x: 6,  y: 30, color: '#ffffff', stage: 3 },
    { id: 'edge',       name: 'WORLD EDGE',        x: 44, y: 28, color: '#8d90a4' }
  ];

  /* ---------- fixed interactables ---------- */
  A.signs = [
    { id: 'welcome', x: A.px(21), y: A.px(27) },
    { id: 'invisible', x: A.px(11), y: A.px(19) },
    { id: 'abandoned', x: A.px(6), y: A.px(24) },
    { id: 'portrait', x: A.px(15), y: A.px(5) },
    { id: 'devnote', x: A.px(26), y: A.px(4) }
  ];

  A.pickups = [
    { id: 'turnip', label: 'A slightly suspicious turnip', x: A.px(30), y: A.px(17) },
    { id: 'key', label: 'Old Key (does not fit anything)', x: A.px(6), y: A.px(25) },
    { id: 'coin', label: 'Coin marked "PRESS START"', x: A.px(16), y: A.px(16) },
    { id: 'frag1', kind: 'fragment', label: 'GLITCH FRAGMENT #1', x: A.px(7), y: A.px(23), requires: 'morning' },
    { id: 'frag2', kind: 'fragment', label: 'GLITCH FRAGMENT #2', x: A.px(13), y: A.px(5), requires: 'memories' },
    { id: 'frag3', kind: 'fragment', label: 'GLITCH FRAGMENT #3', x: A.px(32), y: A.px(16), requires: 'memories' }
  ];

  A.spawn = {
    oliver: { x: A.px(8), y: A.px(29) },
    mia: { x: A.px(28), y: A.px(27) },
    penny: { x: A.px(37), y: A.px(7) },
    stranger: { x: A.px(44), y: A.px(27) },
    baker: { x: A.px(18), y: A.px(27) },
    child: { x: A.px(31), y: A.px(27) },
    elder: { x: A.px(13), y: A.px(27) },
    gardener: { x: A.px(31), y: A.px(17) },
    observer: { x: A.px(45), y: A.px(21) },
    clara: { x: A.px(19), y: A.px(15) },
    goodwin: { x: A.px(45), y: A.px(10) },
    nora: { x: A.px(5), y: A.px(10) },
    toby: { x: A.px(12), y: A.px(31) },
    vale: { x: A.px(27), y: A.px(10) },
    pip: { x: A.px(3), y: A.px(22) },
    maren: { x: A.px(43), y: A.px(17) }
  };

})(window.AWR);
